import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';

// Routes
import authRoutes from './routes/auth.js';
import paperRoutes from './routes/papers.js';
import searchRoutes from './routes/search.js';
import analyzeRoutes from './routes/analyze.js';
import recommendRoutes from './routes/recommend.js';
import savedRoutes from './routes/saved.js';
import reportRoutes from './routes/reports.js';
import monitoringRoutes from './routes/monitoring.js';
import dashboardRoutes from './routes/dashboard.js';
import gapsRoutes from './routes/gaps.js';
import compareRoutes from './routes/compare.js';
import { recordRequest } from './controllers/monitoringController.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security & middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'researchmate-backend', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/papers', paperRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/analyze', analyzeRoutes);
app.use('/api/recommend', recommendRoutes);
app.use('/api/saved', savedRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/gaps', gapsRoutes);
app.use('/api/compare', compareRoutes);

// Request metrics middleware (must come after routes start but before 404)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const endpoint = req.path.split('/').slice(0, 3).join('/');
    const success = res.statusCode < 400;
    recordRequest(endpoint, success, duration);
  });
  next();
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`\n🚀 ResearchMate Backend running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health\n`);
  });
};

start();

export default app;
