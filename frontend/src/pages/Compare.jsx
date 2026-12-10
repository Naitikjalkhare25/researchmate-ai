import React, { useState } from 'react';
import { searchPapers, default as api } from '../services/api';
import PaperCard from '../components/papers/PaperCard';
import ContentLabel from '../components/common/ContentLabel';
import EmptyState from '../components/common/EmptyState';
import { InlineSpinner } from '../components/common/Spinner';
import { GitCompare, Search, X, ExternalLink, Info } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Compare() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [searching, setSearching] = useState(false);
  const [comparing, setComparing] = useState(false);

  const doSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await searchPapers({ query, limit: 10 });
      setSearchResults(res.data.papers || []);
    } catch (err) { toast.error(err.message); }
    finally { setSearching(false); }
  };

  const toggleSelect = (paper) => {
    setSelected((prev) => {
      const exists = prev.find((p) => p.paperId === paper.paperId);
      if (exists) return prev.filter((p) => p.paperId !== paper.paperId);
      if (prev.length >= 5) { toast('Maximum 5 papers at once'); return prev; }
      return [...prev, paper];
    });
    setComparison(null);
  };

  const handleCompare = async () => {
    if (selected.length < 2) return toast.error('Select at least 2 papers.');
    setComparing(true);
    try {
      const res = await api.post('/api/compare', { papers: selected });
      setComparison({ papers: res.data.papers, note: res.data.note });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setComparing(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Paper Comparison</h1>
        <p className="text-sm text-slate-500">Search and select 2–5 real papers to compare side by side.</p>
      </div>

      <div className="flex gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl mb-6">
        <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-800">
          All comparison data is drawn from the original paper metadata returned by academic APIs.
          Algorithm and dataset identification uses keyword matching on titles and abstracts — not AI generation.
        </p>
      </div>

      <form onSubmit={doSearch} className="flex gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search papers to add…" className="input-field pl-9" />
        </div>
        <button type="submit" disabled={searching} className="btn-primary text-sm">Search</button>
      </form>

      {selected.length > 0 && (
        <div className="card p-4 mb-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-700">Selected ({selected.length}/5)</span>
            <button onClick={() => { setSelected([]); setComparison(null); }} className="text-xs text-slate-400 hover:text-red-500">Clear all</button>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            {selected.map((p) => (
              <div key={p.paperId} className="flex items-center gap-2 bg-blue-50 text-blue-800 px-3 py-1.5 rounded-full text-xs font-medium max-w-xs">
                <span className="truncate">{p.title.slice(0, 40)}…</span>
                <button onClick={() => toggleSelect(p)} className="hover:text-red-500 flex-shrink-0"><X className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <button onClick={handleCompare} disabled={selected.length < 2 || comparing} className="btn-primary text-sm flex items-center gap-2">
            {comparing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <GitCompare className="w-4 h-4" />}
            {comparing ? 'Comparing…' : `Compare ${selected.length} Papers`}
          </button>
        </div>
      )}

      {searching && <InlineSpinner text="Searching…" />}

      {searchResults.length > 0 && !comparison && (
        <div className="mb-6">
          <p className="text-sm font-medium text-slate-600 mb-3">Click a paper's checkbox to select it for comparison:</p>
          <div className="grid gap-3">
            {searchResults.map((p) => (
              <PaperCard key={p.paperId} paper={p} onSelect={toggleSelect}
                isSelected={!!selected.find((s) => s.paperId === p.paperId)} />
            ))}
          </div>
        </div>
      )}

      {comparison && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <GitCompare className="w-4 h-4" /> Comparison of {comparison.papers.length} Papers
            </h2>
            <div className="flex items-center gap-2">
              <ContentLabel type="source-api" />
              <button onClick={() => setComparison(null)} className="text-xs text-slate-400 hover:text-slate-600">Edit selection</button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left px-4 py-3 font-medium text-slate-600 w-36">Dimension</th>
                  {comparison.papers.map((p, i) => (
                    <th key={p.paperId || i} className="text-left px-4 py-3 font-medium text-slate-700 min-w-[180px]">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded bg-blue-600 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">{i + 1}</div>
                        <span>{p.title?.slice(0, 60)}…</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Authors',       key: (p) => p.authors?.slice(0, 3).join(', ') || '—' },
                  { label: 'Year',          key: (p) => p.publicationYear || '—' },
                  { label: 'Source',        key: (p) => p.source },
                  { label: 'Category',      key: (p) => p.category || '—' },
                  { label: 'Citations',     key: (p) => p.citationCount?.toLocaleString() || '0' },
                  { label: 'Algorithms',    key: (p) => (p.identified_algorithms || []).join(', ') },
                  { label: 'Datasets',      key: (p) => (p.identified_datasets || []).join(', ') },
                ].map(({ label, key }) => (
                  <tr key={label} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-600 text-xs">{label}</td>
                    {comparison.papers.map((p, i) => (
                      <td key={p.paperId || i} className="px-4 py-3 text-xs text-slate-700">{key(p)}</td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-600 text-xs align-top">
                    Abstract<br /><ContentLabel type="original" className="mt-1" />
                  </td>
                  {comparison.papers.map((p, i) => (
                    <td key={p.paperId || i} className="px-4 py-3 text-xs text-slate-700 align-top">
                      <p className="line-clamp-5">{p.abstract_preview || 'Not available'}</p>
                      {p.externalUrl && (
                        <a href={p.externalUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 hover:underline mt-2">
                          <ExternalLink className="w-3 h-3" /> Open original
                        </a>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="p-3 bg-slate-50 border-t text-xs text-slate-500">
            {comparison.note} All data sourced directly from academic APIs. No information has been generated or fabricated.
          </div>
        </div>
      )}

      {!searching && searchResults.length === 0 && !comparison && (
        <EmptyState icon="search" title="Search for papers above" description="Enter a topic to find real papers, then select them for comparison." />
      )}
    </div>
  );
}
