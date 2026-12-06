import React, { useEffect, useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { savedRosters, removeRoster, queueAttendance } from '../recordQueue';

export default function AttendanceSheets({ owner }) {
  const [sheets, setSheets] = useState([]);
  const [selected, setSelected] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const update = () => savedRosters(owner).then(rows => { if (active) setSheets(rows); }).catch(() => {});
    update();
    window.addEventListener('record-queue-changed',update);
    return () => {active=false; window.removeEventListener('record-queue-changed',update);};
  }, [owner]);
  async function save(sheet) {
    setBusy(true);
    try {
      await queueAttendance(owner, sheet, selected[sheet.id]);
      setSelected(previous => ({...previous,[sheet.id]:[]}));
      setMessage('Attendance saved for sync. Follow its status in Device sync.');
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }
  if (!sheets.length) return null;
  return <section className="card p-4 roster-sheets"><h2><CheckSquare size={18}/> Offline attendance sheets</h2>
    {sheets.map(sheet => <details key={sheet.id}><summary>{sheet.title}</summary>
      {sheet.people.map(person => <label key={person.youth_id}><input type="checkbox" checked={(selected[sheet.id] || []).includes(person.youth_id)}
        onChange={event => {const on=event.target.checked; setSelected(previous => {
          const ids = previous[sheet.id] || [];
          return {...previous,[sheet.id]:on ? [...ids,person.youth_id] : ids.filter(id => id !== person.youth_id)};
        });}}/>{person.full_name}</label>)}
      <div><button className="btn-primary" disabled={busy || !selected[sheet.id]?.length} onClick={() => save(sheet)}>Save attendance</button>
      <button className="btn-secondary" onClick={() => removeRoster(owner,sheet.eventId).catch(e => setMessage(e.message))}>Remove saved sheet</button></div>
    </details>)}
    {message && <p role="status">{message}</p>}
  </section>;
}
