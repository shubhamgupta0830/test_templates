import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Save, Variable, FileText } from 'lucide-react';
import { getScripts, getModules, createScript, updateScript, deleteScript } from '../../utils/api.js';
import { extractTokens } from '../../utils/interpolate.js';

const STATUSES = ['draft', 'approved', 'deprecated'];
const EMPTY_VAR = { key: '', label: '', defaultValue: '', description: '', required: false };

function newVar() { return { ...EMPTY_VAR }; }

export default function AdminScripts() {
  const [scripts, setScripts] = useState([]);
  const [modules, setModules] = useState([]);
  const [filterModule, setFilterModule] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({});
  const [scriptText, setScriptText] = useState('');
  const [variables, setVariables] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('script');

  async function load() {
    const params = {};
    if (filterModule) params.moduleId = filterModule;
    if (filterStatus) params.status = filterStatus;
    const [scriptsRes, modsRes] = await Promise.all([getScripts(params), getModules()]);
    setScripts(scriptsRes.data);
    setModules(modsRes.data);
  }

  useEffect(() => { load(); }, [filterModule, filterStatus]);

  function openCreate() {
    setForm({ title: '', description: '', moduleId: modules[0]?._id || '', status: 'draft', version: '1.0.0', tags: '' });
    setScriptText('');
    setVariables([]);
    setEditId(null);
    setError('');
    setActiveTab('script');
    setShowForm(true);
  }

  function openEdit(script) {
    setForm({
      title: script.title,
      description: script.description,
      moduleId: script.moduleId?._id || script.moduleId,
      status: script.status,
      version: script.version,
      tags: script.tags?.join(', ') || '',
    });
    setScriptText(script.scriptText || '');
    setVariables(script.variables?.length ? script.variables.map((v) => ({ ...v })) : []);
    setEditId(script._id);
    setError('');
    setActiveTab('script');
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        scriptText,
        variables,
      };
      if (editId) {
        await updateScript(editId, payload);
      } else {
        await createScript(payload);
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
    if (!confirm('Delete this test script?')) return;
    await deleteScript(id);
    await load();
  }

  // Variable helpers
  function updateVar(i, field, val) {
    setVariables((prev) => prev.map((v, idx) => idx === i ? { ...v, [field]: val } : v));
  }
  function addVar() { setVariables((prev) => [...prev, newVar()]); }
  function removeVar(i) { setVariables((prev) => prev.filter((_, idx) => idx !== i)); }

  // Tokens detected in the current scriptText (not yet declared in variables[])
  const detectedTokens = extractTokens(scriptText);
  const declaredKeys = new Set(variables.map((v) => v.key));
  const undeclaredTokens = detectedTokens.filter((k) => !declaredKeys.has(k));

  const statusBadge = { draft: 'badge-draft', approved: 'badge-approved', deprecated: 'badge-deprecated' };

  function lineCount(text) {
    return text ? text.split('\n').length : 0;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Test Scripts</h1>
        <button onClick={openCreate} className="btn-primary text-sm"><Plus size={15} /> Add Script</button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <select value={filterModule} onChange={(e) => setFilterModule(e.target.value)} className="input w-auto text-sm">
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input w-auto text-sm">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Title</th>
              <th className="px-4 py-3 text-left">Module</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Lines</th>
              <th className="px-4 py-3 text-left">Tokens</th>
              <th className="px-4 py-3 text-left">Version</th>
              <th className="px-4 py-3 text-left w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {scripts.map((s) => (
              <tr key={s._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{s.title}</td>
                <td className="px-4 py-3 text-gray-500">{s.moduleId?.name || '—'}</td>
                <td className="px-4 py-3">
                  <span className={statusBadge[s.status] || 'badge'}>{s.status}</span>
                </td>
                <td className="px-4 py-3 text-gray-500 tabular-nums">{lineCount(s.scriptText)}</td>
                <td className="px-4 py-3 text-gray-500 tabular-nums">
                  {extractTokens(s.scriptText || '').length}
                </td>
                <td className="px-4 py-3 text-gray-500">{s.version}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(s)} className="btn-ghost p-1.5 rounded"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(s._id)} className="btn-ghost p-1.5 rounded text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {scripts.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No scripts found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showForm && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setShowForm(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between p-6 border-b shrink-0">
                <h2 className="font-bold text-gray-900">{editId ? 'Edit Script' : 'New Script'}</h2>
                <button onClick={() => setShowForm(false)} className="btn-ghost p-1.5 rounded-lg"><X size={16} /></button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                {/* Metadata strip */}
                <div className="p-6 border-b shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label">Title <span className="text-red-500">*</span></label>
                    <input
                      className="input"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Module <span className="text-red-500">*</span></label>
                    <select
                      className="input"
                      value={form.moduleId}
                      onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
                      required
                    >
                      <option value="">Select module</option>
                      {modules.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Status</label>
                    <select
                      className="input"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Version</label>
                    <input
                      className="input"
                      value={form.version}
                      onChange={(e) => setForm({ ...form, version: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">Tags (comma-separated)</label>
                    <input
                      className="input"
                      value={form.tags}
                      onChange={(e) => setForm({ ...form, tags: e.target.value })}
                      placeholder="smoke, regression"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="label">Description</label>
                    <textarea
                      className="input resize-none"
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b shrink-0">
                  {[
                    { id: 'script', label: 'Script Text', icon: FileText },
                    { id: 'variables', label: `Variables (${variables.length})`, icon: Variable },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`flex items-center gap-1.5 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                        activeTab === id
                          ? 'border-brand-600 text-brand-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </div>

                {/* Tab content */}
                <div className="flex-1 overflow-y-auto p-6">

                  {/* ── Script Text tab ─── */}
                  {activeTab === 'script' && (
                    <div>
                      <p className="text-xs text-gray-400 mb-3">
                        Write the test script as plain text. Use{' '}
                        <code className="bg-gray-100 px-1 rounded text-amber-600">{'{{variableName}}'}</code>{' '}
                        to embed variable tokens that stakeholders fill in before execution.
                      </p>
                      <textarea
                        className="input font-mono text-sm resize-none leading-6"
                        rows={18}
                        value={scriptText}
                        onChange={(e) => setScriptText(e.target.value)}
                        placeholder={`Example:

1. Navigate to {{baseUrl}}/login
2. Enter username: {{username}}
3. Enter password: {{password}}
4. Click the "Sign In" button
5. Verify the dashboard page loads
6. Log out using the account menu`}
                        spellCheck={false}
                      />

                      {/* Token summary */}
                      {detectedTokens.length > 0 && (
                        <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <p className="text-xs font-semibold text-amber-700 mb-1.5">
                            Detected tokens ({detectedTokens.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {detectedTokens.map((k) => (
                              <span key={k} className="text-xs bg-white border border-amber-300 text-amber-700 font-mono rounded px-2 py-0.5">
                                {`{{${k}}}`}
                              </span>
                            ))}
                          </div>
                          {undeclaredTokens.length > 0 && (
                            <p className="text-xs text-amber-600 mt-2">
                              {undeclaredTokens.length} token{undeclaredTokens.length > 1 ? 's' : ''} not yet declared as variables —{' '}
                              <button
                                type="button"
                                onClick={() => {
                                  const newVars = undeclaredTokens.map((k) => ({
                                    key: k, label: k, defaultValue: '', description: '', required: false,
                                  }));
                                  setVariables((prev) => [...prev, ...newVars]);
                                  setActiveTab('variables');
                                }}
                                className="underline font-medium"
                              >
                                auto-add to Variables tab
                              </button>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Variables tab ─── */}
                  {activeTab === 'variables' && (
                    <div className="space-y-3">
                      <p className="text-xs text-gray-400 mb-3">
                        Declare metadata for each{' '}
                        <code className="bg-gray-100 px-1 rounded text-amber-600">{'{{token}}'}</code>{' '}
                        in the script. Labels and hints are shown to stakeholders when filling values.
                        Tokens without an entry here still work — they just won't have a friendly label.
                      </p>
                      {variables.length === 0 && (
                        <p className="text-sm text-gray-400 py-4 text-center">
                          No variables declared yet.{' '}
                          {detectedTokens.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                const newVars = undeclaredTokens.map((k) => ({
                                  key: k, label: k, defaultValue: '', description: '', required: false,
                                }));
                                setVariables((prev) => [...prev, ...newVars]);
                              }}
                              className="text-brand-600 underline"
                            >
                              Auto-add {undeclaredTokens.length} from script text
                            </button>
                          ) : (
                            'Add {{tokens}} in the script text first.'
                          )}
                        </p>
                      )}
                      {variables.map((v, i) => (
                        <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-gray-50 rounded-lg p-3 items-end">
                          <div>
                            <label className="label text-xs">Key</label>
                            <input
                              value={v.key}
                              onChange={(e) => updateVar(i, 'key', e.target.value)}
                              className="input text-sm font-mono"
                              placeholder="variableName"
                            />
                          </div>
                          <div>
                            <label className="label text-xs">Label</label>
                            <input
                              value={v.label}
                              onChange={(e) => updateVar(i, 'label', e.target.value)}
                              className="input text-sm"
                              placeholder="Variable Name"
                            />
                          </div>
                          <div>
                            <label className="label text-xs">Default Value</label>
                            <input
                              value={v.defaultValue}
                              onChange={(e) => updateVar(i, 'defaultValue', e.target.value)}
                              className="input text-sm"
                              placeholder="Optional"
                            />
                          </div>
                          <div className="flex gap-2 items-end">
                            <div className="flex-1">
                              <label className="label text-xs">Hint for stakeholder</label>
                              <input
                                value={v.description}
                                onChange={(e) => updateVar(i, 'description', e.target.value)}
                                className="input text-sm"
                                placeholder="e.g. The base URL of the app"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeVar(i)}
                              className="btn-ghost p-2 rounded text-red-400 hover:bg-red-50 mb-0.5"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                      <button type="button" onClick={addVar} className="btn-secondary text-sm">
                        <Plus size={14} /> Add Variable
                      </button>
                    </div>
                  )}

                </div>

                {error && <div className="px-6 pb-2 text-sm text-red-600">{error}</div>}

                <div className="p-6 border-t shrink-0 flex justify-end gap-3">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={loading} className="btn-primary">
                    <Save size={14} /> {loading ? 'Saving…' : 'Save Script'}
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
