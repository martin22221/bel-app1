import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/lib/prisma.js';
import { requireTestDatabase } from './test-database.js';

requireTestDatabase();

const id = randomUUID();
const emails = [`student@${id}.example.test`, `other@${id}.example.test`];
let token;
let otherToken;
let topic;

beforeAll(async () => {
  const sessions = await Promise.all(emails.map(async (email) => {
    const { body } = await request(app).post('/api/auth/register')
      .send({ name: 'Тестов ученик', email, password: 'test-password' })
      .expect(201);
    return `Bearer ${body.token}`;
  }));
  [token, otherToken] = sessions;

  topic = await prisma.topic.create({
    data: {
      slug: `test-${id}`,
      name: 'Тестова тема',
      category: 'LANGUAGE',
      questions: {
        create: ['Първи въпрос', 'Втори въпрос'].map((text) => ({
          text,
          explanation: 'Обяснение на верния отговор',
          answers: {
            create: [{ text: 'Верен', isCorrect: true }, { text: 'Грешен', isCorrect: false }],
          },
        })),
      },
    },
    include: { questions: { include: { answers: true } } },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  if (topic) await prisma.topic.delete({ where: { id: topic.id } });
  await prisma.$disconnect();
});

function start(body) {
  return request(app).post('/api/tests/start').set('Authorization', token).send(body);
}

async function startTopicTest() {
  const { body } = await start({ mode: 'topic', topicId: topic.id, count: 2 }).expect(201);
  return body;
}

function submit(attemptId, answers, authorization = token) {
  return request(app).post(`/api/tests/${attemptId}/submit`).set('Authorization', authorization).send({ answers });
}

function selectedAnswer(question, isCorrect) {
  return { questionId: question.id, answerId: question.answers.find((a) => a.isCorrect === isCorrect).id };
}

describe('POST /api/tests/start', () => {
  it('стартира тест по тема с искания брой въпроси', async () => {
    const body = await startTopicTest();
    expect(body).toMatchObject({ mode: 'TOPIC', topic: { id: topic.id }, expiresAt: null, total: 2 });
    expect(body.questions).toHaveLength(2);
    expect(body.questions.every(({ topicId }) => topicId === topic.id)).toBe(true);
  });

  it('задава краен срок на пробната матура', async () => {
    const now = Date.now();
    const { body } = await start({ mode: 'exam', count: 2, durationMinutes: 2 }).expect(201);
    expect(body).toMatchObject({ mode: 'EXAM', topic: null, total: 2 });
    const expiresAt = Date.parse(body.expiresAt);
    expect(expiresAt).toBeGreaterThanOrEqual(now + 120_000);
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 120_000);
  });

  it('връща 401 без токен', async () => {
    await request(app).post('/api/tests/start').send({ mode: 'exam' }).expect(401);
  });

  it('връща 400 при непознат режим', async () => {
    await start({ mode: 'unknown' }).expect(400);
  });

  it('връща 404 за несъществуваща тема', async () => {
    await start({ mode: 'topic', topicId: 2147483647 }).expect(404);
  });

  it('скрива верните отговори при стартиране', async () => {
    const { questions } = await startTopicTest();
    expect(questions).toHaveLength(2);
    expect(questions[0].answers).toHaveLength(2);
    expect(JSON.stringify(questions)).not.toContain('"isCorrect"');
  });
});

describe('Предаване и резултат от тест', () => {
  it('оценява правилно верен и грешен отговор', async () => {
    const { attemptId } = await startTopicTest();
    const [first, second] = topic.questions;
    const answers = [selectedAnswer(first, true), selectedAnswer(second, false)];
    const { body } = await submit(attemptId, answers).expect(200);
    expect(body).toMatchObject({ score: 1, total: 2, percent: 50 });
    expect(body.byTopic).toEqual([{ topicId: topic.id, name: topic.name, correct: 1, total: 2, percent: 50 }]);
    expect(body.questions).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: first.id, isCorrect: true, selectedAnswerId: answers[0].answerId }),
      expect.objectContaining({ id: second.id, isCorrect: false, selectedAnswerId: answers[1].answerId }),
    ]));
  });

  it('брои пропуснат въпрос за грешен', async () => {
    const { attemptId } = await startTopicTest();
    const [first, second] = topic.questions;
    const { body } = await submit(attemptId, [selectedAnswer(first, true)]).expect(200);
    expect(body).toMatchObject({ score: 1, total: 2, percent: 50 });
    expect(body.questions.find(({ id: questionId }) => questionId === second.id))
      .toMatchObject({ selectedAnswerId: null, isCorrect: false });
  });

  it('връща 409 при повторно предаване', async () => {
    const { attemptId } = await startTopicTest();
    await submit(attemptId, []).expect(200);
    await submit(attemptId, []).expect(409);
  });

  it('връща 403 при предаване на чужд тест', async () => {
    const { attemptId } = await startTopicTest();
    await submit(attemptId, [], otherToken).expect(403);
  });

  it('връща 400 при отговор за въпрос извън конкретния опит', async () => {
    const { body } = await start({ mode: 'topic', topicId: topic.id, count: 1 }).expect(201);
    const excluded = topic.questions.find((question) => question.id !== body.questions[0].id);
    await submit(body.attemptId, [selectedAnswer(excluded, true)]).expect(400);
  });

  it('връща IN_PROGRESS и скрива верните отговори преди предаване', async () => {
    const { attemptId } = await startTopicTest();
    const { body } = await request(app).get(`/api/tests/${attemptId}`).set('Authorization', token).expect(200);
    expect(body).toMatchObject({ attemptId, status: 'IN_PROGRESS', total: 2 });
    expect(JSON.stringify(body.questions)).not.toContain('"isCorrect"');
  });

  it('връща SUBMITTED с оценката, верните отговори и обясненията', async () => {
    const { attemptId } = await startTopicTest();
    const answer = selectedAnswer(topic.questions[0], true);
    const submitted = await submit(attemptId, [answer]).expect(200);
    const { body } = await request(app).get(`/api/tests/${attemptId}`).set('Authorization', token).expect(200);
    expect(body).toMatchObject({ attemptId, status: 'SUBMITTED', score: 1 });
    expect(body.questions.find(({ id: questionId }) => questionId === answer.questionId)).toMatchObject({
      explanation: 'Обяснение на верния отговор',
      answers: expect.arrayContaining([expect.objectContaining({ id: answer.answerId, isCorrect: true })]),
    });
    expect(body).toEqual(submitted.body);
  });
});
