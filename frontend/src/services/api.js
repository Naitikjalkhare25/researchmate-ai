import axios from 'axios';

const api = axios.create({
  // In production (Vercel), set VITE_API_URL to the Render backend URL.
  // In dev, empty string routes /api through the Vite proxy to localhost:5000.
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token from storage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global error normalizer
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error || err.response?.data?.message || err.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// ---- Search ----
export const searchPapers = (params) => api.get('/api/search', { params });

// ---- Analyze ----
export const analyzePDF = (formData) =>
  api.post('/api/analyze/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });

// ---- Recommend ----
export const getRecommendations = (data) => api.post('/api/recommend', data);

// ---- Saved ----
export const getSavedPapers = (params) => api.get('/api/saved', { params });
export const savePaper = (data) => api.post('/api/saved', data);
export const removeSavedPaper = (paperId) => api.delete(`/api/saved/${paperId}`);
export const checkSaved = (paperId) => api.get(`/api/saved/check/${paperId}`);

// ---- Reports ----
export const getReports = () => api.get('/api/reports');
export const getReport = (id) => api.get(`/api/reports/${id}`);
export const deleteReport = (id) => api.delete(`/api/reports/${id}`);

// ---- Dashboard ----
export const getDashboardStats = () => api.get('/api/dashboard');

// ---- Monitoring ----
export const getMonitoring = () => api.get('/api/monitoring');

export default api;
