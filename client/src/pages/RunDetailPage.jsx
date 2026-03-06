import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { getTestRun, exportTestRun } from '../utils/api.js';
import Layout from '../components/Layout.jsx';
import ScriptRunDetail, { getScriptStatus } from '../components/ScriptRunDetail.jsx';

const STATUS_STYLES = {
  submitted: 'bg-yellow-100 text-yellow-700',
  running:   'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  failed:    'bg-red-100 text-red-700',
};

const STATUS_ICON = {
  completed: <CheckCircle2 size={16} className="text-green-500" />,
  failed:    <XCircle size={16} className="text-red-500" />,
  running:   <Clock size={16} className="text-blue-500 animate-pulse" />,
  submitted: <Clock size={16} className="text-yellow-500" />,
};

const SCRIPT_STATUS_ICON = {
  completed: <CheckCircle2 size={13} className="text-green-500 shrink-0" />,
  failed:    <XCircle size={13} className="text-red-500 shrink-0" />,
  running:   <Clock size={13} className="text-blue-500 animate-pulse shrink-0" />,
  submitted: <Clock size={13} className="text-yellow-500 shrink-0" />,
};

function downloadCSV(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RunDetailPage() {
  const { id: customerId, runId } = useParams();
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedScriptId, setSelectedScriptId] = useState(null);
  const pollRef = useRef(null);

  async function fetchRun() {
    const { data } = await getTestRun(runId);
    setRun(data);
    return data;
  }

  useEffect(() => {
    fetchRun()
      .then((data) => {
        const first = data.scriptIds?.[0];
        if (first) setSelectedScriptId(first._id?.toString() || first.toString());
      })
      .finally(() => setLoading(false));
  }, [runId]);

  // Poll while run is in progress
  useEffect(() => {
    if (!run) return;
    const isActive = run.status === 'submitted' || run.status === 'running';
    if (isActive && !pollRef.current) {
      pollRef.current = setInterval(async () => {
        const updated = await fetchRun();
        if (updated.status !== 'submitted' && updated.status !== 'running') {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }, 5_000);
    }
    return () => {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    };
  }, [run?.status]);

  async function handleExport() {
    try {
      const { data } = await exportTestRun(runId);
      downloadCSV(data, `run-${runId}.csv`);
    } catch { /* silent */ }
  }

  if (loading) {
    return <Layout><div className="text-gray-400 text-sm">Loading…</div></Layout>;
  }

  if (!run) {
    return <Layout><div className="text-red-500 text-sm">Run not found.</div></Layout>;
  }

  const isActive = run.status === 'submitted' || run.status === 'running';
  const scripts = run.scriptIds || [];
  const multiScript = scripts.length > 1;

  const selectedScript = scripts.find((s) => (s._id?.toString() || s.toString()) === selectedScriptId);
  const selectedScriptObj = selectedScript && typeof selectedScript === 'object'
    ? selectedScript
    : { _id: selectedScript, title: selectedScript };

  return (
    <Layout>
      {/* Breadcrumb */}
      <div className="mb-2">
        <Link
          to={`/customers/${customerId}`}
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft size={14} /> Back to {run.customerId?.name || 'Customer'}
        </Link>
      </div>

      {/* Run header */}
      {(() => {
        const passed = scripts.filter((s) => getScriptStatus(run, s._id?.toString() || s.toString()) === 'completed').length;
        const failed = scripts.filter((s) => getScriptStatus(run, s._id?.toString() || s.toString()) === 'failed').length;
        const running = scripts.filter((s) => {
          const st = getScriptStatus(run, s._id?.toString() || s.toString());
          return st === 'running' || st === 'submitted';
        }).length;
        return (
          <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
            <div>
              <div className="flex items-center gap-3 mb-1">
                {STATUS_ICON[run.status]}
                <h1 className="text-xl font-bold text-gray-900">
                  Test Run · {new Date(run.createdAt).toLocaleString()}
                </h1>
                <span className={`badge ${STATUS_STYLES[run.status] || 'badge-draft'}`}>
                  {run.status}
                  {isActive && <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
                </span>
              </div>
              <div className="text-sm text-gray-500 flex flex-wrap gap-x-1">
                <span>{scripts.length} script{scripts.length !== 1 ? 's' : ''}</span>
                {run.triggeredBy?.name && <span>· Triggered by {run.triggeredBy.name}</span>}
                <span className="font-mono text-xs text-gray-400">· {run._id}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {scripts.length > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  {passed > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-100 text-green-700 font-medium text-xs">
                      <CheckCircle2 size={13} /> {passed} passed
                    </span>
                  )}
                  {failed > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-100 text-red-700 font-medium text-xs">
                      <XCircle size={13} /> {failed} failed
                    </span>
                  )}
                  {running > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-100 text-blue-700 font-medium text-xs">
                      <Clock size={13} className="animate-pulse" /> {running} running
                    </span>
                  )}
                </div>
              )}
              <button onClick={handleExport} className="btn-secondary text-sm">
                <Download size={14} /> Export CSV
              </button>
            </div>
          </div>
        );
      })()}

      {/* Live indicator */}
      {isActive && (
        <div className="mb-5 flex items-center gap-2 text-sm text-blue-600 bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5">
          <Clock size={15} className="animate-pulse" />
          Run is in progress — refreshing every 5 seconds…
        </div>
      )}

      {/* Main content: script selector (multi) + detail */}
      <div className={multiScript ? 'flex gap-6 items-start' : ''}>

        {/* Script selector — only shown for multi-script runs */}
        {multiScript && (
          <div className="w-56 shrink-0 space-y-1">
            {scripts.map((script) => {
              const sid = script._id?.toString() || script.toString();
              const title = typeof script === 'object' ? script.title : sid;
              const moduleName = typeof script === 'object' ? script.moduleId?.name : null;
              const status = getScriptStatus(run, sid);
              const isSelected = sid === selectedScriptId;
              return (
                <button
                  key={sid}
                  onClick={() => setSelectedScriptId(sid)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-brand-50 text-brand-700 border border-brand-200'
                      : 'hover:bg-gray-50 text-gray-700 border border-transparent'
                  }`}
                >
                  {SCRIPT_STATUS_ICON[status]}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{title}</div>
                    {moduleName && (
                      <div className="text-xs text-gray-400 truncate">{moduleName}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Per-script detail panel */}
        <div className="flex-1 min-w-0">
          {selectedScriptId && selectedScript ? (
            <ScriptRunDetail
              run={run}
              script={selectedScriptObj}
              scriptId={selectedScriptId}
            />
          ) : (
            <div className="card p-8 text-center text-gray-400 text-sm">
              Select a script to view details.
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
