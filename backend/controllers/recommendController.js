import { getRecommendations } from '../services/aiService.js';
import ResearchPaper from '../models/ResearchPaper.js';
import { searchArxiv } from '../services/arxivService.js';
import { searchOpenAlex } from '../services/openAlexService.js';

export const recommend = async (req, res) => {
  try {
    const { objective, paperIds, useStored = true } = req.body;
    if (!objective || objective.trim().length < 5)
      return res.status(400).json({ error: 'Please provide a research objective (at least 5 characters).' });

    let papers = [];

    if (paperIds && paperIds.length > 0) {
      // Use specific papers
      papers = await ResearchPaper.find({ paperId: { $in: paperIds } }).lean();
    } else if (useStored) {
      // Use papers already in DB
      papers = await ResearchPaper.find({}).sort({ citationCount: -1 }).limit(100).lean();
    }

    // If we don't have enough papers, fetch fresh ones
    if (papers.length < 10) {
      const [arxiv, openalex] = await Promise.allSettled([
        searchArxiv({ query: objective, maxResults: 25 }),
        searchOpenAlex({ query: objective, maxResults: 25 }),
      ]);
      const fresh = [
        ...(arxiv.status === 'fulfilled' ? arxiv.value : []),
        ...(openalex.status === 'fulfilled' ? openalex.value : []),
      ];
      papers = [...papers, ...fresh];
    }

    if (papers.length === 0)
      return res.json({ recommendations: [], message: 'No papers available for recommendations.' });

    const result = await getRecommendations(objective, papers);
    res.json(result);
  } catch (err) {
    console.error('[Recommend]', err.message);
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'AI service is not running.' });
    }
    res.status(500).json({ error: err.response?.data?.detail || 'Recommendation failed.' });
  }
};
