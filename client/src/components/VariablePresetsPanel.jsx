import { useState } from 'react';
import { Save, ChevronDown, ChevronRight } from 'lucide-react';

function ScriptVariables({ script, values, onVarChange, onSave }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const vars = script.variables || [];
  if (vars.length === 0) return null;

  async function handleSave() {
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

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        className="w-full flex items-center gap-3 px-4 py-3 bg-white hover:bg-gray-50 text-left"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <ChevronDown size={15} className="text-gray-400" /> : <ChevronRight size={15} className="text-gray-400" />}
        <span className="font-medium text-sm text-gray-800 flex-1">{script.title}</span>
        <span className="text-xs text-gray-400">{vars.length} variable{vars.length !== 1 ? 's' : ''}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 bg-gray-50 border-t border-gray-100 space-y-3">
          {vars.map((v) => (
            <div key={v.key}>
              <label className="label">
                {v.label || v.key}
                {v.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {v.description && (
                <p className="text-xs text-gray-400 mb-1">{v.description}</p>
              )}
              <input
                className="input text-sm"
                placeholder={v.defaultValue || `{{${v.key}}}`}
                value={values[v.key] ?? ''}
                onChange={(e) => onVarChange(v.key, e.target.value)}
              />
            </div>
          ))}
          <div className="flex justify-end pt-1">
            <button onClick={handleSave} disabled={saving} className="btn-primary text-sm">
              <Save size={13} />
              {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Presets'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VariablePresetsPanel({ modules, scripts, customerId: _customerId, varValues, onVarChange, onSave }) {
  const scriptsWithVars = scripts.filter((s) => s.variables?.length > 0);

  if (scriptsWithVars.length === 0) {
    return (
      <div className="card p-8 text-center text-gray-400 text-sm">
        No scripts with variables found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-500">
        Set default variable values for this customer. These are used automatically when running tests unless overridden at run time.
      </p>
      {modules.map((mod) => {
        const modScripts = scriptsWithVars.filter(
          (s) => (s.moduleId?._id || s.moduleId) === mod._id
        );
        if (modScripts.length === 0) return null;
        return (
          <div key={mod._id}>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{mod.name}</h3>
            <div className="space-y-2">
              {modScripts.map((script) => (
                <ScriptVariables
                  key={script._id}
                  script={script}
                  values={varValues[script._id] || {}}
                  onVarChange={(key, value) => onVarChange(script._id, key, value)}
                  onSave={() => onSave(script._id)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
