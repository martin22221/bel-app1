import prisma from '../lib/prisma.js';

import { badRequest, notFound } from '../utils/httpError.js';
import { pickRandomQuestions, toPublicQuestion, MAX_QUESTIONS } from './questions.service.js';

import { badRequest, notFound, forbidden, conflict } from '../utils/httpError.js';
import { pickRandomQuestions, toPublicQuestion, MAX_QUESTIONS } from './questions.service.js';
import { gradeAnswers, summarizeByTopic, percent } from './scoring.js';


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


// Какво да се зареди с опита: темата и въпросите с всички отговори
const attemptInclude = {
  topic: { select: { id: true, name: true } },
  answers: {
    orderBy: { position: 'asc' },
    include: {
      question: {
        include: {
          topic: { select: { id: true, name: true } },
          answers: { orderBy: { id: 'asc' } },
        },
      },
    },
  },
};

// Зарежда опит и проверява, че е на текущия потребител
export async function loadAttempt(attemptId, userId) {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: attemptInclude,
  });
  if (!attempt) throw notFound('Тестът не е намерен');
  if (attempt.userId !== userId) throw forbidden('Нямате достъп до този тест');
  return attempt;
}

// Проверява изпратените отговори и ги превръща в Map<questionId, answerId | null>
function parseSubmittedAnswers(answers, attempt) {
  if (!Array.isArray(answers)) {
    throw badRequest('Полето answers трябва да е масив от { questionId, answerId }');
  }

  const questionsById = new Map(attempt.answers.map((a) => [a.questionId, a.question]));
  const selected = new Map();

  for (const item of answers) {
    const questionId = item?.questionId;
    const answerId = item?.answerId ?? null;
    const question = questionsById.get(questionId);

    if (!question) throw badRequest(`Въпрос ${questionId} не е част от този тест`);
    if (selected.has(questionId)) throw badRequest(`Въпрос ${questionId} е изпратен два пъти`);
    if (answerId !== null && !question.answers.some((a) => a.id === answerId)) {
      throw badRequest(`Отговор ${answerId} не принадлежи на въпрос ${questionId}`);
    }
    selected.set(questionId, answerId);
  }
  return selected;
}

// Резултатът на предаден тест: общо, по теми и всеки въпрос с обяснението
export function buildResult(attempt) {
  const questions = attempt.answers.map((a) => ({
    id: a.question.id,
    position: a.position,
    text: a.question.text,
    topic: a.question.topic,
    explanation: a.question.explanation,
    answers: a.question.answers.map((ans) => ({
      id: ans.id,
      text: ans.text,
      isCorrect: ans.isCorrect,
    })),
    selectedAnswerId: a.answerId,
    isCorrect: a.isCorrect === true,
  }));

  return {
    attemptId: attempt.id,
    mode: attempt.mode,
    topic: attempt.topic,
    status: 'SUBMITTED',
    total: attempt.total,
    score: attempt.score,
    percent: percent(attempt.score, attempt.total),
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    byTopic: summarizeByTopic(questions),
    questions,
  };
}

// Предава теста: проверява отговорите, записва ги и връща резултата
export async function submitTest({ attemptId, userId, answers }) {
  const attempt = await loadAttempt(attemptId, userId);
  if (attempt.submittedAt) throw conflict('Тестът вече е предаден');

  const selected = parseSubmittedAnswers(answers, attempt);
  const graded = gradeAnswers(
    attempt.answers.map((a) => a.question),
    selected,
  );

  // Всичко се записва наведнъж: или всичко, или нищо
  await prisma.$transaction([
    ...graded.items.map((item) =>
      prisma.attemptAnswer.update({
        where: { attemptId_questionId: { attemptId, questionId: item.questionId } },
        data: { answerId: item.answerId, isCorrect: item.isCorrect },
      }),
    ),
    prisma.testAttempt.update({
      where: { id: attemptId },
      data: { submittedAt: new Date(), score: graded.score },
    }),
  ]);

  return buildResult(await loadAttempt(attemptId, userId));
}

// Тестът по id: резултатът, ако е предаден, или въпросите без верните отговори,
// ако още тече (напр. ученикът е презаредил страницата).
export async function getTest({ attemptId, userId }) {
  const attempt = await loadAttempt(attemptId, userId);

  if (attempt.submittedAt) return buildResult(attempt);

  return {
    attemptId: attempt.id,
    mode: attempt.mode,
    topic: attempt.topic,
    status: 'IN_PROGRESS',
    total: attempt.total,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    questions: attempt.answers.map((a) => toPublicQuestion(a.question)),
  };
}
