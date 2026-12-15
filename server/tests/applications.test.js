const { app, request, registerUser, authed, createApplication } = require('./helpers');

const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();

describe('Applications API', () => {
  let token;

  beforeEach(async () => {
    ({ token } = await registerUser());
  });

  describe('auth & validation', () => {
    test('all routes require authentication', async () => {
      expect((await request(app).get('/api/applications')).status).toBe(401);
      expect((await request(app).post('/api/applications').send({})).status).toBe(401);
      expect((await request(app).get('/api/applications/stats')).status).toBe(401);
    });

    test('rejects missing required fields', async () => {
      const res = await request(app).post('/api/applications').set(authed(token)).send({});
      expect(res.status).toBe(400);
      const fields = res.body.details.map((d) => d.field);
      expect(fields).toEqual(expect.arrayContaining(['company', 'role']));
    });

    test('rejects invalid status, URL and CTC', async () => {
      const res = await createApplication(token, {
        status: 'Ghosted',
        jobLink: 'not a url',
        ctc: -2,
      });
      expect(res.status).toBe(400);
      const fields = res.body.details.map((d) => d.field);
      expect(fields).toEqual(expect.arrayContaining(['status', 'jobLink', 'ctc']));
    });

    test('empty strings from the form are treated as "no value"', async () => {
      const res = await createApplication(token, { location: '', ctc: '', deadline: '', jobLink: '' });
      expect(res.status).toBe(201);
      expect(res.body.data.deadline == null).toBe(true); // stored as null, not an invalid date
      expect(res.body.data.ctc == null).toBe(true);
    });

    test('malformed id returns 400 and unknown id returns 404', async () => {
      const bad = await request(app).get('/api/applications/123').set(authed(token));
      expect(bad.status).toBe(400);
      const missing = await request(app)
        .get('/api/applications/64b7f0f0f0f0f0f0f0f0f0f0')
        .set(authed(token));
      expect(missing.status).toBe(404);
    });
  });

  describe('CRUD', () => {
    test('creates an application with default status and first history entry', async () => {
      const res = await createApplication(token, { company: 'Frigga Cloud', role: 'SDE Intern' });
      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('Wishlist');
      expect(res.body.data.statusHistory).toHaveLength(1);
      expect(res.body.data.statusHistory[0].status).toBe('Wishlist');
    });

    test('ignores attempts to set protected fields (user, statusHistory)', async () => {
      const other = await registerUser();
      const res = await createApplication(token, {
        user: other.user._id,
        statusHistory: [{ status: 'Offer' }],
      });
      expect(res.status).toBe(201);
      expect(res.body.data.user).not.toBe(other.user._id);
      expect(res.body.data.statusHistory).toHaveLength(1);
    });

    test('reads, updates and deletes an application', async () => {
      const { body } = await createApplication(token);
      const id = body.data._id;

      const got = await request(app).get(`/api/applications/${id}`).set(authed(token));
      expect(got.status).toBe(200);

      const upd = await request(app)
        .patch(`/api/applications/${id}`)
        .set(authed(token))
        .send({ notes: 'Referred by senior', ctc: 7.5 });
      expect(upd.status).toBe(200);
      expect(upd.body.data.notes).toBe('Referred by senior');
      expect(upd.body.data.ctc).toBe(7.5);

      const del = await request(app).delete(`/api/applications/${id}`).set(authed(token));
      expect(del.status).toBe(204);

      const after = await request(app).get(`/api/applications/${id}`).set(authed(token));
      expect(after.status).toBe(404);
    });

    test('deleting the same application twice returns 404 on the second request', async () => {
      const { body } = await createApplication(token);
      const path = `/api/applications/${body.data._id}`;

      const first = await request(app).delete(path).set(authed(token));
      const second = await request(app).delete(path).set(authed(token));

      expect(first.status).toBe(204);
      expect(second.status).toBe(404);
      expect(second.body).toMatchObject({ success: false, message: 'Application not found' });
    });

    test('empty PATCH body is rejected', async () => {
      const { body } = await createApplication(token);
      const res = await request(app)
        .patch(`/api/applications/${body.data._id}`)
        .set(authed(token))
        .send({});
      expect(res.status).toBe(400);
    });

    test('rejects invalid status and date patches without changing the application', async () => {
      const { body } = await createApplication(token, {
        status: 'Applied',
        deadline: daysFromNow(3),
      });
      const id = body.data._id;

      const invalidStatus = await request(app)
        .patch(`/api/applications/${id}`)
        .set(authed(token))
        .send({ status: 'Ghosted' });
      expect(invalidStatus.status).toBe(400);
      expect(invalidStatus.body.details.map((d) => d.field)).toContain('status');

      const invalidDate = await request(app)
        .patch(`/api/applications/${id}`)
        .set(authed(token))
        .send({ deadline: 'not-a-date' });
      expect(invalidDate.status).toBe(400);
      expect(invalidDate.body.details.map((d) => d.field)).toContain('deadline');

      const unchanged = await request(app).get(`/api/applications/${id}`).set(authed(token));
      expect(unchanged.body.data.status).toBe('Applied');
      expect(unchanged.body.data.statusHistory.map((h) => h.status)).toEqual(['Applied']);
      expect(unchanged.body.data.deadline).toBe(body.data.deadline);
    });

    test('a field can be cleared by sending an empty value', async () => {
      const { body } = await createApplication(token, { deadline: daysFromNow(3) });
      const res = await request(app)
        .patch(`/api/applications/${body.data._id}`)
        .set(authed(token))
        .send({ deadline: '' });
      expect(res.status).toBe(200);
      expect(res.body.data.deadline).toBeNull();
    });

    test('status changes append to history; unchanged status does not', async () => {
      const { body } = await createApplication(token, { status: 'Applied' });
      const id = body.data._id;

      await request(app).patch(`/api/applications/${id}`).set(authed(token)).send({ status: 'Applied' });
      const same = await request(app).get(`/api/applications/${id}`).set(authed(token));
      expect(same.body.data.statusHistory).toHaveLength(1);

      await request(app).patch(`/api/applications/${id}`).set(authed(token)).send({ status: 'Interview' });
      const changed = await request(app).get(`/api/applications/${id}`).set(authed(token));
      expect(changed.body.data.statusHistory.map((h) => h.status)).toEqual(['Applied', 'Interview']);
    });
  });

  describe('ownership isolation', () => {
    test("one user cannot read, edit, delete or list another user's applications", async () => {
      const { body } = await createApplication(token, { company: 'Secret Corp' });
      const id = body.data._id;
      const intruder = await registerUser();

      const get = await request(app).get(`/api/applications/${id}`).set(authed(intruder.token));
      const patch = await request(app)
        .patch(`/api/applications/${id}`)
        .set(authed(intruder.token))
        .send({ notes: 'hacked' });
      const del = await request(app).delete(`/api/applications/${id}`).set(authed(intruder.token));
      const list = await request(app).get('/api/applications').set(authed(intruder.token));

      expect(get.status).toBe(404);
      expect(patch.status).toBe(404);
      expect(del.status).toBe(404);
      expect(list.body.data).toHaveLength(0);

      // and the original is untouched
      const still = await request(app).get(`/api/applications/${id}`).set(authed(token));
      expect(still.body.data.notes).toBeUndefined();
    });
  });

  describe('list: filter, search, sort, paginate', () => {
    beforeEach(async () => {
      await createApplication(token, { company: 'Zoho', role: 'MTS', status: 'Wishlist', deadline: daysFromNow(10) });
      await createApplication(token, { company: 'Infosys', role: 'Systems Engineer', status: 'Applied' }); // no deadline
      await createApplication(token, { company: 'Razorpay', role: 'SDE Intern', status: 'Applied', deadline: daysFromNow(2) });
    });

    test('filters by status', async () => {
      const res = await request(app).get('/api/applications?status=Applied').set(authed(token));
      expect(res.body.data).toHaveLength(2);
      expect(res.body.pagination.total).toBe(2);
    });

    test('searches company/role case-insensitively and treats input literally', async () => {
      const hit = await request(app).get('/api/applications?q=razor').set(authed(token));
      expect(hit.body.data.map((a) => a.company)).toEqual(['Razorpay']);

      // regex metacharacters must not blow up or match everything
      const weird = await request(app).get('/api/applications?q=.*').set(authed(token));
      expect(weird.status).toBe(200);
      expect(weird.body.data).toHaveLength(0);
    });

    test('sorts by deadline with undated items last', async () => {
      const res = await request(app).get('/api/applications?sort=deadline').set(authed(token));
      expect(res.body.data.map((a) => a.company)).toEqual(['Razorpay', 'Zoho', 'Infosys']);
    });

    test('sorts by company name', async () => {
      const res = await request(app).get('/api/applications?sort=company').set(authed(token));
      expect(res.body.data.map((a) => a.company)).toEqual(['Infosys', 'Razorpay', 'Zoho']);
    });

    test('paginates and reports totals', async () => {
      const res = await request(app).get('/api/applications?limit=2&page=2').set(authed(token));
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    });

    test('returns an empty page with accurate totals beyond the last page', async () => {
      const res = await request(app).get('/api/applications?limit=2&page=3').set(authed(token));

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.pagination).toEqual({ page: 3, limit: 2, total: 3, totalPages: 2 });
    });

    test('rejects invalid query params', async () => {
      const res = await request(app).get('/api/applications?status=Nope&limit=500').set(authed(token));
      expect(res.status).toBe(400);
    });
  });

  describe('stats', () => {
    test('uses the browser date for overdue and upcoming deadlines at 00:15 IST', async () => {
      await createApplication(token, { company: 'Yesterday', status: 'Applied', deadline: '2025-01-01' });
      await createApplication(token, { company: 'Today', status: 'Applied', deadline: '2025-01-02' });
      await createApplication(token, { company: 'Last upcoming day', status: 'Applied', deadline: '2025-01-09' });
      await createApplication(token, { company: 'Outside upcoming window', status: 'Applied', deadline: '2025-01-10' });

      const previousTimezone = process.env.TZ;
      process.env.TZ = 'Asia/Kolkata';
      jest.useFakeTimers({
        doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
      }).setSystemTime(new Date('2025-01-01T18:45:00.000Z'));
      try {
        expect(new Date().toString()).toContain('Jan 02 2025');

        const res = await request(app)
          .get('/api/applications/stats?today=2025-01-02')
          .set(authed(token));
        expect(res.status).toBe(200);
        expect(res.body.data.overdue).toBe(1);
        expect(res.body.data.upcoming.map((app) => app.company)).toEqual(['Today', 'Last upcoming day']);

        const utcDefault = await request(app).get('/api/applications/stats').set(authed(token));
        expect(utcDefault.status).toBe(200);
        expect(utcDefault.body.data.overdue).toBe(0);
        expect(utcDefault.body.data.upcoming.map((app) => app.company)).toEqual(['Yesterday', 'Today']);
      } finally {
        jest.useRealTimers();
        if (previousTimezone === undefined) delete process.env.TZ;
        else process.env.TZ = previousTimezone;
      }
    });

    test('rejects invalid today query dates', async () => {
      const res = await request(app)
        .get('/api/applications/stats?today=2025-02-30')
        .set(authed(token));

      expect(res.status).toBe(400);
      expect(res.body.details.map((detail) => detail.field)).toContain('today');
    });

    test('returns counts per status, upcoming deadlines and overdue count', async () => {
      await createApplication(token, { company: 'A', status: 'Applied', deadline: daysFromNow(2) });
      await createApplication(token, { company: 'B', status: 'Applied', deadline: daysFromNow(-3) });
      await createApplication(token, { company: 'C', status: 'Offer', deadline: daysFromNow(-3) }); // done: not overdue
      await createApplication(token, { company: 'D', status: 'Wishlist', deadline: daysFromNow(30) }); // too far out

      const res = await request(app).get('/api/applications/stats').set(authed(token));
      expect(res.status).toBe(200);
      const { total, byStatus, upcoming, overdue } = res.body.data;
      expect(total).toBe(4);
      expect(byStatus).toMatchObject({ Applied: 2, Offer: 1, Wishlist: 1, Interview: 0, Rejected: 0 });
      expect(upcoming.map((u) => u.company)).toEqual(['A']);
      expect(overdue).toBe(1);
    });

    test('stats only count the current user', async () => {
      await createApplication(token);
      const other = await registerUser();
      const res = await request(app).get('/api/applications/stats').set(authed(other.token));
      expect(res.body.data.total).toBe(0);
    });
  });

  test('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
