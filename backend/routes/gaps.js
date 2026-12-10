import express from 'express';
import axios from 'axios';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const AI_BASE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * Proxy gap analysis to the Python AI service.
 * Papers are passed through from the client (already-fetched API data);
 * the AI service only aggregates them — it never generates fake papers.
 */
router.post('/', protect, async (req, res) => {
  try {
    const { papers } = req.body;
    if (!Array.isArray(papers) || papers.length < 3)
      return res.status(400).json({ error: 'Provide at least 3 papers for gap analysis.' });

    const response = await axios.post(`${AI_BASE}/gaps`, { papers }, { timeout: 60000 });
    res.json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'AI service is not running. Start it with: uvicorn app.main:app --port 8000' });
    }
    res.status(500).json({ error: err.response?.data?.detail || 'Gap analysis failed.' });
  }
});

export default router;
