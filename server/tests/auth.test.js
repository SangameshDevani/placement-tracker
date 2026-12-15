const { app, request, registerUser, authed } = require('./helpers');
const User = require('../src/models/User');

describe('Auth API', () => {
  test('registers a user, returns a token, and never exposes the password', async () => {
    const { res } = await registerUser({ email: 'Asha@Example.com' });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('asha@example.com'); // normalised to lowercase
    expect(res.body.user.password).toBeUndefined();
  });

  test('stores a hashed password, not plaintext', async () => {
    const { body } = await registerUser();
    const stored = await User.findOne({ email: body.email }).select('+password');
    expect(stored.password).not.toBe(body.password);
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  test('rejects duplicate email with 409', async () => {
    const { body } = await registerUser();
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid registration input with field-level details', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  test('logs in with correct credentials', async () => {
    const { body } = await registerUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: body.email, password: body.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  test('wrong password and unknown email give the same 401 message', async () => {
    const { body } = await registerUser();
    const wrongPw = await request(app)
      .post('/api/auth/login')
      .send({ email: body.email, password: 'wrong-password' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe(unknown.body.message);
  });

  test('GET /me requires a valid token', async () => {
    const none = await request(app).get('/api/auth/me');
    expect(none.status).toBe(401);

    const bad = await request(app).get('/api/auth/me').set(authed('garbage'));
    expect(bad.status).toBe(401);

    const { token, body } = await registerUser();
    const ok = await request(app).get('/api/auth/me').set(authed(token));
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe(body.email);
  });

  test('malformed JSON returns 400, not 500', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });
});
