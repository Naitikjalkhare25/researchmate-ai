import { getCacheStats } from '../services/cacheService.js';
import { checkAIService } from '../services/aiService.js';
import mongoose from 'mongoose';

// In-memory request metrics (resets on server restart; in production use Redis or Prometheus)
const metrics = {
  requests: { total: 0, success: 0, failed: 0 },
  endpoints: {},
  responseTimes: [],
  startTime: Date.now(),
};

export const recordRequest = (endpoint, success, durationMs) => {
  metrics.requests.total++;
  if (success) metrics.requests.success++;
  else metrics.requests.failed++;

  if (!metrics.endpoints[endpoint]) metrics.endpoints[endpoint] = { total: 0, success: 0, failed: 0, avgMs: 0 };
  const ep = metrics.endpoints[endpoint];
  ep.total++;
  if (success) ep.success++;
  else ep.failed++;
  ep.avgMs = Math.round((ep.avgMs * (ep.total - 1) + durationMs) / ep.total);

  metrics.responseTimes.push(durationMs);
  if (metrics.responseTimes.length > 500) metrics.responseTimes.shift();
};

export const getMonitoring = async (req, res) => {
  try {
    const [aiStatus, cacheStats] = await Promise.allSettled([
      checkAIService(),
      Promise.resolve(getCacheStats()),
    ]);

    const uptimeSeconds = Math.floor((Date.now() - metrics.startTime) / 1000);
    const avgResponseTime = metrics.responseTimes.length
      ? Math.round(metrics.responseTimes.reduce((a, b) => a + b, 0) / metrics.responseTimes.length)
      : 0;
    const p95 = metrics.responseTimes.length
      ? metrics.responseTimes.sort((a, b) => a - b)[Math.floor(metrics.responseTimes.length * 0.95)]
      : 0;

    res.json({
      backend: {
        status: 'healthy',
        uptime: uptimeSeconds,
        uptimeFormatted: formatUptime(uptimeSeconds),
        requests: metrics.requests,
        avgResponseTimeMs: avgResponseTime,
        p95ResponseTimeMs: p95,
        endpoints: metrics.endpoints,
        dbStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      },
      aiService: {
        status: aiStatus.status === 'fulfilled' && aiStatus.value ? 'healthy' : 'unavailable',
        details: aiStatus.status === 'fulfilled' ? aiStatus.value : null,
      },
      cache: cacheStats.status === 'fulfilled' ? cacheStats.value : {},
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}h ${m}m ${s}s`;
}
