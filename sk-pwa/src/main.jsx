import React from 'react';
import { organization } from './organization';
import ReactDOM from 'react-dom/client';
import { adminSite } from './api';
import App from './App.jsx';
import './index.css';
import './role-design.css';
import './theme.css';

if (!adminSite && location.hash.split('?')[0] === '#sign-in/admin') {
  location.replace(new URL('admin/', location.href));
}
document.title = `${organization.name} · ${adminSite ? 'System administration' : 'Management Portal'}`;
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
