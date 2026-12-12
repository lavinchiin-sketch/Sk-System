import React from 'react';
import { api } from '../api';
import { usePagedList, fmtDate, useStatusRefresh } from '../hooks.js';
import { Spinner, EmptyState, Pagination, ErrorBanner } from '../components/ui.jsx';

export default function Notifications({ navigate, onUnreadChange }) {
  const { list, setPage, error, setError, reload } = usePagedList(api.listNotifications);
  useStatusRefresh(reload);
  async function markAll() {
    try { await api.markAllRead(); onUnreadChange(0); reload(); }
    catch (err) { setError(err.message); }
  }
  async function open(n) {
    try {
      if (!n.is_read) {
        await api.markRead(n.notification_id);
        onUnreadChange(count => Math.max(0, count - 1));
      }
      const url = new URL(n.link || '/', location.origin);
      const page = url.pathname.slice(1);
      if (page) navigate(page, {firstRequest: Number(url.searchParams.get('request')) || undefined});
      else reload();
    } catch (err) { setError(err.message); }
  }
  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">Notifications</h1><button onClick={markAll} className="text-xs text-accent font-medium">Mark all read</button></div>
      <ErrorBanner message={error} />
      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="🔔" title="No notifications" /> : (
        <div className="card divide-y divide-slate-50">
          {list.data.map((n) => (
            <button key={n.notification_id} onClick={() => open(n)} className={`w-full text-left p-4 ${n.is_read ? '' : 'bg-blue-50/60'}`}>
              <p className="text-sm font-medium text-slate-700">{n.title}</p><p className="text-sm text-slate-500">{n.message}</p>
              <p className="text-xs text-slate-400 mt-1">{fmtDate(n.created_at)}{!n.is_read && <span className="ml-2 text-teal-700 font-semibold">• New</span>}</p>
            </button>
          ))}
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
    </div>
  );
}
