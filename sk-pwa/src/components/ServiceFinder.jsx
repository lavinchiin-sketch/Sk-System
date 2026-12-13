import React, { useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { PageIcon } from './WorkspaceLinks';

export const services = {
  youth: [
    ['documents','Request a document','File for free. SK handles pickup of barangay-issued indigency certificates.'],
    ['scholarships','Find a scholarship','Explore programs and follow your application.'],
    ['events','Explore activities','Find event dates, venues, and registration.'],
    ['announcements','Read announcements','Updates from the SK office.'],
    ['records','Browse shared files','Open files shared with youth members.'],
  ],
  barangay: [
    ['dashboard','Receive SK records','Read assigned copies, acknowledge receipt or return for correction.'],
    ['notifications','Updates','Check incoming transmittals.'],
    ['guide','SK guide','Check reporting duties and recipients.'],
  ],
  sk: [
    ['deliveries','Track transmittals','Monitor copies sent to barangay officers and external filing logs.'],
    ['records','Route an SK record','Upload minutes, resolutions, plans or reports and send a copy.'],
    ['budget','Manage budget','Record transactions and allocate funds.'],
    ['youth','Youth registry','Find and update youth profiles.'],
    ['events','Manage activities','Schedule events and record attendance.'],
    ['documents','Review requests','Process documents requested by residents.'],
    ['projects','Track projects','Review council programs and project progress.'],
    ['scholarships','Review scholarships','See programs and applications.'],
  ],
  coordinator: [
    ['dashboard','Manage SK members','Review workloads and record SK committee decisions.'],
    ['notifications','Check updates','Open your notifications.'],
    ['profile','Update profile','Manage your contact details and password.'],
  ],
  admin: [
    ['officials','Manage accounts','Review members and account access.'],
    ['reports','View reports','Open barangay reports and summaries.'],
    ['settings','Office settings','Manage SK terms and system settings.'],
  ],
};

export function destinationFor(role, requested) {
  return services[role]?.some(([page]) => page === requested) ? requested : 'dashboard';
}

export default function ServiceFinder({ portals }) {
  const [role, setRole] = useState('youth');
  const [query, setQuery] = useState('');
  const matches = services[role].filter(row => row.join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const portal = portals.find(item => item.key === role);
  return <section id="portals" className="service-finder entry-directory reveal-section" aria-labelledby="services-title" data-selected={role}>
    <div className="entry-selector">
      <h2 id="services-title">Find a service</h2>
      <p className="directory-help">Choose your role, then select a service to continue to sign-in.</p>
      <div className="entry-roles" role="group" aria-label="Portal role">
        {portals.map(({ key, title, Icon }) => <button type="button" key={key} aria-pressed={role === key} onClick={() => {setRole(key); setQuery('');}}>
          <Icon size={20} aria-hidden="true" /><strong>{title}</strong><span aria-hidden="true">›</span>
        </button>)}
      </div>
      <a href="#gabay" className="entry-help">Sign-in guide</a>
    </div>
    <div key={role} className="entry-catalog">
      <div className="entry-catalog-head"><h3>{portal.title}</h3><a href={`#sign-in/${role}`}>Sign in <ArrowUpRight size={16} aria-hidden="true" /></a></div>
      <label className="finder-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Search services" placeholder="Search services…" value={query} onChange={event => setQuery(event.target.value)} /></label>
      {matches.length === 0 && <p role="status">No matching services. <button onClick={() => setQuery('')}>Show all</button></p>}
      <ul>{matches.map(([page, title, description]) => <li key={page}>
        <a href={`#sign-in/${role}?page=${page}`}><i className="service-symbol"><PageIcon page={page} /></i><strong>{title}</strong><span>{description}</span><b aria-hidden="true">→</b></a>
      </li>)}</ul>
    </div>
  </section>;
}
