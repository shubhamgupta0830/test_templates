import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';
import { getSubmissions, deleteSubmission } from '../../utils/api.js';

const STATUS_COLORS = {
  pending:  'badge bg-yellow-100 text-yellow-800',
  approved: 'badge bg-green-100 text-green-800',
  rejected: 'badge bg-red-100 text-red-700',
};

export default function TesterSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const params = {};
    if (filter) params.status = filter;
    const { data } = await getSubmissions(params);
    setSubmissions(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, [filter]);

  async function handleDelete(id) {
    if (!confirm('Delete this submission?')) return;
    await deleteSubmission(id);
    setExpanded(null);
    load();
  }

  function toggle(id) {
    setExpanded((prev) => (prev === id ? null : id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Submissions</h1>
          <p className="text-sm text-gray-500 mt-1">Track the status of scripts you've submitted for review.</p>
        </div>
        <Link to="/tester/submit" className="btn-primary text-sm">
          <Plus size={15} /> New Submission
        </Link>
      </div>

      {/* Filter */}
      <div className="mb-5 flex gap-2">
        {['', 'pending', 'approved', 'rejected'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`text-sm px-3 py-1.5 rounded-full font-medium transition-colors border ${
              filter === s
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-gray-400">Loading…</div>
      ) : submissions.length === 0 ? (
        <div className="card p-10 text-center text-gray-400">
          <p className="mb-3">No submissions found.</p>
          <Link to="/tester/submit" className="btn-primary text-sm">Submit your first script</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((s) => (
            <div key={s._id} className="card overflow-hidden">
              {/* Header row */}
              <button
                onClick={() => toggle(s._id)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className={STATUS_COLORS[s.status]}>{s.status}</span>
                  <span className="font-medium text-gray-900 truncate">{s.title}</span>
                </div>
                <div className="flex items-center gap-4 shrink-0 ml-4">
                  <span className="text-xs text-gray-400 hidden sm:block">
                    {s.moduleId?.name || '—'}
                    {s.customerId ? ` · ${s.customerId.name}` : ''}
                  </span>
                  <span className="text-xs text-gray-400 hidden md:block">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                  {expanded === s._id ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </button>

              {/* Expanded detail */}
              {expanded === s._id && (
                <div className="border-t border-gray-100 px-5 py-4 space-y-4 bg-gray-50/50">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Module</div>
                      <div className="font-medium">{s.moduleId?.name || '—'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Customer</div>
                      <div className="font-medium">{s.customerId?.name || 'Not specified'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Submitted</div>
                      <div className="font-medium">{new Date(s.createdAt).toLocaleString()}</div>
                    </div>
                  </div>

                  {s.description && (
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Description</div>
                      <p className="text-sm text-gray-700">{s.description}</p>
                    </div>
                  )}

                  {s.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {s.tags.map((t) => (
                        <span key={t} className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{t}</span>
                      ))}
                    </div>
                  )}

                  {s.scriptText && (
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Script</div>
                      <pre className="bg-white border border-gray-200 rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap font-mono overflow-auto max-h-48">
                        {s.scriptText}
                      </pre>
                    </div>
                  )}

                  {/* Review feedback */}
                  {s.status !== 'pending' && (
                    <div className={`rounded-lg p-3 flex gap-2 text-sm ${
                      s.status === 'approved' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                    }`}>
                      <MessageSquare size={15} className="shrink-0 mt-0.5 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-800 mb-0.5">
                          {s.status === 'approved' ? 'Approved' : 'Rejected'} by {s.reviewedBy?.name || 'Admin'}
                          {s.reviewedAt ? ` on ${new Date(s.reviewedAt).toLocaleDateString()}` : ''}
                        </div>
                        {s.reviewNotes ? (
                          <div className="text-gray-600">{s.reviewNotes}</div>
                        ) : (
                          <div className="text-gray-400 italic">No additional notes.</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {s.status === 'pending' && (
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleDelete(s._id)}
                        className="btn-ghost text-sm text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
