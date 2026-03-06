import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, Save, ExternalLink } from 'lucide-react';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../../utils/api.js';

const EMPTY = { name: '', description: '', contactEmail: '', industry: '' };

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const { data } = await getCustomers();
    setCustomers(data);
  }
  useEffect(() => { load(); }, []);

  function openCreate() {
    setForm(EMPTY); setEditId(null); setError(''); setShowForm(true);
  }
  function openEdit(c) {
    setForm({ name: c.name, description: c.description, contactEmail: c.contactEmail, industry: c.industry });
    setEditId(c._id); setError(''); setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      editId ? await updateCustomer(editId, form) : await createCustomer(form);
      setShowForm(false); await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally { setLoading(false); }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this customer?')) return;
    await deleteCustomer(id); await load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        <button onClick={openCreate} className="btn-primary text-sm"><Plus size={15} /> Add Customer</button>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Industry</th>
              <th className="px-4 py-3 text-left">Contact Email</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-left w-32">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((c) => (
              <tr key={c._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3 text-gray-500">{c.industry || '—'}</td>
                <td className="px-4 py-3 text-gray-500">{c.contactEmail || '—'}</td>
                <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{c.description || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <Link to={`/customers/${c._id}`} className="btn-ghost p-1.5 rounded" title="Manage customer"><ExternalLink size={14} /></Link>
                    <button onClick={() => openEdit(c)} className="btn-ghost p-1.5 rounded"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(c._id)} className="btn-ghost p-1.5 rounded text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No customers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setShowForm(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="font-bold">{editId ? 'Edit Customer' : 'New Customer'}</h2>
                <button onClick={() => setShowForm(false)} className="btn-ghost p-1.5 rounded-lg"><X size={16} /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Name <span className="text-red-500">*</span></label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Industry</label>
                  <input className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g. Healthcare, Retail" />
                </div>
                <div>
                  <label className="label">Contact Email</label>
                  <input type="email" className="input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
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
