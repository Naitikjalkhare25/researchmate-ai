/**
 * AI Service Client
 * Communicates with the Python FastAPI service at AI_SERVICE_URL
 */
import axios from 'axios';

const AI_BASE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

const aiClient = axios.create({
  baseURL: AI_BASE,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

export async function analyzePDF(filePath, fileName) {
  const response = await aiClient.post('/analyze/file', { file_path: filePath, file_name: fileName });
  return response.data;
}

export async function getRecommendations(objective, papers, weights = null) {
  const response = await aiClient.post('/recommend', {
    objective,
    papers,
    weights: weights || { semantic: 0.7, keyword: 0.2, recency: 0.1 },
  });
  return response.data;
}

export async function comparePapers(papers) {
  const response = await aiClient.post('/compare', { papers });
  return response.data;
}

export async function findResearchGaps(papers) {
  const response = await aiClient.post('/gaps', { papers });
  return response.data;
}

export async function checkAIService() {
  try {
    const response = await aiClient.get('/health', { timeout: 5000 });
    return response.data;
  } catch {
    return null;
  }
}
