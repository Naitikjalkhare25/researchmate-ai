import { searchArxiv } from '../services/arxivService.js';
import { searchOpenAlex } from '../services/openAlexService.js';
import { searchSemanticScholar } from '../services/semanticScholarService.js';
import SearchHistory from '../models/SearchHistory.js';
import ResearchPaper from '../models/ResearchPaper.js';

function deduplicatePapers(papers) {
  const seen = new Map();
  for (const paper of papers) {
    const key = paper.doi
      ? `doi:${paper.doi.toLowerCase()}`
      : `title:${paper.title.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 80)}`;
    if (!seen.has(key)) seen.set(key, paper);
    else {
      // Keep the one with more data
      const existing = seen.get(key);
      if ((paper.citationCount || 0) > (existing.citationCount || 0)) seen.set(key, paper);
    }
  }
  return Array.from(seen.values());
}

function sortPapers(papers, sortBy) {
  if (sortBy === 'date') return [...papers].sort((a, b) => (b.publicationYear || 0) - (a.publicationYear || 0));
  if (sortBy === 'citations') return [...papers].sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0));
  return papers; // relevance = natural API order
}

export const search = async (req, res) => {
  try {
    const {
      query = '',
      category = '',
      author = '',
      yearFrom,
      yearTo,
      sortBy = 'relevance',
      page = 1,
      limit = 20,
    } = req.query;

    if (!query && !category && !author)
      return res.status(400).json({ error: 'Please provide a search query, category, or author.' });

    const searchParams = {
      query: query.trim(),
      category: category.trim(),
      author: author.trim(),
      yearFrom: yearFrom ? parseInt(yearFrom) : null,
      yearTo: yearTo ? parseInt(yearTo) : null,
      maxResults: 25,
    };

    // Run all three APIs in parallel; any that fail return []
    const [arxivResults, openAlexResults, ssResults] = await Promise.allSettled([
      searchArxiv(searchParams),
      searchOpenAlex(searchParams),
      searchSemanticScholar(searchParams),
    ]);

    const allPapers = [
      ...(arxivResults.status === 'fulfilled' ? arxivResults.value : []),
      ...(openAlexResults.status === 'fulfilled' ? openAlexResults.value : []),
      ...(ssResults.status === 'fulfilled' ? ssResults.value : []),
    ];

    if (allPapers.length === 0)
      return res.json({ papers: [], total: 0, sources: [], message: 'No papers found. Try different keywords.' });

    const unique = deduplicatePapers(allPapers);
    const sorted = sortPapers(unique, sortBy);

    // Paginate
    const startIdx = (parseInt(page) - 1) * parseInt(limit);
    const paginated = sorted.slice(startIdx, startIdx + parseInt(limit));

    // Cache papers in DB (upsert — don't fail if already there)
    const upsertOps = paginated.map((p) => ({
      updateOne: {
        filter: { paperId: p.paperId },
        update: { $set: p },
        upsert: true,
      },
    }));
    ResearchPaper.bulkWrite(upsertOps).catch(() => {}); // fire and forget

    // Save search history if user is authenticated
    if (req.user) {
      SearchHistory.create({
        userId: req.user._id,
        query: query || category,
        filters: { category, yearFrom, yearTo, author, sortBy },
        resultCount: sorted.length,
        sources: [...new Set(paginated.map((p) => p.source))],
      }).catch(() => {});
    }

    const sources = {
      arxiv: arxivResults.status === 'fulfilled' ? arxivResults.value.length : 'failed',
      openalex: openAlexResults.status === 'fulfilled' ? openAlexResults.value.length : 'failed',
      semantic_scholar: ssResults.status === 'fulfilled' ? ssResults.value.length : 'failed',
    };

    res.json({
      papers: paginated,
      total: sorted.length,
      page: parseInt(page),
      totalPages: Math.ceil(sorted.length / parseInt(limit)),
      sources,
    });
  } catch (err) {
    console.error('[Search]', err);
    res.status(500).json({ error: 'Search failed. Please try again.' });
  }
};
