import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { requireTestDatabase } from './test-database.js';

requireTestDatabase();

let topic;

beforeAll(async () => {
  const { body } = await request(app).get('/api/topics').expect(200);
  topic = body.find(({ slug }) => slug === 'pravopis');
  expect(topic, 'Изпълни npm run db:seed върху тестовата база.').toBeDefined();
});

describe('GET /api/topics', () => {
  it('връща броя на въпросите за всяка тема', async () => {
    const { body } = await request(app).get('/api/topics').expect(200);
    expect(body).toContainEqual(expect.objectContaining({ slug: 'pravopis' }));
    for (const { questionCount } of body) {
      expect(Number.isInteger(questionCount)).toBe(true);
      expect(questionCount).toBeGreaterThanOrEqual(0);
    }
    expect(topic.questionCount).toBeGreaterThan(0);
  });

  it('връща тема по ID', async () => {
    const { body } = await request(app).get(`/api/topics/${topic.id}`).expect(200);
    expect(body).toEqual(topic);
  });

  it('връща 404 за несъществуваща тема', async () => {
    await request(app).get('/api/topics/2147483647').expect(404);
  });

  it('връща 400 за невалидно ID', async () => {
    await request(app).get('/api/topics/abc').expect(400);
  });
});

describe('GET /api/questions', () => {
  it('спазва ограничения брой въпроси', async () => {
    const { body } = await request(app).get('/api/questions').query({ count: 1 }).expect(200);
    expect(body).toHaveLength(1);
  });

  it('връща въпроси само от избраната тема', async () => {
    const { body } = await request(app).get('/api/questions').query({ topic: topic.id, count: 1 }).expect(200);
    expect(body).toHaveLength(1);
    expect(body[0].topicId).toBe(topic.id);
  });

  it('скрива верните отговори и обясненията', async () => {
    const { body } = await request(app).get('/api/questions').query({ count: 1 }).expect(200);
    expect(body).toHaveLength(1);
    expect(body[0].answers.length).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain('"isCorrect"');
    expect(body[0]).not.toHaveProperty('explanation');
  });

  it('връща 400 при count=0', async () => {
    await request(app).get('/api/questions').query({ count: 0 }).expect(400);
  });
});
