import { Router } from 'express';
import { createOrder, getActiveOrders, updateOrderStatus } from '../controllers/orderController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/', authenticateToken, createOrder);
router.get('/active', authenticateToken, getActiveOrders);
router.put('/:id/status', authenticateToken, updateOrderStatus);

export default router;
