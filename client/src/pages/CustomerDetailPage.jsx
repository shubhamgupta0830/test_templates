import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Search, Play, X, Variable, AlertTriangle, CheckCircle2,
  LayoutDashboard, FlaskConical, History, Settings2,
} from 'lucide-react';
import {
  getCustomer, getModules, getScripts, getTestRuns, getConfig, executeTestRun, saveConfig,
} from '../utils/api.js';
import { extractTokens } from '../utils/interpolate.js';
import Layout from '../components/Layout.jsx';
import ModuleAccordion from '../components/ModuleAccordion.jsx';
import RunHistoryTable from '../components/RunHistoryTable.jsx';
import CustomerStatsCards from '../components/CustomerStatsCards.jsx';
import VariablePresetsPanel from '../components/VariablePresetsPanel.jsx';
import ScriptDetailDrawer from '../components/ScriptDetailDrawer.jsx';

const TABS = [
  { key: 'tests',     label: 'Tests',     icon: FlaskConical },
  { key: 'runs',      label: 'Run History', icon: History },
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'variables', label: 'Variables', icon: Settings2 },
];

// --- Variable override modal ---
function VarModal({ selectedScripts, onClose, onRun, varValues, onVarChange }) {
  const [loading, setLoading] = useState(false);

  function resolvedVars(script) {
    const declared = script.variables || [];
    const declaredKeys = new Set(declared.map((v) => v.key));
    const textTokens = extractTokens(script.scriptText || '').filter((k) => !declaredKeys.has(k));
    return [
      ...declared,
      ...textTokens.map((k) => ({ key: k, label: k, defaultValue: '', required: false })),
    ];
  }

  async function handleRun() {
    setLoading(true);
    try {
      await onRun();
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col">
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="font-bold text-gray-900">Configure Variables</h2>
            <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg"><X size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {selectedScripts.map((script) => {
              const vars = resolvedVars(script);
              if (!vars.length) return null;
              return (
                <div key={script._id}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">{script.title}</h3>
                  <div className="space-y-3">
                    {vars.map((v) => (
                      <div key={v.key}>
                        <label className="label">{v.label}</label>
                        <input
                          className="input text-sm"
                          placeholder={v.defaultValue || `{{${v.key}}}`}
                          value={varValues[script._id]?.[v.key] ?? ''}
                          onChange={(e) => onVarChange(script._id, v.key, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="p-6 border-t flex justify-end gap-3">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button onClick={handleRun} disabled={loading} className="btn-primary">
              <Play size={14} /> {loading ? 'Running…' : 'Run Now'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// --- Sticky execute bar ---
function ExecuteBar({ selectedScripts, onClear, onRun, onConfigureVars, loading, error, result }) {
  const hasVars = selectedScripts.some((s) => (s.variables?.length || 0) > 0 || s.scriptText?.includes('{{'));

  if (result) {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 bg-green-50 border-t border-green-200 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-green-800">
          <CheckCircle2 size={20} />
          <div>
            <div className="font-semibold">Test run submitted!</div>
            <div className="text-sm text-green-600">Run ID: {result.runId} · Status: {result.status}</div>
          </div>
        </div>
        <button onClick={onClear} className="btn-secondary text-sm">Done</button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-2xl px-6 py-4 flex items-center justify-between gap-4">
      <div className="font-semibold text-gray-900">
        {selectedScripts.length} script{selectedScripts.length !== 1 ? 's' : ''} selected
      </div>
      {error && <div className="text-sm text-red-600 flex-1 text-center">{error}</div>}
      <div className="flex items-center gap-2">
        {hasVars && (
          <button onClick={onConfigureVars} className="btn-secondary text-sm">
            <Variable size={14} /> Configure Variables
          </button>
        )}
        <button onClick={() => onRun()} disabled={loading} className="btn-primary text-sm">
          <Play size={14} /> {loading ? 'Running…' : 'Run Selected'}
        </button>
        <button onClick={onClear} className="btn-ghost p-2 rounded-lg"><X size={16} /></button>
      </div>
    </div>
  );
}

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('tests');
  const [customer, setCustomer] = useState(null);
  const [modules, setModules] = useState([]);
  const [scripts, setScripts] = useState([]);
  const [runs, setRuns] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [activeScript, setActiveScript] = useState(null);
  const [showVarModal, setShowVarModal] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [execError, setExecError] = useState('');
  const [execResult, setExecResult] = useState(null);
  const [varValues, setVarValues] = useState({}); // { [scriptId]: { [key]: value } }
  const pollRef = useRef(null);

  async function loadRuns() {
    const { data } = await getTestRuns({ customerId: id, limit: 100 });
    setRuns(data);
    return data;
  }

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [custRes, modsRes, scriptsRes] = await Promise.all([
          getCustomer(id),
          getModules(),
          getScripts({ status: 'approved' }),
        ]);
        setCustomer(custRes.data);
        setModules(modsRes.data);
        const loadedScripts = scriptsRes.data;
        setScripts(loadedScripts);
        await loadRuns();

        // Initialize shared variable values from defaults, then overlay saved configs
        const initial = {};
        for (const script of loadedScripts) {
          initial[script._id] = {};
          for (const v of script.variables || []) {
            if (v.defaultValue) initial[script._id][v.key] = v.defaultValue;
          }
          try {
            const { data } = await getConfig(id, script._id);
            if (data.variableValues) {
              initial[script._id] = { ...initial[script._id], ...data.variableValues };
            }
          } catch { /* no saved config */ }
        }
        setVarValues(initial);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [id]);

  // Poll for live run updates when any run is in progress
  useEffect(() => {
    const hasActive = runs.some((r) => r.status === 'submitted' || r.status === 'running');
    if (hasActive && !pollRef.current) {
      pollRef.current = setInterval(loadRuns, 10_000);
    }
    if (!hasActive && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    };
  }, [runs]);

  function setScriptVar(scriptId, key, value) {
    setVarValues((prev) => ({
      ...prev,
      [scriptId]: { ...(prev[scriptId] || {}), [key]: value },
    }));
  }

  async function saveScriptVars(scriptId) {
    await saveConfig(id, scriptId, varValues[scriptId] || {});
  }

  function toggleScript(scriptId) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(scriptId) ? next.delete(scriptId) : next.add(scriptId);
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
    setExecResult(null);
    setExecError('');
  }

  async function handleRun() {
    setExecError('');
    setExecuting(true);
    try {
      const { data } = await executeTestRun({
        customerId: id,
        scriptIds: [...selected],
        variableOverrides: varValues,
      });
      setExecResult(data);
      setShowVarModal(false);
      await loadRuns();
      setTab('runs');
    } catch (err) {
      setExecError(err.response?.data?.message || 'Execution failed');
    } finally {
      setExecuting(false);
    }
  }

  const selectedScripts = scripts.filter((s) => selected.has(s._id));

  if (loading) {
    return (
      <Layout>
        <div className="text-gray-400 text-sm">Loading…</div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Breadcrumb */}
      <div className="mb-2">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft size={14} /> All Customers
        </Link>
      </div>

      {/* Customer header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{customer?.name}</h1>
        {customer?.industry && (
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full mr-2">{customer.industry}</span>
        )}
        {customer?.contactEmail && (
          <span className="text-xs text-gray-400">{customer.contactEmail}</span>
        )}
        {customer?.description && (
          <p className="text-gray-500 mt-1 text-sm">{customer.description}</p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6 gap-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === key
                ? 'border-brand-500 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'tests' && (
        <div>
          {/* Search bar */}
          <div className="relative mb-5 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scripts or tags…"
              className="input pl-9 text-sm"
            />
          </div>

          {selected.size > 0 && (
            <div className="mb-4 flex items-center gap-2 text-sm text-brand-600 font-medium">
              <CheckCircle2 size={15} />
              {selected.size} script{selected.size !== 1 ? 's' : ''} selected
              <button onClick={clearSelection} className="text-gray-400 hover:text-gray-600 ml-1">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="pb-24">
            <ModuleAccordion
              modules={modules}
              scripts={scripts}
              selected={selected}
              onToggle={toggleScript}
              onViewDetails={setActiveScript}
              searchTerm={search}
            />
          </div>
        </div>
      )}

      {tab === 'runs' && (
        <RunHistoryTable
          runs={runs}
          customerId={id}
          filterStatus={filterStatus}
          onFilterChange={setFilterStatus}
        />
      )}

      {tab === 'dashboard' && (
        <CustomerStatsCards runs={runs} />
      )}

      {tab === 'variables' && (
        <VariablePresetsPanel
          modules={modules}
          scripts={scripts}
          customerId={id}
          varValues={varValues}
          onVarChange={setScriptVar}
          onSave={saveScriptVars}
        />
      )}

      {/* Script detail modal */}
      {activeScript && (
        <ScriptDetailDrawer
          script={activeScript}
          onClose={() => setActiveScript(null)}
          varValues={varValues[activeScript._id] || {}}
          onVarChange={(key, value) => setScriptVar(activeScript._id, key, value)}
          onSave={() => saveScriptVars(activeScript._id)}
        />
      )}

      {/* Variable modal */}
      {showVarModal && (
        <VarModal
          selectedScripts={selectedScripts}
          onClose={() => setShowVarModal(false)}
          onRun={handleRun}
          varValues={varValues}
          onVarChange={setScriptVar}
        />
      )}

      {/* Sticky execute bar */}
      {(selected.size > 0 || execResult) && tab === 'tests' && (
        <ExecuteBar
          selectedScripts={selectedScripts}
          onClear={clearSelection}
          onRun={handleRun}
          onConfigureVars={() => setShowVarModal(true)}
          loading={executing}
          error={execError}
          result={execResult}
        />
      )}
    </Layout>
  );
}
