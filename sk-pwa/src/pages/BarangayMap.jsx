import React from 'react';

const place = 'Barangay Lucero, Bolinao, Pangasinan';
const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent('Lucero, Bolinao, Pangasinan')}&z=13&output=embed`;
const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

export default function BarangayMap() {
  return (
    <div className="space-y-5 page-motion">
      <header className="space-y-1">
        <p className="text-xs font-bold tracking-[.14em] uppercase text-accent">BARANGAY LUCERO · BOLINAO</p>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800">Barangay Map</h1>
        <p className="text-sm text-slate-500">Find Lucero and nearby landmarks in Pangasinan.</p>
      </header>
      <section className="card map-card overflow-hidden">
        <div className="p-4 md:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="map-pin" aria-hidden="true">⌖</div>
            <div><h2 className="font-bold text-slate-800">{place}</h2><p className="text-xs text-slate-500 mt-1">Map search for the barangay name</p></div>
          </div>
          <a className="map-open" href={mapLink} target="_blank" rel="noreferrer">Open in Google Maps</a>
        </div>
        <iframe className="barangay-map-frame" title="Map search for Barangay Lucero, Bolinao, Pangasinan" src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        <p className="px-4 py-3 text-xs text-slate-500">Map provider search result; the displayed pin or boundary may vary. Use the map link for navigation.</p>
      </section>
    </div>
  );
}
