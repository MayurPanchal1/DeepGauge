import { Router } from 'express';
import { handleMutate } from '../controllers/runController.js';

const router = Router();
router.post('/', handleMutate);

export default router;
