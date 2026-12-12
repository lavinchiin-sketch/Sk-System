import React, { useEffect, useState } from 'react';
import { organization } from './organization';
import { auth, api, publicPagesOnly } from './api';
import Login from './pages/Login.jsx';
import ForcePasswordChange from './pages/ForcePasswordChange.jsx';
import { syncUploads } from './recordQueue';
import AppShell from './components/AppShell.jsx';
import Dashboard from './pages/Dashboard.jsx';
import YouthProfiling from './pages/YouthProfiling.jsx';
import Officials from './pages/Officials.jsx';
import Events from './pages/Events.jsx';
import Budget from './pages/Budget.jsx';
import Projects from './pages/Projects.jsx';
import Scholarships from './pages/Scholarships.jsx';
import Documents from './pages/Documents.jsx';
import Records from './pages/Records.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import YouthHome from './pages/YouthHome.jsx';
import BarangayMap from './pages/BarangayMap.jsx';
import Announcements from './pages/Announcements.jsx';

const ADMIN_PAGES = { announcements: Announcements, location: BarangayMap, dashboard: Dashboard, youth: YouthProfiling, officials: Officials, events: Events, budget: Budget, projects: Projects,
  scholarships: Scholarships, documents: Documents, records: Records, reports: Reports, settings: Settings, notifications: Notifications, profile: Profile };
const YOUTH_PAGES = { records: Records, announcements: Announcements, location: BarangayMap, dashboard: YouthHome, events: Events, scholarships: Scholarships, documents: Documents, notifications: Notifications, profile: Profile };

export default function App() {
  const [user, setUser] = useState(() => publicPagesOnly ? null : auth.getUser());
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    const session = event => {
      if (!event.key || event.key === 'sk_user') window.location.reload();
    };
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    window.addEventListener('storage', session);
    return () => {
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
      window.removeEventListener('storage', session);
    };
  }, []);
  const readPage = () => {
    const key = window.location.hash.replace(/^#workspace\//, '');
    const pages = user?.role === 'youth' ? YOUTH_PAGES : ADMIN_PAGES;
    if (user?.role !== 'super_admin' && ['settings', 'officials'].includes(key)) return 'dashboard';
    return user && Object.hasOwn(pages,key) ? key : 'dashboard';
  };
  const [view, setView] = useState(readPage);
  const [pageOptions, setPageOptions] = useState(() => window.history.state?.skOptions || {});
  function navigate(page, options = {}) {
    const hash = '#workspace/' + page;
    const method = window.location.hash === hash ? 'replaceState' : 'pushState';
    window.history[method]({skOptions:options}, '', hash);
    setPageOptions(options);
    setView(page);
  }
  useEffect(() => {
    if (!user) return;
    const restore = () => {
      setView(readPage());
      setPageOptions(window.history.state?.skOptions || {});
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [user]);
  useEffect(() => {
    if (!user || user.must_change_password || user.role === 'youth') return;
    const sync = () => syncUploads(user.user_id).catch(() => {});
    sync();
    const timer = setInterval(sync, 30000);
    const events = ['online','focus','record-queue-wake'];
    events.forEach(name => window.addEventListener(name,sync));
    return () => { clearInterval(timer); events.forEach(name => window.removeEventListener(name,sync)); };
  }, [user]);
  const [unread, setUnread] = useState(0);
  const [pending, setPending] = useState({ documents: 0, scholarships: 0 });

  useEffect(() => {
    if (!user || user.must_change_password) return;
    const load = () => {
      api.unreadCount().then((d) => setUnread(d.unread)).catch(() => {});
      if (user.role !== 'youth') api.adminDashboard().then((d) => setPending(d.pending)).catch(() => {});
    };
    load(); const t = setInterval(load, 30000); return () => clearInterval(t);
  }, [user, view]);

  function logout() {
    auth.setToken(null);
    auth.setUser(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setView('dashboard');
    setPageOptions({});
    setUser(null);
  }

  if (!user) return <Login onLogin={(u, destination) => { setUser(u); navigate(destination); }} />;
  if (user.must_change_password) return <ForcePasswordChange user={user} onDone={setUser} onLogout={logout} />;

  const isYouth = user.role === 'youth';
  const isAdmin = user.role === 'super_admin';
  const NAV = isYouth ? [
    { section: 'Menu', items: [
      { key: 'dashboard', label: 'Home', icon: '⌂' }, { key: 'events', label: 'Events', icon: '📅' }, { key: 'location', label: 'Barangay Map', icon: '⌖' }, { key: 'announcements', label: 'Announcements', icon: '📢' },
      { key: 'scholarships', label: 'Scholarships', icon: '🎓' }, { key: 'documents', label: 'Document Requests', icon: '📄' }, { key: 'records', label: 'SK Files', icon: '🗂' },
    ] },
    { section: 'Account', items: [{ key: 'notifications', label: 'Notifications', icon: '🔔', count: unread }, { key: 'profile', label: 'Profile', icon: '⚙' }] },
  ] : [
    { section: 'Main', items: [{ key: 'dashboard', label: isAdmin ? 'Admin' : 'Council desk', icon: '⌂' }, { key: 'location', label: 'Barangay Map', icon: '⌖' }] },
    { section: 'Youth', items: [
      { key: 'youth', label: 'Youth Profiling', icon: '👥' },
      ...(isAdmin ? [{ key: 'officials', label: 'Member Accounts', icon: '🏛' }] : []),
      { key: 'events', label: 'Events & Activities', icon: '📅' },
    ] },
    { section: 'Finance & Programs', items: [
      { key: 'budget', label: 'Budget Management', icon: '💰' }, { key: 'projects', label: 'Programs & Projects', icon: '📋' },
      { key: 'scholarships', label: 'Scholarships', icon: '🎓', count: pending.scholarships }, { key: 'documents', label: 'Document Requests', icon: '📄', count: pending.documents },
    ] },
    { section: 'Governance', items: [{ key: 'records', label: 'Records & Files', icon: '🗂' }, { key: 'announcements', label: 'Announcements', icon: '📢' }] },
    { section: 'System', items: [
      { key: 'reports', label: 'Reports & Analytics', icon: '📊' }, ...(isAdmin ? [{ key: 'settings', label: 'Settings', icon: '🔧' }] : []),
      { key: 'notifications', label: 'Notifications', icon: '🔔', count: unread }, { key: 'profile', label: 'Profile', icon: '⚙' },
    ] },
  ];

  const pages = isYouth ? YOUTH_PAGES : ADMIN_PAGES;
  const Page = pages[view] || pages.dashboard;
  return (
    <AppShell navItems={NAV} active={view} onNavigate={navigate} user={user} brand={{ name: organization.name, sub: isYouth ? 'Youth Portal' : isAdmin ? 'Admin Console' : 'SK Member Portal' }}
      onLogout={logout}>
      {!online && view !== 'records' && !isYouth && <aside className="card p-4 mb-4" role="status">
        <strong>You’re offline</strong>
        <p className="text-sm mb-2">You can still save a file on this device and send it when you reconnect.</p>
        <button className="btn-secondary" onClick={() => navigate('records')}>Open offline uploads</button>
      </aside>}
      <Page user={user} navigate={navigate} {...pageOptions} />
    </AppShell>
  );
}
