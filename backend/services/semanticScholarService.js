/**
 * Semantic Scholar API Service
 * Docs: https://api.semanticscholar.org/api-docs/
 * Free API key optional. Without key: 1 req/sec. With key: 10 req/sec.
 */
import axios from 'axios';
import { getSearchCache, setSearchCache } from './cacheService.js';

const BASE_URL = 'https://api.semanticscholar.org/graph/v1';
const API_KEY = process.env.SEMANTIC_SCHOLAR_API_KEY || '';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Throttle: 1.1s between requests (without key). Module-level for the process lifetime.
let _lastRequestTime = 0;

async function throttle() {
  const minInterval = API_KEY ? 100 : 1200;
  const wait = minInterval - (Date.now() - _lastRequestTime);
  if (wait > 0) await sleep(wait);
  _lastRequestTime = Date.now();
}

function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (API_KEY) headers['x-api-key'] = API_KEY;
  return headers;
}

function detectCategory(title = '', abstract = '') {
  const text = (title + ' ' + abstract).toLowerCase();
  if (text.includes('security') || text.includes('attack') || text.includes('malware')) return 'Cybersecurity';
  if (text.includes('mlops') || text.includes('model serving') || text.includes('model deployment')) return 'MLOps';
  if (text.includes('deep learning') || text.includes('neural') || text.includes('transformer') || text.includes('bert') || text.includes('gpt')) return 'Deep Learning';
  if (text.includes('machine learning') || text.includes('classification') || text.includes('svm') || text.includes('random forest')) return 'Machine Learning';
  if (text.includes('artificial intelligence') || text.includes('reinforcement')) return 'Artificial Intelligence';
  if (text.includes('cloud') || text.includes('kubernetes') || text.includes('distributed')) return 'Cloud Computing';
  if (text.includes('data science') || text.includes('analytics')) return 'Data Science';
  return 'Other';
}

function normalizePaper(paper) {
  const title = paper.title || 'Untitled';
  const abstract = paper.abstract || '';
  const authors = (paper.authors || []).map((a) => a.name || 'Unknown').slice(0, 10);
  const year = paper.year || null;
  const doi = paper.externalIds?.DOI || null;
  const arxivId = paper.externalIds?.ArXiv;
  const externalUrl = paper.url || (arxivId ? `https://arxiv.org/abs/${arxivId}` : null);
  const pdfUrl = paper.openAccessPdf?.url || null;
  const citationCount = paper.citationCount || 0;
  const sourceId = paper.paperId || '';

  return {
    paperId: `ss-${sourceId}`,
    sourceId,
    title,
    abstract,
    authors,
    publicationYear: year,
    doi,
    externalUrl,
    pdfUrl,
    citationCount,
    source: 'semantic_scholar',
    category: detectCategory(title, abstract),
    keywords: [],
  };
}

const FIELDS = 'paperId,title,abstract,authors,year,externalIds,url,openAccessPdf,citationCount';

export async function searchSemanticScholar({ query, category, author, yearFrom, yearTo, maxResults = 20 }, retries = 1) {
  const searchTerm = author ? `${query || ''} ${author}`.trim() : (query || 'machine learning');
  const cacheKey = `ss:${JSON.stringify({ searchTerm, yearFrom, yearTo })}`;
  const cached = getSearchCache(cacheKey);
  if (cached) return cached;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      await throttle();
      const params = new URLSearchParams({
        query: searchTerm,
        limit: Math.min(maxResults, 100),
        fields: FIELDS,
      });
      if (yearFrom) params.set('year', `${yearFrom}-${yearTo || new Date().getFullYear()}`);

      const response = await axios.get(`${BASE_URL}/paper/search?${params}`, {
        headers: getHeaders(),
        timeout: 15000,
      });

      const data = response.data?.data || [];
      const papers = data
        .map(normalizePaper)
        .filter((p) => p.title !== 'Untitled' && p.sourceId);

      setSearchCache(cacheKey, papers);
      return papers;
    } catch (err) {
      if (err.response?.status === 429) {
        console.warn('[SemanticScholar] Rate limited, waiting...');
        await sleep(5000 * (attempt + 1));
        continue;
      }
      if (err.response?.status === 403) {
        console.error('[SemanticScholar] API key invalid or quota exceeded');
        return [];
      }
      if (attempt < retries) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      console.error('[SemanticScholar] Search failed:', err.message);
      return [];
    }
  }
  return [];
}
