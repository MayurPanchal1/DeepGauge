import { Router } from 'express';
import { handleRunTests } from '../controllers/runController.js';

const router = Router();
router.post('/', handleRunTests);

export default router;
