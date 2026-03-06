import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Send, Wand2, Sparkles, Check, X } from 'lucide-react';
import { getModules, getCustomers, createSubmission, analyzeScriptVariables } from '../../utils/api.js';

const EMPTY_VAR = { key: '', label: '', defaultValue: '', description: '', required: true };

function toLabel(key) {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function extractTokens(text) {
  const matches = text.matchAll(/\{\{(\w+)\}\}/g);
  return [...new Set([...matches].map((m) => m[1]))];
}

export default function TesterSubmitScript() {
  const navigate = useNavigate();
  const [modules, setModules] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    scriptText: '',
    tags: '',
    moduleId: '',
    customerId: '',
    variables: [],
    timesRun: '',
    successRate: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoDetectMsg, setAutoDetectMsg] = useState('');
  const leftColRef = useRef(null);
  const [leftColHeight, setLeftColHeight] = useState(null);

  // LLM analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [suggestions, setSuggestions] = useState([]); // [{key, label, defaultValue, description, accepted}]
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    Promise.all([getModules(), getCustomers()]).then(([mRes, cRes]) => {
      setModules(mRes.data);
      setCustomers(cRes.data.filter((c) => c.isActive));
    });
  }, []);

  useEffect(() => {
    if (!leftColRef.current) return;
    const obs = new ResizeObserver(([entry]) => setLeftColHeight(entry.contentRect.height));
    obs.observe(leftColRef.current);
    return () => obs.disconnect();
  }, []);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function addVariable() {
    setForm((f) => ({ ...f, variables: [...f.variables, { ...EMPTY_VAR }] }));
  }

  function updateVariable(i, key, value) {
    setForm((f) => {
      const vars = [...f.variables];
      vars[i] = { ...vars[i], [key]: value };
      return { ...f, variables: vars };
    });
  }

  function removeVariable(i) {
    setForm((f) => ({ ...f, variables: f.variables.filter((_, idx) => idx !== i) }));
  }

  function autoDetectVariables() {
    const tokens = extractTokens(form.scriptText);
    const existingKeys = new Set(form.variables.map((v) => v.key));
    const newVars = tokens
      .filter((t) => !existingKeys.has(t))
      .map((t) => ({ ...EMPTY_VAR, key: t, label: toLabel(t) }));

    if (newVars.length === 0) {
      setAutoDetectMsg(
        tokens.length === 0
          ? 'No {{tokens}} found in the script body.'
          : 'All detected tokens already have variables defined.'
      );
    } else {
      setForm((f) => ({ ...f, variables: [...f.variables, ...newVars] }));
      setAutoDetectMsg(`${newVars.length} variable${newVars.length > 1 ? 's' : ''} added.`);
    }
    setTimeout(() => setAutoDetectMsg(''), 3000);
  }

  async function handleAnalyzeWithAI() {
    if (!form.scriptText.trim()) {
      setAnalyzeError('Please enter a script body first.');
      return;
    }
    setAnalyzing(true);
    setAnalyzeError('');
    setSuggestions([]);
    setShowSuggestions(false);
    try {
      const res = await analyzeScriptVariables(form.scriptText);
      const vars = res.data.variables ?? [];
      if (vars.length === 0) {
        setAnalyzeError('No hardcoded values detected. Try adding specific URLs, credentials, or IDs to your script.');
        return;
      }
      setSuggestions(vars.map((v) => ({ ...v, accepted: true })));
      setShowSuggestions(true);
    } catch (err) {
      setAnalyzeError(err.response?.data?.message || 'Analysis failed. Check your Anthropic API key.');
    } finally {
      setAnalyzing(false);
    }
  }

  function toggleSuggestion(i) {
    setSuggestions((prev) => prev.map((s, idx) => idx === i ? { ...s, accepted: !s.accepted } : s));
  }

  function toggleAllSuggestions(accept) {
    setSuggestions((prev) => prev.map((s) => ({ ...s, accepted: accept })));
  }

  function updateSuggestion(i, field, value) {
    setSuggestions((prev) => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  }

  function acceptSuggestions() {
    const existingKeys = new Set(form.variables.map((v) => v.key));
    const toAdd = suggestions
      .filter((s) => s.accepted && !existingKeys.has(s.key))
      .map(({ key, label, defaultValue, description }) => ({
        key,
        label: label || toLabel(key),
        defaultValue: defaultValue || '',
        description: description || '',
        required: true,
      }));

    // Replace hardcoded values in the script body with {{key}} tokens
    let updatedScript = form.scriptText;
    for (const { key, defaultValue } of toAdd) {
      if (defaultValue) {
        // Escape special regex characters in the defaultValue
        const escaped = defaultValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        updatedScript = updatedScript.replace(new RegExp(escaped, 'g'), `{{${key}}}`);
      }
    }

    setForm((f) => ({
      ...f,
      variables: [...f.variables, ...toAdd],
      scriptText: updatedScript,
    }));
    setShowSuggestions(false);
    setSuggestions([]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await createSubmission({
        ...form,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        customerId: form.customerId || undefined,
        timesRun: form.timesRun !== '' ? Number(form.timesRun) : null,
        successRate: form.successRate !== '' ? Number(form.successRate) : null,
      });
      navigate('/tester/submissions');
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  }

  const acceptedCount = suggestions.filter((s) => s.accepted).length;

  return (
    <div className="w-full">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Submit a Test Script</h1>
          <p className="text-sm text-gray-500 mt-1">Fill in the details below and submit for admin approval.</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button type="button" onClick={() => navigate('/tester/submissions')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" form="submit-script-form" disabled={loading} className="btn-primary">
            <Send size={15} /> {loading ? 'Submitting…' : 'Submit for Review'}
          </button>
        </div>
      </div>

      <form id="submit-script-form" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

          {/* ── Left column ── */}
          <div ref={leftColRef} className="space-y-6">

        {/* Basic Info */}
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Basic Info</h2>

          <div>
            <label className="label">Title <span className="text-red-500">*</span></label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="e.g. Verify login flow for enterprise customers"
              required
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              className="input"
              rows={2}
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              placeholder="Brief summary of what this script tests"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Module <span className="text-red-500">*</span></label>
              <select
                className="input"
                value={form.moduleId}
                onChange={(e) => setField('moduleId', e.target.value)}
                required
              >
                <option value="">Select module…</option>
                {modules.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Customer <span className="text-gray-400 font-normal">(optional)</span></label>
              <select
                className="input"
                value={form.customerId}
                onChange={(e) => setField('customerId', e.target.value)}
              >
                <option value="">Any / Not specific</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Tags <span className="text-gray-400 font-normal">(comma-separated)</span></label>
            <input
              className="input"
              value={form.tags}
              onChange={(e) => setField('tags', e.target.value)}
              placeholder="e.g. login, auth, enterprise"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">How many times did you run this? <span className="text-gray-400 font-normal">(optional)</span></label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.timesRun}
                onChange={(e) => setField('timesRun', e.target.value)}
                placeholder="e.g. 5"
              />
            </div>
            <div>
              <label className="label">How many times was it successful? <span className="text-gray-400 font-normal">(optional)</span></label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.successRate}
                onChange={(e) => setField('successRate', e.target.value)}
                placeholder="e.g. 4"
              />
            </div>
          </div>
        </div>

        {/* Script Body */}
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Script Body</h2>
          <p className="text-xs text-gray-500">
            Write your script with real values or use{' '}
            <code className="bg-gray-100 px-1 rounded">{'{{variableName}}'}</code> tokens.
            Use <strong>Analyze with AI</strong> to auto-detect hardcoded values as variables.
          </p>
          <textarea
            className="input font-mono text-xs"
            rows={18}
            value={form.scriptText}
            onChange={(e) => setField('scriptText', e.target.value)}
            placeholder={"1. Navigate to https://app.acme.com/login\n2. Enter admin@acme.com in the email field\n3. Enter SecretPass123 as the password\n4. Click 'Sign In'\n5. Verify dashboard is shown"}
          />

          {/* Live token preview */}
          {(() => {
            const tokens = extractTokens(form.scriptText);
            if (tokens.length === 0) return null;
            const definedKeys = new Set(form.variables.map((v) => v.key));
            return (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tokens.map((t) => (
                  <span
                    key={t}
                    className={`text-xs px-2 py-0.5 rounded-full font-mono border ${
                      definedKeys.has(t)
                        ? 'bg-green-50 border-green-300 text-green-700'
                        : 'bg-yellow-50 border-yellow-300 text-yellow-700'
                    }`}
                    title={definedKeys.has(t) ? 'Defined' : 'Not yet defined as a variable'}
                  >
                    {`{{${t}}}`}
                    {!definedKeys.has(t) && <span className="ml-1 opacity-60">↓</span>}
                  </span>
                ))}
              </div>
            );
          })()}
        </div>

          </div>{/* end left column */}

          {/* ── Right column ── */}
          <div className="overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-sm" style={leftColHeight ? { maxHeight: leftColHeight } : undefined}>
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Variables</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAnalyzeWithAI}
                disabled={analyzing}
                className="btn-primary text-xs py-1.5"
                title="Send your script to AI to detect hardcoded values as variables"
              >
                <Sparkles size={13} />
                {analyzing ? 'Analyzing…' : 'Analyze with AI'}
              </button>
              <button
                type="button"
                onClick={autoDetectVariables}
                className="btn-secondary text-xs py-1.5 border-dashed"
                title="Scan script body for {{tokens}} and add missing variables"
              >
                <Wand2 size={13} /> Auto-detect
              </button>
              <button type="button" onClick={addVariable} className="btn-secondary text-xs py-1.5">
                <Plus size={13} /> Add Variable
              </button>
            </div>
          </div>

          {analyzeError && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {analyzeError}
            </div>
          )}

          {autoDetectMsg && (
            <div className="text-xs text-brand-700 bg-brand-50 border border-brand-200 rounded-lg px-3 py-2">
              {autoDetectMsg}
            </div>
          )}

          {/* AI Suggestions Panel */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="border border-purple-200 rounded-lg bg-purple-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-purple-900 flex items-center gap-1.5">
                    <Sparkles size={14} /> AI detected {suggestions.length} variable{suggestions.length > 1 ? 's' : ''}
                  </p>
                  <p className="text-xs text-purple-700 mt-0.5">
                    Review each suggestion. The original value becomes the default. Edit names as needed.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleAllSuggestions(true)}
                    className="text-xs text-purple-700 underline hover:no-underline"
                  >
                    Accept all
                  </button>
                  <span className="text-purple-300">|</span>
                  <button
                    type="button"
                    onClick={() => toggleAllSuggestions(false)}
                    className="text-xs text-purple-700 underline hover:no-underline"
                  >
                    Reject all
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {suggestions.map((s, i) => (
                  <div
                    key={i}
                    className={`rounded-lg border p-3 transition-colors ${
                      s.accepted
                        ? 'bg-white border-purple-300'
                        : 'bg-gray-50 border-gray-200 opacity-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleSuggestion(i)}
                        className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors ${
                          s.accepted
                            ? 'bg-purple-600 border-purple-600 text-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {s.accepted && <Check size={11} />}
                      </button>
                      <div className="flex-1 grid grid-cols-2 gap-2 min-w-0">
                        <div>
                          <label className="label text-xs">Variable Key</label>
                          <input
                            className="input text-xs font-mono"
                            value={s.key}
                            onChange={(e) => updateSuggestion(i, 'key', e.target.value)}
                            disabled={!s.accepted}
                          />
                        </div>
                        <div>
                          <label className="label text-xs">Label</label>
                          <input
                            className="input text-xs"
                            value={s.label}
                            onChange={(e) => updateSuggestion(i, 'label', e.target.value)}
                            disabled={!s.accepted}
                          />
                        </div>
                        <div>
                          <label className="label text-xs">Default Value <span className="text-gray-400 font-normal">(from script)</span></label>
                          <input
                            className="input text-xs"
                            value={s.defaultValue}
                            onChange={(e) => updateSuggestion(i, 'defaultValue', e.target.value)}
                            disabled={!s.accepted}
                          />
                        </div>
                        <div>
                          <label className="label text-xs">Description</label>
                          <input
                            className="input text-xs"
                            value={s.description}
                            onChange={(e) => updateSuggestion(i, 'description', e.target.value)}
                            disabled={!s.accepted}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowSuggestions(false); setSuggestions([]); }}
                  className="btn-secondary text-xs py-1.5"
                >
                  <X size={13} /> Discard
                </button>
                <button
                  type="button"
                  onClick={acceptSuggestions}
                  disabled={acceptedCount === 0}
                  className="btn-primary text-xs py-1.5"
                >
                  <Check size={13} /> Add {acceptedCount} variable{acceptedCount !== 1 ? 's' : ''}
                </button>
              </div>
            </div>
          )}

          {form.variables.length === 0 && !autoDetectMsg && !showSuggestions && (
            <p className="text-sm text-gray-400">
              No variables defined. Use <strong>Analyze with AI</strong> to detect them automatically, or add manually.
            </p>
          )}

          {form.variables.map((v, i) => (
            <div key={i} className="border border-gray-200 rounded-lg p-4 space-y-3 bg-gray-50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-600">Variable {i + 1}</span>
                <button type="button" onClick={() => removeVariable(i)} className="text-red-400 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label text-xs">Key <span className="text-red-500">*</span></label>
                  <input
                    className="input text-xs"
                    value={v.key}
                    onChange={(e) => updateVariable(i, 'key', e.target.value)}
                    placeholder="e.g. baseUrl"
                    required
                  />
                </div>
                <div>
                  <label className="label text-xs">Label <span className="text-red-500">*</span></label>
                  <input
                    className="input text-xs"
                    value={v.label}
                    onChange={(e) => updateVariable(i, 'label', e.target.value)}
                    placeholder="e.g. Base URL"
                    required
                  />
                </div>
                <div>
                  <label className="label text-xs">Default Value</label>
                  <input
                    className="input text-xs"
                    value={v.defaultValue}
                    onChange={(e) => updateVariable(i, 'defaultValue', e.target.value)}
                    placeholder="Optional default"
                  />
                </div>
                <div>
                  <label className="label text-xs">Description / Hint</label>
                  <input
                    className="input text-xs"
                    value={v.description}
                    onChange={(e) => updateVariable(i, 'description', e.target.value)}
                    placeholder="Hint for the person running it"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={v.required}
                  onChange={(e) => updateVariable(i, 'required', e.target.checked)}
                  className="rounded"
                />
                Required field
              </label>
            </div>
          ))}
        </div>

          </div>{/* end right column */}

        </div>{/* end grid */}

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
        )}
      </form>
    </div>
  );
}
