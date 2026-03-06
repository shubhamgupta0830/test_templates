import { Link, useNavigate } from 'react-router-dom';
import { LogOut, TestTube2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import CustomerSelector from './CustomerSelector.jsx';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-brand-700 text-lg">
            <TestTube2 size={22} />
            TestScript Platform
          </Link>

          <div className="flex items-center gap-3 ml-auto">
            <CustomerSelector />
            <span className="text-sm text-gray-500 hidden sm:block">{user?.name}</span>
            <button onClick={handleLogout} className="btn-ghost text-sm p-2 rounded-lg">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
