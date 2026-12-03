import React, { useState } from 'react';
import { pickupDigest } from '../initialAccountDigest';

const roles = [['admin', 'Admin'], ['sk', 'SK Member'], ['youth', 'Youth Member']];
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');

export default function InitialAccounts() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  async function download(event) {
    event.preventDefault();
    try {
      const encode = text => new TextEncoder().encode(text);
      const keyBytes = encode(code.trim());
      if (hex(await crypto.subtle.digest('SHA-256', keyBytes)) !== pickupDigest) {
        setMessage('Check the pickup code and try again.');
        return;
      }
      const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const rows = await Promise.all(roles.map(async ([id, role]) => {
        const signature = await crypto.subtle.sign('HMAC', key, encode('SK Lucero initial account/' + id));
        return [role, id + '@sk-lucero.invalid', hex(signature).slice(0, 32), location.origin + location.pathname + '#sign-in/' + id];
      }));
      const header = ['Role', 'Username (email)', 'Temporary password', 'Sign-in link'].map(value => ({ value, fontWeight: 'bold' }));
      const columns = [17, 32, 38, 68].map(width => ({ width }));
      const { default: writeWorkbook } = await import('write-excel-file/browser');
      await writeWorkbook([
        { sheet: 'Read Me', columns: [{ width: 90 }], data: [['SK Lucero initial accounts'], ['Open the link on your role tab. Change the temporary password at first sign-in.']] },
        { sheet: 'All Accounts', data: [header, ...rows], columns },
        ...rows.map(row => ({ sheet: row[0], data: [header, row], columns })),
      ]).toFile('SK-Lucero-Live-Accounts.xlsx');
      setCode('');
      setMessage('Your account workbook has been downloaded.');
    } catch { setMessage('Download failed. Please try again.'); }
  }
  return <main className="portal-wrap py-10"><form onSubmit={download} className="card mx-auto max-w-md space-y-4 p-6">
    <h1 className="text-xl font-bold">Download initial accounts</h1>
    <label className="block">Private pickup code<input type="password" className="input mt-2" required value={code} onChange={e => setCode(e.target.value)} autoComplete="off" /></label>
    <button className="btn-primary" type="submit">Download Excel</button>
    {message && <p role="status">{message}</p>}
  </form></main>;
}
