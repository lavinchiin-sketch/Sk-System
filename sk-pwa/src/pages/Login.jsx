import Governance from './Governance';
import { Building2 } from 'lucide-react';
import CivicHeader, { MotionToggle, PortalMark } from '../components/CivicHeader';
import LuceroBay from '../components/LuceroBay';
import { adminSite } from '../portals';
import React, { useEffect, useState } from 'react';
import { organization } from '../organization';
import { api, auth, publicPagesOnly } from '../api';
import ServiceFinder, { destinationFor, services } from '../components/ServiceFinder';
import InitialAccounts from '../components/InitialAccounts';
import LuceroProfile, { communitySections } from './LuceroProfile';
import BarangayMap from './BarangayMap';
import island from '../assets/lucero-island.webp';
import { ArrowRight, MapPin, CalendarDays, Megaphone, Users, ShieldCheck, Landmark, Eye, EyeOff } from 'lucide-react';
import './portal.css';

const PORTALS = [
  { role: 'youth', key: 'youth', title: 'Youth Member', mark: 'KK', Icon: Users, description: 'Join activities, apply for a scholarship, or request a document.' },
  { role: 'sk_official', key: 'sk', title: 'SK Official', mark: 'SK', Icon: Landmark, description: 'Update the youth registry, organize activities, and follow council programs.' },
  { role: 'coordinator', key: 'coordinator', title: 'Coordinator', Icon: ShieldCheck, description: 'Record SK committee assignments and monitor workloads.' },
  { role:'barangay', key:'barangay', title:'Barangay', Icon:Building2, description:'Receive SK records and send feedback to the council.' },
];
const ADMIN = { role: 'super_admin', key: 'admin', title: 'System Admin', Icon: ShieldCheck, description: 'Manage access, review reports and monitor system activity.' };
const currentRoute = () => window.location.hash.slice(1);

export default function Login({ onLogin }) {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  useEffect(() => {
    if (route === 'portals' || route === 'sign-in') document.getElementById(route)?.scrollIntoView({ behavior: document.documentElement.classList.contains('motion-paused') || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    else window.scrollTo(0, 0);
  }, [route]);

  if (adminSite) return <div className="public-portal admin-entry">
    <PortalSignIn portal={ADMIN} destination="dashboard" onLogin={onLogin} />
  </div>;
  const [path, search] = route.split('?');
  const communityPage = organization.showLuceroCensus && communitySections.some(([id]) => id === route);
  const portal = PORTALS.find((item) => path === `sign-in/${item.key}`);
  return (
    <div className="public-portal">
      <CivicHeader route={route} />
      {portal ? <PortalSignIn key={portal.key} portal={portal} destination={destinationFor(portal.key, new URLSearchParams(search).get('page'))} onLogin={onLogin} />
        : route === 'sk-guide' ? <main className="portal-wrap public-guide"><Governance/></main>
        : route === 'initial-accounts' ? <InitialAccounts />
        : route === 'barangay-map' ? <main className="portal-wrap portal-public-map"><BarangayMap /></main>
        : communityPage ? <main className="portal-wrap community-page"><LuceroProfile active={route} /></main>
        : route === 'gabay' ? <PortalGuide /> : <PortalHome />}
      <footer className="civic-footer">
        <div className="portal-wrap">
          <a className="civic-brand" href="#"><PortalMark/><span>{organization.name}<small>{organization.community}</small></span></a>
          <nav aria-label="Footer">
            <a href="#sk-guide">SK guide</a>
            <a href="#gabay">Sign-in guide</a>
            {organization.showLuceroCensus && <><a href="#mga-patakaran">Policies</a><a href="#ugnayan">Contact directory</a></>}
            <a href="#barangay-map">Map</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function PortalHome() {
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
    document.querySelectorAll('.reveal-section').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <main>
      <section className="bay-hero">
        <div className="portal-wrap bay-inner">
          <div className="bay-copy">
            <p><MapPin size={16}/>{organization.community} · {organization.location}</p>
            <h1>{organization.name}<span>Community Portal</span></h1>
            <div className="hero-actions">
              <a href="#portals">Explore services <ArrowRight size={18}/></a>
              {organization.showLuceroCensus && <a href="#sk-council">Meet the council</a>}
            </div>
          </div>
          <LuceroBay />
          <MotionToggle/>
        </div>
      </section>
      <div className="portal-wrap">
        <nav id="sign-in" className="portal-doors" aria-label="Sign in by role">
          {PORTALS.map(({key, title, Icon, description}) => (
            <a key={key} href={`#sign-in/${key}`} data-entry={key} className="role-login">
              <i><Icon size={24}/></i>
              <div><h2>{title}</h2><p>{description}</p></div>
              <span>Sign in <ArrowRight size={17}/></span>
            </a>
          ))}
        </nav>
      <ServiceFinder portals={PORTALS} />
      {organization.showLuceroCensus && <div className="entry-spread reveal-section">
        <section className="community-cover">
          {organization.showLuceroCensus && <img src={island} alt="" width="1024" height="680" />}
          <div className="cover-copy"><h2>{organization.community}</h2>
            <a className="cover-map" href="#barangay-map">Explore the map ↗</a>
          </div>
          {organization.showLuceroCensus && <small>Copernicus Sentinel 2016 · <a href="https://cloudless.eox.at/">EOX</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>}
        </section>
        {organization.showLuceroCensus && <aside className="community-brief">
          <div><span>Barangay profile</span><h2>Lucero</h2><p>Santiago Island · Bolinao, Pangasinan</p></div>
          <div className="brief-pop"><strong>3,256</strong><span>residents</span><a href="https://psa.gov.ph/classification/psgc/barangays/0105514000">PSA · 2024 Census ↗</a></div>
          <nav aria-label="Community directory"><a href="#sk-council">Council directory ↗</a><a href="#mga-patakaran">Policies ↗</a></nav>
        </aside>}
      </div>}
      <section className="community-board reveal-section" aria-label="Community noticeboard">
        <article><Megaphone/><div><small>Portal update</small><h2>Offline attendance and file uploads</h2><p>SK staff can save an event sign-up sheet before heading out and send attendance when their connection returns.</p><a href="#sign-in/sk?page=events">Open staff activities →</a></div></article>
        <article><CalendarDays/><div><small>Member calendar</small><h2>Upcoming SK activities</h2><p>Sign in to see the current schedule, venues, and registration details.</p><a href="#sign-in/youth?page=events">View activity schedule →</a></div></article>
      </section>
      </div>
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
          <details><summary>Which portal should I use?</summary><p>Choose Youth Member for resident services, SK Official for council work, Coordinator for internal assignments, or Barangay to receive SK records.</p></details>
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
      {adminSite ? <p className="mb-5 font-bold">{organization.name} · System administration</p> : <a className="portal-back" href="#portals">← All portals</a>}
      <div className="portal-signin-grid">
        <section className={`portal-signin-intro portal-door-${portal.key}`}>
          <LuceroBay />
          <MotionToggle/>
          <span aria-hidden="true" className="portal-door-mark"><portal.Icon size={28} /></span>
          <h1>{portal.title} <span>Portal</span></h1>
          <p>{portal.description}</p>
          <ul>{services[portal.key].slice(0,3).map(([page,label]) =>
            <li key={page}><ShieldCheck size={18}/>{label}</li>)}</ul>
        </section>
        <section className="portal-form">
          <h2>Sign in</h2>
          {services[portal.key].filter(([page]) => page === destination).map(([page,label]) =>
            <p className="entry-task" key={page}>Continue to {label}</p>)}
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
          {!adminSite && <div className="entry-switch">
            <a href="#gabay">Get sign-in help</a>
            <div>Switch portal {PORTALS.filter(item => item.key !== portal.key).map(item =>
              <a key={item.key} href={`#sign-in/${item.key}`}>{item.title}</a>)}</div>
          </div>}
          </>}
        </section>
      </div>
    </main>
  );
}
