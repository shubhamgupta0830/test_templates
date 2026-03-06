import { useEffect, useState } from 'react';
import { X, Variable, Eye } from 'lucide-react';
import { getScript } from '../utils/api.js';
import { extractTokens } from '../utils/interpolate.js';

/**
 * Renders scriptText with {{tokens}} highlighted in colour.
 * Resolved tokens show their value; unresolved tokens show the key in amber.
 */
function HighlightedScript({ scriptText, variableValues }) {
  if (!scriptText) return <span className="text-gray-400 italic">No script content yet.</span>;

  // Split on {{...}} tokens, preserving the delimiters
  const parts = scriptText.split(/(\{\{\w+\}\})/g);

  return (
    <span>
      {parts.map((part, i) => {
        const match = part.match(/^\{\{(\w+)\}\}$/);
        if (!match) {
          // Plain text — preserve line breaks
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

export default function ScriptDetailDrawer({ script: initialScript, onClose }) {
  const [script, setScript] = useState(initialScript);
  const [variableValues, setVariableValues] = useState({});
  const [activeTab, setActiveTab] = useState('preview');

  useEffect(() => {
    getScript(initialScript._id).then((r) => {
      setScript(r.data);
      // Pre-fill from declared variable defaults
      const defaults = {};
      for (const v of r.data.variables || []) {
        defaults[v.key] = v.defaultValue || '';
      }
      setVariableValues(defaults);
    });
  }, [initialScript._id]);

  // Collect all tokens found in the text (includes undeclared ones)
  const tokensInText = extractTokens(script.scriptText);
  const declaredKeys = new Set((script.variables || []).map((v) => v.key));
  // Undeclared tokens (in text but not in variables array) — show as plain key inputs
  const undeclaredTokens = tokensInText.filter((k) => !declaredKeys.has(k));

  const allVariables = [
    ...(script.variables || []),
    ...undeclaredTokens.map((k) => ({ key: k, label: k, defaultValue: '', description: '' })),
  ];

  const hasVariables = allVariables.length > 0;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-200 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`badge ${script.status === 'approved' ? 'badge-approved' : script.status === 'draft' ? 'badge-draft' : 'badge-deprecated'}`}>
                {script.status}
              </span>
              <span className="text-xs text-gray-400">v{script.version}</span>
            </div>
            <h2 className="text-lg font-bold text-gray-900">{script.title}</h2>
            {script.description && (
              <p className="text-sm text-gray-500 mt-0.5">{script.description}</p>
            )}
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg ml-4 shrink-0">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b shrink-0">
          {[
            // { id: 'script', label: 'Script Text' },
            { id: 'preview', label: 'Script Text', icon: Eye },
            // ...(hasVariables ? [{ id: 'variables', label: 'Variables', icon: Variable }] : []),
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === id
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {Icon && <Icon size={13} />}
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto">

          {/* ── Script Text tab ───
          {activeTab === 'script' && (
            <div className="p-6">
              <p className="text-xs text-gray-400 mb-3">
                Read-only script text. Variables appear as{' '}
                <code className="bg-gray-100 px-1 rounded text-amber-600">{'{{variableName}}'}</code>{' '}
                tokens — fill their values in the{' '}
                <button onClick={() => setActiveTab('variables')} className="text-brand-600 underline">
                  Variables
                </button>{' '}
                tab to see them resolved in{' '}
                <button onClick={() => setActiveTab('preview')} className="text-brand-600 underline">
                  Live Preview
                </button>.
              </p>
              <pre className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-800 leading-7 whitespace-pre-wrap font-mono overflow-x-auto">
                {script.scriptText || <span className="text-gray-400 italic">No script content.</span>}
              </pre>
            </div>
          )} */}

          {/* ── Live Preview tab ─── */}
          {activeTab === 'preview' && (
            <div className="p-6">
              <p className="text-xs text-gray-400 mb-3">
                Tokens with a value are shown in{' '}
                <span className="bg-green-100 text-green-800 px-1 rounded text-xs">green</span>.
                Unfilled tokens remain in{' '}
                <span className="bg-amber-100 text-amber-700 font-mono px-1 rounded text-xs">{'{{amber}}'}</span>.
              </p>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-800 leading-7 font-mono whitespace-pre-wrap">
                <HighlightedScript
                  scriptText={script.scriptText}
                  variableValues={variableValues}
                />
              </div>

              {hasVariables && (
                <div className="mt-5 border-t border-gray-100 pt-4">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                    Quick-fill variables
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {allVariables.map((v) => (
                      <div key={v.key}>
                        <label className="label">
                          {v.label}
                          {v.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <input
                          value={variableValues[v.key] ?? ''}
                          onChange={(e) =>
                            setVariableValues((prev) => ({ ...prev, [v.key]: e.target.value }))
                          }
                          placeholder={v.defaultValue || `{{${v.key}}}`}
                          className="input text-sm"
                        />
                        {v.description && (
                          <p className="text-xs text-gray-400 mt-1">{v.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Variables tab ───
          {activeTab === 'variables' && (
            <div className="p-6">
              {!hasVariables ? (
                <p className="text-sm text-gray-400">
                  No variables declared. Add{' '}
                  <code className="bg-gray-100 px-1 rounded text-amber-600">{'{{variableName}}'}</code>{' '}
                  tokens to the script text to use variables.
                </p>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-gray-400">
                    Fill in values below. The{' '}
                    <button onClick={() => setActiveTab('preview')} className="text-brand-600 underline">
                      Live Preview
                    </button>{' '}
                    updates as you type.
                  </p>
                  {allVariables.map((v) => (
                    <div key={v.key} className="bg-gray-50 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <label className="font-medium text-sm text-gray-800">
                          {v.label}
                          {v.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <code className="text-xs bg-amber-50 text-amber-600 border border-amber-200 rounded px-1.5 py-0.5">
                          {`{{${v.key}}}`}
                        </code>
                      </div>
                      {v.description && (
                        <p className="text-xs text-gray-400 mb-2">{v.description}</p>
                      )}
                      <input
                        value={variableValues[v.key] ?? ''}
                        onChange={(e) =>
                          setVariableValues((prev) => ({ ...prev, [v.key]: e.target.value }))
                        }
                        placeholder={v.defaultValue || `Enter value for {{${v.key}}}`}
                        className="input text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )} */}

        </div>
      </div>
    </>
  );
}
