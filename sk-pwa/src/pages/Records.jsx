import React, { useState } from 'react';
import { SendRecord } from './Deliveries';
import { Send } from 'lucide-react';
import { queuedRecords, saveUpload, manageUpload, syncTimeKey } from '../recordQueue';
import { api } from '../api';
import { useDebounced, usePagedList, fmtDate } from '../hooks.js';
import { ErrorBanner, EmptyState, Modal, Field, Pagination, PageHeader, Spinner, SuccessBanner } from '../components/ui.jsx';

const TYPES = ['Resolution','Meeting Minutes','CBYDP','ABYIP','Annual Budget','Accomplishment Report','Other','Meeting Notice','KK Assembly Minutes','Quarterly Financial Statement','Financial Report','Supplemental Budget','Disclosure Log'];
const ICONS = { Resolution:'⚖', 'Meeting Minutes':'☷', CBYDP:'◎', ABYIP:'₱', 'Annual Budget':'₱', 'Accomplishment Report':'▤', Other:'▣' };

export default function Records({ user, showSync, navigate }) {
  const [routing,setRouting] = useState(null);
  const [search,setSearch] = useState(''); const [type,setType] = useState(''); const [show,setShow] = useState(false); const [notice,setNotice] = useState('');
  const q = useDebounced(search);
  const {list,setPage,error,setError,reload} = usePagedList(api.listRecords,{search:q || undefined,type:type || undefined});
  const isYouth = user.role === 'youth';
  const [queue,setQueue] = useState([]);
  const [online,setOnline] = useState(navigator.onLine);
  const refresh = React.useRef(reload);
  refresh.current = reload;
  React.useEffect(() => {
    let active=true;
    const read = () => {
      if (!isYouth && user.user_id) queuedRecords(user.user_id).then(rows => {if(active) setQueue(rows);}).catch(() => {});
    };
    const connection = () => {setOnline(navigator.onLine); if(navigator.onLine) refresh.current();};
    const uploaded = () => {setNotice('Record uploaded to the SK office.'); refresh.current();};
    read();
    window.addEventListener('online',connection);
    window.addEventListener('offline',connection);
    window.addEventListener('record-uploaded',uploaded);
    window.addEventListener('record-queue-changed',read);
    const timer=setInterval(() => {read(); if(document.visibilityState==='visible' && navigator.onLine) refresh.current();},30000);
    return () => {
      active=false;
      clearInterval(timer);
      window.removeEventListener('online',connection);
      window.removeEventListener('offline',connection);
      window.removeEventListener('record-uploaded',uploaded);
      window.removeEventListener('record-queue-changed',read);
    };
  }, [isYouth,user.user_id]);
  async function updateQueue(row,retry) {
    const prompt=retry ? 'Check the records list first. Send this file again?' : 'Remove this local copy from the upload queue?';
    if (!window.confirm(prompt)) return;
    try {await manageUpload(row.id,user.user_id,retry,row.kind);} catch(e) {setError(e.message);}
  }
  async function download(record) {
    try {
      const file = await api.downloadRecord(record.record_id);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      const extension = /^[a-z0-9]+$/i.test(record.file_extension || '') ? `.${record.file_extension}` : '';
      link.href = url;
      link.download = record.title + extension;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e.message); }
  }
  async function toggleSharing(record) {
    const shared = !record.shared_with_youth;
    if (shared && !window.confirm(`Share “${record.title}” with all signed-in youth members?`)) return;
    try {
      await api.setRecordSharing(record.record_id, shared);
      setNotice(shared ? 'File shared with youth members.' : 'Youth access removed.');
      reload();
    } catch (e) { setError(e.message); }
  }
  async function remove(record) {
    if (!window.confirm(`Delete “${record.title}” and its uploaded file?`)) return;
    try { await api.deleteRecord(record.record_id); setNotice('Record deleted.'); reload(); }
    catch (e) { setError(e.message); }
  }
  return <div className="space-y-5">
    <PageHeader title={isYouth ? "SK Files" : "Records & Files"} subtitle={isYouth ? "Files shared by your SK office" : "Organize SK resolutions, plans, minutes, budgets, and reports"}>
      {!isYouth && <button className="btn-secondary text-sm" onClick={() => navigate('deliveries')}>Transmittals</button>}
      {!isYouth && <button onClick={() => setShow(true)} className="btn-primary text-sm">＋ Upload record</button>}
    </PageHeader>
    {!online && <p className="card p-3" role="status">{isYouth ? 'Offline. Reconnect to view shared files.' : 'Offline. Files you add will wait on this device until you reconnect.'}</p>}
    {!isYouth && (showSync || queue.length>0) && <section className="card p-4 space-y-2"><h2 className="section-title">Device sync</h2>{!queue.length && <p className="text-sm">Nothing waiting on this device.</p>}{Number(localStorage.getItem(syncTimeKey(user.user_id))) > 0 && <p className="record-reference">Last synced {new Date(Number(localStorage.getItem(syncTimeKey(user.user_id)))).toLocaleString()}</p>}{queue.map(row=><article key={row.id} className="border-t pt-2"><strong>{row.form.title}</strong><p className="text-sm" role="status">{row.status==='waiting'?'Waiting to sync':row.kind==='attendance'?'Attendance needs review. Check the event before retrying.':'Awaiting confirmation. Check the records list before retrying.'}</p>{row.message && <p>{row.message}</p>}
      {row.status==='unconfirmed' && <button className="btn-secondary" onClick={()=>updateQueue(row,true)}>Retry sync</button>} <button className="btn-secondary" onClick={()=>updateQueue(row,false)}>Remove local copy</button></article>)}</section>}
    <ErrorBanner message={online ? error : ''}/><SuccessBanner message={notice}/>
    <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3">
      <label className="flex-1"><span className="sr-only">Search records</span><input className="input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search title or description…"/></label>
      <label className="sm:w-60"><span className="sr-only">Filter by type</span><select className="input" value={type} onChange={e=>setType(e.target.value)}><option value="">All record types</option>{TYPES.map(t=><option key={t}>{t}</option>)}</select></label>
    </div>
    {!list ? (online && !error ? <Spinner/> : null) : list.data.length===0 ? <div className="card"><EmptyState icon="🗂" title="No records found" hint={isYouth ? "Files will appear here when the SK office shares them." : "Upload an SK record or change your search filter."}/></div> : <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
      {list.data.map(r=><article key={r.record_id} className="file-card card p-4 flex flex-col min-h-52 min-w-0">
        <div className="flex items-start gap-3"><div className="record-icon">{ICONS[r.record_type] || '▣'}</div><div className="min-w-0 flex-1"><span className="badge bg-blue-50 text-blue-700">{r.record_type}</span><h2 className="font-bold text-slate-800 mt-2 leading-snug">{r.title}</h2></div></div>
        {r.description && <p className="text-xs text-slate-500 mt-3 line-clamp-2">{r.description}</p>}
        <div className="mt-auto pt-4"><p className="text-[11px] text-slate-400">{r.record_date ? fmtDate(r.record_date) : 'No record date'}{r.term_name ? ` · ${r.term_name}` : ''}</p>
          <div className="flex items-center flex-wrap justify-between gap-2 border-t border-slate-100 mt-3 pt-3"><span className="truncate text-[11px] text-slate-400">{r.shared_with_youth && !isYouth ? 'Shared with youth' : r.uploaded_by_name ? `Uploaded by ${r.uploaded_by_name}` : 'SK file'}</span><div className="flex flex-wrap gap-2">
            <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => download(r)} aria-label={`Download ${r.title}`}>Download file</button>
            {user.role==='super_admin' && <button className="btn-danger !px-2.5 !py-1.5 text-xs" onClick={()=>remove(r)} aria-label={`Delete ${r.title}`}>Delete</button>}
          </div></div>
          {user.role === 'sk_official' && <button className="btn-secondary w-full mt-3 text-sm" onClick={()=>setRouting(r)}><Send size={15}/> Route record</button>}
          {user.role === 'super_admin' && <button onClick={() => toggleSharing(r)} className="text-accent underline text-xs mt-3">{r.shared_with_youth ? 'Remove youth access' : 'Share with youth'}</button>}
        </div>
      </article>)}
    </div>}
    {list && <Pagination page={list.page} pages={list.pages} onChange={setPage}/>}
    {routing && <SendRecord record={routing} close={()=>setRouting(null)} done={result=>{
      setRouting(null);
      setNotice('Transmittal #'+result.delivery_id+(result.status==='sent'?' sent to the barangay inbox.':' recorded. No message was sent.'));
    }}/>}
    {show && <UploadModal owner={user.user_id} onClose={()=>setShow(false)} onDone={queued=>{setShow(false);setNotice(queued?'File saved on this device for sync.':'SK record uploaded.');if(!queued)reload();}}/>}
  </div>;
}

function UploadModal({owner,onClose,onDone}) {
  const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [terms,setTerms]=useState([]); const [form,setForm]=useState({title:'',record_type:TYPES[0],record_date:'',term_id:'',description:''}); const [file,setFile]=useState(null);
  React.useEffect(()=>{api.listTerms().then(setTerms).catch(()=>{});},[]);
  const change=(key,value)=>setForm({...form,[key]:value});
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (navigator.locks && window.indexedDB) {
        await saveUpload(owner, form, file);
        onDone(true);
        return;
      }
      if (!navigator.onLine) throw new Error('This browser needs an internet connection to upload.');
      const body = new FormData();
      for (const [key, value] of Object.entries(form)) {
        if (value) body.append(key, value);
      }
      body.append('file', file);
      await api.createRecord(body);
      onDone();
    } catch (err) {
      setError(err.name === 'QuotaExceededError' ? 'Device storage is full. Free some space and save again.' : err.message);
    } finally {
      setBusy(false);
    }
  }
  return <Modal open onClose={onClose} title="Upload SK Record" wide>
    <form onSubmit={submit} className="space-y-3">
      <Field label="Record title"><input className="input" value={form.title} onChange={e=>change('title',e.target.value)} placeholder="e.g. SK Resolution No. 01" required maxLength={180}/></Field>
      <div className="grid sm:grid-cols-2 gap-3"><Field label="Record type"><select className="input" value={form.record_type} onChange={e=>change('record_type',e.target.value)}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></Field><Field label="Record date"><input className="input" type="date" value={form.record_date} onChange={e=>change('record_date',e.target.value)}/></Field></div>
      <Field label="SK term"><select className="input" value={form.term_id} onChange={e=>change('term_id',e.target.value)}><option value="">No term selected</option>{terms.map(t=><option key={t.term_id} value={t.term_id}>{t.term_name}{t.is_active?' · Active':''}</option>)}</select></Field>
      <Field label="Description"><textarea className="input min-h-20" value={form.description} onChange={e=>change('description',e.target.value)} placeholder="Short note to help find this file later" maxLength={1000}/></Field>
      <Field label="File (PDF, image, or office document)" hint="Maximum 8 MB."><input className="input" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip" onChange={e=>setFile(e.target.files?.[0]||null)} required/></Field>
      {error && <ErrorBanner message={error}/>}<button className="btn-primary w-full" disabled={busy}>{busy?'Saving…':navigator.onLine?'Upload record':'Save for sync'}</button>
    </form>
  </Modal>;
}
