import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { start } from '../controllers/tests.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/start', start);

export default router;
