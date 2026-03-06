import { useEffect, useState } from 'react';
import { Box, FileCode2, Building2, Users, PlayCircle } from 'lucide-react';
import { getModules, getScripts, getCustomers, getUsers, getTestRuns } from '../../utils/api.js';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={22} />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value ?? '—'}</div>
        <div className="text-sm text-gray-500">{label}</div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [recentRuns, setRecentRuns] = useState([]);

  useEffect(() => {
    Promise.all([getModules(), getScripts(), getCustomers(), getUsers(), getTestRuns({ limit: 5 })]).then(
      ([mods, scripts, customers, users, runs]) => {
        setStats({
          modules: mods.data.length,
          scripts: scripts.data.length,
          customers: customers.data.length,
          users: users.data.length,
        });
        setRecentRuns(runs.data);
      }
    );
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Box} label="Modules" value={stats.modules} color="bg-blue-50 text-blue-600" />
        <StatCard icon={FileCode2} label="Test Scripts" value={stats.scripts} color="bg-purple-50 text-purple-600" />
        <StatCard icon={Building2} label="Customers" value={stats.customers} color="bg-green-50 text-green-600" />
        <StatCard icon={Users} label="Whitelisted Users" value={stats.users} color="bg-orange-50 text-orange-600" />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <PlayCircle size={18} /> Recent Test Runs
        </h2>
        {recentRuns.length === 0 ? (
          <div className="text-sm text-gray-400">No test runs yet.</div>
        ) : (
          <div className="card overflow-hidden">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Scripts</th>
                  <th className="px-4 py-3 text-left">By</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentRuns.map((run) => (
                  <tr key={run._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{run.customerId?.name || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{run.scriptIds?.length || 0} scripts</td>
                    <td className="px-4 py-3 text-gray-500">{run.triggeredBy?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${run.status === 'submitted' ? 'badge-draft' : 'badge-approved'}`}>
                        {run.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {new Date(run.createdAt).toLocaleString()}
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
