import express from 'express';
import { analyzeUpload } from '../controllers/analyzeController.js';
import { protect } from '../middleware/auth.js';
import { uploadPDF } from '../middleware/upload.js';

const router = express.Router();
router.post('/upload', protect, uploadPDF.single('pdf'), analyzeUpload);
export default router;
