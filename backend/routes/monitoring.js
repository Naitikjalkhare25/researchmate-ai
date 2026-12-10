import express from 'express';
import { getMonitoring } from '../controllers/monitoringController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.get('/', protect, getMonitoring);
export default router;
