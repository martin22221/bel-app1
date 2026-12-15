import { Router } from 'express';
import authRoutes from './auth.routes.js';
import topicsRoutes from './topics.routes.js';

// Всички маршрути на API-то. Новите се добавят тук.
const router = Router();

router.use('/auth', authRoutes);
router.use('/topics', topicsRoutes);

export default router;
