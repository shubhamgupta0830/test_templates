import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Save } from 'lucide-react';
import { getModules, createModule, updateModule, deleteModule } from '../../utils/api.js';

const EMPTY = { name: '', description: '', icon: 'Box', category: '' };

export default function AdminModules() {
  const [modules, setModules] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const { data } = await getModules();
    setModules(data);
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setForm(EMPTY);
    setEditId(null);
    setError('');
    setShowForm(true);
  }

  function openEdit(mod) {
    setForm({ name: mod.name, description: mod.description, icon: mod.icon, category: mod.category });
    setEditId(mod._id);
    setError('');
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (editId) {
        await updateModule(editId, form);
      } else {
        await createModule(form);
      }
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this module? This will not delete its scripts.')) return;
    await deleteModule(id);
    await load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Modules</h1>
        <button onClick={openCreate} className="btn-primary text-sm">
          <Plus size={15} /> Add Module
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Icon</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-left w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {modules.map((mod) => (
              <tr key={mod._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{mod.name}</td>
                <td className="px-4 py-3 text-gray-500">{mod.category || '—'}</td>
                <td className="px-4 py-3 text-gray-500 font-mono text-xs">{mod.icon}</td>
                <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{mod.description || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(mod)} className="btn-ghost p-1.5 rounded"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(mod._id)} className="btn-ghost p-1.5 rounded text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {modules.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No modules yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showForm && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setShowForm(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="font-bold text-gray-900">{editId ? 'Edit Module' : 'New Module'}</h2>
                <button onClick={() => setShowForm(false)} className="btn-ghost p-1.5 rounded-lg"><X size={16} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Name <span className="text-red-500">*</span></label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Category</label>
                  <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Finance, HR, CRM" />
                </div>
                <div>
                  <label className="label">Icon (lucide icon name)</label>
                  <input className="input font-mono" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="Box" />
                </div>
                <div>
                  <label className="label">Description</label>
                  <textarea className="input resize-none" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                {error && <div className="text-sm text-red-600">{error}</div>}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={loading} className="btn-primary">
                    <Save size={14} /> {loading ? 'Saving…' : 'Save'}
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
