import React, { useState } from 'react';
import { searchPapers } from '../services/api';
import PaperCard from '../components/papers/PaperCard';
import ContentLabel from '../components/common/ContentLabel';
import EmptyState from '../components/common/EmptyState';
import { InlineSpinner } from '../components/common/Spinner';
import { Lightbulb, Search, X, AlertCircle, Info, FlaskConical, BarChart2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function GapFinder() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [gaps, setGaps] = useState(null);
  const [searching, setSearching] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const doSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await searchPapers({ query, limit: 15 });
      setSearchResults(res.data.papers || []);
    } catch (err) { toast.error(err.message); }
    finally { setSearching(false); }
  };

  const toggleSelect = (paper) => {
    setSelected((prev) => {
      const exists = prev.find((p) => p.paperId === paper.paperId);
      if (exists) return prev.filter((p) => p.paperId !== paper.paperId);
      if (prev.length >= 20) { toast('Maximum 20 papers'); return prev; }
      return [...prev, paper];
    });
    setGaps(null);
  };

  const handleAnalyze = async () => {
    if (selected.length < 3) return toast.error('Select at least 3 papers for meaningful gap analysis.');
    setAnalyzing(true);
    try {
      const res = await api.post('/api/gaps', { papers: selected });
      setGaps(res.data);
    } catch (err) {
      toast.error(err.message);
      // Fallback: compute gaps client-side from selected papers metadata
      setGaps(computeGapsClientSide(selected));
    } finally {
      setAnalyzing(false);
    }
  };

  function computeGapsClientSide(papers) {
    const algoTerms = ['SVM', 'CNN', 'RNN', 'LSTM', 'GRU', 'Transformer', 'BERT', 'GPT', 'ResNet', 'GAN', 'XGBoost', 'Random Forest', 'Attention', 'Diffusion', 'Federated Learning'];
    const algoCounts = {};
    for (const p of papers) {
      const text = `${p.title} ${p.abstract || ''}`;
      for (const algo of algoTerms) {
        if (new RegExp(`\\b${algo}\\b`, 'i').test(text)) {
          algoCounts[algo] = (algoCounts[algo] || 0) + 1;
        }
      }
    }
    const common = Object.entries(algoCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([algorithm, count]) => ({ algorithm, count, percentage: Math.round(count / papers.length * 100) }));
    const covered = new Set(Object.keys(algoCounts));
    const notCovered = algoTerms.filter((a) => !covered.has(a)).slice(0, 5);
    const years = papers.map((p) => p.publicationYear).filter(Boolean);
    return {
      paperCount: papers.length,
      yearRange: years.length ? `${Math.min(...years)}–${Math.max(...years)}` : 'unknown',
      commonApproaches: common,
      collectedLimitations: [],
      potentialGaps: [
        'Approaches not represented in this collection: ' + (notCovered.join(', ') || 'none identified'),
        'Consider reviewing papers outside this collection for a complete gap analysis.',
      ],
      underutilizedApproaches: notCovered,
      disclaimer: 'These findings are based solely on the submitted paper collection. They are NOT evidence of gaps across the entire academic literature.',
      _source: 'client-side',
    };
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Research Gap Finder</h1>
        <p className="text-sm text-slate-500">Select 3+ real papers. The system identifies patterns, common approaches, and underexplored areas within your collection.</p>
      </div>

      {/* Critical disclaimer */}
      <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl mb-6">
        <FlaskConical className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <strong>Important:</strong> Gap analysis findings reflect only the papers you submit. They are NOT claims about the entire academic literature.
          Always conduct a thorough systematic literature review before asserting any research gap. 
          AI-generated hypotheses are clearly labelled.
        </div>
      </div>

      <form onSubmit={doSearch} className="flex gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for papers to analyze…" className="input-field pl-9" />
        </div>
        <button type="submit" disabled={searching} className="btn-primary text-sm">Search</button>
      </form>

      {/* Selected */}
      {selected.length > 0 && (
        <div className="card p-4 mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">Selected papers ({selected.length})</span>
            <button onClick={() => { setSelected([]); setGaps(null); }} className="text-xs text-slate-400 hover:text-red-500">Clear</button>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            {selected.map((p) => (
              <div key={p.paperId} className="flex items-center gap-1.5 bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-full text-xs">
                <span className="truncate max-w-[150px]">{p.title.slice(0, 35)}…</span>
                <button onClick={() => toggleSelect(p)} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </div>
            ))}
          </div>
          <button onClick={handleAnalyze} disabled={selected.length < 3 || analyzing} className="btn-primary text-sm flex items-center gap-2">
            {analyzing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Lightbulb className="w-4 h-4" />}
            {analyzing ? 'Analyzing…' : `Analyze ${selected.length} papers`}
          </button>
        </div>
      )}

      {searching && <InlineSpinner text="Searching for papers…" />}

      {searchResults.length > 0 && !gaps && (
        <div className="mb-6">
          <p className="text-sm text-slate-600 mb-3 font-medium">Select papers for gap analysis:</p>
          <div className="grid gap-3">
            {searchResults.map((p) => (
              <PaperCard key={p.paperId} paper={p} onSelect={toggleSelect}
                isSelected={!!selected.find((s) => s.paperId === p.paperId)} />
            ))}
          </div>
        </div>
      )}

      {gaps && (
        <div className="space-y-5">
          {/* Stats overview */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { label: 'Papers Analyzed', value: gaps.paperCount },
              { label: 'Year Range', value: gaps.yearRange },
              { label: 'Common Approaches', value: gaps.commonApproaches?.length },
            ].map(({ label, value }) => (
              <div key={label} className="card p-4 text-center">
                <div className="text-2xl font-bold text-slate-900">{value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* Common approaches */}
          {gaps.commonApproaches?.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <BarChart2 className="w-4 h-4 text-slate-500" />
                <h3 className="font-semibold text-slate-800">Common Approaches in This Collection</h3>
                <ContentLabel type="source-api" />
              </div>
              <div className="space-y-2">
                {gaps.commonApproaches.map((a) => (
                  <div key={a.algorithm} className="flex items-center gap-3">
                    <span className="text-sm text-slate-700 w-36 flex-shrink-0">{a.algorithm}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${a.percentage}%` }} />
                    </div>
                    <span className="text-xs text-slate-500 w-20 text-right">{a.count} papers ({a.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Potential gaps */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <h3 className="font-semibold text-slate-800">Potential Directions in This Collection</h3>
              <ContentLabel type="ai-hypothesis" />
            </div>
            <div className="space-y-2">
              {gaps.potentialGaps?.map((g, i) => (
                <div key={i} className="flex gap-3 p-3 bg-amber-50 rounded-lg">
                  <span className="text-amber-600 font-bold text-sm flex-shrink-0">→</span>
                  <p className="text-sm text-amber-800">{g}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Underutilized */}
          {gaps.underutilizedApproaches?.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-800 mb-3">Approaches Not Found in This Collection</h3>
              <div className="flex flex-wrap gap-2">
                {gaps.underutilizedApproaches.map((a) => (
                  <span key={a} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-full text-sm">{a}</span>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer — always visible */}
          <div className="flex gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <Info className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">{gaps.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  );
}
