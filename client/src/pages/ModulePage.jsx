import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Search, Tag } from 'lucide-react';
import { getModule, getScripts } from '../utils/api.js';
import Layout from '../components/Layout.jsx';
import ScriptCard from '../components/ScriptCard.jsx';
import ScriptDetailDrawer from '../components/ScriptDetailDrawer.jsx';
import ExecutePanel from '../components/ExecutePanel.jsx';

export default function ModulePage() {
  const { id } = useParams();
  const [mod, setMod] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [activeScript, setActiveScript] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getModule(id), getScripts({ moduleId: id, status: 'approved' })])
      .then(([modRes, scriptsRes]) => {
        setMod(modRes.data);
        setScripts(scriptsRes.data);
      })
      .finally(() => setLoading(false));
  }, [id]);

  function toggleSelect(scriptId) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(scriptId) ? next.delete(scriptId) : next.add(scriptId);
      return next;
    });
  }

  function selectAll() {
    setSelected(new Set(filtered.map((s) => s._id)));
  }

  function clearAll() {
    setSelected(new Set());
  }

  const filtered = scripts.filter(
    (s) =>
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.tags?.some((t) => t.toLowerCase().includes(search.toLowerCase()))
  );

  const selectedScripts = scripts.filter((s) => selected.has(s._id));

  return (
    <Layout>
      <div className="mb-2">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft size={14} /> Back to Modules
        </Link>
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading…</div>
      ) : (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{mod?.name}</h1>
            {mod?.description && <p className="text-gray-500 mt-1">{mod.description}</p>}
          </div>

          {/* Search + actions bar */}
          <div className="flex flex-wrap gap-3 items-center mb-5">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search scripts or tags…"
                className="input pl-9 text-sm"
              />
            </div>
            <button onClick={selectAll} className="btn-secondary text-sm py-1.5">Select all</button>
            <button onClick={clearAll} className="btn-ghost text-sm py-1.5">Clear</button>
            <span className="text-sm text-gray-400">{selected.size} selected</span>
          </div>

          {filtered.length === 0 ? (
            <div className="text-gray-400 text-sm">No approved scripts found.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-28">
              {filtered.map((script) => (
                <ScriptCard
                  key={script._id}
                  script={script}
                  selected={selected.has(script._id)}
                  onToggle={() => toggleSelect(script._id)}
                  onViewDetails={() => setActiveScript(script)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Script detail drawer */}
      {activeScript && (
        <ScriptDetailDrawer
          script={activeScript}
          onClose={() => setActiveScript(null)}
        />
      )}

      {/* Sticky execute panel */}
      {selected.size > 0 && (
        <ExecutePanel
          selectedScripts={selectedScripts}
          onClear={clearAll}
        />
      )}
    </Layout>
  );
}
