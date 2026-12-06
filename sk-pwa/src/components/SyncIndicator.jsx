import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff, CloudUpload } from 'lucide-react';
import { countQueued, syncTimeKey } from '../recordQueue';

export default function SyncIndicator({ owner, open }) {
  const [state, setState] = useState({count:0,online:navigator.onLine});
  const [sending,setSending] = useState(false);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    const read = async () => {
      const count = await countQueued(owner).catch(() => 0);
      if (active) setState({count,online:navigator.onLine,last:Number(localStorage.getItem(syncTimeKey(owner)))});
    };
    const progress = event => {if(event.detail.owner === owner) setSending(event.detail.active);};
    window.addEventListener('record-upload-progress',progress);
    const events = ['online','offline','focus','storage','record-queue-changed'];
    read();
    events.forEach(name => window.addEventListener(name,read));
    const timer = setInterval(read,30000);
    return () => {window.removeEventListener('record-upload-progress',progress);active=false;clearInterval(timer);events.forEach(name => window.removeEventListener(name,read));};
  }, [owner]);
  const Icon = state.online ? state.count ? CloudUpload : Cloud : CloudOff;
  const label = sending ? 'Uploading' : state.count ? state.count + ' queued' : state.online ? 'Device sync' : 'Offline';
  const time = state.last ? new Date(state.last).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '';
  return <button className="sync-indicator" aria-label={'Device sync · ' + label} title={time ? 'Last synced at ' + time : label} onClick={open}>
    <Icon size={18}/><span>{label}</span>{state.count > 0 && <i aria-hidden="true">{state.count}</i>}
  </button>;
}
