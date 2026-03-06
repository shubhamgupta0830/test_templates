import { useState } from 'react';
import { Play, X, AlertTriangle, CheckCircle2, Variable } from 'lucide-react';
import { useCustomer } from '../context/CustomerContext.jsx';
import { getConfig, executeTestRun } from '../utils/api.js';
import { extractTokens } from '../utils/interpolate.js';

/**
 * Given a script, returns the union of declared variables and any extra tokens
 * found in scriptText that aren't already in variables[].
 */
function resolvedVarsForScript(script) {
  const declared = script.variables || [];
  const declaredKeys = new Set(declared.map((v) => v.key));
  const textTokens = extractTokens(script.scriptText || '');
  const extra = textTokens
    .filter((k) => !declaredKeys.has(k))
    .map((k) => ({ key: k, label: k, defaultValue: '', description: '', required: false }));
  return [...declared, ...extra];
}

export default function ExecutePanel({ selectedScripts, onClear }) {
  const { activeCustomer } = useCustomer();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [showVarModal, setShowVarModal] = useState(false);
  const [varOverrides, setVarOverrides] = useState({});

  // Collect all variables (declared + text tokens) across selected scripts
  const allVars = selectedScripts.flatMap((s) =>
    resolvedVarsForScript(s).map((v) => ({ ...v, scriptId: s._id, scriptTitle: s.title }))
  );
  const hasVars = allVars.length > 0;

  async function handleRun() {
    if (!activeCustomer) {
      setError('Please select a customer before running.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      // Load saved configs per script for prefilling
      const customerVarOverrides = {};
      for (const script of selectedScripts) {
        try {
          const { data } = await getConfig(activeCustomer._id, script._id);
          if (data.variableValues) {
            customerVarOverrides[script._id] = data.variableValues;
          }
        } catch {
          // no saved config — that's fine
        }
      }

      // Merge with any manual overrides from the modal
      const finalOverrides = { ...customerVarOverrides };
      for (const [scriptId, vals] of Object.entries(varOverrides)) {
        finalOverrides[scriptId] = { ...(finalOverrides[scriptId] || {}), ...vals };
      }

      const { data } = await executeTestRun({
        customerId: activeCustomer._id,
        scriptIds: selectedScripts.map((s) => s._id),
        variableOverrides: finalOverrides,
      });

      setResult(data);
      setShowVarModal(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Execution failed');
    } finally {
      setLoading(false);
    }
  }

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
        <button
          onClick={() => { setResult(null); onClear(); }}
          className="btn-secondary text-sm"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-2xl px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="font-semibold text-gray-900">
            {selectedScripts.length} script{selectedScripts.length !== 1 ? 's' : ''} selected
          </div>
          {activeCustomer ? (
            <span className="text-sm text-gray-500">for <strong>{activeCustomer.name}</strong></span>
          ) : (
            <span className="text-sm text-amber-600 flex items-center gap-1">
              <AlertTriangle size={13} /> No customer selected
            </span>
          )}
        </div>

        {error && <div className="text-sm text-red-600 flex-1 text-center">{error}</div>}

        <div className="flex items-center gap-2">
          {hasVars && (
            <button onClick={() => setShowVarModal(true)} className="btn-secondary text-sm">
              <Variable size={14} /> Configure Variables
            </button>
          )}
          <button
            onClick={handleRun}
            disabled={loading || !activeCustomer}
            className="btn-primary text-sm"
          >
            <Play size={14} /> {loading ? 'Running…' : 'Run Selected'}
          </button>
          <button onClick={onClear} className="btn-ghost p-2 rounded-lg">
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Variable override modal */}
      {showVarModal && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setShowVarModal(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="font-bold text-gray-900">Configure Variables</h2>
                <button onClick={() => setShowVarModal(false)} className="btn-ghost p-1.5 rounded-lg">
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {selectedScripts.map((script) => {
                  const vars = resolvedVarsForScript(script);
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
                              value={varOverrides[script._id]?.[v.key] ?? ''}
                              onChange={(e) =>
                                setVarOverrides((prev) => ({
                                  ...prev,
                                  [script._id]: { ...(prev[script._id] || {}), [v.key]: e.target.value },
                                }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="p-6 border-t flex justify-end gap-3">
                <button onClick={() => setShowVarModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={handleRun} disabled={loading} className="btn-primary">
                  <Play size={14} /> {loading ? 'Running…' : 'Run Now'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
