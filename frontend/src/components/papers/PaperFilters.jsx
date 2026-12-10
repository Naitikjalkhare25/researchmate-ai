import React from 'react';
import { Filter, X } from 'lucide-react';

const CATEGORIES = [
  'Artificial Intelligence', 'Machine Learning', 'Deep Learning',
  'Cybersecurity', 'Data Science', 'Cloud Computing', 'MLOps', 'Software Engineering',
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 15 }, (_, i) => CURRENT_YEAR - i);

export default function PaperFilters({ filters, onChange, onClear }) {
  const set = (key, val) => onChange({ ...filters, [key]: val });
  const hasFilters = filters.category || filters.yearFrom || filters.yearTo || filters.author;

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Filter className="w-4 h-4" /> Filters
        </div>
        {hasFilters && (
          <button onClick={onClear} className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-500 transition-colors">
            <X className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
          <select
            value={filters.category || ''}
            onChange={(e) => set('category', e.target.value)}
            className="input-field text-xs"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Author</label>
          <input
            type="text"
            value={filters.author || ''}
            onChange={(e) => set('author', e.target.value)}
            placeholder="Author name"
            className="input-field text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Year From</label>
          <select
            value={filters.yearFrom || ''}
            onChange={(e) => set('yearFrom', e.target.value)}
            className="input-field text-xs"
          >
            <option value="">Any</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Year To</label>
          <select
            value={filters.yearTo || ''}
            onChange={(e) => set('yearTo', e.target.value)}
            className="input-field text-xs"
          >
            <option value="">Any</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100">
        <label className="block text-xs font-medium text-slate-600 mb-1">Sort By</label>
        <div className="flex gap-2">
          {[
            { val: 'relevance', label: 'Relevance' },
            { val: 'date', label: 'Date (Newest)' },
            { val: 'citations', label: 'Citations' },
          ].map(({ val, label }) => (
            <button
              key={val}
              onClick={() => set('sortBy', val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filters.sortBy === val
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
