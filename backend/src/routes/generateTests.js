import { Router } from 'express';
import { handleGenerateTests } from '../controllers/testController.js';

const router = Router();
router.post('/', handleGenerateTests);

export default router;
