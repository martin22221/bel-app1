import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { start, submit } from '../controllers/tests.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/start', start);
router.post('/:id/submit', submit);

export default router;
