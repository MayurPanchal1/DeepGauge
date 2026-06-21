import { Router } from 'express';
import { handleGenerateCode } from '../controllers/sessionController.js';

const router = Router();
router.post('/', handleGenerateCode);

export default router;
