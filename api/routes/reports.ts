import { Router } from 'express';
import { getSalesSummary } from '../controllers/reportsController';
import { authenticateToken, authorizeRole } from '../middleware/auth';

const router = Router();

router.get('/summary', authenticateToken, authorizeRole(['admin']), getSalesSummary);

export default router;
