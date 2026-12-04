import React, { useState } from 'react';
import { PageIcon } from './WorkspaceLinks';

const services = {
  youth: [
    ['documents', 'Humiling ng dokumento', 'Magpadala ng request at tingnan ang status nito.'],
    ['scholarships', 'Maghanap ng scholarship', 'Tingnan ang mga programa at ang iyong aplikasyon.'],
    ['events', 'Tingnan ang mga aktibidad', 'Alamin ang iskedyul ng mga event ng SK.'],
  ],
  sk: [
    ['youth', 'Buksan ang youth registry', 'Hanapin at i-update ang mga tala ng kabataan.'],
    ['events', 'Pamahalaan ang aktibidad', 'Ayusin ang iskedyul at detalye ng event.'],
    ['documents', 'Suriin ang mga request', 'Tingnan ang mga kahilingan para sa dokumento.'],
  ],
  admin: [
    ['officials', 'Pamahalaan ang mga account', 'Hanapin ang mga miyembro at ayusin ang kanilang access.'],
    ['reports', 'Tingnan ang mga ulat', 'Buksan ang mga ulat ng barangay.'],
    ['settings', 'Ayusin ang mga setting', 'Pamahalaan ang mga termino at configuration ng SK.'],
  ],
};

export function destinationFor(role, requested) {
  return services[role]?.some(([page]) => page === requested) ? requested : 'dashboard';
}

export default function ServiceFinder({ portals }) {
  const [role, setRole] = useState('youth');
  return <section className="service-finder" aria-labelledby="services-title">
    <h2 id="services-title">Anong serbisyo ang kailangan mo?</h2>
    <div className="service-switch" role="group" aria-label="Pumili ng tungkulin">
      {portals.map(({ key, title }) => <button key={key} type="button" aria-pressed={role === key} onClick={() => setRole(key)}>{title}</button>)}
    </div>
    <ul>{services[role].map(([page, title, description]) => <li key={page}>
      <a href={`#sign-in/${role}?page=${page}`}><i className="service-symbol"><PageIcon page={page} /></i><strong>{title}</strong><span>{description}</span><b aria-hidden="true">→</b></a>
    </li>)}</ul>
  </section>;
}
