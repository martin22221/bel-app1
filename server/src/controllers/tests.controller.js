import { startTest } from '../services/tests.service.js';

// POST /api/tests/start
// body: { mode: "topic" | "exam", topicId?, count?, durationMinutes? }
export async function start(req, res) {
  const { mode, topicId, count, durationMinutes } = req.body ?? {};
  const result = await startTest({ userId: req.user.id, mode, topicId, count, durationMinutes });
  res.status(201).json(result);
}
