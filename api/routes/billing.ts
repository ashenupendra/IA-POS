import { Router } from 'express';
import { generateBill, processPayment } from '../controllers/billingController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/generate', authenticateToken, generateBill);
router.post('/payment', authenticateToken, processPayment);

export default router;
