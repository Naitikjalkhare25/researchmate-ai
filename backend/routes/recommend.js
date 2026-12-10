import express from 'express';
import { recommend } from '../controllers/recommendController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.post('/', protect, recommend);
export default router;
