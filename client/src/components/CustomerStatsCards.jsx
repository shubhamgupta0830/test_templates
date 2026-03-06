import { PlayCircle, CheckCircle2, XCircle, Clock } from 'lucide-react';

const STATUS_STYLES = {
  submitted: 'bg-yellow-100 text-yellow-700',
  running:   'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  failed:    'bg-red-100 text-red-700',
};

export default function CustomerStatsCards({ runs }) {
  const total = runs.length;
  const completed = runs.filter((r) => r.status === 'completed').length;
  const failed = runs.filter((r) => r.status === 'failed').length;
  const running = runs.filter((r) => r.status === 'running' || r.status === 'submitted').length;
  const passRate = total > 0 ? Math.round((completed / total) * 100) : null;
  const lastRun = runs[0];

  const stats = [
    { label: 'Total Runs', value: total, icon: PlayCircle, color: 'text-brand-600 bg-brand-50' },
    { label: 'Completed', value: completed, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
    { label: 'Failed', value: failed, icon: XCircle, color: 'text-red-600 bg-red-50' },
    { label: 'In Progress', value: running, icon: Clock, color: 'text-blue-600 bg-blue-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className={`inline-flex p-2 rounded-lg ${color} mb-3`}>
              <Icon size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">{value}</div>
            <div className="text-sm text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Pass rate bar */}
      {total > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Pass Rate</span>
            <span className="text-sm font-bold text-gray-900">{passRate}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className="h-3 rounded-full bg-green-500 transition-all"
              style={{ width: `${passRate}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>{completed} passed</span>
            <span>{failed} failed</span>
          </div>
        </div>
      )}

      {/* Last run info */}
      {lastRun && (
        <div className="card p-5">
          <div className="text-sm font-medium text-gray-700 mb-3">Last Run</div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-gray-500 mb-1">{new Date(lastRun.createdAt).toLocaleString()}</div>
              <div className="text-sm text-gray-600">
                {lastRun.scriptIds?.length || 0} script{lastRun.scriptIds?.length !== 1 ? 's' : ''}
                {lastRun.triggeredBy?.name && ` · by ${lastRun.triggeredBy.name}`}
              </div>
            </div>
            <span className={`badge ${STATUS_STYLES[lastRun.status] || 'badge-draft'} shrink-0`}>
              {lastRun.status}
            </span>
          </div>
        </div>
      )}

      {total === 0 && (
        <div className="card p-8 text-center text-gray-400 text-sm">No runs yet for this customer.</div>
      )}
    </div>
  );
}
