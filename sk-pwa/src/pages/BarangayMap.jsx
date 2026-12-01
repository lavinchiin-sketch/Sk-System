import React, { useState } from 'react';

const places = [
  { title: 'Lucero', query: '16.4046,119.9131', zoom: 15 },
  { title: 'Barangay Hall', query: 'Lucero Barangay Hall, Bolinao, Pangasinan', zoom: 17 },
];
const psa = 'https://psa.gov.ph/classification/psgc/barangays/0105514000';
const historical = 'https://www.philatlas.com/luzon/r01/pangasinan/bolinao/lucero.html';
const population = [[2010, 2960], [2015, 3168], [2020, 3364], [2024, 3256]];
const format = new Intl.NumberFormat('en-PH');

export function LuceroSummary({ onOpen }) {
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

export default function BarangayMap() {
  const [place, setPlace] = useState(places[0]);
  const query = encodeURIComponent(place.query);
  return (
    <div className="space-y-5">
      <header className="coastal-surface rounded-2xl p-5 sm:p-7 text-white">
        <h1 className="text-2xl md:text-3xl font-extrabold">Barangay Lucero</h1>
        <p className="mt-2 text-sm text-teal-50">Santiago Island · Bolinao, Pangasinan</p>
      </header>
      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <section className="card map-card overflow-hidden">
          <div className="p-4 md:p-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-slate-800">Barangay Map</h2>
            <a className="map-open" href={`https://www.google.com/maps/dir/?api=1&destination=${query}`} target="_blank" rel="noreferrer">Get directions ↗</a>
            <div role="group" aria-label="Map location" className="flex flex-wrap w-full gap-2">
              {places.map((p) => (
                <button key={p.title} aria-pressed={place === p} className={place === p ? 'btn-primary' : 'btn-secondary'} onClick={() => setPlace(p)}>{p.title}</button>
              ))}
            </div>
          </div>
          <iframe className="barangay-map-frame" title={`Map of ${place.title}, Lucero, Bolinao`} src={`https://maps.google.com/maps?q=${query}&z=${place.zoom}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          <p className="px-4 py-3 text-xs text-slate-500">The Lucero pin shows an approximate barangay center.</p>
        </section>
        <section className="card p-5 space-y-4">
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
        </section>
      </div>
    </div>
  );
}
