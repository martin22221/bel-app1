import { describe, it, expect, beforeAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const SECRET = 'test-secret';

// Малко приложение само за теста на middleware-а
function buildApp() {
  const app = express();
  app.get('/private', requireAuth, (req, res) => res.json(req.user));
  app.get('/teacher', requireAuth, requireRole('TEACHER', 'ADMIN'), (req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

const tokenFor = (payload, secret = SECRET) => jwt.sign(payload, secret, { expiresIn: '1h' });

describe('requireAuth', () => {
  let app;
  beforeAll(() => {
    process.env.JWT_SECRET = SECRET;
    app = buildApp();
  });

  it('пуска валиден токен и слага req.user', async () => {
    const res = await request(app)
      .get('/private')
      .set('Authorization', `Bearer ${tokenFor({ id: 7, role: 'STUDENT' })}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 7, role: 'STUDENT' });
  });

  it('връща 401 без токен', async () => {
    const res = await request(app).get('/private');
    expect(res.status).toBe(401);
  });

  it('връща 401 при токен с чужд ключ', async () => {
    const res = await request(app)
      .get('/private')
      .set('Authorization', `Bearer ${tokenFor({ id: 7, role: 'STUDENT' }, 'drug-klyuch')}`);
    expect(res.status).toBe(401);
  });
});

describe('requireRole', () => {
  let app;
  beforeAll(() => {
    process.env.JWT_SECRET = SECRET;
    app = buildApp();
  });

  it('връща 403 за ученик', async () => {
    const res = await request(app)
      .get('/teacher')
      .set('Authorization', `Bearer ${tokenFor({ id: 1, role: 'STUDENT' })}`);
    expect(res.status).toBe(403);
  });

  it('пуска учител', async () => {
    const res = await request(app)
      .get('/teacher')
      .set('Authorization', `Bearer ${tokenFor({ id: 2, role: 'TEACHER' })}`);
    expect(res.status).toBe(200);
  });
});
