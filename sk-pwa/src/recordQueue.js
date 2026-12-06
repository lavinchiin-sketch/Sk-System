import { api, auth } from './api';

const dbName = 'sk-records:' + import.meta.env.BASE_URL;
let database;

function openQueue() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        const uploads = request.result.createObjectStore('uploads', { keyPath: 'id' });
        uploads.createIndex('owner', 'owner');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        database = undefined;
        reject(request.error);
      };
    });
  }
  return database;
}

async function access(mode, operation) {
  const db = await openQueue();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('uploads', mode);
    const request = operation(transaction.objectStore('uploads'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error || new Error('Device storage is unavailable.'));
  });
}

export const queuedRecords = owner => access('readonly', store => store.index('owner').getAll(owner));
const changed = () => window.dispatchEvent(new Event('record-queue-changed'));
const wake = () => window.dispatchEvent(new Event('record-queue-wake'));
const signedIn = owner => auth.getUser()?.user_id === owner && !!auth.getToken();

export async function saveUpload(owner, form, file) {
  if (!signedIn(owner)) throw new Error('Sign in to your account before saving a file.');
  if (!file || file.size > 8 * 1024 * 1024) throw new Error('Select a file of up to 8 MB.');
  const entry = { id: crypto.randomUUID(), owner, form, file, status: 'waiting', created: Date.now() };
  await access('readwrite', store => store.add(entry));
  changed();
  wake();
}

export async function manageUpload(id, owner, retry) {
  await navigator.locks.request(dbName + ':' + owner, async () => {
    const entry = await access('readonly', store => store.get(id));
    if (!entry || entry.owner !== owner || !signedIn(owner)) return;
    if (retry) {
      await access('readwrite', store => store.put({ ...entry, status: 'waiting', message: '' }));
    } else {
      await access('readwrite', store => store.delete(id));
    }
  });
  changed();
  if (retry) wake();
}

export async function syncUploads(owner) {
  if (!navigator.onLine || !navigator.locks || !owner) return;
  await navigator.locks.request(dbName + ':' + owner, { ifAvailable: true }, async lock => {
    if (!lock) return;
    for (const entry of await queuedRecords(owner)) {
      if (entry.status !== 'waiting') continue;
      if (!signedIn(owner) || !navigator.onLine) break;
      // A failed reachability check leaves the upload safe to retry automatically.
      try {
        await api.listRecords({ limit: 1 });
      } catch {
        break;
      }
      if (!signedIn(owner) || !navigator.onLine) break;

      // The server cannot deduplicate a POST after a lost acknowledgement.
      entry.status = 'unconfirmed';
      await access('readwrite', store => store.put(entry));
      if (!signedIn(owner) || !navigator.onLine) {
        await access('readwrite', store => store.put({ ...entry, status: 'waiting' }));
        break;
      }
      const body = new FormData();
      for (const [key, value] of Object.entries(entry.form)) {
        if (value) body.append(key, value);
      }
      body.append('file', entry.file, entry.file.name);
      try {
        await api.createRecord(body);
      } catch (err) {
        entry.message = err.message;
        await access('readwrite', store => store.put(entry));
        changed();
        continue;
      }
      await access('readwrite', store => store.delete(entry.id));
      changed();
      window.dispatchEvent(new Event('record-uploaded'));
    }
  });
}
