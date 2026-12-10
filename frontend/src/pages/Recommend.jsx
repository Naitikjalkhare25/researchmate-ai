import React, { useState } from 'react';
import { getRecommendations } from '../services/api';
import ContentLabel from '../components/common/ContentLabel';
import EmptyState from '../components/common/EmptyState';
import { InlineSpinner } from '../components/common/Spinner';
import { Telescope, ExternalLink, AlertCircle, Info, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';

function ScoreBar({ value, label, color }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-0.5">
        <span className="text-slate-500">{label}</span>
        <span className="font-medium text-slate-700">{value}%</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function RecommendCard({ rec, rank }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="card p-5">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
          {rank}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm text-slate-900 leading-snug mb-1">{rec.title}</h3>
          <div className="flex flex-wrap gap-1.5">
            {/* Source badge — mandatory */}
            <span className="badge bg-slate-100 text-slate-600">{rec.source}</span>
            {rec.publicationYear && <span className="badge bg-slate-100 text-slate-600">{rec.publicationYear}</span>}
            <ContentLabel type="source-api" />
          </div>
        </div>
        {/* Relevance score */}
        <div className="flex-shrink-0 text-center">
          <div className={`text-2xl font-bold ${rec.relevanceScore >= 70 ? 'text-emerald-600' : rec.relevanceScore >= 45 ? 'text-amber-600' : 'text-slate-500'}`}>
            {rec.relevanceScore}%
          </div>
          <div className="text-xs text-slate-500">relevance</div>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="space-y-1.5 mb-3 p-3 bg-slate-50 rounded-lg">
        <ScoreBar value={rec.semanticScore} label="Semantic similarity" color="bg-blue-500" />
        <ScoreBar value={rec.keywordScore} label="Keyword match" color="bg-violet-500" />
        <ScoreBar value={rec.recencyScore} label="Recency" color="bg-emerald-500" />
      </div>

      {/* AI explanation — clearly labelled */}
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <ContentLabel type="ai-summary" />
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{rec.explanation}</p>
      </div>

      {rec.matchedKeywords?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {rec.matchedKeywords.map((kw) => (
            <span key={kw} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">{kw}</span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <p className="text-xs text-slate-400 italic">
          Score = 70% semantic + 20% keyword + 10% recency. Does not reflect scientific quality.
        </p>
        {rec.externalUrl && (
          <a href={rec.externalUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline ml-3 flex-shrink-0">
            <ExternalLink className="w-3.5 h-3.5" /> Open Paper
          </a>
        )}
      </div>
    </div>
  );
}

export default function Recommend() {
  const [objective, setObjective] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (objective.trim().length < 10) return toast.error('Please enter a more detailed research objective.');
    setLoading(true); setError(null);
    try {
      const res = await getRecommendations({ objective, useStored: true });
      setResults(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Paper Recommendation Engine</h1>
        <p className="text-sm text-slate-500">
          Enter your research objective. Sentence Transformers compute cosine similarity against real papers to rank recommendations.
        </p>
      </div>

      <div className="flex gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl mb-6">
        <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-800">
          <strong>How it works:</strong> Your objective is encoded into an embedding using <code>all-MiniLM-L6-v2</code>.
          Papers are ranked by: 70% semantic similarity + 20% keyword overlap + 10% recency. 
          All recommended papers are real, sourced from academic APIs. Relevance scores do not represent scientific quality.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 mb-6">
        <label className="block text-sm font-medium text-slate-700 mb-2">Research Objective</label>
        <textarea
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          rows={3}
          placeholder="e.g. I want to study deep learning approaches for real-time object detection in autonomous driving systems"
          className="input-field resize-none mb-3"
        />
        <div className="flex justify-between items-center">
          <span className="text-xs text-slate-400">{objective.length} characters</span>
          <button type="submit" disabled={loading || objective.length < 10} className="btn-primary flex items-center gap-2 text-sm">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Telescope className="w-4 h-4" />}
            {loading ? 'Finding papers…' : 'Get Recommendations'}
          </button>
        </div>
      </form>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-5">
          <AlertCircle className="w-4 h-4" /> {error}
          {error.includes('AI service') && <span className="text-xs"> — Start the AI service: <code>uvicorn app.main:app --port 8000</code></span>}
        </div>
      )}

      {loading && <InlineSpinner text="Computing semantic similarity…" />}

      {results && !loading && (
        <>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-slate-800">
                {results.recommendations?.length} recommendations
              </h2>
              <p className="text-xs text-slate-500">From {results.totalCandidates} candidate papers · Model: {results.modelUsed}</p>
            </div>
            <div className="text-xs text-slate-400 p-2 bg-slate-50 rounded-lg max-w-xs text-right">
              {results.disclaimer}
            </div>
          </div>

          {results.recommendations?.length === 0 ? (
            <EmptyState
              icon="search"
              title="No recommendations available"
              description="The database doesn't have enough papers yet. Search for some papers first to populate the database."
            />
          ) : (
            <div className="space-y-4">
              {results.recommendations.map((rec, i) => (
                <RecommendCard key={rec.paperId || i} rec={rec} rank={i + 1} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
