import { CheckCircle2, XCircle, Clock, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';

const STATUS_ICON = {
  completed: <CheckCircle2 size={18} className="text-green-500" />,
  failed:    <XCircle size={18} className="text-red-500" />,
  running:   <Clock size={18} className="text-blue-500 animate-pulse" />,
  submitted: <Clock size={18} className="text-yellow-500" />,
};

function ActionItem({ action, index }) {
  return (
    <div className="flex gap-3 py-2">
      <div className="flex flex-col items-center">
        <div className="w-6 h-6 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-xs font-mono text-gray-500">
          {index + 1}
        </div>
        <div className="w-px flex-1 bg-gray-100 my-1" />
      </div>
      <div className="flex-1 pb-2">
        <div className="text-xs font-medium text-gray-700 capitalize">
          {action.action || action.type || 'action'}
        </div>
        {action.url && (
          <div className="text-xs text-gray-400 font-mono truncate mt-0.5">{action.url}</div>
        )}
        {action.text && (
          <div className="text-xs text-gray-500 mt-0.5">"{action.text}"</div>
        )}
        {action.result && (
          <div className="text-xs text-gray-400 mt-0.5 italic">{action.result}</div>
        )}
      </div>
    </div>
  );
}

function ScriptTimeline({ script, runStatus, executionResponse }) {
  const [open, setOpen] = useState(true);

  // Try to extract per-script actions from executionResponse
  // executionResponse shape may vary (stub returns { status } for now)
  const scriptId = script._id?.toString() || script._id;
  let actions = [];
  if (executionResponse) {
    if (Array.isArray(executionResponse.actions)) {
      actions = executionResponse.actions;
    } else if (executionResponse[scriptId]?.actions) {
      actions = executionResponse[scriptId].actions;
    }
  }

  return (
    <div className="card overflow-hidden">
      <button
        className="w-full flex items-center gap-3 px-5 py-4 bg-white hover:bg-gray-50 text-left"
        onClick={() => setOpen((o) => !o)}
      >
        {STATUS_ICON[runStatus] || STATUS_ICON.submitted}
        <span className="font-semibold text-gray-900 flex-1">{script.title}</span>
        <span className={`badge ${
          runStatus === 'completed' ? 'badge-approved' :
          runStatus === 'failed' ? 'bg-red-100 text-red-700' :
          'badge-draft'
        }`}>{runStatus}</span>
        {open ? <ChevronDown size={15} className="text-gray-400 ml-1" /> : <ChevronRight size={15} className="text-gray-400 ml-1" />}
      </button>

      {open && (
        <div className="border-t border-gray-100 px-5 py-4">
          {actions.length > 0 ? (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Agent Actions ({actions.length})
              </div>
              {actions.map((a, i) => (
                <ActionItem key={i} action={a} index={i} />
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-400 italic">
              {runStatus === 'submitted' || runStatus === 'running'
                ? 'Waiting for execution results…'
                : 'No detailed action data available for this script.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function RunTimeline({ run }) {
  const scripts = run.scriptIds || [];

  return (
    <div className="space-y-4">
      {scripts.map((script) => (
        <ScriptTimeline
          key={script._id || script}
          script={typeof script === 'object' ? script : { _id: script, title: script }}
          runStatus={run.status}
          executionResponse={run.executionResponse}
        />
      ))}
      {scripts.length === 0 && (
        <div className="card p-8 text-center text-gray-400 text-sm">No scripts in this run.</div>
      )}
    </div>
  );
}
