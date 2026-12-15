import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import prisma from '../src/lib/prisma.js';

async function seed() {
  const [topics, questions] = await Promise.all(
    ['topics', 'questions'].map(async (name) => {
      const file = new URL(`../../data/${name}.json`, import.meta.url);
      return JSON.parse(await readFile(file, 'utf8'));
    }),
  );

  const slugs = new Set(topics.map(({ slug }) => slug));
  for (const [index, question] of questions.entries()) {
    const location = `data/questions.json, въпрос ${index + 1}`;
    if (!slugs.has(question.topic)) {
      throw new Error(`${location}: непозната тема „${question.topic}“`);
    }
    const { answers, correct } = question;
    if (!Array.isArray(answers) || !Number.isInteger(correct) || correct < 0 || correct >= answers.length) {
      throw new Error(`${location}: невалиден индекс correct (${correct})`);
    }
  }

  return prisma.$transaction(async (tx) => {
    // Сериализира паралелните seed операции до края на транзакцията.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(1064285201)`;

    const topicsBySlug = new Map();
    const textsByTopicId = new Map();
    for (const { slug, ...fields } of topics) {
      const topic = await tx.topic.upsert({
        where: { slug },
        create: { slug, ...fields },
        update: fields,
        select: { id: true, questions: { select: { text: true } } },
      });
      topicsBySlug.set(slug, topic.id);
      textsByTopicId.set(topic.id, new Set(topic.questions.map(({ text }) => text)));
    }

    let added = 0;
    for (const { topic, text, explanation, difficulty, answers, correct } of questions) {
      const topicId = topicsBySlug.get(topic);
      const existingTexts = textsByTopicId.get(topicId);
      if (existingTexts.has(text)) continue;

      await tx.question.create({
        data: {
          topicId,
          text,
          explanation,
          difficulty,
          answers: {
            create: answers.map((answer, index) => ({ text: answer, isCorrect: index === correct })),
          },
        },
      });
      existingTexts.add(text);
      added += 1;
    }
    return added;
  });
}

try {
  const added = await seed();
  console.log(`Добавени въпроси: ${added}`);
} catch (error) {
  console.error(`Грешка при зареждане на учебните данни: ${error.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
