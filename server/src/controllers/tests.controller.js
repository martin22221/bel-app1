import { startTest, submitTest } from '../services/tests.service.js';
import { toId } from '../utils/httpError.js';

// POST /api/tests/start
// body: { mode: "topic" | "exam", topicId?, count?, durationMinutes? }
export async function start(req, res) {
  const { mode, topicId, count, durationMinutes } = req.body ?? {};
  const result = await startTest({ userId: req.user.id, mode, topicId, count, durationMinutes });
  res.status(201).json(result);
}

// POST /api/tests/:id/submit
// body: { answers: [{ questionId, answerId }] }
// Въпросите без отговор се броят за грешни.
export async function submit(req, res) {
  const attemptId = toId(req.params.id);
  const result = await submitTest({ attemptId, userId: req.user.id, answers: req.body?.answers });
  res.json(result);
}
