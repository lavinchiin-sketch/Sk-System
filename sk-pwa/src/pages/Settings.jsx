import React, { useEffect, useState } from 'react';
import { FeeGuide } from '../components/DocumentFees';
import { api } from '../api';
import { fmtDate } from '../hooks.js';
import { ErrorBanner, SuccessBanner, Spinner, Field, PageHeader, StatusBadge } from '../components/ui.jsx';

export default function Settings() {
  const [s, setS] = useState(null); const [terms, setTerms] = useState(null); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [t, setT] = useState({ term_name: '', start_date: '', end_date: '', is_active: false }); const [busy, setBusy] = useState(false);
  const loadTerms = () => api.listTerms().then(setTerms).catch((e) => setError(e.message));
  useEffect(() => { api.getSettings().then(setS).catch((e) => setError(e.message)); loadTerms(); }, []);

  async function saveSettings(e) {
    e.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try { await api.updateSettings(s); setMessage('Settings saved.'); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function addTerm(e) {
    e.preventDefault(); setError(''); setMessage('');
    if (!t.term_name.trim()) return setError('Enter a term name, e.g. 2026–2030.');
    if (t.end_date && t.start_date && t.end_date < t.start_date) return setError('Term end must be on or after its start.');
    setBusy(true);
    try { await api.createTerm(t); setT({ term_name: '', start_date: '', end_date: '', is_active: false }); setMessage('Term added.'); loadTerms(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function activate(id) { try { await api.activateTerm(id); loadTerms(); } catch (e) { setError(e.message); } }
  if (!s || !terms) return error ? <ErrorBanner message={error} /> : <Spinner />;
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Settings" subtitle="Barangay information and SK terms" />
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      <FeeGuide manage/>
      <form onSubmit={saveSettings} className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">Barangay Information</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Barangay name"><input className="input" value={s.barangay_name || ''} onChange={set('barangay_name')} /></Field>
          <Field label="City / Municipality"><input className="input" value={s.city_municipality || ''} onChange={set('city_municipality')} /></Field>
          <Field label="Province"><input className="input" value={s.province || ''} onChange={set('province')} /></Field>
          <Field label="Contact number"><input className="input" value={s.contact_phone || ''} onChange={set('contact_phone')} /></Field>
          <Field label="Contact email"><input type="email" className="input" value={s.contact_email || ''} onChange={set('contact_email')} /></Field>
        </div>
        <button type="submit" disabled={busy} className="btn-primary">Save</button>
      </form>
      <div className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">SK Terms</h2>
        <p className="text-sm">RA 12232 sets a four-year elected term. Use the actual dates of office. The three-year CBYDP is a separate planning cycle.</p>
        {terms.length === 0 ? <p className="text-sm text-slate-400">No terms yet. Add the current one below.</p> : (
          <div className="divide-y divide-slate-50">
            {terms.map((x) => (
              <div key={x.term_id} className="flex items-center justify-between py-2 text-sm gap-2">
                <div><p className="font-medium text-slate-700">{x.term_name}</p><p className="text-xs text-slate-400">{fmtDate(x.start_date)} → {fmtDate(x.end_date)} · {x.officials} official(s)</p></div>
                {x.is_active ? <StatusBadge status="active" /> : <button onClick={() => activate(x.term_id)} className="text-xs text-accent font-medium">Set active</button>}
              </div>
            ))}
          </div>
        )}
        <form onSubmit={addTerm} className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          <Field label="Term name"><input required className="input" placeholder="e.g. 2026–2030" value={t.term_name} onChange={(e) => setT({ ...t, term_name: e.target.value })} /></Field>
          <Field label="Starts"><input type="date" className="input" value={t.start_date} onChange={(e) => setT({ ...t, start_date: e.target.value })} /></Field>
          <Field label="Ends"><input type="date" min={t.start_date} className="input" value={t.end_date} onChange={(e) => setT({ ...t, end_date: e.target.value })} /></Field>
          <label className="sm:col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={t.is_active} onChange={(e) => setT({ ...t, is_active: e.target.checked })} /> Set as active and replace the current term</label>
          <button type="submit" disabled={busy} className="btn-primary">Add term</button>
        </form>
      </div>
    </div>
  );
}
