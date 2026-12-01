import React, { useState } from 'react';
import { api, auth } from '../api';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const data = await api.login(email.trim(), password);
      auth.setToken(data.token); auth.setUser(data.user); onLogin(data.user);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  const useDemo = (role) => {
    setError('');
    if (role === 'admin') { setEmail('admin@demo.sk'); setPassword('DemoSK2026!'); }
    else { setEmail('juan@demo.sk'); setPassword('YouthDemo2026!'); }
  };

  return (
    <div className="login-page min-h-screen flex items-center justify-center px-4 py-10 sm:px-6">
      <div className="login-layout w-full max-w-5xl">
        <div className="login-intro text-white">
          <div className="flex items-center gap-3 mb-10">
            <div className="brand-mark w-12 h-12 rounded-2xl text-white font-extrabold flex items-center justify-center text-lg shadow-lg">SK</div>
            <div><p className="font-bold leading-tight">Sangguniang Kabataan</p><p className="text-xs text-blue-100/75 mt-1">Barangay Lucero · Bolinao, Pangasinan</p></div>
          </div>
          <p className="eyebrow text-blue-100/80">YOUTH. SERVICE. TRANSPARENCY.</p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold leading-tight">Serbisyong SK,<br/>mas maayos para sa lahat.</h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-blue-100/80">Isang portal para sa youth records, programa, pondo, scholarship, events, at mga dokumento ng barangay.</p>
          <div className="login-feature-list mt-8 hidden sm:grid grid-cols-2 gap-3 max-w-lg">
            <div>✓ &nbsp; Youth profiling at KK records</div><div>✓ &nbsp; Budget at project tracking</div>
            <div>✓ &nbsp; Events at attendance</div><div>✓ &nbsp; Scholarship at requests</div>
          </div>
        </div>
        <div className="login-panel card p-6 sm:p-8">
          <div className="mb-6"><h2 className="text-xl font-bold text-slate-800">Welcome back</h2><p className="text-sm text-slate-500 mt-1">Mag-sign in gamit ang account na ibinigay sa iyo.</p></div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block"><span className="text-sm font-semibold text-slate-700">Email address</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1.5" autoComplete="username" placeholder="name@example.com" required /></label>
            <label className="block"><span className="text-sm font-semibold text-slate-700">Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input mt-1.5" autoComplete="current-password" placeholder="Enter your password" required /></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full !py-3">{loading ? 'Signing in…' : 'Sign in to your account'}</button>
          </form>
          <div className="demo-access mt-6 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <div className="flex items-start justify-between gap-2"><div><p className="text-sm font-bold text-slate-800">Try the demo</p><p className="text-xs text-slate-500 mt-1">Demo accounts work after you run the backend seed.</p></div><span className="demo-tag">DEMO</span></div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button type="button" onClick={() => useDemo('admin')} className="demo-button">SK Admin <span>Open workspace</span></button>
              <button type="button" onClick={() => useDemo('youth')} className="demo-button">Youth account <span>View youth portal</span></button>
            </div>
          </div>
          <p className="text-xs text-slate-400 text-center mt-5">No public sign-up · Contact your SK office for account access</p>
        </div>
      </div>
    </div>
  );
}
