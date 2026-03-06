import { useState, useEffect, useCallback } from 'react';
import {
  Monitor, List, Image, AlertTriangle,
  ChevronDown, ChevronRight, X, ArrowLeft, ArrowRight,
} from 'lucide-react';
import { getRunLiveUrl } from '../utils/api.js';

const STATUS_STYLES = {
  submitted: 'bg-yellow-100 text-yellow-700',
  running:   'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  failed:    'bg-red-100 text-red-700',
};

export function getScriptStatus(run, scriptId) {
  const taskResult = run.executionResponse?.taskResults?.[scriptId];
  if (!taskResult) return run.status;
  if (taskResult.status === 'finished') return 'completed';
  if (taskResult.status === 'failed' || taskResult.status === 'stopped') return 'failed';
  return run.status;
}

// ── Tab 1: Live Browser ──────────────────────────────────────────────────────

function LiveBrowserTab({ run, scriptId }) {
  const [liveUrl, setLiveUrl] = useState(null);
  const [error, setError] = useState('');
  const isActive = run.status === 'running' || run.status === 'submitted';

  const fetchUrl = useCallback(async () => {
    try {
      const { data } = await getRunLiveUrl(run._id, scriptId);
      setLiveUrl(data.liveUrl);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'No live session available');
    }
  }, [run._id, scriptId]);

  useEffect(() => {
    fetchUrl();
    if (!isActive) return;
    const interval = setInterval(fetchUrl, 5000);
    return () => clearInterval(interval);
  }, [fetchUrl, isActive]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm gap-3">
        <Monitor size={40} className="opacity-30" />
        <p>{error}</p>
      </div>
    );
  }

  if (!liveUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm gap-3">
        <Monitor size={40} className="opacity-30 animate-pulse" />
        <p>Nothing to show…</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {isActive && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            LIVE
          </span>
        </div>
      )}
      <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-900" style={{ height: '600px' }}>
        <iframe src={liveUrl} className="w-full h-full" title="Live Browser" />
      </div>
    </div>
  );
}

// ── Tab 2: Steps ─────────────────────────────────────────────────────────────

function StepsTab({ run, scriptId }) {
  const steps = run.executionResponse?.taskResults?.[scriptId]?.steps || [];
  const [allExpanded, setAllExpanded] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [lightboxUrl, setLightboxUrl] = useState(null);

  const reversed = [...steps].reverse();

  function toggleAll() {
    if (allExpanded) {
      setExpanded({});
      setAllExpanded(false);
    } else {
      const all = {};
      reversed.forEach((_, i) => { all[i] = true; });
      setExpanded(all);
      setAllExpanded(true);
    }
  }

  if (reversed.length === 0) {
    return (
      <div className="card p-8 text-center text-gray-400 text-sm">
        {run.status === 'running' || run.status === 'submitted'
          ? 'Waiting for execution results…'
          : 'No step data available.'}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={toggleAll} className="btn-secondary text-xs py-1.5">
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </button>
      </div>

      {reversed.map((step, i) => {
        const stepNum = steps.length - i;
        const isOpen = !!expanded[i];
        return (
          <div key={i} className="card overflow-hidden">
            <button
              className="w-full flex items-center gap-3 px-5 py-3 bg-white hover:bg-gray-50 text-left"
              onClick={() => setExpanded((prev) => ({ ...prev, [i]: !prev[i] }))}
            >
              <span className="w-7 h-7 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-xs font-mono text-gray-600 shrink-0">
                {stepNum}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-800 truncate">
                  {step.nextGoal || step.evalPreviousGoal || `Step ${stepNum}`}
                </div>
                {step.url && (
                  <div className="text-xs text-gray-400 font-mono truncate">{step.url}</div>
                )}
              </div>
              {step.screenshotUrl && (
                <img
                  src={step.screenshotUrl}
                  alt=""
                  className="w-16 h-10 object-cover rounded border border-gray-200 shrink-0"
                  onClick={(e) => { e.stopPropagation(); setLightboxUrl(step.screenshotUrl); }}
                />
              )}
              {isOpen
                ? <ChevronDown size={15} className="text-gray-400 shrink-0" />
                : <ChevronRight size={15} className="text-gray-400 shrink-0" />}
            </button>

            {isOpen && (
              <div className="border-t border-gray-100 px-5 py-4 space-y-4 text-sm">
                {step.screenshotUrl && (
                  <img
                    src={step.screenshotUrl}
                    alt={`Step ${stepNum} screenshot`}
                    className="w-full rounded-lg border border-gray-200 cursor-pointer hover:opacity-90"
                    onClick={() => setLightboxUrl(step.screenshotUrl)}
                  />
                )}
                {step.evalPreviousGoal && (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Evaluation of Previous Goal</div>
                    <div className="text-gray-700">{step.evalPreviousGoal}</div>
                  </div>
                )}
                {step.nextGoal && (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Next Goal</div>
                    <div className="text-gray-700">{step.nextGoal}</div>
                  </div>
                )}
                {step.memory && (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Memory</div>
                    <div className="text-gray-600 text-xs bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">{step.memory}</div>
                  </div>
                )}
                {step.actions?.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Actions ({step.actions.length})
                    </div>
                    <div className="space-y-1.5">
                      {step.actions.map((action, ai) => (
                        <div key={ai} className="flex gap-3 bg-gray-50 rounded-lg px-3 py-2 text-xs">
                          <span className="font-mono text-gray-400 shrink-0">{ai + 1}</span>
                          <div className="flex-1 min-w-0">
                            <span className="font-medium text-gray-700 capitalize">
                              {action.action || action.type || 'action'}
                            </span>
                            {action.url && (
                              <span className="ml-2 text-gray-400 font-mono truncate block">{action.url}</span>
                            )}
                            {action.text && (
                              <span className="ml-2 text-gray-500">"{action.text}"</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {lightboxUrl && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setLightboxUrl(null)}
          >
            <X size={24} />
          </button>
          <img
            src={lightboxUrl}
            alt="Screenshot"
            className="max-w-full max-h-full rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

// ── Tab 3: Screenshots ────────────────────────────────────────────────────────

function ScreenshotsTab({ run, scriptId }) {
  const steps = run.executionResponse?.taskResults?.[scriptId]?.steps || [];
  const screenshots = steps
    .map((step, i) => ({ url: step.screenshotUrl, stepNum: i + 1, pageUrl: step.url }))
    .filter((s) => s.url);

  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    function onKey(e) {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => Math.min(i + 1, screenshots.length - 1));
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => Math.max(i - 1, 0));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, screenshots.length]);

  if (screenshots.length === 0) {
    return (
      <div className="card p-8 text-center text-gray-400 text-sm">
        {run.status === 'running' || run.status === 'submitted'
          ? 'Waiting for screenshots…'
          : 'No screenshots available.'}
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {screenshots.map((s, i) => (
          <div
            key={i}
            className="card overflow-hidden cursor-pointer group"
            onClick={() => setLightboxIdx(i)}
          >
            <div className="relative">
              <img
                src={s.url}
                alt={`Step ${s.stepNum}`}
                className="w-full object-cover aspect-video group-hover:opacity-90 transition-opacity"
              />
              <span className="absolute top-2 left-2 bg-gray-900/70 text-white text-xs px-2 py-0.5 rounded-full font-mono">
                Step {s.stepNum}
              </span>
            </div>
            {s.pageUrl && (
              <div className="px-3 py-2 text-xs text-gray-400 font-mono truncate border-t border-gray-100">
                {s.pageUrl}
              </div>
            )}
          </div>
        ))}
      </div>

      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setLightboxIdx(null)}
          >
            <X size={24} />
          </button>
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 disabled:opacity-30"
            disabled={lightboxIdx === 0}
            onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => Math.max(i - 1, 0)); }}
          >
            <ArrowLeft size={32} />
          </button>
          <button
            className="absolute right-16 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 disabled:opacity-30"
            disabled={lightboxIdx === screenshots.length - 1}
            onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => Math.min(i + 1, screenshots.length - 1)); }}
          >
            <ArrowRight size={32} />
          </button>
          <div className="flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={screenshots[lightboxIdx].url}
              alt={`Step ${screenshots[lightboxIdx].stepNum}`}
              className="max-w-full max-h-[80vh] rounded-lg shadow-2xl"
            />
            <div className="text-white text-sm">
              {lightboxIdx + 1} of {screenshots.length} · Step {screenshots[lightboxIdx].stepNum}
              {screenshots[lightboxIdx].pageUrl && (
                <span className="ml-2 text-gray-400 font-mono text-xs">
                  {screenshots[lightboxIdx].pageUrl}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 4: Errors & Logs ──────────────────────────────────────────────────────

function ErrorsTab({ run, scriptId }) {
  const execResp = run.executionResponse || {};
  const scriptError = execResp.scriptErrors?.[scriptId];
  const runDetail = execResp.detail;
  const apiRequest = execResp.requests?.[scriptId];
  const taskOutput = execResp.taskResults?.[scriptId]?.output;

  const hasContent = scriptError || runDetail || apiRequest || taskOutput;

  return (
    <div className="space-y-5">
      {scriptError && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <AlertTriangle size={15} className="text-red-500" /> Submission Error
          </h3>
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-800 font-mono whitespace-pre-wrap">
            {scriptError}
          </div>
        </div>
      )}
      {runDetail && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <AlertTriangle size={15} className="text-yellow-500" /> Run Error
          </h3>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 text-sm text-yellow-800 whitespace-pre-wrap">
            {runDetail}
          </div>
        </div>
      )}
      {apiRequest && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">API Request Sent</h3>
          <pre className="bg-gray-900 text-green-400 rounded-xl p-4 font-mono text-xs overflow-auto max-h-64 whitespace-pre-wrap">
            {JSON.stringify(apiRequest, null, 2)}
          </pre>
        </div>
      )}
      {taskOutput && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Task Output</h3>
          <pre className="bg-gray-900 text-green-400 rounded-xl p-4 font-mono text-xs overflow-auto max-h-64 whitespace-pre-wrap">
            {typeof taskOutput === 'string' ? taskOutput : JSON.stringify(taskOutput, null, 2)}
          </pre>
        </div>
      )}
      {!hasContent && (
        <div className="card p-8 text-center text-gray-400 text-sm">No errors or logs.</div>
      )}
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

const TABS = ['Live Browser', 'Steps', 'Screenshots', 'Errors & Logs'];

const TAB_ICONS = {
  'Live Browser': <Monitor size={14} />,
  'Steps': <List size={14} />,
  'Screenshots': <Image size={14} />,
  'Errors & Logs': <AlertTriangle size={14} />,
};

function defaultTab(run, scriptId) {
  const isActive = run.status === 'running' || run.status === 'submitted';
  if (isActive) return 'Live Browser';
  const status = getScriptStatus(run, scriptId);
  if (status === 'failed') return 'Errors & Logs';
  return 'Steps';
}

export default function ScriptRunDetail({ run, script, scriptId }) {
  const scriptStatus = getScriptStatus(run, scriptId);
  const isActive = run.status === 'running' || run.status === 'submitted';

  const [tab, setTab] = useState(() => defaultTab(run, scriptId));

  // Reset tab when script or run status changes
  useEffect(() => {
    setTab(defaultTab(run, scriptId));
  }, [scriptId, run.status]);

  return (
    <div className="flex flex-col gap-4">
      {/* Script subheader */}
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-base font-semibold text-gray-900">{script?.title || scriptId}</h2>
        {script?.moduleId?.name && (
          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-medium">
            {script.moduleId.name}
          </span>
        )}
        <span className={`badge ${STATUS_STYLES[scriptStatus] || 'badge-draft'}`}>
          {scriptStatus}
          {isActive && scriptStatus === 'running' && (
            <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
          )}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t
                ? 'border-brand-500 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {TAB_ICONS[t]}
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {tab === 'Live Browser' && <LiveBrowserTab run={run} scriptId={scriptId} />}
        {tab === 'Steps' && <StepsTab run={run} scriptId={scriptId} />}
        {tab === 'Screenshots' && <ScreenshotsTab run={run} scriptId={scriptId} />}
        {tab === 'Errors & Logs' && <ErrorsTab run={run} scriptId={scriptId} />}
      </div>
    </div>
  );
}
