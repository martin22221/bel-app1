import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/lib/prisma.js';
import { requireTestDatabase } from './test-database.js';

requireTestDatabase();

const domain = `${randomUUID()}.example.test`;
const student = { name: 'Тестов ученик', email: `student@${domain}`, password: 'test-password' };
let account;

function hidePasswordHash({ body }) {
  expect(JSON.stringify(body)).not.toContain('"passwordHash"');
}

function register(credentials) {
  return request(app).post('/api/auth/register').send(credentials).expect(hidePasswordHash);
}

function login(credentials) {
  return request(app).post('/api/auth/login').send(credentials).expect(hidePasswordHash);
}

beforeAll(async () => {
  const { body } = await register(student).expect(201);
  account = body;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: `@${domain}` } } });
  await prisma.$disconnect();
});

describe('API за автентикация', () => {
  it('регистрира ученик и връща токен и публичен профил', async () => {
    const email = `new@${domain}`;
    const { body } = await register({ ...student, email: email.toUpperCase() }).expect(201);
    expect(body).toEqual({
      token: expect.any(String),
      user: { id: expect.any(Number), name: student.name, email, role: 'STUDENT' },
    });
  });

  it('връща 409 за вече регистриран имейл', async () => {
    await register(student).expect(409);
  });

  it('връща 400 при кратка парола', async () => {
    await register({ ...student, email: `short@${domain}`, password: 'short' }).expect(400);
  });

  it('вписва регистриран ученик', async () => {
    const { body } = await login({ email: student.email, password: student.password }).expect(200);
    expect(body).toEqual({ token: expect.any(String), user: account.user });
  });

  it('връща 401 при грешна парола', async () => {
    await login({ email: student.email, password: 'wrong-password' }).expect(401);
  });

  it('връща профила на текущия ученик по токена', async () => {
    const { body } = await request(app).get('/api/auth/me')
      .set('Authorization', `Bearer ${account.token}`)
      .expect(hidePasswordHash)
      .expect(200);
    expect(body).toEqual({ user: account.user });
  });

  it('връща 401 при заявка за профил без токен', async () => {
    await request(app).get('/api/auth/me').expect(hidePasswordHash).expect(401);
  });
});
