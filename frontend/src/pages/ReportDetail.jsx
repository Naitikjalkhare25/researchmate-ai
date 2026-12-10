import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getReport } from '../services/api';
import ContentLabel from '../components/common/ContentLabel';
import { InlineSpinner } from '../components/common/Spinner';
import { ArrowLeft, FileText, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

const SECTIONS = [
  { key: 'abstract_summary',     label: 'Abstract Summary' },
  { key: 'research_problem',     label: 'Research Problem' },
  { key: 'research_objectives',  label: 'Research Objectives' },
  { key: 'methodology',          label: 'Methodology' },
  { key: 'algorithms_used',      label: 'Algorithms / Models' },
  { key: 'dataset_used',         label: 'Datasets Used' },
  { key: 'experimental_results', label: 'Experimental Results' },
  { key: 'advantages',           label: 'Advantages' },
  { key: 'limitations',          label: 'Limitations' },
  { key: 'future_scope',         label: 'Future Scope' },
];

function Section({ label, content }) {
  const [open, setOpen] = useState(true);
  const isKeywords = Array.isArray(content);
  const isEmpty = !content || (typeof content === 'string' && content.includes('Not explicitly stated'));

  return (
    <div className="card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm text-slate-800">{label}</span>
          <ContentLabel type="extracted" />
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>
      {open && (
        <div className="px-4 pb-4 border-t border-slate-100 pt-3">
          {isKeywords ? (
            <div className="flex flex-wrap gap-1.5">
              {content.map((kw) => <span key={kw} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{kw}</span>)}
            </div>
          ) : isEmpty ? (
            <p className="text-sm text-slate-400 italic">Not explicitly stated in the document.</p>
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{content}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReportDetail() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getReport(id)
      .then((r) => setReport(r.data.report))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <InlineSpinner text="Loading report…" />;

  if (error) return (
    <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
      <AlertCircle className="w-4 h-4" /> {error}
    </div>
  );

  return (
    <div>
      <Link to="/reports" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-5 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to reports
      </Link>

      <div className="flex items-start gap-4 mb-6">
        <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center flex-shrink-0">
          <FileText className="w-6 h-6 text-violet-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">{report.paperTitle || report.fileName}</h1>
          <div className="flex flex-wrap gap-3 mt-1 text-xs text-slate-500">
            <span>Analysed: {new Date(report.createdAt).toLocaleDateString()}</span>
            {report.pageCount > 0 && <span>{report.pageCount} pages</span>}
            {report.wordCount > 0 && <span>{report.wordCount.toLocaleString()} words</span>}
          </div>
        </div>
      </div>

      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-5 text-xs text-slate-600">
        <strong>Analysis method:</strong> Extractive only. Text was extracted using PyMuPDF and sections identified by pattern matching.
        No content was generated or paraphrased. All text is from the original document.
      </div>

      <div className="space-y-3">
        {SECTIONS.map(({ key, label }) => (
          <Section key={key} label={label} content={report.analysis?.[key]} />
        ))}
        {report.analysis?.keywords?.length > 0 && (
          <Section label="Extracted Keywords" content={report.analysis.keywords} />
        )}
      </div>
    </div>
  );
}
