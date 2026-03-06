import { useEffect, useState } from 'react';
import { getTestRuns } from '../../utils/api.js';
import { getCustomers } from '../../utils/api.js';

export default function AdminTestRuns() {
  const [runs, setRuns] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filterCustomer, setFilterCustomer] = useState('');

  useEffect(() => {
    getCustomers().then((r) => setCustomers(r.data));
  }, []);

  useEffect(() => {
    const params = { limit: 100 };
    if (filterCustomer) params.customerId = filterCustomer;
    getTestRuns(params).then((r) => setRuns(r.data));
  }, [filterCustomer]);

  const statusColor = {
    submitted: 'badge-draft',
    running: 'bg-blue-100 text-blue-700',
    completed: 'badge-approved',
    failed: 'bg-red-100 text-red-700',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Test Runs</h1>
      </div>

      <div className="mb-5">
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
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Customer</th>
              <th className="px-4 py-3 text-left">Scripts Run</th>
              <th className="px-4 py-3 text-left">Triggered By</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {runs.map((run) => (
              <tr key={run._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{run.customerId?.name || '—'}</td>
                <td className="px-4 py-3 text-gray-600">
                  <div className="space-y-1.5">
                    {run.scriptIds?.map((s) => (
                      <div key={s._id || s} className="text-xs leading-tight">
                        <div className="font-medium text-gray-700">{s.title || s}</div>
                        {s.moduleId?.name && (
                          <div className="text-gray-400">{s.moduleId.name}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-500">{run.triggeredBy?.name || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${statusColor[run.status] || 'badge-draft'}`}>{run.status}</span>
                </td>
                <td className="px-4 py-3 text-gray-400 text-xs">
                  {new Date(run.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {runs.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No test runs yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
