import { Router } from 'express';
import { getAllItems, createItem, updateItem, deleteItem } from '../controllers/menuController';
import { authenticateToken, authorizeRole } from '../middleware/auth';

const router = Router();

router.get('/items', authenticateToken, getAllItems);
router.post('/items', authenticateToken, authorizeRole(['admin']), createItem);
router.put('/items/:id', authenticateToken, authorizeRole(['admin']), updateItem);
router.delete('/items/:id', authenticateToken, authorizeRole(['admin']), deleteItem);

export default router;
