import CoastalArt from '../components/CoastalArt';
import React, { useEffect, useState } from 'react';
import { organization } from '../organization';
import { api, auth, publicPagesOnly } from '../api';
import ServiceFinder, { destinationFor } from '../components/ServiceFinder';
import InitialAccounts from '../components/InitialAccounts';
import LuceroProfile, { communitySections } from './LuceroProfile';
import BarangayMap from './BarangayMap';
import island from '../assets/lucero-island.webp';
import { ArrowUpRight, Compass, CalendarDays, Megaphone, Users, ShieldCheck, Landmark, Eye, EyeOff } from 'lucide-react';
import './portal.css';

const PORTALS = [
  { role: 'youth', key: 'youth', title: 'Youth Member', mark: 'KK', Icon: Users, description: 'Join activities, apply for a scholarship, or request a document.' },
  { role: 'sk_official', key: 'sk', title: 'SK Member', mark: 'SK', Icon: Landmark, description: 'Update the youth registry, organize activities, and follow council programs.' },
  { role: 'super_admin', key: 'admin', title: 'Admin', mark: 'AD', Icon: ShieldCheck, description: 'Manage accounts, review records, and oversee council services.' },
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
    if (route === 'portals') document.getElementById(route)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);

  const [path, search] = route.split('?');
  const communityPage = organization.showLuceroCensus && communitySections.some(([id]) => id === route);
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
            {organization.showLuceroCensus && <a href="#barangay-profile" aria-current={communityPage ? 'page' : undefined}>Barangay</a>}
            <a href="#barangay-map" aria-current={route === 'barangay-map' ? 'page' : undefined}>Map</a>
            <a href="#portals" className="portal-top-action">Portals</a>
          </nav>
        </div>
      </header>
      {portal ? <PortalSignIn key={portal.key} portal={portal} destination={destinationFor(portal.key, new URLSearchParams(search).get('page'))} onLogin={onLogin} />
        : route === 'initial-accounts' ? <InitialAccounts />
        : route === 'barangay-map' ? <main className="portal-wrap portal-public-map"><BarangayMap /></main>
        : communityPage ? <main className="portal-wrap community-page"><LuceroProfile active={route} /></main>
        : route === 'gabay' ? <PortalGuide /> : <PortalHome />}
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
      <div className="entry-spread">
        <section className="community-cover">
          {organization.showLuceroCensus && <img src={island} alt="" width="1024" height="680" />}
          <CoastalArt />
          <div className="cover-copy">
            <p><Compass size={18} aria-hidden="true" /> {organization.location}</p>
            <h1>{organization.showLuceroCensus ? <>SK Lucero<br /><em>Community Portal</em></> : organization.name}</h1>
            <a className="cover-map" href="#portals">Choose your portal <ArrowUpRight size={18} aria-hidden="true" /></a>
          </div>
          {organization.showLuceroCensus && <small>Copernicus Sentinel 2016 · <a href="https://cloudless.eox.at/">EOX</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>}
        </section>
        {organization.showLuceroCensus && <aside className="community-brief">
          <div><span>Barangay profile</span><h2>Lucero</h2><p>Santiago Island · Bolinao, Pangasinan</p></div>
          <div className="brief-pop"><strong>3,256</strong><span>residents</span><a href="https://psa.gov.ph/classification/psgc/barangays/0105514000">PSA · 2024 Census ↗</a></div>
          <nav aria-label="Community directory"><a href="#sk-council">Council directory ↗</a><a href="#mga-patakaran">Policies ↗</a></nav>
        </aside>}
      </div>
      <ServiceFinder portals={PORTALS} />
      <section className="community-board" aria-label="Community noticeboard">
        <article><Megaphone/><div><small>Portal update</small><h2>Offline attendance and file uploads</h2><p>SK staff can save an event sign-up sheet before heading out and send attendance when their connection returns.</p><a href="#sign-in/sk?page=events">Open staff activities →</a></div></article>
        <article><CalendarDays/><div><small>Member calendar</small><h2>Upcoming SK activities</h2><p>Sign in to see the current schedule, venues, and registration details.</p><a href="#sign-in/youth?page=events">View activity schedule →</a></div></article>
      </section>
    </main>
  );
}

function PortalGuide() {
  return (
    <main className="portal-wrap community-page">
      <a className="portal-back" href="#portals">← All portals</a>
      <section id="gabay" className="portal-guide">
        <h1>Sign-in guide</h1>
        <div>
          <details><summary>Which portal should I use?</summary><p>Choose Youth Member for resident services, SK Member for council work, or Admin to manage the system.</p></details>
          <details><summary>How do I get an account?</summary><p>Contact the SK office for an account assigned to your role. Use your issued email and password to sign in.</p></details>
          {organization.showLuceroCensus && <details><summary>What can I see without an account?</summary><p>Explore the <a href="#barangay-map">map</a>, <a href="#mga-patakaran">policies</a>, or <a href="#sk-council">council directory</a>.</p></details>}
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
    <main className="portal-wrap portal-signin" data-entry={portal.key}>
      <a className="portal-back" href="#portals">← All portals</a>
      <div className="portal-signin-grid">
        <section className={`portal-signin-intro portal-door-${portal.key}`}>
          <CoastalArt /><span aria-hidden="true" className="portal-door-mark"><portal.Icon size={28} /></span>
          <h1>{portal.title}</h1>
          <p>{portal.description}</p>
        </section>
        <section className="portal-form">
          <h2>Sign in</h2>
          {publicPagesOnly ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">Online sign-in will be available when the SK office connects the hosted backend. You can already explore the public barangay map.</p>
          ) : <>
          <p className="text-sm text-slate-600 mb-5">Use the email and password issued by the SK office.</p>
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">Email address</span>
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="input mt-1.5" autoComplete="username" autoFocus inputMode="email" required />
            </label>
            <div>
              <label htmlFor="portal-password" className="text-sm font-semibold text-slate-700">Password</label>
              <div className="relative mt-1.5">
                <input id="portal-password" type={visible ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} className="input pr-20" autoComplete="current-password" required />
                <button type="button" className="portal-reveal" onClick={() => setVisible(!visible)} aria-pressed={visible}>{visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{visible ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            {error && <p role="alert" className="form-error">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full !py-3">{loading ? <><span className="spin" aria-hidden="true" />Signing in…</> : 'Sign in'}</button>
          </form>
          </>}
        </section>
      </div>
    </main>
  );
}
