import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Building2, X, Save, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { getCustomers, createCustomer, getTestRuns } from '../utils/api.js';
import Layout from '../components/Layout.jsx';

const EMPTY_FORM = { name: '', description: '', contactEmail: '', industry: '' };

function CustomerCard({ customer, runs }) {
  const total = runs.length;
  const completed = runs.filter((r) => r.status === 'completed').length;
  const failed = runs.filter((r) => r.status === 'failed').length;
  const inProgress = runs.filter((r) => r.status === 'running' || r.status === 'submitted').length;
  const passRate = total > 0 ? Math.round((completed / total) * 100) : null;
  const lastRun = runs[0];

  return (
    <Link
      to={`/customers/${customer._id}`}
      className="card p-5 hover:border-brand-300 hover:shadow-md transition-all group flex flex-col gap-4"
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="bg-brand-50 text-brand-600 rounded-lg p-2 group-hover:bg-brand-100 transition-colors shrink-0">
          <Building2 size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-gray-900 group-hover:text-brand-700 truncate">{customer.name}</h2>
          {customer.industry && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{customer.industry}</span>
          )}
        </div>
      </div>

      {/* Description */}
      {customer.description && (
        <p className="text-sm text-gray-500 line-clamp-2">{customer.description}</p>
      )}

      {/* Stats row */}
      <div className="flex items-center gap-3 text-xs text-gray-500 border-t border-gray-100 pt-3">
        <span className="flex items-center gap-1">
          <CheckCircle2 size={12} className="text-green-500" /> {completed}
        </span>
        <span className="flex items-center gap-1">
          <XCircle size={12} className="text-red-400" /> {failed}
        </span>
        {inProgress > 0 && (
          <span className="flex items-center gap-1">
            <Clock size={12} className="text-blue-400" /> {inProgress} active
          </span>
        )}
        {passRate !== null && (
          <span className="ml-auto font-medium text-gray-700">{passRate}% pass</span>
        )}
        {total === 0 && <span className="ml-auto text-gray-300">No runs yet</span>}
      </div>

      {/* Last run */}
      {lastRun && (
        <div className="text-xs text-gray-400">
          Last run: {new Date(lastRun.createdAt).toLocaleDateString()}
        </div>
      )}
    </Link>
  );
}

export default function CustomerLandingPage() {
  const [customers, setCustomers] = useState([]);
  const [runsMap, setRunsMap] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const { data: custs } = await getCustomers();
      setCustomers(custs);
      // Load recent runs for all customers in parallel
      const runResults = await Promise.all(
        custs.map((c) => getTestRuns({ customerId: c._id, limit: 20 }).catch(() => ({ data: [] })))
      );
      const map = {};
      custs.forEach((c, i) => { map[c._id] = runResults[i].data; });
      setRunsMap(map);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await createCustomer(form);
      setShowForm(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create customer');
    } finally {
      setSaving(false);
    }
  }

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.industry?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="mb-8 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Customers</h1>
          <p className="text-gray-500">Select a customer to manage and run their tests.</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setFormError(''); setShowForm(true); }} className="btn-primary text-sm">
          <Plus size={15} /> Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers…"
          className="input pl-10"
        />
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-gray-400 text-sm">{search ? 'No customers match your search.' : 'No customers yet. Add one to get started.'}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((c) => (
            <CustomerCard key={c._id} customer={c} runs={runsMap[c._id] || []} />
          ))}
        </div>
      )}

      {/* Add Customer Modal */}
      {showForm && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setShowForm(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="font-bold text-gray-900">New Customer</h2>
                <button onClick={() => setShowForm(false)} className="btn-ghost p-1.5 rounded-lg">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-6 space-y-4">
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
                {formError && <div className="text-sm text-red-600">{formError}</div>}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary">
                    <Save size={14} /> {saving ? 'Saving…' : 'Create Customer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
