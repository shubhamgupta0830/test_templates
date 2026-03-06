import { CheckSquare2, Square, Tag, ChevronRight } from 'lucide-react';

const statusClass = {
  approved: 'badge-approved',
  draft: 'badge-draft',
  deprecated: 'badge-deprecated',
};

export default function ScriptCard({ script, selected, onToggle, onViewDetails }) {
  // Build a short preview: first non-empty line of the script text
  const previewLine = (script.scriptText || '')
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0) || '';

  return (
    <div
      className={`card p-4 transition-all hover:shadow-md ${
        selected ? 'border-brand-400 ring-1 ring-brand-400' : ''
      }`}
    >
      {/* Header row */}
      <div className="flex items-start gap-3">
        <button
          onClick={onToggle}
          className="mt-0.5 text-brand-500 hover:text-brand-700 shrink-0"
          title={selected ? 'Deselect' : 'Select'}
        >
          {selected ? <CheckSquare2 size={20} /> : <Square size={20} className="text-gray-300" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={statusClass[script.status] || 'badge'}>{script.status}</span>
            <span className="text-xs text-gray-400">v{script.version}</span>
          </div>
          <h3 className="font-semibold text-gray-900 leading-tight">{script.title}</h3>
          {script.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{script.description}</p>
          )}
          {previewLine && (
            <p className="text-xs text-gray-400 font-mono mt-1.5 line-clamp-1 bg-gray-50 px-2 py-1 rounded">
              {previewLine}
            </p>
          )}
        </div>
      </div>

      {/* Tags */}
      {script.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3 pl-8">
          {script.tags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 text-xs text-brand-600 bg-brand-50 rounded-full px-2 py-0.5">
              <Tag size={10} /> {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-end mt-3 pl-8">
        <button
          onClick={onViewDetails}
          className="text-xs text-brand-600 hover:text-brand-800 flex items-center gap-1 font-medium"
        >
          View & fill variables <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
