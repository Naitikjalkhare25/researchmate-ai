import express from 'express';
import axios from 'axios';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const AI_BASE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * Proxy paper comparison to the Python AI service.
 * Papers passed through are real API data; comparison only aggregates metadata.
 */
router.post('/', protect, async (req, res) => {
  try {
    const { papers } = req.body;
    if (!Array.isArray(papers) || papers.length < 2)
      return res.status(400).json({ error: 'Provide at least 2 papers to compare.' });

    const response = await axios.post(`${AI_BASE}/compare`, { papers }, { timeout: 60000 });
    res.json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'AI service is not running. Start it with: uvicorn app.main:app --port 8000' });
    }
    res.status(500).json({ error: err.response?.data?.detail || 'Comparison failed.' });
  }
});

export default router;
