import { useState } from 'react';
import { ChevronDown, ChevronRight, CheckSquare2, Square, Tag, Eye } from 'lucide-react';

function ScriptRow({ script, selected, onToggle, onViewDetails }) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors group ${
        selected ? 'bg-brand-50' : ''
      }`}
    >
      <span
        className={`shrink-0 cursor-pointer ${selected ? 'text-brand-500' : 'text-gray-300'}`}
        onClick={onToggle}
      >
        {selected ? <CheckSquare2 size={18} /> : <Square size={18} />}
      </span>

      <div className="flex-1 min-w-0 cursor-pointer" onClick={onToggle}>
        <span className="font-medium text-sm text-gray-900 block truncate">{script.title}</span>
        {script.description && (
          <span className="text-xs text-gray-400 block truncate">{script.description}</span>
        )}
      </div>

      {script.tags?.length > 0 && (
        <div className="hidden sm:flex flex-wrap gap-1 shrink-0">
          {script.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="inline-flex items-center gap-0.5 text-xs text-brand-600 bg-brand-50 rounded-full px-2 py-0.5">
              <Tag size={9} /> {tag}
            </span>
          ))}
        </div>
      )}

      {onViewDetails && (
        <button
          onClick={(e) => { e.stopPropagation(); onViewDetails(script); }}
          className="shrink-0 p-1.5 rounded text-gray-400 hover:text-brand-500 hover:bg-brand-50 transition-colors"
          title="View script"
        >
          <Eye size={15} />
        </button>
      )}
    </div>
  );
}

export default function ModuleAccordion({ modules, scripts, selected, onToggle, onViewDetails, searchTerm = '' }) {
  const [collapsed, setCollapsed] = useState({});

  function toggleModule(moduleId) {
    setCollapsed((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  }

  function selectAllInModule(moduleScripts) {
    const allSelected = moduleScripts.every((s) => selected.has(s._id));
    moduleScripts.forEach((s) => {
      const isSelected = selected.has(s._id);
      if (allSelected && isSelected) onToggle(s._id);
      if (!allSelected && !isSelected) onToggle(s._id);
    });
  }

  const lower = searchTerm.toLowerCase();

  return (
    <div className="space-y-3">
      {modules.map((mod) => {
        const modScripts = scripts.filter((s) => {
          const matchModule = (s.moduleId?._id || s.moduleId) === mod._id;
          if (!matchModule) return false;
          if (!lower) return true;
          return (
            s.title.toLowerCase().includes(lower) ||
            s.description?.toLowerCase().includes(lower) ||
            s.tags?.some((t) => t.toLowerCase().includes(lower))
          );
        });

        if (searchTerm && modScripts.length === 0) return null;

        const isCollapsed = collapsed[mod._id];
        const selectedCount = modScripts.filter((s) => selected.has(s._id)).length;
        const allSelected = modScripts.length > 0 && selectedCount === modScripts.length;

        return (
          <div key={mod._id} className="card overflow-hidden">
            {/* Module header */}
            <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200">
              <button
                onClick={() => toggleModule(mod._id)}
                className="text-gray-500 hover:text-gray-700 shrink-0"
              >
                {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
              </button>

              <span className="font-semibold text-gray-800 flex-1">{mod.name}</span>

              <span className="text-xs text-gray-400 hidden sm:block">
                {modScripts.length} script{modScripts.length !== 1 ? 's' : ''}
              </span>

              {selectedCount > 0 && (
                <span className="text-xs font-medium text-brand-600 bg-brand-100 rounded-full px-2 py-0.5">
                  {selectedCount} selected
                </span>
              )}

              {modScripts.length > 0 && (
                <button
                  onClick={(e) => { e.stopPropagation(); selectAllInModule(modScripts); }}
                  className="text-xs text-brand-600 hover:text-brand-800 font-medium ml-1"
                >
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
              )}
            </div>

            {/* Scripts list */}
            {!isCollapsed && (
              <div>
                {modScripts.length === 0 ? (
                  <div className="px-4 py-4 text-sm text-gray-400 text-center">No approved scripts.</div>
                ) : (
                  modScripts.map((script) => (
                    <ScriptRow
                      key={script._id}
                      script={script}
                      selected={selected.has(script._id)}
                      onToggle={() => onToggle(script._id)}
                      onViewDetails={onViewDetails}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
