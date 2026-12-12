import React, { useEffect, useRef } from 'react';

import { CheckCircle2, AlertCircle } from 'lucide-react';

const BADGES = {
  active: 'bg-emerald-100 text-emerald-700', inactive: 'bg-slate-100 text-slate-500',
  pending: 'bg-amber-100 text-amber-700', processing: 'bg-blue-100 text-blue-700', ready: 'bg-indigo-100 text-indigo-700',
  released: 'bg-emerald-100 text-emerald-700', approved: 'bg-emerald-100 text-emerald-700', disbursed: 'bg-teal-100 text-teal-700',
  rejected: 'bg-red-100 text-red-700', open: 'bg-emerald-100 text-emerald-700', closed: 'bg-slate-100 text-slate-500',
  planned: 'bg-blue-100 text-blue-700', ongoing: 'bg-amber-100 text-amber-700', completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-slate-100 text-slate-500', proposed: 'bg-slate-100 text-slate-600',
  income: 'bg-emerald-100 text-emerald-700', expense: 'bg-red-100 text-red-700',
};
export function StatusBadge({ status }) {
  return <span className={`badge ${BADGES[status] || 'bg-slate-100 text-slate-600'}`}><i className="badge-dot" aria-hidden="true" />{String(status || '').replace(/_/g, ' ')}</span>;
}
export function EmptyState({ icon = '—', title, hint }) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <p>{title}</p>
      {hint && <p>{hint}</p>}
    </div>
  );
}
export function Spinner({ label = 'Loading…' }) {
  return <div role="status" className="flex items-center gap-2 text-sm text-slate-500 py-6 justify-center"><span className="animate-spin inline-block w-4 h-4 border-2 border-slate-300 border-t-accent rounded-full" aria-hidden="true" />{label}</div>;
}
export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}
// Placeholder shaped like the home screens, so the page does not jump when data arrives.
export function HomeSkeleton() {
  return (
    <div className="workspace-home" role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-40 sm:h-44 !rounded-[20px]" />
      <div className="registry-metrics" style={{ '--columns': 4 }}>
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[6.25rem]" />)}
      </div>
      <Skeleton className="h-28" />
      <Skeleton className="h-48" />
    </div>
  );
}
export function ErrorBanner({ message }) {
  return message ? <div role="alert" className="banner banner-error mb-3"><AlertCircle size={18} aria-hidden="true"/><span>{message}</span></div> : null;
}
export function SuccessBanner({ message }) {
  return message ? <div role="status" className="banner banner-success mb-3 break-words"><CheckCircle2 size={18} aria-hidden="true"/><span>{message}</span></div> : null;
}
export function Modal({ open, onClose, title, children, wide }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!panel.current.contains(previous)) panel.current.focus();
    const onKey = event => {
      if (panel.current !== [...document.querySelectorAll('[aria-modal=true]')].at(-1)) return;
      if (event.key === 'Escape') return close.current();
      if (event.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')].filter(el => !el.disabled && el.getClientRects().length);
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && [panel.current,first].includes(document.activeElement)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {document.body.style.overflow = old; window.removeEventListener('keydown',onKey); if (previous?.isConnected) previous.focus();};
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center" role="presentation">
      <div className="absolute inset-0 bg-black/40 modal-backdrop" onClick={onClose} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`relative bg-white w-full ${wide ? 'md:max-w-2xl' : 'md:max-w-md'} max-h-[90dvh] overflow-y-auto modal-panel`}>
        <div className="modal-head flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 className="text-slate-800">{title}</h3>
          <button type="button" onClick={onClose} className="modal-close" aria-label="Close">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="text-sm text-slate-700 font-semibold">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="text-xs text-slate-500 mt-1 block">{hint}</span>}
    </label>
  );
}
export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 pt-4 text-sm">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="btn-secondary px-3 py-1.5 disabled:opacity-40">‹ Prev</button>
      <span className="text-slate-500 tabular-nums">Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)} className="btn-secondary px-3 py-1.5 disabled:opacity-40">Next ›</button>
    </div>
  );
}
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="desk-page-heading flex items-start justify-between gap-3 flex-wrap">
      <div><h1>{title}</h1>{subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}</div>
      <div className="flex gap-2 flex-wrap">{children}</div>
    </div>
  );
}
export function StatCard({ label, value, tone, onClick, icon }) {
  const cls = { green: 'border-emerald-200 bg-emerald-50', amber: 'border-amber-200 bg-amber-50', red: 'border-red-200 bg-red-50', blue: 'border-blue-200 bg-blue-50' }[tone] || 'border-slate-100 bg-white';
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp {...(onClick ? { type: 'button', onClick } : {})} className={`portal-stat card p-4 text-left ${cls} ${onClick ? 'hover:shadow-md transition' : ''}`}>
      <p className="text-2xl font-bold text-slate-800 break-words">{value}</p><p className="text-xs text-slate-500 mt-1">{label}</p>
      {icon && <span className="stat-icon" aria-hidden="true">{icon}</span>}
    </Comp>
  );
}
export function BarList({ items, colors = {}, max, suffix = '' }) {
  if (!items || items.length === 0) return <p className="text-sm text-slate-400">No data yet.</p>;
  const m = max || Math.max(...items.map((i) => Number(i.value) || 0), 1);
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <div key={it.label}>
          <div className="flex justify-between text-xs text-slate-500 mb-1"><span className="capitalize">{String(it.label ?? 'Unspecified').replace(/_/g, ' ')}</span><span>{it.value} {suffix}</span></div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className={`report-fill h-full rounded-full ${colors[it.label] || 'bg-accent'}`} style={{ width: `${Math.min(100, (Number(it.value) / m) * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tab-row">
      {tabs.map(([k, label]) => (
        <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={active === k} className={`tab-pill ${active === k ? 'is-active' : ''}`}>{label}</button>
      ))}
    </div>
  );
}
