import { Router } from 'express';
import { getAllTables, updateTableStatus } from '../controllers/tableController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, getAllTables);
router.put('/:id/status', authenticateToken, updateTableStatus);

export default router;
