import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Box, FileCode2 } from 'lucide-react';
import { getModules, getScripts } from '../utils/api.js';
import Layout from '../components/Layout.jsx';

const ICONS = { Box, FileCode2 };
const DEFAULT_ICON = Box;

export default function HomePage() {
  const [modules, setModules] = useState([]);
  const [scriptCounts, setScriptCounts] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [modsRes, scriptsRes] = await Promise.all([
          getModules(),
          getScripts({ status: 'approved' }),
        ]);
        setModules(modsRes.data);
        // Build count map: moduleId -> count
        const counts = {};
        for (const s of scriptsRes.data) {
          const mid = s.moduleId?._id || s.moduleId;
          counts[mid] = (counts[mid] || 0) + 1;
        }
        setScriptCounts(counts);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = modules.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">Module Library</h1>
        <p className="text-gray-500">Browse modules and select test scripts to run for a customer.</p>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search modules…"
          className="input pl-10"
        />
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-gray-400 text-sm">No modules found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((mod) => {
            const count = scriptCounts[mod._id] || 0;
            const Icon = ICONS[mod.icon] || DEFAULT_ICON;
            return (
              <Link
                key={mod._id}
                to={`/modules/${mod._id}`}
                className="card p-5 hover:border-brand-300 hover:shadow-md transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="bg-brand-50 text-brand-600 rounded-lg p-2 group-hover:bg-brand-100 transition-colors">
                    <Icon size={22} />
                  </div>
                  {mod.category && (
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                      {mod.category}
                    </span>
                  )}
                </div>
                <h2 className="font-semibold text-gray-900 mb-1 group-hover:text-brand-700">{mod.name}</h2>
                {mod.description && (
                  <p className="text-sm text-gray-500 line-clamp-2 mb-3">{mod.description}</p>
                )}
                <div className="text-xs text-gray-400 font-medium">
                  {count} approved script{count !== 1 ? 's' : ''}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
