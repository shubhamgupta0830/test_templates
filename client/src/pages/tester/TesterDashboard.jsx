import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Clock, CheckCircle, XCircle } from 'lucide-react';
import { getSubmissions } from '../../utils/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function TesterDashboard() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSubmissions()
      .then((r) => setSubmissions(r.data))
      .finally(() => setLoading(false));
  }, []);

  const pending = submissions.filter((s) => s.status === 'pending').length;
  const approved = submissions.filter((s) => s.status === 'approved').length;
  const rejected = submissions.filter((s) => s.status === 'rejected').length;

  const recent = submissions.slice(0, 5);

  const statusBadge = {
    pending: 'badge bg-yellow-100 text-yellow-800',
    approved: 'badge bg-green-100 text-green-800',
    rejected: 'badge bg-red-100 text-red-700',
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.name}</h1>
        <p className="text-sm text-gray-500 mt-1">Submit test scripts for admin review and track their approval status.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="card p-5 flex items-center gap-4">
          <div className="bg-yellow-100 text-yellow-600 rounded-xl p-3">
            <Clock size={22} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{pending}</div>
            <div className="text-sm text-gray-500">Pending Review</div>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="bg-green-100 text-green-600 rounded-xl p-3">
            <CheckCircle size={22} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{approved}</div>
            <div className="text-sm text-gray-500">Approved</div>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="bg-red-100 text-red-500 rounded-xl p-3">
            <XCircle size={22} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{rejected}</div>
            <div className="text-sm text-gray-500">Rejected</div>
          </div>
        </div>
      </div>

      {/* Quick action */}
      <div className="mb-8">
        <Link to="/tester/submit" className="btn-primary text-sm">
          <Send size={15} /> Submit New Script
        </Link>
      </div>

      {/* Recent submissions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">Recent Submissions</h2>
          <Link to="/tester/submissions" className="text-sm text-brand-600 hover:underline">View all</Link>
        </div>
        {loading ? (
          <div className="text-sm text-gray-400">Loading…</div>
        ) : recent.length === 0 ? (
          <div className="card p-8 text-center text-gray-400 text-sm">No submissions yet. Submit your first script!</div>
        ) : (
          <div className="card overflow-hidden">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-left">Module</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recent.map((s) => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{s.title}</td>
                    <td className="px-4 py-3 text-gray-600">{s.moduleId?.name || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.customerId?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={statusBadge[s.status]}>{s.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
