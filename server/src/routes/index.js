import { Router } from 'express';
import authRoutes from './auth.routes.js';
import topicsRoutes from './topics.routes.js';
import questionsRoutes from './questions.routes.js';

import testsRoutes from './tests.routes.js';


import testsRoutes from './tests.routes.js';


import testsRoutes from './tests.routes.js';




// Всички маршрути на API-то. Новите се добавят тук.
const router = Router();

router.use('/auth', authRoutes);
router.use('/topics', topicsRoutes);

router.use('/questions', questionsRoutes);
router.use('/tests', testsRoutes);


router.use('/questions', questionsRoutes);
router.use('/tests', testsRoutes);


router.use('/questions', questionsRoutes);



export default router;
