import { useEffect, useState } from 'react';
import { Building2, ChevronDown } from 'lucide-react';
import { getCustomers } from '../utils/api.js';
import { useCustomer } from '../context/CustomerContext.jsx';

export default function CustomerSelector() {
  const { activeCustomer, setActiveCustomer } = useCustomer();
  const [customers, setCustomers] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    getCustomers().then((r) => setCustomers(r.data)).catch(() => {});
  }, []);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white hover:bg-gray-50 transition-colors"
      >
        <Building2 size={15} className="text-gray-500" />
        <span className="max-w-[160px] truncate text-gray-700">
          {activeCustomer ? activeCustomer.name : 'Select customer'}
        </span>
        <ChevronDown size={14} className="text-gray-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-50 py-1">
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">
            Active Customer
          </div>
          {customers.length === 0 && (
            <div className="px-4 py-3 text-sm text-gray-400">No customers found</div>
          )}
          {customers.map((c) => (
            <button
              key={c._id}
              onClick={() => { setActiveCustomer(c); setOpen(false); }}
              className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                activeCustomer?._id === c._id ? 'text-brand-600 font-medium' : 'text-gray-700'
              }`}
            >
              {c.name}
            </button>
          ))}
          {activeCustomer && (
            <>
              <div className="border-t border-gray-100 mt-1" />
              <button
                onClick={() => { setActiveCustomer(null); setOpen(false); }}
                className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
              >
                Clear selection
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
