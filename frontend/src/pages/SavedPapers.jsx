import React, { useEffect, useState } from 'react';
import { getSavedPapers } from '../services/api';
import PaperCard from '../components/papers/PaperCard';
import EmptyState from '../components/common/EmptyState';
import { InlineSpinner } from '../components/common/Spinner';
import { Star, Search, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SavedPapers() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async (s = '') => {
    setLoading(true);
    try {
      const res = await getSavedPapers(s ? { search: s } : {});
      setPapers(res.data.papers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    load(search);
  };

  // When a saved paper is removed via PaperCard, reload
  const handleRemove = (paperId) => {
    setPapers((prev) => prev.filter((p) => p.paperId !== paperId));
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
          <Star className="w-6 h-6 text-amber-500" /> Saved Papers
        </h1>
        <p className="text-sm text-slate-500">Your personal research library — all real papers from academic sources.</p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved papers by title, author…" className="input-field pl-9" />
        </div>
        <button type="submit" className="btn-primary text-sm">Search</button>
        {search && <button type="button" onClick={() => { setSearch(''); load(''); }} className="btn-secondary text-sm">Clear</button>}
      </form>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {loading && <InlineSpinner text="Loading saved papers…" />}

      {!loading && papers.length === 0 && (
        <EmptyState
          icon="book"
          title="No saved papers"
          description={search ? 'No saved papers match your search.' : 'Save papers from search results to build your research library.'}
          action={!search && <Link to="/search" className="btn-primary text-sm">Search Papers</Link>}
        />
      )}

      {!loading && papers.length > 0 && (
        <>
          <p className="text-sm text-slate-500 mb-4">{papers.length} saved paper{papers.length !== 1 ? 's' : ''}</p>
          <div className="grid gap-4">
            {papers.map((saved) => (
              <PaperCard
                key={saved.paperId}
                paper={{ ...saved.paperData, paperId: saved.paperId }}
                savedInitially={true}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
