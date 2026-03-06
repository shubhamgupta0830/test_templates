import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Box, FileCode2, Users, Building2, PlayCircle, LogOut, TestTube2, ClipboardCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const navItems = [
  { to: '/admin/dashboard',   label: 'Dashboard',   icon: LayoutDashboard },
  { to: '/admin/modules',     label: 'Modules',     icon: Box },
  { to: '/admin/scripts',     label: 'Scripts',     icon: FileCode2 },
  { to: '/admin/customers',   label: 'Customers',   icon: Building2 },
  { to: '/admin/users',       label: 'Users',       icon: Users },
  { to: '/admin/submissions', label: 'Submissions', icon: ClipboardCheck },
  { to: '/admin/test-runs',   label: 'Test Runs',   icon: PlayCircle },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/admin/login');
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-brand-900 text-white flex flex-col shrink-0">
        <div className="h-16 flex items-center gap-2 px-6 border-b border-brand-700 font-bold text-lg">
          <TestTube2 size={20} />
          Admin Panel
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-600 text-white' : 'text-brand-200 hover:bg-brand-700 hover:text-white'
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-brand-700">
          <div className="text-xs text-brand-300 mb-2 truncate">{user?.name}</div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-brand-200 hover:text-white transition-colors"
          >
            <LogOut size={15} /> Log out
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
