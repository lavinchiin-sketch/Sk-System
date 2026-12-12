import React from 'react';
import { organization } from './organization';
import ReactDOM from 'react-dom/client';
import { adminSite, portalUrl } from './portals';
import App from './App.jsx';
import './index.css';
import './role-design.css';
import './theme.css';
import './civic.css';

document.documentElement.classList.toggle('motion-paused', localStorage.getItem('sk_motion') === 'paused');
function openLegacyAdminLink() {
  if (!adminSite && location.hash.split('?')[0] === '#sign-in/admin') {
    location.replace(portalUrl('admin'));
  }
}
openLegacyAdminLink();
window.addEventListener('hashchange', openLegacyAdminLink);
document.title = `${organization.name} · ${adminSite ? 'System administration' : 'Management Portal'}`;
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
