/**
 * PaperCard — displays a single academic research paper.
 *
 * INTEGRITY RULES (enforced here):
 * - All displayed data comes directly from the API response (never generated).
 * - "Open Paper" link is only shown when a real URL exists.
 * - Source attribution (arXiv / OpenAlex / Semantic Scholar) is always visible.
 * - Citation counts and DOI are shown only when the API provided them.
 * - Abstract is truncated but never replaced with generated text.
 */
import React, { useState } from 'react';
import {
  ExternalLink, BookmarkPlus, BookmarkCheck, FileSearch,
  Calendar, Users, Quote, Tag, Database
} from 'lucide-react';
import toast from 'react-hot-toast';
import { savePaper, removeSavedPaper } from '../../services/api';

const SOURCE_STYLES = {
  arxiv:            { label: 'arXiv',            className: 'bg-orange-50 text-orange-700 border-orange-200' },
  openalex:         { label: 'OpenAlex',          className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  semantic_scholar: { label: 'Semantic Scholar',  className: 'bg-blue-50 text-blue-700 border-blue-200' },
  upload:           { label: 'Uploaded',          className: 'bg-slate-50 text-slate-700 border-slate-200' },
};

const CATEGORY_COLORS = {
  'Machine Learning':       'bg-blue-50 text-blue-700',
  'Deep Learning':          'bg-violet-50 text-violet-700',
  'Artificial Intelligence':'bg-indigo-50 text-indigo-700',
  'Cybersecurity':          'bg-red-50 text-red-700',
  'Data Science':           'bg-teal-50 text-teal-700',
  'Cloud Computing':        'bg-sky-50 text-sky-700',
  'MLOps':                  'bg-purple-50 text-purple-700',
  'Software Engineering':   'bg-amber-50 text-amber-700',
  'Other':                  'bg-slate-50 text-slate-700',
};

export default function PaperCard({ paper, onAnalyze, onSelect, isSelected, savedInitially = false }) {
  const [saved, setSaved] = useState(savedInitially);
  const [savingLoading, setSavingLoading] = useState(false);

  const sourceStyle = SOURCE_STYLES[paper.source] || SOURCE_STYLES.openalex;
  const catColor = CATEGORY_COLORS[paper.category] || CATEGORY_COLORS['Other'];

  const truncateAbstract = (text, maxChars = 220) => {
    if (!text) return null;
    if (text.length <= maxChars) return text;
    return text.slice(0, maxChars).trimEnd() + '…';
  };

  const handleSave = async () => {
    if (savingLoading) return;
    setSavingLoading(true);
    try {
      if (saved) {
        await removeSavedPaper(paper.paperId);
        setSaved(false);
        toast.success('Removed from saved papers');
      } else {
        await savePaper({ paperId: paper.paperId, paperData: paper });
        setSaved(true);
        toast.success('Paper saved');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingLoading(false);
    }
  };

  return (
    <div className={`card p-5 hover:shadow-card-hover transition-all ${isSelected ? 'ring-2 ring-blue-500' : ''}`}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex flex-wrap gap-2 items-center">
          {/* Source badge — always shown */}
          <span className={`badge border ${sourceStyle.className}`}>
            <Database className="w-3 h-3 mr-1" />
            {sourceStyle.label}
          </span>
          {/* Category */}
          {paper.category && paper.category !== 'Other' && (
            <span className={`badge ${catColor}`}>{paper.category}</span>
          )}
        </div>

        {/* Select checkbox for compare/gap */}
        {onSelect && (
          <input
            type="checkbox"
            checked={!!isSelected}
            onChange={() => onSelect(paper)}
            className="mt-1 w-4 h-4 accent-blue-600 cursor-pointer flex-shrink-0"
            title="Select for comparison"
          />
        )}
      </div>

      {/* Title — original from API */}
      <h3 className="font-semibold text-slate-900 mb-2 leading-snug text-sm">
        {paper.title}
      </h3>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mb-3">
        {paper.authors?.length > 0 && (
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {paper.authors.slice(0, 3).join(', ')}
            {paper.authors.length > 3 && ` +${paper.authors.length - 3} more`}
          </span>
        )}
        {paper.publicationYear && (
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {paper.publicationYear}
          </span>
        )}
        {typeof paper.citationCount === 'number' && paper.citationCount > 0 && (
          <span className="flex items-center gap-1">
            <Quote className="w-3 h-3" />
            {paper.citationCount.toLocaleString()} citations
          </span>
        )}
        {paper.doi && (
          <span className="flex items-center gap-1 font-mono">
            DOI: {paper.doi.slice(0, 25)}{paper.doi.length > 25 ? '…' : ''}
          </span>
        )}
      </div>

      {/* Abstract — verbatim from API, truncated only for display */}
      {paper.abstract ? (
        <div className="mb-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            {truncateAbstract(paper.abstract)}
          </p>
          <p className="text-xs text-slate-400 mt-1 italic">
            Abstract from {sourceStyle.label} — original paper content
          </p>
        </div>
      ) : (
        <p className="text-xs text-slate-400 italic mb-4">Abstract not available from this source.</p>
      )}

      {/* Keywords */}
      {paper.keywords?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {paper.keywords.slice(0, 5).map((kw) => (
            <span key={kw} className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">
              <Tag className="w-2.5 h-2.5" />{kw}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
        {/* Open original paper — only shown when real URL exists */}
        {paper.externalUrl ? (
          <a
            href={paper.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Original Paper
          </a>
        ) : (
          <span className="text-xs text-slate-400">No URL available</span>
        )}

        <div className="ml-auto flex items-center gap-2">
          {onAnalyze && (
            <button
              onClick={() => onAnalyze(paper)}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors"
            >
              <FileSearch className="w-3.5 h-3.5" />
              Analyze
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={savingLoading}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
              saved
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
