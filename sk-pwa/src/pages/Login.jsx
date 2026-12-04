import React, { useEffect, useState } from 'react';
import { organization } from '../organization';
import { api, auth, publicPagesOnly } from '../api';
import ServiceFinder, { destinationFor } from '../components/ServiceFinder';
import InitialAccounts from '../components/InitialAccounts';
import LuceroProfile from './LuceroProfile';
import BarangayMap from './BarangayMap';
import island from '../assets/lucero-island.webp';
import './portal.css';

const PORTALS = [
  { role: 'youth', key: 'youth', title: 'Youth Member', mark: 'KK', description: 'Sumali sa mga aktibidad, mag-apply sa scholarship, o humiling ng dokumento.' },
  { role: 'sk_official', key: 'sk', title: 'SK Member', mark: 'SK', description: 'I-update ang youth registry, mag-organisa ng aktibidad, at subaybayan ang mga programa.' },
  { role: 'super_admin', key: 'admin', title: 'Admin', mark: 'AD', description: 'Pamahalaan ang mga account, suriin ang mga rekord, at ayusin ang mga setting.' },
];
const currentRoute = () => window.location.hash.slice(1);

export default function Login({ onLogin }) {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  useEffect(() => {
    if (['portals', 'barangay-profile', 'mga-patakaran', 'sk-council', 'tala-ng-lucero', 'ugnayan', 'gabay'].includes(route)) document.getElementById(route)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);

  const [path, search] = route.split('?');
  const portal = PORTALS.find((item) => path === `sign-in/${item.key}`);
  return (
    <div className="public-portal">
      <header className="portal-top">
        <div className="portal-wrap portal-top-inner">
          <a href="#" className="portal-brand" aria-label={`${organization.name} home`}>
            <span className="portal-brand-mark" aria-hidden="true">SK</span>
            <span><strong>{organization.name}</strong><small>{organization.location}</small></span>
          </a>
          <nav aria-label="Public navigation">
            {organization.showLuceroCensus && <a href="#barangay-profile">Barangay</a>}
            <a href="#barangay-map" aria-current={route === 'barangay-map' ? 'page' : undefined}>Mapa</a>
            <a href="#portals" className="portal-top-action">Portals</a>
          </nav>
        </div>
      </header>
      {portal ? <PortalSignIn key={portal.key} portal={portal} destination={destinationFor(portal.key, new URLSearchParams(search).get('page'))} onLogin={onLogin} />
        : route === 'initial-accounts' ? <InitialAccounts />
        : route === 'barangay-map' ? <main className="portal-wrap portal-public-map"><BarangayMap /></main>
          : <PortalHome />}
      <footer className="portal-footer portal-wrap">
        <span>{organization.community}</span>
        <a href="#barangay-map">{organization.location || "Location"} ↗</a>
      </footer>
    </div>
  );
}

function PortalHome() {
  return (
    <main className="portal-wrap">
      <section className={organization.showLuceroCensus ? "portal-hero island-hero" : "portal-hero"}>
        <div>
          <p className="portal-location">{organization.showLuceroCensus ? "Santiago Island · Bolinao" : organization.location}</p>
          <h1>{organization.showLuceroCensus ? <>Serbisyong SK<br /><span>ng Lucero.</span></> : organization.name}</h1>
          <p>Makilahok sa mga aktibidad, mag-request ng dokumento, o pamahalaan ang mga programa ng barangay sa portal ng {organization.name}.</p>
          <div className="hero-actions"><a href="#portals" className="portal-enter">Piliin ang iyong portal <span aria-hidden="true">↓</span></a>
            {organization.showLuceroCensus && <a href="#barangay-map" className="hero-map">Buksan ang mapa <span aria-hidden="true">↗</span></a>}
          </div>
        </div>
        {organization.showLuceroCensus && <figure className="hero-satellite">
          <a className="atlas-window" href="#barangay-map" aria-label="Buksan ang mapa ng Santiago Island"><img src={island} width="1024" height="680" alt="Tanaw mula sa satellite ang Santiago Island sa Bolinao" /><span>Santiago Island ↗</span></a>
          <figcaption>Copernicus Sentinel 2016 · <a href="https://cloudless.eox.at/">EOX</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>
        </figure>}
      </section>
      {organization.showLuceroCensus && <nav className="lucero-jump" aria-label="Impormasyon ng Lucero"><a href="#barangay-profile">Barangay profile</a><a href="#tala-ng-lucero">Mga tala at proyekto</a><a href="#sk-council">Konseho ng SK</a><a href="#ugnayan">Ugnayan</a></nav>}
      <section id="portals" className="portal-choices" aria-labelledby="portal-title">
        <div className="role-heading"><h2 id="portal-title">Piliin ang iyong portal</h2><a href="#gabay">Gabay sa pagpasok ↓</a></div>
        <div className="portal-grid">
          {PORTALS.map((portal) => (
            <a key={portal.key} href={`#sign-in/${portal.key}`} className={`portal-door portal-door-${portal.key}`}>
              <span className="portal-door-mark" aria-hidden="true">{portal.mark}</span>
              <h3>{portal.title}</h3>
              <p>{portal.description}</p>
              <span className="portal-door-action">Sign in <span aria-hidden="true">→</span></span>
            </a>
          ))}
        </div>
      </section>
      <ServiceFinder portals={PORTALS} />
      {organization.showLuceroCensus && <LuceroProfile />}
      <section id="gabay" className="portal-guide" lang="fil">
        <h2>Gabay sa pagpasok</h2>
        <div>
          <details><summary>Aling portal ang para sa akin?</summary><p>Piliin ang Youth Member para sa serbisyong pangkabataan, SK Member para sa gawaing pangkonseho, o Admin para sa pangangasiwa ng system.</p></details>
          <details><summary>Paano kung wala pa akong account?</summary><p>Makipag-ugnayan sa SK office para sa account na angkop sa iyong tungkulin. Kapag mayroon ka nang email at password, gamitin ang mga ito sa iyong portal.</p></details>
          {organization.showLuceroCensus && <details><summary>Ano ang makikita kahit walang account?</summary><p>Maaari mong tingnan ang <a href="#barangay-map">mapa</a>, <a href="#mga-patakaran">mga patakaran</a>, at <a href="#sk-council">listahan ng konseho</a>.</p></details>}
        </div>
      </section>
    </main>
  );
}

function PortalSignIn({ portal, destination, onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.login(email.trim(), password, portal.role);
      auth.setToken(data.token);
      auth.setUser(data.user);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      onLogin(data.user, destination);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <main className="portal-wrap portal-signin">
      <a className="portal-back" href="#portals">← All portals</a>
      <div className="portal-signin-grid">
        <section className={`portal-signin-intro portal-door-${portal.key}`}>
          <span aria-hidden="true" className="portal-door-mark">{portal.mark}</span>
          <h1>{portal.title}</h1>
          <p>{portal.description}</p>
        </section>
        <section className="portal-form">
          <h2>Sign in</h2>
          {publicPagesOnly ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">Online sign-in will be available when the SK office connects the hosted backend. You can already explore the public barangay map.</p>
          ) : <>
          <p className="text-sm text-slate-600 mb-5">Gamitin ang email at password na ibinigay ng SK office.</p>
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">Email address</span>
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="input mt-1.5" autoComplete="username" required />
            </label>
            <div>
              <label htmlFor="portal-password" className="text-sm font-semibold text-slate-700">Password</label>
              <div className="relative mt-1.5">
                <input id="portal-password" type={visible ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} className="input pr-20" autoComplete="current-password" required />
                <button type="button" className="portal-reveal" onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full !py-3">{loading ? 'Signing in…' : 'Sign in'}</button>
          </form>
          </>}
        </section>
      </div>
    </main>
  );
}
