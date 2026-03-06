import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CustomerProvider } from './context/CustomerContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import TesterRoute from './components/TesterRoute.jsx';

// Stakeholder pages
import LoginPage from './pages/LoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ModulePage from './pages/ModulePage.jsx';
import CustomerLandingPage from './pages/CustomerLandingPage.jsx';
import CustomerDetailPage from './pages/CustomerDetailPage.jsx';
import RunDetailPage from './pages/RunDetailPage.jsx';

// Tester pages
import TesterLayout from './components/TesterLayout.jsx';
import TesterDashboard from './pages/tester/TesterDashboard.jsx';
import TesterSubmitScript from './pages/tester/TesterSubmitScript.jsx';
import TesterSubmissions from './pages/tester/TesterSubmissions.jsx';

// Admin pages
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminModules from './pages/admin/AdminModules.jsx';
import AdminScripts from './pages/admin/AdminScripts.jsx';
import AdminCustomers from './pages/admin/AdminCustomers.jsx';
import AdminUsers from './pages/admin/AdminUsers.jsx';
import AdminTestRuns from './pages/admin/AdminTestRuns.jsx';
import AdminSubmissions from './pages/admin/AdminSubmissions.jsx';

export default function App() {
  return (
    <AuthProvider>
      <CustomerProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Stakeholder */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<CustomerLandingPage />} />
              <Route path="/customers/:id" element={<CustomerDetailPage />} />
              <Route path="/customers/:id/runs/:runId" element={<RunDetailPage />} />
              <Route path="/modules/:id" element={<ModulePage />} />
              <Route path="/home" element={<HomePage />} />
            </Route>

            {/* Tester */}
            <Route path="/tester" element={<TesterRoute />}>
              <Route element={<TesterLayout />}>
                <Route index element={<Navigate to="/tester/dashboard" replace />} />
                <Route path="dashboard" element={<TesterDashboard />} />
                <Route path="submit" element={<TesterSubmitScript />} />
                <Route path="submissions" element={<TesterSubmissions />} />
              </Route>
            </Route>

            {/* Admin */}
            <Route path="/admin" element={<AdminRoute />}>
              <Route element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="modules" element={<AdminModules />} />
                <Route path="scripts" element={<AdminScripts />} />
                <Route path="customers" element={<AdminCustomers />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="submissions" element={<AdminSubmissions />} />
                <Route path="test-runs" element={<AdminTestRuns />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CustomerProvider>
    </AuthProvider>
  );
}
