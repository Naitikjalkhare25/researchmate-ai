import express from 'express';
import ResearchPaper from '../models/ResearchPaper.js';

const router = express.Router();

router.get('/:paperId', async (req, res) => {
  try {
    const paper = await ResearchPaper.findOne({ paperId: req.params.paperId }).lean();
    if (!paper) return res.status(404).json({ error: 'Paper not found.' });
    res.json({ paper });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
