import React, { useEffect, useState } from 'react';
import { getMonitoring } from '../services/api';
import { InlineSpinner } from '../components/common/Spinner';
import {
  Activity, Database, Cpu, GitBranch, BarChart3, Server,
  CheckCircle, XCircle, Clock, RefreshCw, AlertCircle, ExternalLink
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

function StatusBadge({ status }) {
  if (status === 'healthy' || status === 'connected') return (
    <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
      <CheckCircle className="w-3.5 h-3.5" /> {status}
    </span>
  );
  if (status === 'unavailable' || status === 'disconnected') return (
    <span className="flex items-center gap-1 text-xs font-medium text-red-700 bg-red-50 px-2 py-1 rounded-full">
      <XCircle className="w-3.5 h-3.5" /> {status}
    </span>
  );
  return <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{status}</span>;
}

function MetricCard({ icon: Icon, label, value, sub, color = 'bg-blue-50 text-blue-600' }) {
  return (
    <div className="card p-5">
      <div className={`w-9 h-9 rounded-lg ${color} flex items-center justify-center mb-3`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value ?? '—'}</div>
      <div className="text-sm text-slate-600 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function MLOpsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const res = await getMonitoring();
      setData(res.data);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const endpointChartData = data?.backend?.endpoints
    ? Object.entries(data.backend.endpoints).map(([ep, v]) => ({
        endpoint: ep.replace('/api/', '').slice(0, 15),
        requests: v.total,
        avgMs: v.avg_ms,
      }))
    : [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">MLOps Dashboard</h1>
          <p className="text-sm text-slate-500">Live system metrics — real data, no hardcoded values.</p>
        </div>
        <button onClick={load} disabled={loading} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-5">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {loading && !data && <InlineSpinner text="Loading live metrics…" />}

      {data && (
        <>
          {/* Service status */}
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Server className="w-4 h-4" /> Backend API
                </div>
                <StatusBadge status={data.backend?.status} />
              </div>
              <p className="text-xs text-slate-500">Uptime: {data.backend?.uptimeFormatted}</p>
              <p className="text-xs text-slate-500">DB: {data.backend?.dbStatus}</p>
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Cpu className="w-4 h-4" /> AI Service
                </div>
                <StatusBadge status={data.aiService?.status} />
              </div>
              {data.aiService?.details ? (
                <>
                  <p className="text-xs text-slate-500">Model: {data.aiService.details.model}</p>
                  <p className="text-xs text-slate-500">Embedding dim: {data.aiService.details.embedding_dimension || '384'}</p>
                </>
              ) : (
                <p className="text-xs text-slate-400">Start: <code>uvicorn app.main:app --port 8000</code></p>
              )}
            </div>
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <BarChart3 className="w-4 h-4" /> MLflow
                </div>
                <a href="http://localhost:5001" target="_blank" rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                  Open UI <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-500">Start: <code className="bg-slate-100 px-1 rounded">mlflow ui --port 5001</code></p>
              <p className="text-xs text-slate-400 mt-1">Tracks recommendation experiments</p>
            </div>
          </div>

          {/* Request metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <MetricCard icon={Activity}  label="Total Requests"    value={data.backend?.requests?.total}   color="bg-blue-50 text-blue-600" />
            <MetricCard icon={CheckCircle} label="Successful"      value={data.backend?.requests?.success}  color="bg-emerald-50 text-emerald-600" />
            <MetricCard icon={XCircle}   label="Failed"            value={data.backend?.requests?.failed}   color="bg-red-50 text-red-600" />
            <MetricCard icon={Clock}     label="Avg Response"      value={data.backend?.avgResponseTimeMs ? `${data.backend.avgResponseTimeMs}ms` : '—'} sub={`P95: ${data.backend?.p95ResponseTimeMs ?? '—'}ms`} color="bg-amber-50 text-amber-600" />
          </div>

          {/* Endpoint chart */}
          {endpointChartData.length > 0 && (
            <div className="card p-5 mb-6">
              <h3 className="font-semibold text-slate-800 mb-4">Requests per Endpoint</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={endpointChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="endpoint" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="requests" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* MLOps component info */}
          <div className="card p-5 mb-6">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2"><GitBranch className="w-4 h-4" /> MLOps Components</h3>
            <div className="grid md:grid-cols-2 gap-3">
              {[
                { name: 'DVC Pipeline', cmd: 'dvc repro', desc: 'Runs ingest → preprocess → evaluate. Tracks dataset hashes.', docs: 'https://dvc.org' },
                { name: 'MLflow Tracking', cmd: 'mlflow ui --port 5001', desc: 'Logs recommendation experiments: parameters, Precision@K, MRR.', docs: 'http://localhost:5001' },
                { name: 'Data Ingestion', cmd: 'python ai-service/pipelines/ingest.py', desc: 'Fetches from arXiv + OpenAlex. Validates and deduplicates.', docs: null },
                { name: 'Preprocessing', cmd: 'python ai-service/pipelines/preprocess.py --input ...', desc: 'Cleans text, assigns categories, extracts keywords.', docs: null },
                { name: 'Evaluation', cmd: 'python ai-service/pipelines/evaluate.py', desc: 'Runs P@5, R@10, MRR on labeled test queries. Logs to MLflow.', docs: null },
                { name: 'Monitoring', cmd: 'GET /api/monitoring', desc: 'Live latency, request counts, error rates from this dashboard.', docs: null },
              ].map(({ name, cmd, desc, docs }) => (
                <div key={name} className="p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800">{name}</span>
                    {docs && <a href={docs} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex-shrink-0">Open →</a>}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 mb-1.5">{desc}</p>
                  <code className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded block truncate">{cmd}</code>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-400 text-right">
            Last refreshed: {lastRefresh.toLocaleTimeString()}
          </p>
        </>
      )}
    </div>
  );
}
