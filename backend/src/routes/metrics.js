import { Router } from 'express';
import { handleGetMetrics } from '../controllers/runController.js';

const router = Router();
router.get('/:sessionId', handleGetMetrics);

export default router;
