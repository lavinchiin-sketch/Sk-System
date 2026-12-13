import { adminSite } from './portals';
import React, { useEffect, useState } from 'react';
import { organization } from './organization';
import { auth, api, publicPagesOnly, userKey } from './api';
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

import Deliveries from './pages/Deliveries';
import Governance from './pages/Governance';
import Coordinator from './pages/Coordinator';

const STAFF_PAGES = { deliveries:Deliveries, guide:Governance, announcements: Announcements, location: BarangayMap, dashboard: Dashboard, youth: YouthProfiling, events: Events, budget: Budget, projects: Projects,
  scholarships: Scholarships, documents: Documents, records: Records, reports: Reports, notifications: Notifications, profile: Profile };
const YOUTH_PAGES = { guide:Governance, records: Records, announcements: Announcements, location: BarangayMap, dashboard: YouthHome, events: Events, scholarships: Scholarships, documents: Documents, notifications: Notifications, profile: Profile };

const ADMIN_PAGES = {deliveries:Deliveries, guide:Governance,documents: Documents, dashboard: Dashboard, officials: Officials, reports: Reports, settings: Settings,
  youth: YouthProfiling, notifications: Notifications, profile: Profile, records: Records, scholarships: Scholarships};
const COORDINATOR_PAGES = {guide:Governance,dashboard: Coordinator, notifications: Notifications, profile: Profile};
const pagesFor = role => {
  if (role === 'barangay') return {dashboard:Deliveries, guide:Governance, notifications:Notifications, profile:Profile};
  if (role === 'super_admin') return ADMIN_PAGES;
  if (role === 'coordinator') return COORDINATOR_PAGES;
  return role === 'sk_official' ? STAFF_PAGES : YOUTH_PAGES;
};

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = auth.getUser();
    return publicPagesOnly || (saved?.role === 'super_admin') !== adminSite ? null : saved;
  });
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    const session = event => {
      if (!event.key || event.key === userKey) window.location.reload();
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
    const pages = pagesFor(user?.role);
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
    if (!user || user.must_change_password || !['sk_official','super_admin'].includes(user.role)) return;
    const sync = () => syncUploads(user.user_id).catch(() => {});
    sync();
    const timer = setInterval(sync, 30000);
    const events = ['online','focus','record-queue-wake'];
    events.forEach(name => window.addEventListener(name,sync));
    return () => { clearInterval(timer); events.forEach(name => window.removeEventListener(name,sync)); };
  }, [user]);
  const [unread, setUnread] = useState(0);
  const [summary, setSummary] = useState(null);
  const pending = summary?.data?.pending || { documents: 0, scholarships: 0 };

  useEffect(() => {
    if (!user || user.must_change_password) return;
    let current = true;
    const load = () => {
      if (document.hidden) return;
      api.unreadCount().then(d => { if (current) setUnread(d.unread); }).catch(() => {});
      if (user.role === 'sk_official' || (user.role === 'super_admin' && view === 'dashboard')) {
        api.adminDashboard().then(data => {
          if (current) setSummary({ data });
        }).catch(err => {
          if (current) setSummary(previous => ({ ...previous, error: err.message }));
        });
      }
    };
    load();
    const timer = setInterval(load, 30000);
    document.addEventListener('visibilitychange', load);
    return () => {
      current = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [user, view]);

  function logout() {
    auth.setToken(null);
    auth.setUser(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setView('dashboard');
    setPageOptions({});
    setSummary(null);
    setUnread(0);
    setUser(null);
  }

  if (!user) return <Login onLogin={(u, destination) => { setUser(u); navigate(destination); }} />;
  if (user.must_change_password) return <ForcePasswordChange user={user} onDone={setUser} onLogout={logout} />;

  const isYouth = user.role === 'youth';
  const isAdmin = user.role === 'super_admin';
  const isCoordinator = user.role === 'coordinator';
  const personal = { section: 'Account', items: [
    {key:'notifications',label:'Notifications',count:unread}, {key:'profile',label:'Profile'}
  ] };
  const guide = {key:'guide',label:'SK guide'};
  const log = {key:'deliveries',label:'Transmittals'};
  const NAV = user.role === 'barangay' ? [{section:'Barangay',items:[{key:'dashboard',label:'Inbox'}, guide]}, personal]
    : isCoordinator ? [{section:'Council',items:[{key:'dashboard',label:'SK assignments'},guide]}, personal]
    : isAdmin ? [
      {section:'Administration',items:[
        {key:'dashboard',label:'Monitoring'}, {key:'officials',label:'Accounts'},
        {key:'reports',label:'Reports'},log,guide,{key:'settings',label:'System settings'}
      ]},
      {section:'Member services',items:[
        {key:'documents',label:'Request monitoring'}, {key:'youth',label:'Youth profiles'}, {key:'records',label:'File access'}, {key:'scholarships',label:'Scholarships'}
      ]}, personal
    ] : isYouth ? [
    { section: 'Menu', items: [
      { key: 'dashboard', label: 'Home', icon: '⌂' }, { key: 'events', label: 'Events', icon: '📅' }, { key: 'location', label: 'Barangay Map', icon: '⌖' }, { key: 'announcements', label: 'Announcements', icon: '📢' },
      { key: 'scholarships', label: 'Scholarships', icon: '🎓' }, { key: 'documents', label: 'Document Requests', icon: '📄' }, { key: 'records', label: 'SK Files', icon: '🗂' }, guide,
    ] },
    { section: 'Account', items: [{ key: 'notifications', label: 'Notifications', icon: '🔔', count: unread }, { key: 'profile', label: 'Profile', icon: '⚙' }] },
  ] : [
    { section: 'Main', items: [{ key: 'dashboard', label: 'Council desk', icon: '⌂' }, { key: 'location', label: 'Barangay Map', icon: '⌖' }] },
    { section: 'Youth', items: [
      { key: 'youth', label: 'Youth Profiling', icon: '👥' },
      { key: 'events', label: 'Events & Activities', icon: '📅' },
    ] },
    { section: 'Finance & Programs', items: [
      { key: 'budget', label: 'Budget Management', icon: '💰' }, { key: 'projects', label: 'Programs & Projects', icon: '📋' },
      { key: 'scholarships', label: 'Scholarships', icon: '🎓', count: pending.scholarships }, { key: 'documents', label: 'Document Requests', icon: '📄', count: pending.documents },
    ] },
    { section: 'Governance', items: [log,guide,{ key: 'records', label: 'Records & Files', icon: '🗂' }, { key: 'announcements', label: 'Announcements', icon: '📢' }] },
    { section: 'System', items: [
      { key: 'reports', label: 'Reports & Analytics', icon: '📊' },
      { key: 'notifications', label: 'Notifications', icon: '🔔', count: unread }, { key: 'profile', label: 'Profile', icon: '⚙' },
    ] },
  ];

  const pages = pagesFor(user.role);
  const Page = Object.hasOwn(pages, view) ? pages[view] : pages.dashboard;
  return (
    <AppShell navItems={NAV} active={view} onNavigate={navigate} user={user} brand={{ name: organization.name, sub: user.role === 'barangay' ? 'Barangay receiving office' : isYouth ? 'Youth Portal' : isAdmin ? 'Admin Console' : isCoordinator ? 'Coordinator' : 'SK Official Portal' }}
      onLogout={logout}>
      {!online && view !== 'records' && ['super_admin','sk_official'].includes(user.role) && <aside className="card p-4 mb-4" role="status">
        <strong>You’re offline</strong>
        <p className="text-sm mb-2">You can still save a file on this device and send it when you reconnect.</p>
        <button className="btn-secondary" onClick={() => navigate('records')}>Open offline uploads</button>
      </aside>}
      <Page user={user} navigate={navigate} {...pageOptions} summary={summary} onUnreadChange={setUnread} onUserChange={setUser} />
    </AppShell>
  );
}
