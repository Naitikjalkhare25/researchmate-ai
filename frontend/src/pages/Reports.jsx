import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getReports, deleteReport } from '../services/api';
import EmptyState from '../components/common/EmptyState';
import { InlineSpinner } from '../components/common/Spinner';
import { FileBarChart, Trash2, Eye, AlertCircle, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getReports()
      .then((r) => setReports(r.data.reports || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this report?')) return;
    try {
      await deleteReport(id);
      setReports((prev) => prev.filter((r) => r._id !== id));
      toast.success('Report deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
          <FileBarChart className="w-6 h-6 text-violet-500" /> Analysis Reports
        </h1>
        <p className="text-sm text-slate-500">Reports from your PDF analyses. All content is extracted from real documents.</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {loading && <InlineSpinner text="Loading reports…" />}

      {!loading && reports.length === 0 && (
        <EmptyState
          icon="file"
          title="No analysis reports yet"
          description="Upload a research paper PDF to generate a structured analysis report."
          action={<Link to="/analyze" className="btn-primary text-sm">Analyse a Paper</Link>}
        />
      )}

      {!loading && reports.length > 0 && (
        <div className="grid gap-4">
          {reports.map((r) => (
            <div key={r._id} className="card p-5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-violet-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">{r.paperTitle || r.fileName}</h3>
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                    <span>{new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    {r.pageCount > 0 && <span>{r.pageCount} pages</span>}
                    {r.wordCount > 0 && <span>{r.wordCount.toLocaleString()} words</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Link to={`/reports/${r._id}`} className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                  <Eye className="w-3.5 h-3.5" /> View
                </Link>
                <button onClick={() => handleDelete(r._id)} className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
