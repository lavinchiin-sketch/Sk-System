import React, { useState } from 'react';
import { organization } from '../organization';
import { api } from '../api';
import { usePagedList, useDebounced, fmtDate } from '../hooks.js';
import { EmptyState, ErrorBanner, Field, Modal, PageHeader, Pagination, Spinner, SuccessBanner } from '../components/ui.jsx';

export default function Announcements({ user }) {
  const isStaff = user.role !== 'youth';
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState(''); const search = useDebounced(query);
  const { list, setPage, error: listError, reload } = usePagedList(api.listAnnouncements, { search: search.trim() || undefined });

  async function archive(id) {
    if (!window.confirm('Remove this announcement from the published list?')) return;
    setError('');
    try { await api.archiveAnnouncement(id); setMessage('Announcement archived.'); reload(); }
    catch (e) { setError(e.message); }
  }

  return (
    <div className="space-y-4 page-motion">
      <PageHeader title="Announcements" subtitle={`Updates from ${organization.name}`}>
        {isStaff && <button onClick={() => setFormOpen(true)} className="btn-primary text-sm">+ New announcement</button>}
      </PageHeader>
      <ErrorBanner message={error || listError} /><SuccessBanner message={message} />
      <label className="block max-w-xl"><span className="sr-only">Search announcements</span><input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search announcements by title or topic…" /></label>
      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="📢" title="No announcements yet" hint={isStaff ? 'Post an update for the youth and community.' : 'Check back for SK updates.'} /> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {list.data.map((a) => (
            <article key={a.announcement_id} className="card announcement-card p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2"><span className="badge bg-teal-50 text-teal-700">{a.category}</span>{isStaff && <button onClick={() => archive(a.announcement_id)} className="text-xs text-red-600 hover:underline">Archive</button>}</div>
              <div><h2 className="font-bold text-slate-800 leading-snug">{a.title}</h2><p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap break-words">{a.message}</p></div>
              <div className="mt-auto pt-2 border-t border-slate-100 flex flex-wrap justify-between gap-1 text-xs text-slate-400"><span>{a.author_name || organization.name}</span><time>{fmtDate(a.publish_at || a.created_at)}</time></div>
            </article>
          ))}
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
      {formOpen && <AnnouncementForm onClose={() => setFormOpen(false)} onDone={() => { setFormOpen(false); setMessage('Announcement published.'); reload(); }} />}
    </div>
  );
}

function AnnouncementForm({ onClose, onDone }) {
  const [form, setForm] = useState({ title: '', message: '', category: 'Community' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.value }));
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try { await api.createAnnouncement(form); onDone(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title="New announcement">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title"><input className="input" value={form.title} onChange={set('title')} maxLength={150} required /></Field>
        <Field label="Category"><select className="input" value={form.category} onChange={set('category')}><option>Community</option><option>Education</option><option>Sports</option><option>Health</option><option>Environment</option><option>Governance</option></select></Field>
        <Field label="Message"><textarea className="input min-h-28" rows={5} value={form.message} onChange={set('message')} maxLength={1000} required /></Field>
        {error && <p className="text-sm text-red-600 break-words">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Publishing…' : 'Publish announcement'}</button>
      </form>
    </Modal>
  );
}
