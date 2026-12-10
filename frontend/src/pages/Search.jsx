import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { searchPapers } from '../services/api';
import PaperCard from '../components/papers/PaperCard';
import PaperFilters from '../components/papers/PaperFilters';
import EmptyState from '../components/common/EmptyState';
import { InlineSpinner } from '../components/common/Spinner';
import { Search as SearchIcon, AlertCircle, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const DEFAULT_FILTERS = { category: '', author: '', yearFrom: '', yearTo: '', sortBy: 'relevance' };

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasSearched, setHasSearched] = useState(false);

  const doSearch = useCallback(async (q, f, p = 1) => {
    if (!q.trim() && !f.category && !f.author) return;
    setLoading(true); setError(null);
    try {
      const params = { query: q, ...f, page: p, limit: 15 };
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);
      const res = await searchPapers(params);
      setResults(res.data.papers || []);
      setMeta(res.data);
      setPage(p);
      setHasSearched(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-search if URL has ?q=
  useEffect(() => {
    const q = searchParams.get('q');
    if (q) { setQuery(q); doSearch(q, DEFAULT_FILTERS, 1); }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(query ? { q: query } : {});
    doSearch(query, filters, 1);
  };

  const sourceInfo = meta?.sources;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Search Research Papers</h1>
        <p className="text-sm text-slate-500">
          Searches arXiv, OpenAlex, and Semantic Scholar simultaneously. Only real, published papers are shown.
        </p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text" value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by topic, title, keyword…"
            className="input-field pl-9"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
          <SearchIcon className="w-4 h-4" />
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      <div className="mb-5">
        <PaperFilters filters={filters} onChange={setFilters} onClear={() => setFilters(DEFAULT_FILTERS)} />
      </div>

      {/* Source info banner */}
      {meta && sourceInfo && (
        <div className="flex flex-wrap items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700 mb-5">
          <Info className="w-3.5 h-3.5 flex-shrink-0" />
          <span>
            Found <strong>{meta.total}</strong> unique papers from:&nbsp;
            arXiv ({typeof sourceInfo.arxiv === 'number' ? sourceInfo.arxiv : '✗'}) &nbsp;·&nbsp;
            OpenAlex ({typeof sourceInfo.openalex === 'number' ? sourceInfo.openalex : '✗'}) &nbsp;·&nbsp;
            Semantic Scholar ({typeof sourceInfo.semantic_scholar === 'number' ? sourceInfo.semantic_scholar : '✗'})
          </span>
          <span className="ml-auto">All papers link to their original source.</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-5">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {loading && <InlineSpinner text="Fetching real papers from academic APIs…" />}

      {!loading && hasSearched && results.length === 0 && (
        <EmptyState
          icon="search"
          title="No papers found"
          description="No real papers matched your query. Try different keywords or remove some filters. We never show fabricated results."
          action={<button onClick={() => { setFilters(DEFAULT_FILTERS); doSearch(query, DEFAULT_FILTERS, 1); }} className="btn-primary text-sm">Clear filters & retry</button>}
        />
      )}

      {!loading && results.length > 0 && (
        <>
          <div className="grid gap-4 mb-6">
            {results.map((paper) => (
              <PaperCard
                key={paper.paperId}
                paper={paper}
                onAnalyze={(p) => navigate(`/analyze?paperId=${encodeURIComponent(p.paperId)}&title=${encodeURIComponent(p.title)}`)}
              />
            ))}
          </div>

          {/* Pagination */}
          {meta?.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => doSearch(query, filters, page - 1)} disabled={page <= 1} className="btn-secondary flex items-center gap-1 text-sm py-1.5">
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <span className="text-sm text-slate-600">Page {page} of {meta.totalPages}</span>
              <button onClick={() => doSearch(query, filters, page + 1)} disabled={page >= meta.totalPages} className="btn-secondary flex items-center gap-1 text-sm py-1.5">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {!hasSearched && !loading && (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <SearchIcon className="w-8 h-8 text-blue-400" />
          </div>
          <h3 className="font-semibold text-slate-700 mb-2">Search academic papers</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Enter a topic, keyword, or author name. Results come directly from arXiv, OpenAlex, and Semantic Scholar — real papers only.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {['machine learning', 'transformer architecture', 'federated learning', 'MLOps', 'object detection'].map((s) => (
              <button key={s} onClick={() => { setQuery(s); setSearchParams({ q: s }); doSearch(s, filters, 1); }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 rounded-full text-xs font-medium transition-colors">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
