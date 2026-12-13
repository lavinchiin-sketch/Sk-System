import React, { useEffect, useRef, useState } from 'react';
import { Clock3, Menu, Pause, Play, X } from 'lucide-react';
import { organization } from '../organization';

const philippineTime = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila', weekday: 'short', month: 'short', day: 'numeric',
  hour: 'numeric', minute: '2-digit', hour12: true,
});

export function PortalMark() {
  return <img src={import.meta.env.BASE_URL + 'lucero-mark.svg'} width="48" height="48" className="civic-mark" alt="" />;
}

function PhilippineClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setInterval(update, 10000);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, []);
  return <time dateTime={now.toISOString()}><Clock3 size={14}/>{philippineTime.format(now)} PHT</time>;
}

export function MotionToggle() {
  const [paused, setPaused] = useState(() => localStorage.getItem('sk_motion') === 'paused');
  useEffect(() => {
    function sync() {
      const disabled = localStorage.getItem('sk_motion') === 'paused';
      document.documentElement.classList.toggle('motion-paused', disabled);
      setPaused(disabled);
    }
    window.addEventListener('sk-motion', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('sk-motion', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const label = paused ? 'Resume animations' : 'Pause animations';
  return <button className="motion-toggle" type="button" aria-label={label} title={label}
    onClick={() => {
      localStorage.setItem('sk_motion', paused ? 'auto' : 'paused');
      window.dispatchEvent(new Event('sk-motion'));
    }}>{paused ? <Play size={16}/> : <Pause size={16}/>}</button>;
}

export default function CivicHeader({ route }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const header = useRef(null);
  useEffect(() => {
    if (!open) return;
    const escape = e => { if (e.key === 'Escape') { setOpen(false); trigger.current.focus(); } };
    const outside = e => { if (!header.current.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  const links = [
    ['portals', 'Services'],
    ...(organization.showLuceroCensus ? [['sk-council','SK Council'],['barangay-profile','Barangay']] : []),
    ['barangay-map', 'Map'],
    ['sk-guide','SK guide'],
    ['gabay','Help'],
  ];
  return <>
    <div className="civic-strip"><div className="portal-wrap">
      <span>Sangguniang Kabataan · {organization.community}</span>
      <PhilippineClock/>
    </div></div>
    <header className="civic-header" ref={header}>
      <div className="portal-wrap">
        <a href="#" className="civic-brand" aria-label={organization.name + ' home'} onClick={() => setOpen(false)}>
          <PortalMark/><span>{organization.name}<small>{organization.location}</small></span>
        </a>
        <button ref={trigger} aria-controls="civic-nav" aria-label="Menu" aria-expanded={open}
          className="civic-menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
        <nav aria-label="Public navigation" id="civic-nav" data-open={open} onClick={() => setOpen(false)}>
          {links.map(([key, title]) => <a key={key} href={'#'+key} aria-current={route === key ? 'page' : undefined}>{title}</a>)}
        </nav>
        <a className="civic-signin" href="#sign-in" onClick={() => setOpen(false)}>Sign in</a>
      </div>
    </header>
  </>;
}
