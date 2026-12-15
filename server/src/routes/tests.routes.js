import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

import { start } from '../controllers/tests.controller.js';

import { start, submit, show } from '../controllers/tests.controller.js';


const router = Router();

router.use(requireAuth);

router.post('/start', start);

router.post('/:id/submit', submit);
router.get('/:id', show);


export default router;
