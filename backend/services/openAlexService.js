/**
 * OpenAlex API Service
 * Docs: https://docs.openalex.org/
 * No key required. Email in User-Agent enables polite pool (higher rate limits).
 */
import axios from 'axios';
import { getSearchCache, setSearchCache } from './cacheService.js';

const BASE_URL = 'https://api.openalex.org';
const EMAIL = process.env.OPENALEX_EMAIL || 'researchmate@example.com';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getHeaders() {
  return {
    'User-Agent': `ResearchMate-AI/1.0 (mailto:${EMAIL})`,
    'Accept': 'application/json',
  };
}

function extractYear(dateStr) {
  if (!dateStr) return null;
  const match = String(dateStr).match(/\d{4}/);
  return match ? parseInt(match[0]) : null;
}

function detectCategory(title = '', abstract = '') {
  const text = (title + ' ' + abstract).toLowerCase();
  if (text.includes('security') || text.includes('attack') || text.includes('malware') || text.includes('cryptograph')) return 'Cybersecurity';
  if (text.includes('mlops') || text.includes('model deployment') || text.includes('model serving')) return 'MLOps';
  if (text.includes('deep learning') || text.includes('neural network') || text.includes('convolutional') || text.includes('transformer')) return 'Deep Learning';
  if (text.includes('machine learning') || text.includes('classification') || text.includes('regression') || text.includes('random forest')) return 'Machine Learning';
  if (text.includes('artificial intelligence') || text.includes('reinforcement learning') || text.includes('knowledge graph')) return 'Artificial Intelligence';
  if (text.includes('cloud') || text.includes('kubernetes') || text.includes('microservice') || text.includes('serverless')) return 'Cloud Computing';
  if (text.includes('data science') || text.includes('analytics') || text.includes('data mining') || text.includes('visualization')) return 'Data Science';
  return 'Other';
}

function normalizeWork(work) {
  const title = work.title || work.display_name || 'Untitled';
  const abstract = work.abstract || reconstructAbstract(work.abstract_inverted_index);
  const authors = (work.authorships || []).map((a) => a.author?.display_name || 'Unknown').slice(0, 10);
  const year = work.publication_year || extractYear(work.publication_date);
  const doi = work.doi?.replace('https://doi.org/', '') || null;
  const externalUrl = work.primary_location?.landing_page_url || work.doi || null;
  const pdfUrl = work.primary_location?.pdf_url || work.open_access?.oa_url || null;
  const citationCount = work.cited_by_count || 0;
  const sourceId = work.id?.split('/').pop() || work.id;

  return {
    paperId: `openalex-${sourceId}`,
    sourceId,
    title,
    abstract,
    authors,
    publicationYear: year,
    doi,
    externalUrl,
    pdfUrl,
    citationCount,
    source: 'openalex',
    category: detectCategory(title, abstract),
    keywords: (work.keywords || []).map((k) => k.display_name || k).slice(0, 10),
  };
}

function reconstructAbstract(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  try {
    const wordPositions = [];
    for (const [word, positions] of Object.entries(invertedIndex)) {
      for (const pos of positions) {
        wordPositions.push({ word, pos });
      }
    }
    wordPositions.sort((a, b) => a.pos - b.pos);
    return wordPositions.map((wp) => wp.word).join(' ');
  } catch {
    return '';
  }
}

export async function searchOpenAlex({ query, category, author, yearFrom, yearTo, maxResults = 20 }, retries = 2) {
  const cacheKey = `openalex:${JSON.stringify({ query, category, author, yearFrom, yearTo })}`;
  const cached = getSearchCache(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams();
  params.set('per_page', Math.min(maxResults, 50));
  params.set('select', 'id,title,display_name,abstract_inverted_index,authorships,publication_year,publication_date,doi,primary_location,open_access,cited_by_count,keywords,concepts');

  const filters = [];
  if (yearFrom) filters.push(`publication_year:>${yearFrom - 1}`);
  if (yearTo) filters.push(`publication_year:<${yearTo + 1}`);
  if (filters.length > 0) params.set('filter', filters.join(','));

  let endpoint = `${BASE_URL}/works`;
  if (author) {
    params.set('search', author);
  } else if (query) {
    params.set('search', query);
  } else {
    params.set('search', 'machine learning');
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await axios.get(`${endpoint}?${params}`, {
        headers: getHeaders(),
        timeout: 15000,
      });

      const works = response.data?.results || [];
      const papers = works.map(normalizeWork).filter((p) => p.title !== 'Untitled');
      setSearchCache(cacheKey, papers);
      return papers;
    } catch (err) {
      if (err.response?.status === 429) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (attempt < retries) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      console.error('[OpenAlex] Search failed:', err.message);
      return [];
    }
  }
  return [];
}
