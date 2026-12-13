import React, { useEffect, useState } from 'react';
import { PortalMark, MotionToggle } from './CivicHeader';
import SyncIndicator from './SyncIndicator';
import { Search, Bell, Sun, Moon, LogOut, Menu, X } from 'lucide-react';
import { organization } from '../organization';
import { PageIcon } from './WorkspaceLinks';
import { Modal } from './ui';

const initialDark = () => {
  const saved = localStorage.getItem('sk_theme');
  if (saved) return saved === 'dark';
  return !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
};

export default function AppShell({ navItems, active, onNavigate, user, onLogout, brand, children }) {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [dark, setDark] = useState(initialDark);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [active]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', escape);
    document.querySelector('.nav-drawer button')?.focus();
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener('keydown', escape);
      previous?.focus({ preventScroll: true });
    };
  }, [open]);
  const items = navItems.flatMap((group) => group.items.map((item) => ({ ...item, section: group.section })));
  const matches = items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = Math.min(cursor, Math.max(matches.length - 1, 0));
  const closeSearch = () => { setSearchOpen(false); setQuery(''); setCursor(0); };
  const go = (key) => { onNavigate(key); setOpen(false); closeSearch(); };

  useEffect(() => {
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (document.querySelector('[aria-modal=true]')) return;
        setOpen(false);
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

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b191e' : '#0b3f4a');
  }, [dark]);

  function toggleTheme() {
    localStorage.setItem('sk_theme', dark ? 'light' : 'dark');
    setDark(!dark);
  }

  function onSearchKey(event) {
    if (!matches.length) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); setCursor((selected + 1) % matches.length); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setCursor((selected - 1 + matches.length) % matches.length); }
  }

  const nav = (
    <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5" aria-label="Main navigation">
      {navItems.map((group) => (
        <div key={group.section}>
          {group.section && <p className="nav-group-label">{group.section}</p>}
          <div className="space-y-0.5">
            {group.items.map((it) => (
              <button key={it.key} onClick={() => go(it.key)}
                aria-current={active === it.key ? 'page' : undefined}
                className="nav-item w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left transition text-slate-600 hover:bg-slate-100">
                <span aria-hidden="true" className="w-5 text-center text-base"><PageIcon page={it.key} /></span>
                <span className="flex-1">{it.label}</span>
                {it.count > 0 && <span className="text-[11px] font-bold rounded-full px-1.5 py-0.5 min-w-[1.25rem] text-center bg-sk-red text-white" aria-label={`${it.count} waiting`}>{it.count}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
  const brandBlock = (
    <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
      <PortalMark/>
      <div className="min-w-0"><p className="font-bold text-slate-800 leading-tight truncate">{brand?.name || 'SK System'}</p><p className="text-xs text-slate-500 truncate mt-1">{brand?.sub || 'Management System'}</p></div>
    </div>
  );
  const footer = (
    <div className="px-4 py-3 border-t border-slate-100">
      <div className="flex items-center gap-3">
        <div className="avatar-circle">{user.full_name.split(/\s+/).map((part) => part[0]).slice(0,2).join('').toUpperCase()}</div>
        <div className="min-w-0"><p className="text-sm font-semibold text-slate-700 truncate">{user.full_name}</p><p className="text-[11px] text-slate-500 truncate capitalize">{user.role.replace('_', ' ')}</p></div>
      </div>
      <div className="sidebar-actions"><button onClick={onLogout} className="signout"><LogOut size={16} aria-hidden="true" />Sign out</button><MotionToggle/></div>
    </div>
  );
  const shortcuts = user.role === 'barangay' ? [['dashboard','Inbox'],['guide','Guide'],['notifications','Updates'],['profile','Profile']]
    : user.role === 'coordinator'
    ? [['dashboard','Team'],['notifications','Updates'],['profile','Profile']] : [
    ['dashboard', 'Home'],
    user.role === 'super_admin' ? ['officials', 'Accounts'] : user.role === 'youth' ? ['documents', 'Requests'] : ['youth', 'Registry'],
    user.role === 'super_admin' ? ['reports','Reports'] : ['events', 'Events'], ['notifications', 'Updates'],
  ];
  const current = items.find((i) => i.key === active);
  useEffect(() => {
    document.title = (current?.label || 'Home') + ' · ' + organization.name;
  }, [current?.label]);
  useEffect(() => {
    if (searchOpen) document.querySelector('.palette-item.is-active')?.scrollIntoView({block:'nearest'});
  }, [searchOpen, selected, query]);
  const unread = items.find((i) => i.key === 'notifications')?.count || 0;

  return (
    <div data-role={user.role} className={`app-frame min-h-screen flex${dark ? ' app-dark' : ''}`}>
      <a href="#main-content" className="skip-link" onClick={(event) => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-dvh">{brandBlock}{nav}{footer}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40 modal-backdrop" onClick={() => setOpen(false)} />
          <aside className="nav-drawer absolute left-0 top-0 h-full w-72 max-w-[85%] bg-white flex flex-col shadow-xl" aria-label="Navigation"><button className="drawer-close" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={18}/></button>{brandBlock}{nav}{footer}</aside>
        </div>
      )}
      <div inert={open ? '' : undefined} className="flex-1 min-w-0 flex flex-col">
        <header className="app-header sticky top-0 z-30">
          <div className="px-4 md:px-7 flex items-center gap-2 sm:gap-3">
            <button type="button" onClick={() => setOpen(true)} className="lg:hidden icon-button" aria-label="Open navigation"><Menu size={22} aria-hidden="true" /></button>
            <div className="min-w-0 flex-1"><p className="header-title truncate">{current?.label || 'Dashboard'}</p><p className="hidden sm:block header-sub">{[organization.community, organization.location].filter(Boolean).join(' · ')}</p></div>
            {['sk_official','super_admin'].includes(user.role) && <SyncIndicator owner={user.user_id} open={() => onNavigate('records',{showSync:true})}/>}
            <button type="button" onClick={() => setSearchOpen(true)} className="btn-secondary !min-h-10 !px-3" aria-label="Search pages" aria-keyshortcuts="Control+k Meta+k"><Search size={17} aria-hidden="true" /><span className="hidden sm:inline">Search pages</span><kbd className="kbd hidden lg:inline">Ctrl K</kbd></button>
            <button type="button" onClick={() => go('notifications')} className="icon-button" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
              <Bell size={20} aria-hidden="true" />{unread > 0 && <span key={unread} className="dot-count" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
            </button>
            <button type="button" aria-label="Dark mode" aria-pressed={dark} onClick={toggleTheme} className="icon-button">{dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}</button>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-[1440px] mx-auto px-4 md:px-7 py-6 md:py-8 focus:outline-none"><div key={active} className="page-motion">{children}</div></main>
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
            <form onSubmit={(event) => { event.preventDefault(); if (matches.length) go(matches[selected].key); }}>
              <input autoFocus className="input" role="combobox" aria-expanded="true" aria-controls="page-results" aria-activedescendant={matches.length ? `choice-${selected}` : undefined} aria-label="Search available pages" placeholder="Where do you want to go?" value={query} onKeyDown={onSearchKey} onChange={(event) => { setQuery(event.target.value); setCursor(0); }} />
              <ul id="page-results" role="listbox" aria-label="Matching pages" className="palette-list">
                {matches.map((item, index) => (
                  <li key={item.key} role="none"><button id={`choice-${index}`} role="option" aria-selected={index === selected} type="button" className={`palette-item${index === selected ? ' is-active' : ''}`} onMouseEnter={() => setCursor(index)} onClick={() => go(item.key)}>
                    <PageIcon page={item.key} /><span>{item.label}</span>{item.section && <small>{item.section}</small>}
                  </button></li>
                ))}
              </ul>
              {!matches.length && <p className="mt-3 text-sm text-slate-500">No page matches “{query.trim()}”. Try a shorter word, like “events” or “budget”.</p>}
              <p className="palette-hint"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span></p>
            </form>
          </Modal>
        )}
      </div>
    </div>
  );
}
