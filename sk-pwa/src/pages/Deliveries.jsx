import React, {useState,useEffect} from 'react';
import {Send, Inbox, Download, CornerUpLeft, Check, BookOpen, FileText, ArrowRight} from 'lucide-react';
import { api } from '../api';
import { usePagedList, useStatusRefresh } from '../hooks';
import {Modal, Field, ErrorBanner, SuccessBanner, EmptyState, Spinner, Pagination} from '../components/ui';

const offices = {
  barangay:'Sangguniang Barangay · Inbox',
  barangay_offline:'Sangguniang Barangay · Outside portal',
  lydc:'Local Youth Development Council',
  lgoo:'Office of the Local Government Operations Officer',
  budget_review:'Sangguniang Bayan / Panlungsod · Budget review',
  kk:'KK assembly presentation',
  sk:'SK council submission',
  posting:'Public posting',
};
const meetingHint = 'Furnish the Sangguniang Barangay and the municipal or city youth development council. Record each delivery separately.';
const reportHint = 'Submit annual and end-of-term reports to the Sangguniang Barangay. Present to the KK and furnish copies to the LYDC and LGOO.';
const budgetHint = 'For statutory review, submit to the Sangguniang Bayan or Panlungsod through the prescribed channel. A barangay copy is for information.';
const routeHelp = {
  'Meeting Notice': meetingHint, 'Meeting Minutes': meetingHint,
  'Accomplishment Report': reportHint, 'Financial Report': reportHint,
  'Annual Budget': budgetHint, 'Supplemental Budget': budgetHint,
  'Quarterly Financial Statement':'Furnish the SK and Sangguniang Barangay. Record the bulletin board and at least three other posting locations.',
  'KK Assembly Minutes':'Keep the approved minutes with the secretary. Check the copy for private member information.',
  'Resolution':'Record the posting locations of approved resolutions. Keep internal drafts private.',
  CBYDP:'Keep evidence of KK concurrence and log each public posting.',
  ABYIP:'Check alignment with the CBYDP and record public postings.',
};
const states = {sent:'Awaiting receipt',received:'Received',returned:'Returned',logged:'Logged externally'};
const stamp = date => String(date).replace('T',' ').slice(0,16)+' PHT';
const today = () => new Date(Date.now()+8*3600000).toISOString().slice(0,10);

export function SendRecord({ record, close, done }) {
  const [destination, choose] = useState('barangay');
  const [people, setPeople] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sending = destination === 'barangay';
  useEffect(() => {
    api.recipients().then(setPeople).catch(() => setError('Cannot load the receiving officers. Check the connection and the deployed SK API.'));
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const data = {record_id:record.record_id, destination, note:f.get('note'), authorized:f.has('authorized')};
    if (sending) data.recipient_id = Number(f.get('recipient'));
    else { data.activity_date = f.get('date'); data.reference_text = f.get('reference'); }
    setBusy(true);
    setError('');
    try { done(await api.sendRecord(data)); }
    catch(err) { setError(err.message); setBusy(false); }
  }
  return <Modal open title="Route a record" onClose={() => !busy && close()}>
    <form className="space-y-4" onSubmit={submit}>
      <div className="dispatch-file"><FileText size={20}/><strong>{record.title}</strong></div>
      {routeHelp[record.record_type] && <p className="issuer-note">{routeHelp[record.record_type]}</p>}
      <Field label="Destination or action"><select className="input" value={destination} onChange={e => {choose(e.target.value);setError('');}}>
        {Object.entries(offices).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
      </select></Field>
      {sending ? <Field label="Receiving officer" hint={people?.length===0 ? 'Ask the administrator to register a designated barangay receiving officer.' : 'Only this recipient gets the file in their barangay inbox.'}>
        <select required name="recipient" className="input" defaultValue="">
          <option value="">{people ? 'Select a recipient' : 'Loading recipients…'}</option>
          {people?.map(p => <option key={p.user_id} value={p.user_id}>{p.full_name} · #{p.user_id}</option>)}
        </select>
      </Field> : <>
        <p className="text-sm">Log an action already completed outside this portal. No file or message will be sent.</p>
        <Field label="Actual date (PHT)"><input type="date" name="date" className="input" defaultValue={today()} max={today()} required/></Field>
        <Field label={destination==='posting'?'Posting location':'Reference or evidence of delivery'}><input className="input" name="reference" maxLength={180} required/></Field>
      </>}
      <Field label={sending?'Message to recipient (optional)':'Office note (optional)'}><textarea name="note" maxLength={500} className="input"/></Field>
      <label key={destination} className="fee-confirm"><input type="checkbox" name="authorized" required/>I verified the destination, authority to share and removal of unnecessary personal data.</label>
      <ErrorBanner message={error}/>
      <button className="btn-primary w-full" disabled={busy || (sending && !people?.length)}>{busy?'Saving…':sending?'Send to barangay inbox':'Save external log'}</button>
    </form>
  </Modal>;
}

function Respond({row,action,close,done}) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const returning = action === 'returned';
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try { await api.respondDelivery(row.delivery_id,{status:action,reply:new FormData(e.currentTarget).get('reply')}); done(); }
    catch(err) {setError(err.message);setBusy(false);}
  }
  return <Modal open title={returning?'Return for correction':'Acknowledge receipt'} onClose={() => !busy && close()}>
    <form className="space-y-4" onSubmit={submit}>
      <p className="text-sm">#{row.delivery_id} · {row.title}</p>
      <p className="text-sm">The SK sender will be notified. This action records receipt or feedback only. It does not approve a budget or resolution.</p>
      <Field label={returning?'Reason for return':'Receipt reference or note (optional)'}><textarea name="reply" required={returning} className="input" maxLength={500}/></Field>
      <ErrorBanner message={error}/>
      <button disabled={busy} className="btn-primary w-full">{busy?'Saving…':returning?'Return to SK':'Confirm receipt'}</button>
    </form>
  </Modal>;
}

export default function Deliveries({user,navigate}) {
  const inbox = user.role==='barangay';
  const sender = user.role==='sk_official';
  const [filter,setFilter] = useState('');
  const [dialog,setDialog] = useState(null);
  const [notice,setNotice] = useState('');
  const {list,error,setError,setPage,reload} = usePagedList(api.deliveries,{status:filter});
  useStatusRefresh(() => {if(!dialog)reload();});
  async function download(row) {
    try {
      const blob = inbox ? await api.deliveryFile(row.delivery_id) : await api.downloadRecord(row.record_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href=url;
      a.download='SK-'+row.delivery_id+(/^[a-z0-9]+$/i.test(row.file_extension)?'.'+row.file_extension:'');
      a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(err){setError(err.message);}
  }
  return <div className="space-y-4">
    <section className="dispatch-hero">
      <div><small>{inbox?<Inbox size={16}/>:<Send size={16}/>} {inbox?'Sangguniang Barangay':'SK records'}</small>
        <h1>{inbox?'Barangay inbox':'Transmittal log'}</h1>
        <p>{inbox?'Only records addressed to you appear here. Confirm receipt or return a file to the SK with feedback.':'Track copies sent to the barangay and record actions taken outside the portal.'}</p>
      </div>
      <div className="dispatch-actions">
        {sender && <button onClick={()=>navigate('records')}><Send size={16}/> Choose a record</button>}
        <button onClick={()=>navigate('guide')}><BookOpen size={16}/> SK guide</button>
      </div>
    </section>
    <div className="dispatch-tabs" role="group" aria-label="Filter transmittals">
      {Object.entries({'':'All',...states}).filter(([key])=>!inbox || key!=='logged').map(([key,label])=>
        <button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}
          {list?.stats && <b>{key ? list.stats[key] || 0 : Object.values(list.stats).reduce((a,b)=>a+b,0)}</b>}
        </button>)}
    </div>
    <SuccessBanner message={notice}/>
    <ErrorBanner message={error && /not found|404|cannot get/i.test(error) ? 'The transmittal service is unavailable. Ask the administrator to deploy the updated SK API.' : error}/>
    {error && <button className="btn-secondary" onClick={reload}>Retry</button>}
    {!list ? !error && <Spinner/> : !list.data.length ? <EmptyState icon={<Inbox/>} title={filter?'No matching transmittals':'No transmittals yet'} hint={sender?'Open Records & Files to route a copy.':inbox?'The SK will notify you when a record arrives.':'Sent files will appear here.'}/> :
    <div className="space-y-3" key={filter}>{list.data.map((row,index)=>
      <article className="card delivery-row" key={row.delivery_id} style={{'--step':Math.min(index,4)}}>
        <div className="delivery-meta"><b>SK-{String(row.delivery_id).padStart(4,'0')}</b><span>{row.record_type}</span><strong data-state={row.status}>{states[row.status]}</strong></div>
        <h2>{row.title}</h2>
        <p className="delivery-path">{row.sender}<ArrowRight size={15}/>{row.recipient || offices[row.destination]}</p>
        <small>{row.status==='logged'?'Logged':'Sent'} {stamp(row.sent_at)}{row.responded_at && ' · Responded '+stamp(row.responded_at)}</small>
        {row.reference_text && <p>{row.activity_date} · {row.reference_text}</p>}
        {row.note && <p>{row.note}</p>}
        {row.reply && <blockquote><b>Barangay response</b><p>{row.reply}</p></blockquote>}
        <div className="delivery-controls">
          <button className="btn-secondary" onClick={()=>download(row)}><Download size={15}/> Download</button>
          {inbox && row.status==='sent' && <>
            <button className="btn-primary" onClick={()=>setDialog({row,action:'received'})}><Check size={16}/> Acknowledge</button>
            <button className="btn-secondary" onClick={()=>setDialog({row,action:'returned'})}><CornerUpLeft size={16}/> Return</button>
          </>}
          {sender && row.status==='returned' && <button className="btn-primary" onClick={()=>navigate('records')}>Open records to send a revision</button>}
        </div>
      </article>)}</div>}
    {list && <Pagination page={list.page} pages={list.pages} onChange={setPage}/>}
    {dialog && <Respond {...dialog} close={()=>setDialog(null)} done={()=>{setDialog(null);setNotice('Response saved. SK sender notified.');reload();}}/>}
  </div>;
}
