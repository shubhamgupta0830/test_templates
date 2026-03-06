import { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { getScript } from '../utils/api.js';
import { extractTokens } from '../utils/interpolate.js';

/**
 * Renders scriptText with {{tokens}} replaced by their current value (highlighted)
 * or left as {{key}} in amber if no value is set.
 */
function HighlightedScript({ scriptText, variableValues }) {
  if (!scriptText) return <span className="text-gray-400 italic">No script content yet.</span>;

  const parts = scriptText.split(/(\{\{\w+\}\})/g);

  return (
    <span>
      {parts.map((part, i) => {
        const match = part.match(/^\{\{(\w+)\}\}$/);
        if (!match) {
          return part.split('\n').map((line, j, arr) => (
            <span key={`${i}-${j}`}>
              {line}
              {j < arr.length - 1 && <br />}
            </span>
          ));
        }
        const key = match[1];
        const value = variableValues[key];
        return value ? (
          <span
            key={i}
            className="bg-green-100 text-green-800 font-medium rounded px-0.5"
            title={`{{${key}}}`}
          >
            {value}
          </span>
        ) : (
          <span
            key={i}
            className="bg-amber-100 text-amber-700 font-mono rounded px-0.5"
            title="Value not set"
          >
            {`{{${key}}}`}
          </span>
        );
      })}
    </span>
  );
}

export default function ScriptDetailDrawer({
  script: initialScript,
  onClose,
  varValues: externalValues,
  onVarChange: externalOnChange,
  onSave,
}) {
  const [script, setScript] = useState(initialScript);
  const [internalValues, setInternalValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const variableValues = externalValues ?? internalValues;

  function handleChange(key, value) {
    if (externalOnChange) {
      externalOnChange(key, value);
    } else {
      setInternalValues((prev) => ({ ...prev, [key]: value }));
    }
  }

  async function handleSave() {
    if (!onSave) return;
    setSaving(true);
    setSaved(false);
    try {
      await onSave();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    getScript(initialScript._id).then((r) => {
      setScript(r.data);
      if (!externalValues) {
        const defaults = {};
        for (const v of r.data.variables || []) {
          defaults[v.key] = v.defaultValue || '';
        }
        setInternalValues(defaults);
      }
    });
  }, [initialScript._id]);

  const tokensInText = extractTokens(script.scriptText);
  const declaredKeys = new Set((script.variables || []).map((v) => v.key));
  const undeclaredTokens = tokensInText.filter((k) => !declaredKeys.has(k));

  const allVariables = [
    ...(script.variables || []),
    ...undeclaredTokens.map((k) => ({ key: k, label: k, defaultValue: '', description: '', required: false })),
  ];

  const hasVariables = allVariables.length > 0;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">

          {/* Header */}
          <div className="flex items-start justify-between px-6 py-5 border-b border-gray-200 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`badge ${
                  script.status === 'approved' ? 'badge-approved'
                  : script.status === 'draft' ? 'badge-draft'
                  : 'badge-deprecated'
                }`}>
                  {script.status}
                </span>
                {script.moduleId?.name && (
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-medium">
                    {script.moduleId.name}
                  </span>
                )}
                <span className="text-xs text-gray-400">v{script.version}</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 truncate">{script.title}</h2>
              {script.description && (
                <p className="text-sm text-gray-500 mt-0.5">{script.description}</p>
              )}
            </div>
            <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg ml-4 shrink-0">
              <X size={18} />
            </button>
          </div>

          {/* Body — two columns */}
          <div className="flex flex-1 min-h-0">

            {/* Left: script preview */}
            <div className="flex-1 min-w-0 flex flex-col border-r border-gray-100">
              <div className="px-5 py-3 border-b border-gray-100 shrink-0">
                <p className="text-xs text-gray-400">
                  Tokens with a value are shown in{' '}
                  <span className="bg-green-100 text-green-800 px-1 rounded">green</span>.
                  {' '}Unfilled tokens stay{' '}
                  <span className="bg-amber-100 text-amber-700 font-mono px-1 rounded">{'{{amber}}'}</span>.
                </p>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-800 leading-7 font-mono whitespace-pre-wrap min-h-full">
                  <HighlightedScript
                    scriptText={script.scriptText}
                    variableValues={variableValues}
                  />
                </div>
              </div>
            </div>

            {/* Right: variable inputs */}
            <div className="w-80 shrink-0 flex flex-col">
              <div className="px-5 py-3 border-b border-gray-100 shrink-0">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Variables
                </p>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {!hasVariables ? (
                  <p className="text-sm text-gray-400 italic">
                    No variables declared in this script.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {allVariables.map((v) => (
                      <div key={v.key}>
                        <label className="label">
                          {v.label}
                          {v.required && <span className="text-red-500 ml-1">*</span>}
                          <code className="ml-1.5 text-xs text-amber-600 font-mono font-normal">
                            {`{{${v.key}}}`}
                          </code>
                        </label>
                        <input
                          value={variableValues[v.key] ?? ''}
                          onChange={(e) => handleChange(v.key, e.target.value)}
                          placeholder={v.defaultValue || `Enter value…`}
                          className="input text-sm"
                        />
                        {v.description && (
                          <p className="text-xs text-gray-400 mt-1">{v.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {onSave && hasVariables && (
                <div className="px-5 py-4 border-t border-gray-100 shrink-0">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary text-sm w-full justify-center"
                  >
                    <Save size={13} />
                    {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Variables'}
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
