import React, { useEffect, useState } from 'react';
import { api, fileUrl } from '../api';
import { usePagedList, peso, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, StatCard, Tabs } from '../components/ui.jsx';

// Keep the ledger totals independent of the selected transaction tab.
async function ledgerPage(filters) {
  if (!filters.type) return api.listTransactions(filters);
  const [page, totals] = await Promise.all([api.listTransactions(filters), api.listTransactions({ limit: 1 })]);
  return { ...page, summary: totals.summary };
}

export default function Budget({ user }) {
  const canManage = user.role === 'sk_official';
  const [tab, setTab] = useState('transactions'); const [type, setType] = useState(''); const [message, setMessage] = useState('');
  const [categories, setCategories] = useState(null); const [showTx, setShowTx] = useState(false); const [catForm, setCatForm] = useState(null);
  const { list, setPage, error, setError, reload } = usePagedList(ledgerPage, { type: type || undefined });
  const loadCats = () => api.listCategories().then(setCategories).catch((e) => setError(e.message));
  useEffect(() => { loadCats(); }, []);

  async function remove(tx) {
    if (!confirm(`Delete this ${tx.type} of ${peso(tx.amount)}?`)) return;
    try { await api.deleteTransaction(tx.transaction_id); reload(); loadCats(); } catch (e) { setError(e.message); }
  }
  const s = list?.summary || { total_income: 0, total_expense: 0 };
  return (
    <div className="space-y-4">
      <PageHeader title="Budget Management" subtitle="SK fund income, expenses, and allocations">
        <button onClick={() => setShowTx(true)} className="btn-primary text-sm">+ Record transaction</button>
      </PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Total income" value={!list ? "—" : peso(s.total_income)} tone="green" />
        <StatCard label="Total expenses" value={!list ? "—" : peso(s.total_expense)} tone="red" />
        <StatCard label="Overall balance" value={!list ? "—" : peso(s.total_income - s.total_expense)} tone="blue" />
      </div>
      <Tabs tabs={[['transactions', 'Transactions'], ['categories', 'Allocations']]} active={tab} onChange={setTab} />

      {tab === 'transactions' ? (
        <>
          <Tabs tabs={[['', 'All'], ['income', 'Income'], ['expense', 'Expenses']]} active={type} onChange={setType} />
          {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="💰" title="No transactions yet" /> : (
            <div className="card overflow-x-auto">
              <table className="responsive-list w-full text-sm min-w-[640px]">
                <thead><tr className="text-left text-slate-400 border-b border-slate-100"><th className="px-4 py-2 font-medium">Date</th><th className="px-4 py-2 font-medium">Description</th><th className="px-4 py-2 font-medium">Category</th><th className="px-4 py-2 font-medium text-right">Amount</th><th className="px-4 py-2"></th></tr></thead>
                <tbody>
                  {list.data.map((t) => (
                    <tr key={t.transaction_id} className="border-b border-slate-50 last:border-0">
                      <td data-label="Date" className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{fmtDate(t.transaction_date)}</td>
                      <td data-label="Description" className="px-4 py-2.5"><p className="text-slate-700">{t.description}</p><p className="text-xs text-slate-400">{[t.event_title, t.project_title].filter(Boolean).join(' · ')}{t.receipt_path && <> <a href={fileUrl(t.receipt_path)} target="_blank" rel="noreferrer" className="text-accent">receipt</a></>}</p></td>
                      <td data-label="Category" className="px-4 py-2.5 text-slate-600">{t.category_name || '—'}</td>
                      <td data-label="Amount" className={`px-4 py-2.5 text-right font-medium whitespace-nowrap ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>{t.type === 'income' ? '+' : '−'}{peso(t.amount)}</td>
                      <td data-label="Actions" className="px-4 py-2.5 text-right">{canManage && <button onClick={() => remove(t)} className="text-xs text-red-500">Delete</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
        </>
      ) : (
        <>
          {canManage && <button onClick={() => setCatForm({})} className="btn-secondary text-sm">+ Add allocation</button>}
          {!categories ? <Spinner /> : categories.length === 0 ? <EmptyState icon="💰" title="No budget allocations yet" /> : (
            <div className="grid sm:grid-cols-2 gap-3">
              {categories.map((c) => {
                const pct = c.allocated_amount ? Math.min(100, Math.round((c.spent / c.allocated_amount) * 100)) : 0;
                return (
                  <div key={c.category_id} className="card p-4">
                    <div className="flex justify-between"><p className="font-medium text-slate-700">{c.category_name}</p>{canManage && <button onClick={() => setCatForm(c)} className="text-xs text-accent">Edit</button>}</div>
                    <p className="text-xs text-slate-400">{c.term_name || ''}</p>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden mt-3"><div className={`h-full rounded-full ${pct > 90 ? 'bg-red-500' : 'bg-accent'}`} style={{ width: `${pct}%` }} /></div>
                    <div className="flex justify-between text-xs text-slate-500 mt-1"><span>Spent {peso(c.spent)}</span><span>of {peso(c.allocated_amount)}</span></div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      {showTx && <TxForm categories={categories || []} onClose={() => setShowTx(false)} onDone={() => { setShowTx(false); setMessage('Transaction recorded.'); reload(); loadCats(); }} />}
      {catForm && <CatForm cat={catForm} onClose={() => setCatForm(null)} onDone={() => { setCatForm(null); loadCats(); }} />}
    </div>
  );
}

function TxForm({ categories, onClose, onDone }) {
  const [f, setF] = useState({ type: 'expense', amount: '', description: '', transaction_date: new Date().toISOString().slice(0, 10), category_id: '', event_id: '', project_id: '' });
  const [receipt, setReceipt] = useState(null); const [events, setEvents] = useState([]); const [projects, setProjects] = useState([]);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { api.listEvents({ all: 1 }).then((r) => setEvents(r.data)).catch(() => {}); api.listProjects({ all: 1 }).then((r) => setProjects(r.data)).catch(() => {}); }, []);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!f.amount || Number(f.amount) <= 0 || !f.description.trim()) return setError('Enter a valid amount and a description.');
    setBusy(true);
    try { const fd = new FormData(); Object.entries(f).forEach(([k, v]) => v !== '' && fd.append(k, v)); if (receipt) fd.append('receipt', receipt); await api.createTransaction(fd); onDone(); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title="Record Transaction">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Type"><select className="input" value={f.type} onChange={set('type')}><option value="expense">Expense</option><option value="income">Income</option></select></Field>
          <Field label="Amount (₱)"><input type="number" min="0.01" step="0.01" className="input" value={f.amount} onChange={set('amount')} /></Field>
        </div>
        <Field label="Description"><input className="input" value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Date"><input type="date" className="input" value={f.transaction_date} onChange={set('transaction_date')} /></Field>
          <Field label="Allocation"><select className="input" value={f.category_id} onChange={set('category_id')}><option value="">—</option>{categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}</select></Field>
          <Field label="Linked event"><select className="input" value={f.event_id} onChange={set('event_id')}><option value="">—</option>{events.map((c) => <option key={c.event_id} value={c.event_id}>{c.title}</option>)}</select></Field>
          <Field label="Linked project"><select className="input" value={f.project_id} onChange={set('project_id')}><option value="">—</option>{projects.map((c) => <option key={c.project_id} value={c.project_id}>{c.title}</option>)}</select></Field>
        </div>
        <Field label="Receipt (optional)"><input type="file" onChange={(e) => setReceipt(e.target.files[0])} className="text-sm" /></Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </Modal>
  );
}

function CatForm({ cat, onClose, onDone }) {
  const editing = !!cat.category_id; const [terms, setTerms] = useState([]);
  const [f, setF] = useState({ category_name: cat.category_name || '', allocated_amount: cat.allocated_amount || '', term_id: cat.term_id || '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api.listTerms().then(setTerms).catch(() => {}); }, []);
  async function submit(e) {
    e.preventDefault(); if (!f.category_name.trim()) return setError('Enter a name.');
    setBusy(true);
    try { editing ? await api.updateCategory(cat.category_id, f) : await api.createCategory(f); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Allocation' : 'Add Allocation'}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Name"><input className="input" value={f.category_name} onChange={(e) => setF({ ...f, category_name: e.target.value })} placeholder="e.g. Sports Development" /></Field>
        <Field label="Allocated amount (₱)"><input type="number" min="0" step="0.01" className="input" value={f.allocated_amount} onChange={(e) => setF({ ...f, allocated_amount: e.target.value })} /></Field>
        {!editing && <Field label="SK term"><select className="input" value={f.term_id} onChange={(e) => setF({ ...f, term_id: e.target.value })}><option value="">—</option>{terms.map((t) => <option key={t.term_id} value={t.term_id}>{t.term_name}</option>)}</select></Field>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  );
}
