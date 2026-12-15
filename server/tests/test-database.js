export function requireTestDatabase() {
  const database = process.env.DATABASE_URL;
  const name = database && new URL(database).pathname.slice(1);
  if (!name?.endsWith('_test')) {
    throw new Error('API тестовете изискват DATABASE_URL към отделна база с име, завършващо на _test.');
  }
}
