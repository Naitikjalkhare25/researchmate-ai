/**
 * arXiv API Service
 * Docs: https://info.arxiv.org/help/api/index.html
 * No API key required. Public and free.
 */
import axios from 'axios';
import xml2js from 'xml2js';
import { getSearchCache, setSearchCache } from './cacheService.js';

const BASE_URL = 'https://export.arxiv.org/api/query';
const MAX_RESULTS = parseInt(process.env.ARXIV_MAX_RESULTS) || 20;

const CATEGORY_MAP = {
  'Artificial Intelligence': 'cs.AI',
  'Machine Learning': 'cs.LG',
  'Deep Learning': 'cs.LG',
  'Cybersecurity': 'cs.CR',
  'Data Science': 'cs.DB',
  'Cloud Computing': 'cs.DC',
  'MLOps': 'cs.LG',
  'Software Engineering': 'cs.SE',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normalizeAuthor(author) {
  if (!author) return 'Unknown';
  if (typeof author === 'string') return author;
  return author.name?.[0] || 'Unknown';
}

function detectCategory(title = '', summary = '') {
  const text = (title + ' ' + summary).toLowerCase();
  if (text.includes('security') || text.includes('attack') || text.includes('malware')) return 'Cybersecurity';
  if (text.includes('mlops') || text.includes('pipeline') || text.includes('deployment')) return 'MLOps';
  if (text.includes('deep learning') || text.includes('neural network') || text.includes('cnn') || text.includes('lstm')) return 'Deep Learning';
  if (text.includes('machine learning') || text.includes('classification') || text.includes('regression')) return 'Machine Learning';
  if (text.includes('artificial intelligence') || text.includes('reinforcement') || text.includes('planning')) return 'Artificial Intelligence';
  if (text.includes('cloud') || text.includes('distributed') || text.includes('kubernetes')) return 'Cloud Computing';
  if (text.includes('data science') || text.includes('analytics') || text.includes('visualization')) return 'Data Science';
  return 'Other';
}

function parseArxivEntries(entries) {
  if (!entries) return [];
  const list = Array.isArray(entries) ? entries : [entries];
  return list.map((entry) => {
    const id = entry.id?.[0] || '';
    const arxivId = id.split('/abs/')[1] || id;
    const authors = Array.isArray(entry.author)
      ? entry.author.map(normalizeAuthor)
      : [normalizeAuthor(entry.author)];
    const published = entry.published?.[0] || '';
    const year = published ? new Date(published).getFullYear() : null;
    const title = entry.title?.[0]?.replace(/\s+/g, ' ').trim() || 'Untitled';
    const abstract = entry.summary?.[0]?.replace(/\s+/g, ' ').trim() || '';
    const pdfLink = Array.isArray(entry.link)
      ? entry.link.find((l) => l.$?.title === 'pdf')?.$.href || null
      : null;

    return {
      paperId: `arxiv-${arxivId}`,
      sourceId: arxivId,
      title,
      abstract,
      authors,
      publicationYear: year,
      doi: null,
      externalUrl: `https://arxiv.org/abs/${arxivId}`,
      pdfUrl: pdfLink,
      citationCount: 0,
      source: 'arxiv',
      category: detectCategory(title, abstract),
      keywords: [],
    };
  });
}

export async function searchArxiv({ query, category, author, yearFrom, yearTo, maxResults = MAX_RESULTS }, retries = 2) {
  const cacheKey = `arxiv:${JSON.stringify({ query, category, author, yearFrom, yearTo })}`;
  const cached = getSearchCache(cacheKey);
  if (cached) return cached;

  const parts = [];
  if (query) parts.push(`all:${encodeURIComponent(query)}`);
  if (author) parts.push(`au:${encodeURIComponent(author)}`);
  if (category && CATEGORY_MAP[category]) parts.push(`cat:${CATEGORY_MAP[category]}`);

  const searchQuery = parts.length > 0 ? parts.join('+AND+') : 'all:machine+learning';

  const params = new URLSearchParams({
    search_query: searchQuery,
    start: 0,
    max_results: maxResults,
    sortBy: 'relevance',
    sortOrder: 'descending',
  });

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await axios.get(`${BASE_URL}?${params}`, {
        timeout: 15000,
        headers: { 'User-Agent': 'ResearchMate-AI/1.0 (Academic Research Tool)' },
      });

      const parsed = await xml2js.parseStringPromise(response.data);
      const entries = parsed?.feed?.entry;
      let papers = parseArxivEntries(entries);

      if (yearFrom) papers = papers.filter((p) => p.publicationYear >= yearFrom);
      if (yearTo) papers = papers.filter((p) => p.publicationYear <= yearTo);

      setSearchCache(cacheKey, papers);
      return papers;
    } catch (err) {
      if (attempt < retries) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      console.error('[arXiv] Search failed:', err.message);
      return [];
    }
  }
  return [];
}
