import { useEffect, useState } from 'react';
import { Plus, Trash2, X, Save, ToggleLeft, ToggleRight } from 'lucide-react';
import { getUsers, createUser, updateUser, deleteUser } from '../../utils/api.js';

const ROLE_BADGE = {
  stakeholder: 'badge bg-blue-100 text-blue-700',
  tester:      'badge bg-purple-100 text-purple-700',
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'stakeholder' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const params = roleFilter ? { role: roleFilter } : {};
    const { data } = await getUsers(params);
    setUsers(data);
  }
  useEffect(() => { load(); }, [roleFilter]);

  async function handleAdd(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await createUser(form);
      setShowForm(false); setForm({ name: '', email: '', role: 'stakeholder' }); await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add user');
    } finally { setLoading(false); }
  }

  async function toggleActive(user) {
    await updateUser(user._id, { isActive: !user.isActive });
    await load();
  }

  async function handleDelete(id) {
    if (!confirm('Remove this user from the whitelist?')) return;
    await deleteUser(id); await load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-1">Manage stakeholders and testers. Only whitelisted emails can access the platform.</p>
        </div>
        <button onClick={() => { setShowForm(true); setError(''); }} className="btn-primary text-sm">
          <Plus size={15} /> Add User
        </button>
      </div>

      {/* Role filter tabs */}
      <div className="flex gap-2 mb-5">
        {[['', 'All'], ['stakeholder', 'Stakeholders'], ['tester', 'Testers']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setRoleFilter(val)}
            className={`text-sm px-3 py-1.5 rounded-full font-medium transition-colors border ${
              roleFilter === val
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Access</th>
              <th className="px-4 py-3 text-left">Added</th>
              <th className="px-4 py-3 text-left w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={ROLE_BADGE[u.role] || 'badge bg-gray-100 text-gray-600'}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleActive(u)}
                    className={`flex items-center gap-1.5 text-xs font-medium rounded-full px-2.5 py-1 transition-colors ${
                      u.isActive
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                    title="Toggle access"
                  >
                    {u.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                    {u.isActive ? 'Active' : 'Revoked'}
                  </button>
                </td>
                <td className="px-4 py-3 text-gray-400 text-xs">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(u._id)} className="btn-ghost p-1.5 rounded text-red-500 hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No users whitelisted yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setShowForm(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="font-bold">Whitelist New User</h2>
                <button onClick={() => setShowForm(false)} className="btn-ghost p-1.5 rounded-lg"><X size={16} /></button>
              </div>
              <form onSubmit={handleAdd} className="p-6 space-y-4">
                <div>
                  <label className="label">Full Name <span className="text-red-500">*</span></label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Work Email <span className="text-red-500">*</span></label>
                  <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Role <span className="text-red-500">*</span></label>
                  <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="stakeholder">Stakeholder — view and run approved scripts</option>
                    <option value="tester">Tester — submit scripts for admin approval</option>
                  </select>
                </div>
                {error && <div className="text-sm text-red-600">{error}</div>}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={loading} className="btn-primary">
                    <Save size={14} /> {loading ? 'Adding…' : 'Add User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
