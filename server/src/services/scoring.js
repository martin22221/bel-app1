// Чисти функции за оценяване на тест. Нямат връзка с базата, затова лесно се тестват.

// Процент, закръглен до цяло число. При 0 въпроса връща 0.
export function percent(correct, total) {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

// questions: [{ id, answers: [{ id, isCorrect }] }]
// selected:  Map<questionId, answerId | null>
// Пропуснатите въпроси (без отговор) се броят за грешни.
export function gradeAnswers(questions, selected) {
  const items = questions.map((question) => {
    const correct = question.answers.find((a) => a.isCorrect);
    const answerId = selected.get(question.id) ?? null;
    return {
      questionId: question.id,
      answerId,
      correctAnswerId: correct ? correct.id : null,
      isCorrect: answerId !== null && correct !== undefined && answerId === correct.id,
    };
  });

  const score = items.filter((item) => item.isCorrect).length;
  return { items, score, total: items.length, percent: percent(score, items.length) };
}

// items: [{ isCorrect, topic: { id, name } }]
// Резултат по теми, подреден от най-слабата към най-силната.
export function summarizeByTopic(items) {
  const byTopic = new Map();
  for (const item of items) {
    const entry = byTopic.get(item.topic.id) ?? {
      topicId: item.topic.id,
      name: item.topic.name,
      correct: 0,
      total: 0,
    };
    entry.total += 1;
    if (item.isCorrect) entry.correct += 1;
    byTopic.set(item.topic.id, entry);
  }
  return [...byTopic.values()]
    .map((t) => ({ ...t, percent: percent(t.correct, t.total) }))
    .sort((a, b) => a.percent - b.percent || a.topicId - b.topicId);
}
