// All calls to the SK backend. Every list endpoint returns { data, total, page, limit, pages }.
export const publicPagesOnly = import.meta.env.VITE_PUBLIC_ONLY === 'true';
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const FILE_BASE = API_BASE.replace(/\/api\/?$/, '');

import { adminSite } from './portals';
export const userKey = adminSite ? 'sk_admin_user' : 'sk_user';
const tokenKey = adminSite ? 'sk_admin_token' : 'sk_token';
const getToken = () => localStorage.getItem(tokenKey);
const setToken = (t) => (t ? localStorage.setItem(tokenKey, t) : localStorage.removeItem(tokenKey));
const getUser = () => { const r = localStorage.getItem(userKey); return r ? JSON.parse(r) : null; };
const setUser = (u) => (u ? localStorage.setItem(userKey, JSON.stringify(u)) : localStorage.removeItem(userKey));
export const fileUrl = (p) => (p ? (p.startsWith('http') ? p : `${FILE_BASE}${p}`) : null);

async function request(path, { method = 'GET', body, isForm = false, auth = true, asBlob = false } = {}) {
  if (publicPagesOnly) throw new Error('Online sign-in and records need a hosted SK backend.');
  const headers = {};
  if (!isForm) headers['Content-Type'] = 'application/json';
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. Check your internet connection or try again in a moment.');
  }
  if (asBlob && res.ok) return res.blob();
  let data; try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    if (res.status === 401 && token && getToken() === token) { setToken(null); setUser(null); window.location.reload(); }
    const err = new Error((data && data.message) || `Request failed (${res.status})`);
    err.code = data && data.code; err.status = res.status;
    throw err;
  }
  return data;
}
const qs = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
};
const post = (path, body) => request(path, { method: 'POST', body });
const patch = (path, body) => request(path, { method: 'PATCH', body });

export const api = {
  // auth
  login: (email, password, role) => request('/auth/login', { method: 'POST', body: { email, password, role }, auth: false }),
  updateMe: (p) => patch('/auth/me', p),
  changePassword: (current_password, new_password) => post('/auth/change-password', { current_password, new_password }),
  // users (admin)
  listUsers: (p) => request(`/users${qs(p)}`),
  createRoleAccounts: (p) => post('/users/role-accounts', p),
  createOfficial: (p) => post('/users/officials', p),
  createBarangay: p => post('/users/barangay', p),
  recipients: () => request('/deliveries/recipients'),
  deliveries: params => request('/deliveries'+qs(params)),
  sendRecord: data => post('/deliveries',data),
  respondDelivery: (id,data) => patch('/deliveries/'+id,data),
  deliveryFile: id => request('/deliveries/'+id+'/download',{asBlob:true}),
  createCoordinator: p => post('/users/coordinators', p),
  team: () => request('/team'),
  assignCommittee: (id, committee) => patch('/team/' + id, { committee }),
  createAdmin: (p) => post('/users/admins', p),
  updateUser: (id, p) => patch(`/users/${id}`, p),
  resetPassword: (id) => post(`/users/${id}/reset-password`, {}),
  // youth
  listYouth: (p) => request(`/youth${qs(p)}`),
  getYouth: (id) => request(`/youth/${id}`),
  createYouth: (p) => post('/youth', p),
  importYouth: (rows) => post('/youth/import', { rows }),
  updateYouth: (id, p) => patch(`/youth/${id}`, p),
  setYouthStatus: (id, status) => patch(`/youth/${id}/status`, { status }),
  createYouthAccount: (id, p) => post(`/youth/${id}/create-account`, p),
  listPuroks: () => request('/youth/puroks'),
  // events
  listEvents: (p) => request(`/events${qs(p)}`),
  getEvent: (id) => request(`/events/${id}`),
  createEvent: (p) => post('/events', p),
  updateEvent: (id, p) => patch(`/events/${id}`, p),
  setEventRegistration: (id, register) => request(`/events/${id}/registration`, { method: register ? 'POST' : 'DELETE' }),
  markAttendance: (id, youth_ids) => post(`/events/${id}/attendance`, { youth_ids }),
  removeAttendance: (id, youthId) => request(`/events/${id}/attendance/${youthId}`, { method: 'DELETE' }),
  // budget
  listCategories: () => request('/budget/categories'),
  createCategory: (p) => post('/budget/categories', p),
  updateCategory: (id, p) => patch(`/budget/categories/${id}`, p),
  listTransactions: (p) => request(`/budget/transactions${qs(p)}`),
  createTransaction: (fd) => request('/budget/transactions', { method: 'POST', body: fd, isForm: true }),
  deleteTransaction: (id) => request(`/budget/transactions/${id}`, { method: 'DELETE' }),
  // projects
  projectLeads: () => request('/projects/leads'),
  listProjects: (p) => request(`/projects${qs(p)}`),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (p) => post('/projects', p),
  updateProject: (id, p) => patch(`/projects/${id}`, p),
  // scholarships
  listScholarships: () => request('/scholarships'),
  createScholarship: (p) => post('/scholarships', p),
  updateScholarship: (id, p) => patch(`/scholarships/${id}`, p),
  applyScholarship: (id, fd) => request(`/scholarships/${id}/apply`, { method: 'POST', body: fd, isForm: true }),
  downloadApplicationDocument: (id) => request(`/scholarships/applications/${id}/download`, { asBlob: true }),
  myApplications: () => request('/scholarships/mine'),
  listApplications: (id, p) => request(`/scholarships/${id}/applications${qs(p)}`),
  reviewApplication: (id, status, remarks) => patch(`/scholarships/applications/${id}`, { status, remarks }),
  // documents
  documentFees: () => request('/documents/fees'),
  setDocumentFee: (p) => patch('/documents/fees', p),
  requestDocument: (p) => post('/documents', p),
  myRequests: () => request('/documents/mine'),
  listRequests: (p) => request(`/documents${qs(p)}`),
  updateRequest: (id, data) => patch(`/documents/${id}`, data),
  // SK records and files
  downloadRecord: (id) => request(`/records/${id}/download`, { asBlob: true }),
  setRecordSharing: (id, shared) => patch(`/records/${id}/sharing`, { shared }),
  listRecords: (p) => request(`/records${qs(p)}`),
  createRecord: (fd) => request('/records', { method: 'POST', body: fd, isForm: true }),
  deleteRecord: (id) => request(`/records/${id}`, { method: 'DELETE' }),
  // settings
  listTerms: () => request('/terms'),
  createTerm: (p) => post('/terms', p),
  activateTerm: (id) => post(`/terms/${id}/activate`, {}),
  getSettings: () => request('/settings'),
  updateSettings: (p) => patch('/settings', p),
  // announcements
  listAnnouncements: (p) => request(`/announcements${qs(p)}`),
  createAnnouncement: (p) => post('/announcements', p),
  archiveAnnouncement: (id) => request(`/announcements/${id}`, { method: 'DELETE' }),
  // notifications
  listNotifications: (p) => request(`/notifications${qs(p)}`),
  unreadCount: () => request('/notifications/unread-count'),
  markRead: (id) => patch(`/notifications/${id}/read`),
  markAllRead: () => patch('/notifications/read-all'),
  // dashboards
  adminDashboard: () => request('/dashboard/admin'),
  reportsData: () => request('/dashboard/reports'),
  youthDashboard: () => request('/dashboard/youth'),
};
export const auth = { getToken, setToken, getUser, setUser };
