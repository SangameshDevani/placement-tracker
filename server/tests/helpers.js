const request = require('supertest');
const app = require('../src/app');

let counter = 0;

async function registerUser(overrides = {}) {
  counter += 1;
  const body = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user, body, res };
}

const authed = (token) => ({ Authorization: `Bearer ${token}` });

async function createApplication(token, overrides = {}) {
  const res = await request(app)
    .post('/api/applications')
    .set(authed(token))
    .send({ company: 'Acme', role: 'Intern', ...overrides });
  return res;
}

module.exports = { app, request, registerUser, authed, createApplication };
