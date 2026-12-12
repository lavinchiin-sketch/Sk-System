import AttendanceSheets from '../components/AttendanceSheets';
import { prepareRoster } from '../recordQueue';
import React, { useEffect, useState } from 'react';
import { CalendarDays, MapPin, Search } from 'lucide-react';
import { api } from '../api';
import { usePagedList, useDebounced, peso, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

const CATS = ['Sports', 'Education', 'Health', 'Environment', 'Livelihood', 'Leadership', 'Social', 'Other'];

export default function Events({ user, eventId }) {
  const isStaff = user.role !== 'youth';
  const [status, setStatus] = useState('');
  const [upcoming, setUpcoming] = useState(isStaff ? '' : '1');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const titleQuery = useDebounced(search.trim());
  const [message, setMessage] = useState(''); const [form, setForm] = useState(null); const [viewId, setViewId] = useState(eventId ?? null);
  const { list, setPage, error, reload } = usePagedList(api.listEvents, { search: titleQuery || undefined, category: category || undefined, status: status || undefined, upcoming: upcoming || undefined });

  return (
    <div className="space-y-4">
      <PageHeader title="Events & Activities" subtitle={isStaff ? 'Plan activities, review sign-ups, and record attendance' : 'Explore and sign up for SK activities'}>
        {isStaff && <button onClick={() => setForm({})} className="btn-primary text-sm">+ New event</button>}
      </PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      {isStaff && user.user_id && <AttendanceSheets owner={user.user_id}/>}
      <div className="activity-controls card">
        <label><span>Event title</span><span className="event-search"><Search size={17} aria-hidden="true" /><input type="search" className="input" placeholder="Search activities…" value={search} onChange={e => setSearch(e.target.value)} /></span></label>
        <label><span id="event-category-label">Category</span><select aria-labelledby="event-category-label" className="input" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{CATS.map(cat => <option key={cat}>{cat}</option>)}</select></label>
        {(category || search) && <button className="btn-secondary" onClick={() => {setCategory('');setSearch('');}}>Clear filters</button>}
      </div>
      {isStaff ? <Tabs tabs={[['', 'All'], ['planned', 'Planned'], ['ongoing', 'Ongoing'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]} active={status} onChange={setStatus} />
        : <Tabs tabs={[['1', 'Upcoming'], ['', 'All events']]} active={upcoming} onChange={setUpcoming} />}
      {!list ? (error ? null : <Spinner />) : list.data.length === 0 ? <EmptyState icon="📅" title={category || titleQuery ? "No matching activities" : "No events"} /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.data.map((e) => (
            <button key={e.event_id} onClick={() => setViewId(e.event_id)} className="card activity-ticket">
              <div className="ticket-band"><span><CalendarDays size={16} aria-hidden="true" />{fmtDate(e.event_date)}</span><StatusBadge status={e.status} /></div>
              <div className="ticket-body"><small>{e.category}</small><h2>{e.title}</h2>
                {e.venue && <p><MapPin size={15} aria-hidden="true" />{e.venue}</p>}
                {isStaff && <p>{e.registration_count} signed up · {e.attendee_count} attended</p>}
              </div>
              <span className="ticket-open">View activity <span aria-hidden="true">→</span></span>
            </button>
          ))}
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
      {form && <EventForm event={form} onClose={() => setForm(null)} onDone={() => { setForm(null); setMessage('Event saved.'); reload(); }} />}
      {viewId && <EventDetail owner={user.user_id} id={viewId} isStaff={isStaff} onClose={() => setViewId(null)} onEdit={(e) => { setViewId(null); setForm(e); }} onChanged={reload} />}
    </div>
  );
}

function EventForm({ event, onClose, onDone }) {
  const editing = !!event.event_id;
  const [terms, setTerms] = useState([]);
  const [f, setF] = useState({ title: '', description: '', category: 'Other', venue: '', event_date: '', start_time: '', end_time: '', budget_allocated: '', capacity: '', term_id: '', status: 'planned',
    ...Object.fromEntries(Object.entries(event).map(([k, v]) => [k, v ?? ''])) });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { api.listTerms().then((t) => { setTerms(t); if (!editing) { const a = t.find((x) => x.is_active); if (a) setF((p) => ({ ...p, term_id: a.term_id })); } }).catch(() => {}); }, []);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!f.title.trim() || !f.event_date) return setError('Title and date are required.');
    if (f.start_time && f.end_time && f.end_time.slice(0,5) <= f.start_time.slice(0,5)) return setError('End time must be after the start time.');
    if (Number(f.budget_allocated) < 0) return setError('Enter a non-negative event budget.');
    setBusy(true);
    try { editing ? await api.updateEvent(event.event_id, f) : await api.createEvent(f); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Event' : 'New Event'} wide>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title"><input className="input" value={f.title} onChange={set('title')} /></Field>
        <Field label="Description"><textarea rows={3} className="input" value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Category"><select className="input" value={f.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Venue"><input className="input" value={f.venue} onChange={set('venue')} /></Field>
          <Field label="Date"><input type="date" className="input" value={String(f.event_date).slice(0, 10)} onChange={set('event_date')} /></Field>
          <Field label="Budget (₱)"><input type="number" min="0" step="0.01" className="input" value={f.budget_allocated} onChange={set('budget_allocated')} /></Field>
          <Field label="Registration capacity" hint="Leave blank for unlimited spots."><input type="number" min="1" max="100000" step="1" className="input" value={f.capacity} onChange={set('capacity')} /></Field>
          <Field label="Start time"><input type="time" className="input" value={String(f.start_time).slice(0, 5)} onChange={set('start_time')} /></Field>
          <Field label="End time"><input type="time" className="input" value={String(f.end_time).slice(0, 5)} onChange={set('end_time')} /></Field>
          <Field label="SK term"><select className="input" value={f.term_id} onChange={set('term_id')}><option value="">—</option>{terms.map((t) => <option key={t.term_id} value={t.term_id}>{t.term_name}</option>)}</select></Field>
          {editing && <Field label="Status"><select className="input" value={f.status} onChange={set('status')}>{['planned', 'ongoing', 'completed', 'cancelled'].map((s) => <option key={s}>{s}</option>)}</select></Field>}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save event'}</button>
      </form>
    </Modal>
  );
}

function EventDetail({ owner, id, isStaff, onClose, onEdit, onChanged }) {
  const [e, setE] = useState(null); const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);
  const [registrationBusy, setRegistrationBusy] = useState(false);
  const [picker, setPicker] = useState(false); const [q, setQ] = useState(''); const [results, setResults] = useState([]); const [chosen, setChosen] = useState([]);
  const load = () => api.getEvent(id).then(setE).catch((x) => setError(x.message));
  useEffect(() => { load(); }, [id]);
  useEffect(() => { if (!picker) return; const t = setTimeout(() => api.listYouth({ search: q || undefined, limit: 15, status: 'active' }).then((r) => setResults(r.data)).catch(() => {}), 250); return () => clearTimeout(t); }, [q, picker]);

  async function mark() {
    if (!chosen.length) return;
    try { await api.markAttendance(id, chosen); setChosen([]); setPicker(false); load(); onChanged(); } catch (x) { setError(x.message); }
  }
  async function remove(yid) { try { await api.removeAttendance(id, yid); load(); onChanged(); } catch (x) { setError(x.message); } }
  async function changeRegistration() {
    setRegistrationBusy(true);
    setError('');
    try {
      await api.setEventRegistration(id, !(e.registered || e.waitlisted));
      await load();
      onChanged();
    } catch (x) { setError(x.message); }
    finally { setRegistrationBusy(false); }
  }
  if (!e) return <Modal open onClose={onClose} title="Loading…"><>{error ? <ErrorBanner message={error} /> : <Spinner />}</></Modal>;
  return (
    <Modal open onClose={onClose} title={e.title} wide>
      <div className="space-y-4 text-sm">
        <ErrorBanner message={error} />
        <div className="flex items-center gap-2 flex-wrap"><StatusBadge status={e.status} /><span className="text-slate-500">{fmtDate(e.event_date)}{e.start_time ? ` · ${String(e.start_time).slice(0, 5)}` : ''}</span></div>
        <p className="text-slate-500">{e.venue || 'Venue to be announced'} · {e.category}{isStaff ? ` · Budget ${peso(e.budget_allocated)}` : ''}</p>
        {e.description && <p className="text-slate-600 whitespace-pre-wrap">{e.description}</p>}
        {!isStaff && (
          <div className="space-y-2">
            {e.registered && <p role="status" className="font-semibold text-accent">You’re signed up.</p>}
            {e.waitlisted && <p role="status" className="font-semibold text-accent">You’re on the waitlist.</p>}
            {e.registration_open
              ? <button type="button" onClick={changeRegistration} disabled={registrationBusy} className={(e.registered || e.waitlisted) ? 'btn-secondary' : 'btn-primary'}>{e.registered ? 'Cancel sign-up' : e.waitlisted ? 'Leave waitlist' : e.capacity != null && e.registration_count >= e.capacity ? 'Join waitlist' : 'Sign up for event'}</button>
              : <p className="text-slate-500">Sign-up is closed.</p>}
          </div>
        )}
        {isStaff && (
          <details className="border-t border-slate-100 pt-3">
            <summary className="cursor-pointer font-semibold text-slate-700">Sign-ups ({e.registrations.length}{e.capacity != null ? ` / ${e.capacity}` : ''}) · Waitlist ({e.waitlist_count ?? 0})</summary>
            {e.registrations.length ? <ul className="mt-2 max-h-48 overflow-y-auto space-y-1">{e.registrations.map((r) => <li key={r.youth_id}>{r.full_name}</li>)}</ul> : <p className="mt-2 text-slate-500">Nobody has signed up yet.</p>}
            {e.registrations.length > 0 && navigator.locks && <button className="btn-secondary mt-2" onClick={async () => {
              try {await prepareRoster(owner,e);setPrepared(true);} catch (err) {setError(err.message);}
            }}>{prepared ? 'Offline sheet saved · Refresh copy' : 'Save sign-up sheet for offline attendance'}</button>}
          </details>
        )}
        {isStaff && (
          <div className="border-t border-slate-100 pt-3 space-y-2">
            <div className="flex justify-between items-center"><p className="font-medium text-slate-700">Attendance ({e.attendees.length})</p><button onClick={() => setPicker(!picker)} className="text-xs text-accent font-medium">{picker ? 'Close' : '+ Mark attendance'}</button></div>
            {picker && (
              <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                <input value={q} onChange={(x) => setQ(x.target.value)} placeholder="Search youth by name…" className="input" />
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {results.map((y) => (
                    <label key={y.youth_id} className="flex items-center gap-2 text-sm text-slate-600 py-0.5">
                      <input type="checkbox" checked={chosen.includes(y.youth_id)} onChange={() => setChosen((c) => c.includes(y.youth_id) ? c.filter((v) => v !== y.youth_id) : [...c, y.youth_id])} />{y.full_name}<span className="text-xs text-slate-400">{y.purok_sitio}</span>
                    </label>
                  ))}
                </div>
                <button onClick={mark} disabled={!chosen.length} className="btn-primary w-full text-sm py-2">Mark {chosen.length} present</button>
              </div>
            )}
            {e.attendees.length === 0 ? <p className="text-slate-400 text-xs">No attendance recorded yet.</p> : (
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
                {e.attendees.map((a) => <div key={a.attendance_id} className="flex justify-between py-1.5"><span className="text-slate-700">{a.full_name} <span className="text-xs text-slate-400">{a.purok_sitio}</span></span><button onClick={() => remove(a.youth_id)} className="text-xs text-red-500">Remove</button></div>)}
              </div>
            )}
          </div>
        )}
        {isStaff && <button onClick={() => onEdit(e)} className="btn-secondary w-full">Edit event</button>}
      </div>
    </Modal>
  );
}
