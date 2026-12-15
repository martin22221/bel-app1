import prisma from '../lib/prisma.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { pickRandomQuestions, toPublicQuestion, MAX_QUESTIONS } from './questions.service.js';

const DEFAULTS = {
  TOPIC: { count: 10 },
  EXAM: { count: 20, durationMinutes: 60 },
};
const MAX_DURATION_MINUTES = 240;

// Започва нов тест: избира въпросите и записва опита в базата.
// mode: 'topic' (по една тема) или 'exam' (пробна матура от всички теми, с краен срок)
export async function startTest({ userId, mode, topicId, count, durationMinutes }) {
  const testMode = typeof mode === 'string' ? mode.toUpperCase() : '';
  if (!DEFAULTS[testMode]) {
    throw badRequest('Полето mode трябва да е "topic" или "exam"');
  }

  const questionCount = count ?? DEFAULTS[testMode].count;
  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > MAX_QUESTIONS) {
    throw badRequest(`Броят въпроси трябва да е между 1 и ${MAX_QUESTIONS}`);
  }

  let topic = null;
  if (testMode === 'TOPIC') {
    if (!Number.isInteger(topicId)) throw badRequest('За тест по тема е нужно topicId');
    topic = await prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) throw notFound('Темата не е намерена');
  }

  let expiresAt = null;
  if (testMode === 'EXAM') {
    const minutes = durationMinutes ?? DEFAULTS.EXAM.durationMinutes;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_DURATION_MINUTES) {
      throw badRequest(`Времето трябва да е между 1 и ${MAX_DURATION_MINUTES} минути`);
    }
    expiresAt = new Date(Date.now() + minutes * 60 * 1000);
  }

  const questions = await pickRandomQuestions({ topicId: topic?.id, count: questionCount });
  if (questions.length === 0) {
    throw notFound('Няма въпроси за този тест');
  }

  // Опитът и по един ред за всеки въпрос (още без отговор)
  const attempt = await prisma.testAttempt.create({
    data: {
      userId,
      mode: testMode,
      topicId: topic?.id ?? null,
      expiresAt,
      total: questions.length,
      answers: {
        create: questions.map((q, index) => ({ questionId: q.id, position: index + 1 })),
      },
    },
  });

  return {
    attemptId: attempt.id,
    mode: attempt.mode,
    topic: topic ? { id: topic.id, name: topic.name } : null,
    total: attempt.total,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    questions: questions.map(toPublicQuestion),
  };
}
