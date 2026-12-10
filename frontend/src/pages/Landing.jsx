import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen, Search, Zap, GitCompare, Lightbulb, BarChart3,
  ArrowRight, Star, FileText, Activity, Shield, Database, Cpu, GitBranch, Box,
} from 'lucide-react';

const FEATURES = [
  { icon: Search, title: 'Smart Paper Search', desc: 'Search across arXiv, OpenAlex, and Semantic Scholar simultaneously. Real papers, real data — never fabricated.', color: 'bg-blue-50 text-blue-600' },
  { icon: Zap, title: 'AI-Powered Analysis', desc: 'Upload a research PDF and get a structured extractive breakdown: methodology, algorithms, datasets, results, limitations.', color: 'bg-violet-50 text-violet-600' },
  { icon: GitCompare, title: 'Paper Comparison', desc: 'Side-by-side comparison of multiple real papers across objectives, methods, algorithms, and findings.', color: 'bg-emerald-50 text-emerald-600' },
  { icon: Lightbulb, title: 'Research Gap Finder', desc: 'Identify underexplored approaches within your paper collection — clearly labelled as hypotheses, not proven gaps.', color: 'bg-amber-50 text-amber-600' },
  { icon: Star, title: 'Semantic Recommendations', desc: 'Enter your research objective and get papers ranked by semantic relevance using Sentence Transformers.', color: 'bg-rose-50 text-rose-600' },
  { icon: Activity, title: 'MLOps Pipeline', desc: 'Real experiment tracking with MLflow, dataset versioning with DVC, and live API performance monitoring.', color: 'bg-cyan-50 text-cyan-600' },
];

const MLOPS_STEPS = [
  { icon: Database, title: 'Data Ingestion', desc: 'Fetch from arXiv, OpenAlex, Semantic Scholar. Validate, deduplicate, normalize.' },
  { icon: GitBranch, title: 'DVC Versioning', desc: 'Track raw and processed datasets with hashes. Reproduce any pipeline state.' },
  { icon: Cpu, title: 'Model Serving', desc: 'FastAPI service with all-MiniLM-L6-v2 embeddings. CPU-only, ~90 MB.' },
  { icon: BarChart3, title: 'MLflow Tracking', desc: 'Log every recommendation experiment: parameters, metrics, Precision@K, MRR.' },
  { icon: Shield, title: 'Monitoring', desc: 'Live API latency, request counts, error rates, and data drift detection.' },
  { icon: Box, title: 'Docker Deploy', desc: 'Full Docker Compose with MongoDB, Node backend, Python AI service, MLflow UI.' },
];

export default function Landing() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900">ResearchMate AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">Sign in</Link>
            <Link to="/register" className="btn-primary text-sm py-1.5">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-b from-slate-900 to-blue-950 text-white py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-1.5 text-sm text-blue-300 mb-6">
            <Activity className="w-3.5 h-3.5" /> MLOps Hackathon Project
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6 leading-tight">
            Your AI Research<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-400">Assistant</span>
          </h1>
          <p className="text-lg text-slate-300 mb-10 max-w-2xl mx-auto">
            Discover, analyze, compare, and get recommendations for academic research papers.
            Powered by real ML models and a complete MLOps pipeline.
          </p>

          <form onSubmit={handleSearch} className="flex gap-3 max-w-xl mx-auto mb-8">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search papers: deep learning, MLOps, NLP…"
              className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            <button type="submit" className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-medium transition-colors flex items-center gap-2 text-sm">
              <Search className="w-4 h-4" /> Search
            </button>
          </form>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/register" className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-medium transition-colors text-sm">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-medium transition-colors text-sm">
              Sign In
            </Link>
          </div>

          <div className="flex items-center justify-center gap-6 mt-10 text-sm text-slate-400 flex-wrap">
            <span>✓ arXiv</span><span>✓ OpenAlex</span><span>✓ Semantic Scholar</span><span>✓ No paid APIs required</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Everything you need for research</h2>
            <p className="text-slate-500">From discovery to deep analysis, all in one platform</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="card p-6 hover:shadow-card-hover transition-shadow">
                <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center mb-4`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MLOps Pipeline */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-violet-50 text-violet-700 rounded-full px-3 py-1 text-xs font-medium mb-4">
              <Activity className="w-3 h-3" /> MLOps Pipeline
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-3">A real, end-to-end ML pipeline</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">Not just a dashboard with tech logos. Every MLOps component is implemented and functional.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MLOPS_STEPS.map(({ icon: Icon, title, desc }, i) => (
              <div key={title} className="flex gap-4 p-5 rounded-xl border border-slate-100 bg-slate-50 hover:border-blue-200 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-blue-600">0{i + 1}</span>
                    <h3 className="font-semibold text-sm text-slate-900">{title}</h3>
                  </div>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-r from-blue-600 to-violet-600 text-white">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Start your research today</h2>
          <p className="text-blue-100 mb-8">Free to use. No paid API keys required. Works on any machine.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-semibold px-8 py-3.5 rounded-xl transition-colors">
            Create Free Account <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 bg-slate-900 text-center text-sm text-slate-500">
        <p>ResearchMate AI — MLOps Hackathon Project. Uses arXiv, OpenAlex, and Semantic Scholar APIs. Real papers only.</p>
      </footer>
    </div>
  );
}
