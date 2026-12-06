import React, { useEffect, useState } from 'react';
import SyncIndicator from './SyncIndicator';
import { Search } from 'lucide-react';
import { organization } from '../organization';
import { PageIcon } from './WorkspaceLinks';
import { Modal } from './ui';

export default function AppShell({ navItems, active, onNavigate, user, onLogout, brand, children }) {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dark, setDark] = useState(() => localStorage.getItem('sk_theme') === 'dark');
  const items = navItems.flatMap((group) => group.items);
  const matches = items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  const closeSearch = () => { setSearchOpen(false); setQuery(''); };
  const go = (key) => { onNavigate(key); setOpen(false); closeSearch(); };

  useEffect(() => {
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeDrawer = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', closeDrawer);
    return () => desktop.removeEventListener('change', closeDrawer);
  }, []);

  function toggleTheme() {
    localStorage.setItem('sk_theme', dark ? 'light' : 'dark');
    setDark(!dark);
  }

  const Nav = () => (
    <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
      {navItems.map((group) => (
        <div key={group.section}>
          {group.section && <p className="px-3 text-[10px] font-bold tracking-[.14em] text-slate-400 uppercase mb-2">{group.section}</p>}
          <div className="space-y-1">
            {group.items.map((it) => (
              <button key={it.key} onClick={() => go(it.key)}
                aria-current={active === it.key ? 'page' : undefined}
                className={`nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left transition ${active === it.key ? 'bg-accent text-white font-semibold shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
                <span aria-hidden="true" className="w-5 text-center text-base"><PageIcon page={it.key} /></span>
                <span className="flex-1">{it.label}</span>
                {it.count > 0 && <span className={`text-xs rounded-full px-1.5 py-0.5 ${active === it.key ? 'bg-white text-accent' : 'bg-sk-red text-white'}`}>{it.count}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
  const Brand = () => (
    <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
      <div className="brand-mark w-10 h-10 rounded-xl text-white font-extrabold flex items-center justify-center text-sm shadow-sm">SK</div>
      <div className="min-w-0"><p className="font-bold text-slate-800 leading-tight truncate">{brand?.name || 'SK System'}</p><p className="text-xs text-slate-400 truncate mt-1">{brand?.sub || 'Management System'}</p></div>
    </div>
  );
  const Footer = () => (
    <div className="px-4 py-3 border-t border-slate-100">
      <div className="flex items-center gap-3">
        <div className="avatar-circle">{user.full_name.split(/\s+/).map((part) => part[0]).slice(0,2).join('').toUpperCase()}</div>
        <div className="min-w-0"><p className="text-sm font-semibold text-slate-700 truncate">{user.full_name}</p><p className="text-[11px] text-slate-400 truncate capitalize">{user.role.replace('_', ' ')}</p></div>
      </div>
      <button onClick={onLogout} className="mt-3 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700 transition">↪ &nbsp; Sign out</button>
    </div>
  );
  const shortcuts = [
    ['dashboard', 'Home'],
    user.role === 'super_admin' ? ['officials', 'Accounts'] : user.role === 'youth' ? ['documents', 'Requests'] : ['youth', 'Registry'],
    ['events', 'Events'], ['notifications', 'Updates'],
  ];
  const current = items.find((i) => i.key === active);

  return (
    <div data-role={user.role} className={`app-frame min-h-screen flex${dark ? ' app-dark' : ''}`}>
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-dvh"><Brand /><Nav /><Footer /></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85%] bg-white flex flex-col shadow-xl"><Brand /><Nav /><Footer /></aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="app-header sticky top-0 z-30">
          <div className="px-4 md:px-7 h-16 flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="lg:hidden icon-button text-slate-600 text-xl leading-none" aria-label="Open navigation">☰</button>
            <div className="min-w-0 flex-1"><p className="font-bold text-slate-800 truncate">{current?.label || 'Dashboard'}</p><p className="hidden sm:block text-[11px] text-slate-400">{[organization.community, organization.location].filter(Boolean).join(' · ')}</p></div>
            {user.role !== 'youth' && <SyncIndicator owner={user.user_id} open={() => onNavigate('records',{showSync:true})}/>}
            <button type="button" onClick={() => setSearchOpen(true)} className="btn-secondary min-h-10 px-3" aria-label="Search pages" aria-keyshortcuts="Control+k Meta+k"><Search size={18} className="sm:hidden" aria-hidden="true" /><span className="hidden sm:inline">Search pages</span> <kbd className="hidden lg:inline ml-1 text-xs">Ctrl K</kbd></button>
            <button type="button" aria-label="Dark mode" aria-pressed={dark} onClick={toggleTheme} className="icon-button">{dark ? '☀' : '☾'}</button>
          </div>
        </header>
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 md:px-7 py-6 md:py-8"><div key={active} className="page-motion">{children}</div></main>
        <nav className="mobile-shortcuts lg:hidden" aria-label="Quick navigation">
          {shortcuts.map(([key, label]) => {
            const item = items.find((entry) => entry.key === key);
            return item && <button key={key} onClick={() => go(key)} aria-current={active === key ? 'page' : undefined}>
              <PageIcon page={key} /><span>{label}</span>{item.count > 0 && <small aria-label={`${item.count} unread`}>{item.count}</small>}
            </button>;
          })}
        </nav>
        {searchOpen && (
          <Modal open title="Search pages" onClose={closeSearch}>
            <form onSubmit={(event) => { event.preventDefault(); if (matches.length) go(matches[0].key); }}>
              <input autoFocus className="input" aria-label="Search available pages" placeholder="Find a page…" value={query} onChange={(event) => setQuery(event.target.value)} />
              <ul className="mt-3 space-y-1 max-h-[45vh] overflow-auto">
                {matches.map((item) => (
                  <li key={item.key}><button type="button" className="btn-secondary w-full text-left" onClick={() => go(item.key)}>{item.label}</button></li>
                ))}
              </ul>
              {!matches.length && <p className="mt-3 text-sm text-slate-500">No matching pages.</p>}
            </form>
          </Modal>
        )}
      </div>
    </div>
  );
}
