import express from 'express';
import { getReports, getReport, deleteReport } from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);
router.get('/', getReports);
router.get('/:id', getReport);
router.delete('/:id', deleteReport);
export default router;
