import { config } from 'dotenv';

// В CI променливите идват от workflow-а, а локално могат да се зададат в .env.test.
config({ path: '.env.test', override: true, quiet: true });
