import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { PageIcon } from './WorkspaceLinks';

const services = {
  youth: [
    ['documents', 'Humiling ng dokumento', 'Magpadala ng request at tingnan ang status nito.'],
    ['scholarships', 'Maghanap ng scholarship', 'Tingnan ang mga programa at ang iyong aplikasyon.'],
    ['events', 'Tingnan ang mga aktibidad', 'Alamin ang iskedyul ng mga event ng SK.'],
    ['announcements','Basahin ang mga anunsiyo','Mga paalala at balita mula sa SK.'],
    ['records','Hanapin ang SK files','Tingnan ang mga file na ibinahagi sa kabataan.'],
  ],
  sk: [
    ['youth', 'Buksan ang youth registry', 'Hanapin at i-update ang mga tala ng kabataan.'],
    ['events', 'Pamahalaan ang aktibidad', 'Ayusin ang iskedyul at detalye ng event.'],
    ['documents', 'Suriin ang mga request', 'Tingnan ang mga kahilingan para sa dokumento.'],
    ['projects','Subaybayan ang mga proyekto','Buksan ang talaan ng mga programa at proyekto.'],
    ['scholarships','Suriin ang scholarship','Tingnan ang mga programa at aplikante.'],
  ],
  admin: [
    ['officials', 'Pamahalaan ang mga account', 'Hanapin ang mga miyembro at ayusin ang kanilang access.'],
    ['reports', 'Tingnan ang mga ulat', 'Buksan ang mga ulat ng barangay.'],
    ['settings', 'Ayusin ang mga setting', 'Pamahalaan ang mga termino at configuration ng SK.'],
    ['budget','Buksan ang badyet','Tingnan ang kita at gastusin ng SK.'],
    ['events','Pamahalaan ang mga aktibidad','Tingnan ang iskedyul at mga kalahok.'],
  ],
};

export function destinationFor(role, requested) {
  return services[role]?.some(([page]) => page === requested) ? requested : 'dashboard';
}

export default function ServiceFinder({ portals }) {
  const [role, setRole] = useState('youth');
  const [query, setQuery] = useState('');
  const matches = services[role].filter(row => row.join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="service-finder" aria-labelledby="services-title">
    <h2 id="services-title">Anong serbisyo ang kailangan mo?</h2>
    <div className="finder-controls"><label className="finder-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Hanapin ang serbisyo" placeholder="Hanapin ang serbisyo…" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <div className="service-switch" role="group" aria-label="Pumili ng tungkulin">
      {portals.map(({ key, title }) => <button key={key} type="button" aria-pressed={role === key} onClick={() => { setRole(key); setQuery(''); }}>{title}</button>)}
    </div></div>
    {matches.length === 0 && <p role="status">Walang tugmang serbisyo. <button onClick={() => setQuery('')}>Ipakita lahat</button></p>}
    <ul>{matches.map(([page, title, description]) => <li key={page}>
      <a href={`#sign-in/${role}?page=${page}`}><i className="service-symbol"><PageIcon page={page} /></i><strong>{title}</strong><span>{description}</span><b aria-hidden="true">→</b></a>
    </li>)}</ul>
  </section>;
}
