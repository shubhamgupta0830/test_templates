import { useNavigate } from 'react-router-dom';
import { Download, Eye, RefreshCw } from 'lucide-react';
import { exportTestRun } from '../utils/api.js';

const STATUS_STYLES = {
  submitted: 'bg-yellow-100 text-yellow-700',
  running:   'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  failed:    'bg-red-100 text-red-700',
};

function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_STYLES[status] || 'badge-draft'} inline-flex items-center gap-1`}>
      {status === 'running' && <RefreshCw size={11} className="animate-spin" />}
      {status}
    </span>
  );
}

function downloadCSV(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RunHistoryTable({ runs, customerId, filterStatus, onFilterChange }) {
  const navigate = useNavigate();

  async function handleExport(e, runId) {
    e.stopPropagation();
    try {
      const { data } = await exportTestRun(runId);
      downloadCSV(data, `run-${runId}.csv`);
    } catch {
      // silent fail — user can retry
    }
  }

  const filtered = filterStatus ? runs.filter((r) => r.status === filterStatus) : runs;

  return (
    <div>
      {/* Filter bar */}
      <div className="mb-4 flex items-center gap-3">
        <select
          value={filterStatus}
          onChange={(e) => onFilterChange(e.target.value)}
          className="input w-auto text-sm"
        >
          <option value="">All statuses</option>
          <option value="submitted">Submitted</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
        <span className="text-sm text-gray-400">{filtered.length} run{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-left">Scripts</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Triggered By</th>
              <th className="px-4 py-3 text-left w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((run) => (
              <tr
                key={run._id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => navigate(`/customers/${customerId}/runs/${run._id}`)}
              >
                <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                  {new Date(run.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  <div className="space-y-1.5">
                    {run.scriptIds?.slice(0, 3).map((s) => (
                      <div key={s._id || s} className="text-xs leading-tight">
                        <div className="font-medium text-gray-700 truncate max-w-[200px]">{s.title || s}</div>
                        {s.moduleId?.name && (
                          <div className="text-gray-400">{s.moduleId.name}</div>
                        )}
                      </div>
                    ))}
                    {run.scriptIds?.length > 3 && (
                      <div className="text-xs text-gray-400">+{run.scriptIds.length - 3} more</div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={run.status} />
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{run.triggeredBy?.name || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/customers/${customerId}/runs/${run._id}`); }}
                      className="btn-ghost p-1.5 rounded"
                      title="View details"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      onClick={(e) => handleExport(e, run._id)}
                      className="btn-ghost p-1.5 rounded"
                      title="Export CSV"
                    >
                      <Download size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">No runs found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
