import React, { useState, useRef } from 'react';
import { analyzePDF } from '../services/api';
import ContentLabel from '../components/common/ContentLabel';
import { Upload, FileText, AlertCircle, CheckCircle, ExternalLink, ChevronDown, ChevronUp, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const SECTIONS = [
  { key: 'abstract_summary',     label: 'Abstract Summary',       type: 'extracted' },
  { key: 'research_problem',     label: 'Research Problem',       type: 'extracted' },
  { key: 'research_objectives',  label: 'Research Objectives',    type: 'extracted' },
  { key: 'methodology',          label: 'Methodology',            type: 'extracted' },
  { key: 'algorithms_used',      label: 'Algorithms / Models',    type: 'extracted' },
  { key: 'dataset_used',         label: 'Datasets Used',          type: 'extracted' },
  { key: 'experimental_results', label: 'Experimental Results',   type: 'extracted' },
  { key: 'advantages',           label: 'Advantages',             type: 'extracted' },
  { key: 'limitations',          label: 'Limitations',            type: 'extracted' },
  { key: 'future_scope',         label: 'Future Scope',           type: 'extracted' },
];

function SectionCard({ label, content, type, keywords }) {
  const [expanded, setExpanded] = useState(true);
  const isKeywords = Array.isArray(content);
  const isEmpty = !content || (typeof content === 'string' && content.includes('Not explicitly stated'));

  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-medium text-sm text-slate-800">{label}</span>
          <ContentLabel type={type} />
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-100">
          {isKeywords ? (
            <div className="flex flex-wrap gap-1.5 pt-3">
              {content.map((kw) => (
                <span key={kw} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{kw}</span>
              ))}
            </div>
          ) : isEmpty ? (
            <p className="text-sm text-slate-400 italic pt-3">Not explicitly stated in the uploaded document.</p>
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed pt-3 whitespace-pre-wrap">{content}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function Analyzer() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef();

  const handleFile = (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf') return toast.error('Only PDF files are supported.');
    if (f.size > 20 * 1024 * 1024) return toast.error('File size must be under 20 MB.');
    setFile(f); setReport(null); setError(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files[0]);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true); setError(null);
    try {
      const fd = new FormData();
      fd.append('pdf', file);
      const res = await analyzePDF(fd);
      setReport(res.data);
      toast.success('Analysis complete!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Research Paper Analyser</h1>
        <p className="text-sm text-slate-500">Upload a PDF. The AI service extracts text and identifies key sections — no fabrication, purely extractive.</p>
      </div>

      {/* Disclosure notice */}
      <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl mb-6">
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <strong>How this works:</strong> PyMuPDF extracts text from your PDF. A pattern-matching algorithm identifies sections and keywords. 
          All results are labelled <em>Extracted from PDF</em>. Nothing is generated or hallucinated. 
          If the PDF is scanned (image-based), extraction will fail and you'll see an error.
        </div>
      </div>

      {!report && (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-12 text-center cursor-pointer transition-colors mb-4"
        >
          <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
          <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="font-medium text-slate-700 mb-1">Drop your PDF here or click to browse</p>
          <p className="text-sm text-slate-400">Maximum 20 MB · PDF only</p>
        </div>
      )}

      {file && !report && (
        <div className="card p-4 flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          </div>
          <button onClick={handleAnalyze} disabled={loading} className="btn-primary flex items-center gap-2 text-sm">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <FileText className="w-4 h-4" />}
            {loading ? 'Analysing…' : 'Analyse Paper'}
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl mb-4">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-700 text-sm">Analysis failed</p>
            <p className="text-sm text-red-600 mt-0.5">{error}</p>
            {error.includes('scanned') && (
              <p className="text-xs text-red-500 mt-2">This PDF appears to be image-based. OCR (e.g. Tesseract) is required to extract text from scanned documents.</p>
            )}
          </div>
        </div>
      )}

      {report && (
        <div>
          <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl mb-6">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <div className="flex-1">
              <p className="font-semibold text-emerald-800">{report.title}</p>
              <p className="text-xs text-emerald-600 mt-0.5">
                {report.pageCount} pages · {report.wordCount?.toLocaleString()} words extracted
              </p>
            </div>
            <button onClick={() => { setReport(null); setFile(null); }} className="text-xs text-emerald-700 hover:underline">New analysis</button>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-5 text-xs text-slate-600">
            <strong>Disclaimer:</strong> {report.disclaimer}
          </div>

          <div className="space-y-3">
            {SECTIONS.map(({ key, label, type }) => (
              <SectionCard key={key} label={label} content={report.sections?.[key]} type={type} />
            ))}
            {report.sections?.keywords?.length > 0 && (
              <SectionCard label="Extracted Keywords" content={report.sections.keywords} type="extracted" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
