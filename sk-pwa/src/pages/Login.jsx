import React, { useEffect, useState } from 'react';
import { organization } from '../organization';
import { api, auth, publicPagesOnly } from '../api';
import InitialAccounts from '../components/InitialAccounts';
import LuceroProfile from './LuceroProfile';
import BarangayMap from './BarangayMap';
import island from '../assets/lucero-island.webp';
import './portal.css';

const PORTALS = [
  { role: 'youth', key: 'youth', title: 'Youth Member', mark: 'KK', description: 'Join barangay activities, apply for scholarships, and request documents.' },
  { role: 'sk_official', key: 'sk', title: 'SK Member', mark: 'SK', description: 'Maintain the youth registry, organize events, and track programs.' },
  { role: 'super_admin', key: 'admin', title: 'Admin', mark: 'AD', description: 'Manage accounts, review records, and configure the SK workspace.' },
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
    if (['portals', 'barangay-profile', 'mga-patakaran', 'sk-council'].includes(route)) document.getElementById(route)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);

  const portal = PORTALS.find((item) => route === `sign-in/${item.key}`);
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
      {portal ? <PortalSignIn key={portal.key} portal={portal} onLogin={onLogin} />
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
          <h1>{organization.showLuceroCensus ? <>Serbisyong SK,<br /><span>para sa Lucero.</span></> : organization.name}</h1>
          <p>Makilahok sa mga aktibidad, mag-request ng dokumento, o pamahalaan ang mga programa ng barangay sa portal ng {organization.name}.</p>
          <a href="#portals" className="portal-enter">Piliin ang iyong portal <span aria-hidden="true">↓</span></a>
        </div>
        {organization.showLuceroCensus && <figure className="island-chart">
          <a href="#barangay-map" className="island-chart-link" aria-label="Explore the barangay map of Lucero">
            <img src={island} width="1024" height="680" alt="Satellite view of Santiago Island around Lucero, Bolinao" />
            <span className="island-marker"><b>Lucero</b></span>
            <span className="island-chart-caption">Explore barangay map <span aria-hidden="true">↗</span></span>
          </a>
          <figcaption>Modified Copernicus Sentinel data 2016 · <a href="https://cloudless.eox.at/">EOX</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>
        </figure>}
      </section>
      <section id="portals" className="portal-choices" aria-labelledby="portal-title">
        <h2 id="portal-title">Choose your portal</h2>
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
      {organization.showLuceroCensus && <LuceroProfile />}
    </main>
  );
}

function PortalSignIn({ portal, onLogin }) {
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
      onLogin(data.user);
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
