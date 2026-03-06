import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On auth failures, clear stale session and redirect to the appropriate login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const msg = error.response?.data?.message || '';
    const isAuthFailure =
      msg === 'Invalid or expired token' ||
      msg === 'No token provided' ||
      msg === 'Admin access required';
    if (isAuthFailure) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      const dest = window.location.pathname.startsWith('/admin') ? '/admin/login' : '/login';
      window.location.href = dest;
    }
    return Promise.reject(error);
  }
);

// Auth
export const adminLogin = (pin) => api.post('/auth/admin-login', { pin });
export const userAccess = (email) => api.post('/auth/user-access', { email });
export const setupAdmin = (data) => api.post('/auth/setup-admin', data);

// Modules
export const getModules = (params) => api.get('/modules', { params });
export const getModule = (id) => api.get(`/modules/${id}`);
export const createModule = (data) => api.post('/modules', data);
export const updateModule = (id, data) => api.put(`/modules/${id}`, data);
export const deleteModule = (id) => api.delete(`/modules/${id}`);

// Test Scripts
export const getScripts = (params) => api.get('/test-scripts', { params });
export const getScript = (id) => api.get(`/test-scripts/${id}`);
export const createScript = (data) => api.post('/test-scripts', data);
export const updateScript = (id, data) => api.put(`/test-scripts/${id}`, data);
export const deleteScript = (id) => api.delete(`/test-scripts/${id}`);

// Customers
export const getCustomers = (params) => api.get('/customers', { params });
export const getCustomer = (id) => api.get(`/customers/${id}`);
export const createCustomer = (data) => api.post('/customers', data);
export const updateCustomer = (id, data) => api.put(`/customers/${id}`, data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// Customer Script Configs
export const getConfig = (customerId, scriptId) => api.get(`/customer-configs/${customerId}/${scriptId}`);
export const saveConfig = (customerId, scriptId, variableValues) =>
  api.put(`/customer-configs/${customerId}/${scriptId}`, { variableValues });

// Users
export const getUsers = (params) => api.get('/users', { params });
export const createUser = (data) => api.post('/users', data);
export const updateUser = (id, data) => api.put(`/users/${id}`, data);
export const deleteUser = (id) => api.delete(`/users/${id}`);

// Test Runs
export const executeTestRun = (data) => api.post('/test-runs/execute', data);
export const getTestRuns = (params) => api.get('/test-runs', { params });
export const getTestRun = (id) => api.get(`/test-runs/${id}`);
export const exportTestRun = (id) => api.get(`/test-runs/${id}/export`);
export const getRunLiveUrl = (runId, scriptId) => api.get(`/test-runs/${runId}/live/${scriptId}`);

// Script Submissions
export const getSubmissions = (params) => api.get('/script-submissions', { params });
export const getSubmission = (id) => api.get(`/script-submissions/${id}`);
export const createSubmission = (data) => api.post('/script-submissions', data);
export const updateSubmission = (id, data) => api.put(`/script-submissions/${id}`, data);
export const deleteSubmission = (id) => api.delete(`/script-submissions/${id}`);
export const reviewSubmission = (id, data) => api.post(`/script-submissions/${id}/review`, data);
export const analyzeScriptVariables = (scriptText) => api.post('/script-submissions/analyze', { scriptText });

export default api;
