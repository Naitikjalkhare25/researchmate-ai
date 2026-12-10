import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Search, FileText, Star, BarChart3, Clock, TrendingUp, ArrowRight, AlertCircle } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#6366f1', '#84cc16'];

function StatCard({ icon: Icon, label, value, color, to }) {
  const content = (
    <div className={`card p-5 hover:shadow-card-hover transition-shadow ${to ? 'cursor-pointer' : ''}`}>
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
        {to && <ArrowRight className="w-4 h-4 text-slate-400" />}
      </div>
      <div className="text-2xl font-bold text-slate-900">{value ?? '—'}</div>
      <div className="text-sm text-slate-500 mt-0.5">{label}</div>
    </div>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

function SkeletonCard() {
  return (
    <div className="card p-5">
      <div className="skeleton h-10 w-10 rounded-lg mb-3" />
      <div className="skeleton h-7 w-16 rounded mb-1" />
      <div className="skeleton h-4 w-24 rounded" />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getDashboardStats()
      .then((r) => setStats(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm text-slate-500 mt-1">Here's your research activity overview.</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-6">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          Could not load stats: {error}. Make sure the backend is running.
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard icon={Search}    label="Total Searches"       value={stats?.stats?.totalSearches}        color="bg-blue-50 text-blue-600"    to="/search" />
            <StatCard icon={FileText}  label="Papers Analysed"      value={stats?.stats?.totalAnalyses}        color="bg-violet-50 text-violet-600" to="/reports" />
            <StatCard icon={Star}      label="Saved Papers"         value={stats?.stats?.totalSaved}           color="bg-amber-50 text-amber-600"  to="/saved" />
            <StatCard icon={BarChart3} label="Papers in Database"   value={stats?.stats?.totalPapersDiscovered} color="bg-emerald-50 text-emerald-600" />
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent searches */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2"><Clock className="w-4 h-4 text-slate-400" /> Recent Searches</h2>
            <Link to="/search" className="text-xs text-blue-600 hover:underline">New search →</Link>
          </div>
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-9 rounded-lg" />)}</div>
          ) : stats?.recentSearches?.length > 0 ? (
            <div className="space-y-2">
              {stats.recentSearches.map((s) => (
                <Link
                  key={s._id}
                  to={`/search?q=${encodeURIComponent(s.query)}`}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
                >
                  <div className="flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-sm text-slate-700">{s.query}</span>
                  </div>
                  <span className="text-xs text-slate-400">{s.resultCount} results</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-6">No searches yet. <Link to="/search" className="text-blue-600 hover:underline">Start searching</Link></p>
          )}
        </div>

        {/* Category distribution */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-slate-400" />
            <h2 className="font-semibold text-slate-800">Saved Papers by Category</h2>
          </div>
          {loading ? (
            <div className="skeleton h-48 rounded-lg" />
          ) : stats?.categoryDistribution?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={stats.categoryDistribution} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={75} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}>
                  {stats.categoryDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => [`${v} papers`]} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-400 text-center py-10">Save papers to see category distribution.</p>
          )}
        </div>

        {/* Recent reports */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2"><FileText className="w-4 h-4 text-slate-400" /> Recent Analysis Reports</h2>
            <Link to="/reports" className="text-xs text-blue-600 hover:underline">All reports →</Link>
          </div>
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>
          ) : stats?.recentReports?.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {stats.recentReports.map((r) => (
                <Link key={r._id} to={`/reports/${r._id}`} className="flex items-center justify-between py-3 hover:bg-slate-50 px-2 rounded-lg -mx-2 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{r.paperTitle || r.fileName}</p>
                    <p className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-6">No reports yet. <Link to="/analyze" className="text-blue-600 hover:underline">Analyse a paper</Link></p>
          )}
        </div>
      </div>
    </div>
  );
}
