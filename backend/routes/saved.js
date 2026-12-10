import express from 'express';
import { getSaved, savePaper, removeSaved, checkSaved } from '../controllers/savedController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);
router.get('/', getSaved);
router.post('/', savePaper);
router.delete('/:paperId', removeSaved);
router.get('/check/:paperId', checkSaved);
export default router;
