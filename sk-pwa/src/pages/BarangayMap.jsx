import { api } from '../api';
import { fmtDate } from '../hooks';
import React, { useState, useEffect } from 'react';
import { organization } from '../organization';

const luceroPlaces = [
  { title: 'Lucero', detail: 'Barangay center · Santiago Island', query: '16.4046,119.9131', zoom: 15 },
  { title: 'Barangay Hall', detail: 'Local government office', query: 'Lucero Barangay Hall, Bolinao, Pangasinan', zoom: 17 },
];
const places = organization.showLuceroCensus ? luceroPlaces : [
  { title: organization.community, detail: organization.location, query: organization.mapQuery || [organization.community, organization.location].filter(Boolean).join(', '), zoom: 15 },
];
const psa = 'https://psa.gov.ph/classification/psgc/barangays/0105514000';
const historical = 'https://www.philatlas.com/luzon/r01/pangasinan/bolinao/lucero.html';
const population = [[2010, 2960], [2015, 3168], [2020, 3364], [2024, 3256]];
const format = new Intl.NumberFormat('en-PH');

export function LuceroSummary({ onOpen }) {
  if (!organization.showLuceroCensus) return <button className="btn-secondary" onClick={onOpen}>Open community map</button>;
  return (
    <section className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-slate-700">Lucero population</p>
        <p className="mt-1 text-3xl font-extrabold text-slate-800">{format.format(population.at(-1)[1])}</p>
        <p className="mt-1 text-xs text-slate-500">PSA 2024 Census of Population</p>
      </div>
      <button className="btn-secondary" onClick={onOpen}>Map and census profile</button>
    </section>
  );
}

export default function BarangayMap({ user, navigate }) {
  const [place, setPlace] = useState(places[0]);
  const [events, setEvents] = useState([]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = user.role === 'youth' ? api.youthDashboard() : api.adminDashboard();
    load.then(data => {if (active) setEvents((data.upcoming_events || data.upcomingEvents || []).filter(e => e.venue?.trim()));}).catch(() => {});
    return () => {active=false;};
  }, [user]);
  const venues = [...new Set(events.map(e => e.venue))].map(title => ({title, detail:'Venue listed by the SK office', query:[title, organization.community, organization.location].filter(Boolean).join(', '), zoom:16}));
  const [satellite, setSatellite] = useState(false);
  const query = encodeURIComponent(place.query);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${query}`;
  const map = `https://maps.google.com/maps?q=${query}&z=${place.zoom}&t=${satellite ? 'k' : 'm'}&output=embed`;
  const [, latestCount] = population.at(-1);
  return (
    <div className="space-y-5">
      <header className="coastal-surface lucero-map-hero rounded-2xl p-6 sm:p-8 text-white">
        <div>
          <p className="text-sm text-teal-100">{organization.showLuceroCensus ? "Santiago Island · Bolinao, Pangasinan" : organization.location}</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold">{organization.community}</h1>
        </div>
        {organization.showLuceroCensus && <div className="lucero-census-summary">
          <strong className="block text-3xl font-extrabold tabular-nums">{format.format(latestCount)}</strong>
          <a href={psa} target="_blank" rel="noreferrer" className="text-sm text-teal-50 underline underline-offset-2">Residents · PSA 2024 census</a>
        </div>}
      </header>
      <div className={organization.showLuceroCensus ? "grid gap-4 xl:grid-cols-[1.8fr_1fr]" : "grid gap-4"}>
        <section className="card map-card overflow-hidden">
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-bold text-slate-800">Explore {organization.community}</h2><p className="text-xs text-slate-500 mt-1">{place.detail}</p></div>
              <a className="map-open" href={directions} target="_blank" rel="noreferrer">Get directions ↗</a>
            </div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-3">
              <div role="group" aria-label="Map location" className="flex flex-wrap gap-2">
                {places.concat(venues.filter(v => !places.some(p => p.title === v.title))).map((p) => (
                  <button key={p.title} aria-pressed={place.title === p.title} className={place.title === p.title ? 'btn-primary' : 'btn-secondary'} onClick={() => setPlace(p)}>{p.title}</button>
                ))}
              </div>
              <div role="group" aria-label="Map view" className="lucero-map-toggle">
                <button type="button" aria-pressed={!satellite} onClick={() => setSatellite(false)}>Street</button>
                <button type="button" aria-pressed={satellite} onClick={() => setSatellite(true)}>Satellite</button>
              </div>
            </div>
          </div>
          {events.filter(e => e.venue === place.title).map(e => <button key={e.event_id} className="venue-activity" onClick={() => navigate('events',{eventId:e.event_id})}><strong>{e.title}</strong><span>{fmtDate(e.event_date)} · View activity →</span></button>)}
          <iframe className="barangay-map-frame" title={`${satellite ? 'Satellite' : 'Street'} map of ${place.title}${organization.location ? `, ${organization.location}` : ""}`} src={map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <p>{organization.showLuceroCensus && (place === places[0] ? 'Approximate barangay center · 16.4046° N, 119.9131° E' : 'Map search for ' + place.title)}</p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noreferrer" className="text-accent underline">Open map ↗</a>
          </div>
        </section>
        {organization.showLuceroCensus && <section className="card p-5 space-y-4">
          <h2 className="font-bold text-slate-800">Population by census year</h2>
          <p className="text-xs text-slate-500">All residents counted at each census.</p>
          <ul className="space-y-3">
            {population.map(([year, count]) => (
              <li key={year}>
                <div className="flex justify-between text-sm font-semibold text-slate-700"><span>{year}</span><span>{format.format(count)}</span></div>
                <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-teal-50 overflow-hidden">
                  <div className="census-bar h-full rounded-full bg-accent" style={{ width: `${count / 3500 * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-sm">
            <div><dt className="text-slate-500">Barangay type</dt><dd className="font-semibold text-slate-700">Rural</dd></div>
            <div><dt className="text-slate-500">PSGC code</dt><dd className="font-semibold text-slate-700">0105514016</dd></div>
          </dl>
          <div className="flex flex-wrap gap-3 text-xs">
            <a className="text-accent underline" href={psa} target="_blank" rel="noreferrer">PSA 2024 ↗</a>
            <a className="text-accent underline" href={historical} target="_blank" rel="noreferrer">PhilAtlas historical data ↗</a>
          </div>
        </section>}
      </div>
    </div>
  );
}
