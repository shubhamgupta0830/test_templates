import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, MessageSquare, Filter } from 'lucide-react';
import { getSubmissions, reviewSubmission, getCustomers, getModules } from '../../utils/api.js';

const STATUS_COLORS = {
  pending:  'badge bg-yellow-100 text-yellow-800',
  approved: 'badge bg-green-100 text-green-800',
  rejected: 'badge bg-red-100 text-red-700',
};

function ReviewModal({ submission, onClose, onDone }) {
  const [action, setAction] = useState('approve');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await reviewSubmission(submission._id, { action, reviewNotes: notes });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || 'Review failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="font-bold text-gray-900">Review Submission</h2>
            <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg text-gray-500 hover:text-gray-700">✕</button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Script</div>
              <div className="text-sm text-gray-900 font-semibold">{submission.title}</div>
              <div className="text-xs text-gray-500 mt-0.5">
                by {submission.submittedBy?.name || '—'} · {submission.moduleId?.name || '—'}
                {submission.customerId ? ` · ${submission.customerId.name}` : ''}
              </div>
            </div>

            <div>
              <label className="label">Decision <span className="text-red-500">*</span></label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setAction('approve')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    action === 'approve'
                      ? 'bg-green-50 border-green-400 text-green-700'
                      : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <CheckCircle size={15} /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => setAction('reject')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    action === 'reject'
                      ? 'bg-red-50 border-red-400 text-red-700'
                      : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <XCircle size={15} /> Reject
                </button>
              </div>
              {action === 'approve' && (
                <p className="text-xs text-green-700 mt-1.5 bg-green-50 rounded px-2 py-1">
                  The script will be automatically added to the approved script library.
                </p>
              )}
            </div>

            <div>
              <label className="label">Review Notes <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                className="input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={action === 'approve' ? 'Any comments for the tester…' : 'Explain what needs to be changed…'}
              />
            </div>

            {error && <div className="text-sm text-red-600">{error}</div>}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button
                type="submit"
                disabled={loading}
                className={action === 'approve' ? 'btn-primary' : 'btn-danger'}
              >
                {loading ? 'Submitting…' : action === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default function AdminSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [modules, setModules] = useState([]);
  const [filterStatus, setFilterStatus] = useState('pending');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getCustomers(), getModules()]).then(([cRes, mRes]) => {
      setCustomers(cRes.data);
      setModules(mRes.data);
    });
  }, []);

  async function load() {
    setLoading(true);
    const params = {};
    if (filterStatus) params.status = filterStatus;
    if (filterCustomer) params.customerId = filterCustomer;
    if (filterModule) params.moduleId = filterModule;
    const { data } = await getSubmissions(params);
    setSubmissions(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, [filterStatus, filterCustomer, filterModule]);

  function toggle(id) {
    setExpanded((prev) => (prev === id ? null : id));
  }

  function handleReviewDone() {
    setReviewing(null);
    setExpanded(null);
    load();
  }

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Script Submissions</h1>
          <p className="text-sm text-gray-500 mt-1">Review and approve test scripts submitted by testers.</p>
        </div>
        {filterStatus === 'pending' && pendingCount > 0 && (
          <span className="badge bg-yellow-100 text-yellow-800 text-sm px-3 py-1">
            {pendingCount} pending
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <Filter size={15} className="text-gray-400" />
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected', ''].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`text-sm px-3 py-1.5 rounded-full font-medium transition-colors border ${
                filterStatus === s
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <select
          value={filterCustomer}
          onChange={(e) => setFilterCustomer(e.target.value)}
          className="input w-auto text-sm"
        >
          <option value="">All Customers</option>
          {customers.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
        <select
          value={filterModule}
          onChange={(e) => setFilterModule(e.target.value)}
          className="input w-auto text-sm"
        >
          <option value="">All Modules</option>
          {modules.map((m) => (
            <option key={m._id} value={m._id}>{m.name}</option>
          ))}
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-sm text-gray-400">Loading…</div>
      ) : submissions.length === 0 ? (
        <div className="card p-10 text-center text-gray-400">No submissions found for these filters.</div>
      ) : (
        <div className="space-y-3">
          {submissions.map((s) => (
            <div key={s._id} className="card overflow-hidden">
              {/* Header */}
              <button
                onClick={() => toggle(s._id)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className={STATUS_COLORS[s.status]}>{s.status}</span>
                  <span className="font-medium text-gray-900 truncate">{s.title}</span>
                </div>
                <div className="flex items-center gap-4 shrink-0 ml-4">
                  <span className="text-xs text-gray-500 hidden sm:block">
                    {s.submittedBy?.name || '—'}
                  </span>
                  <span className="text-xs text-gray-400 hidden md:block">
                    {s.moduleId?.name || '—'}
                    {s.customerId ? ` · ${s.customerId.name}` : ''}
                  </span>
                  <span className="text-xs text-gray-400 hidden lg:block">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                  {expanded === s._id ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </button>

              {/* Expanded */}
              {expanded === s._id && (
                <div className="border-t border-gray-100 px-5 py-5 space-y-4 bg-gray-50/40">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Submitted by</div>
                      <div className="font-medium">{s.submittedBy?.name || '—'}</div>
                      <div className="text-xs text-gray-400">{s.submittedBy?.email}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Module</div>
                      <div className="font-medium">{s.moduleId?.name || '—'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Customer context</div>
                      <div className="font-medium">{s.customerId?.name || 'Not specified'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Submitted on</div>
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
                      <div className="text-xs text-gray-500 mb-1">Script Body</div>
                      <pre className="bg-white border border-gray-200 rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap font-mono overflow-auto max-h-56">
                        {s.scriptText}
                      </pre>
                    </div>
                  )}

                  {s.variables?.length > 0 && (
                    <div>
                      <div className="text-xs text-gray-500 mb-2">Variables ({s.variables.length})</div>
                      <div className="overflow-hidden rounded-lg border border-gray-200">
                        <table className="min-w-full text-xs">
                          <thead className="bg-gray-100 text-gray-500">
                            <tr>
                              <th className="px-3 py-2 text-left">Key</th>
                              <th className="px-3 py-2 text-left">Label</th>
                              <th className="px-3 py-2 text-left">Default</th>
                              <th className="px-3 py-2 text-left">Required</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 bg-white">
                            {s.variables.map((v, i) => (
                              <tr key={i}>
                                <td className="px-3 py-2 font-mono">{v.key}</td>
                                <td className="px-3 py-2">{v.label}</td>
                                <td className="px-3 py-2 text-gray-400">{v.defaultValue || '—'}</td>
                                <td className="px-3 py-2">{v.required ? 'Yes' : 'No'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Existing review result */}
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
                        {s.reviewNotes
                          ? <div className="text-gray-600">{s.reviewNotes}</div>
                          : <div className="text-gray-400 italic">No notes added.</div>}
                      </div>
                    </div>
                  )}

                  {/* Review action */}
                  {s.status === 'pending' && (
                    <div className="flex justify-end">
                      <button
                        onClick={() => setReviewing(s)}
                        className="btn-primary text-sm"
                      >
                        Review this Submission
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Review modal */}
      {reviewing && (
        <ReviewModal
          submission={reviewing}
          onClose={() => setReviewing(null)}
          onDone={handleReviewDone}
        />
      )}
    </div>
  );
}
