import React, { useState } from 'react';
import { api, auth } from '../api';

export default function ForcePasswordChange({ user, onDone, onLogout }) {
  const [current, setCurrent] = useState(''); const [next, setNext] = useState(''); const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (next.length < 8) return setError('New password must be at least 8 characters.');
    if (next !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try { const res = await api.changePassword(current, next); auth.setUser(res.user); onDone(res.user); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm card p-6 space-y-3">
        <h1 className="font-bold text-slate-800 text-lg">Set a new password</h1>
        <p className="text-sm text-slate-500">For your security, please set your own password before continuing, {user.full_name.split(' ')[0]}.</p>
        <input type="password" aria-label="Temporary password" autoComplete="current-password" placeholder="Temporary password" value={current} onChange={(e) => setCurrent(e.target.value)} className="input" required />
        <input type="password" aria-label="New password" autoComplete="new-password" minLength={8} placeholder="New password (8+ characters)" value={next} onChange={(e) => setNext(e.target.value)} className="input" required />
        <input type="password" aria-label="Confirm new password" autoComplete="new-password" minLength={8} placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" required />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Saving…' : 'Continue'}</button>
        <button type="button" onClick={onLogout} className="btn-secondary w-full">Sign out</button>
      </form>
    </div>
  );
}
