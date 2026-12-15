import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('API', () => {
  it('GET /api/health връща ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('непознат маршрут връща 404 JSON', async () => {
    const res = await request(app).get('/api/nqma-takav');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Маршрутът не съществува' });
  });
});
