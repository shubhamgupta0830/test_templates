import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TestTube2, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { userAccess } from '../utils/api.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await userAccess(email.trim());
      login(data.token, data.user);
      navigate(data.user.role === 'tester' ? '/tester' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Access denied');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-brand-100 px-4">
      <div className="card p-8 w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-brand-600 text-white rounded-xl p-3 mb-4">
            <TestTube2 size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">TestScript Platform</h1>
          <p className="text-sm text-gray-500 mt-1">Enter your email to access the platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Work Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input pl-9"
                placeholder="you@company.com"
                required
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? 'Checking…' : 'Access Platform'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          Access is managed by your platform admin.
        </p>
      </div>
    </div>
  );
}
