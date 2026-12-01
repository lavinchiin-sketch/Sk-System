import React, { useState } from 'react';

// Web-first responsive shell: persistent sidebar on md+ screens, top bar + slide-in drawer on phones.
export default function AppShell({ navItems, active, onNavigate, user, onLogout, brand, children }) {
  const [open, setOpen] = useState(false);
  const go = (k) => { onNavigate(k); setOpen(false); };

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
                <span className="w-5 text-center text-base">{it.icon}</span>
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
  const current = navItems.flatMap((g) => g.items).find((i) => i.key === active);

  return (
    <div className="app-frame min-h-screen flex">
      <aside className="hidden md:flex md:flex-col w-64 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen"><Brand /><Nav /><Footer /></aside>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85%] bg-white flex flex-col shadow-xl"><Brand /><Nav /><Footer /></aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="app-header sticky top-0 z-30">
          <div className="px-4 md:px-7 h-16 flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="md:hidden icon-button text-slate-600 text-xl leading-none" aria-label="Open navigation">☰</button>
            <div className="min-w-0 flex-1"><p className="font-bold text-slate-800 truncate">{current?.label || 'Dashboard'}</p><p className="hidden sm:block text-[11px] text-slate-400">Barangay Lucero · Bolinao, Pangasinan</p></div>
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700"><i className="status-dot" /> SK Management Portal</span>
            <div className="avatar-circle md:hidden">{user.full_name.split(/\s+/).map((part) => part[0]).slice(0,2).join('').toUpperCase()}</div>
          </div>
        </header>
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 md:px-7 py-6 md:py-8">{children}</main>
      </div>
    </div>
  );
}
