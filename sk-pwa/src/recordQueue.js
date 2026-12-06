import { api, auth } from './api';

const dbName = 'sk-records:' + import.meta.env.BASE_URL;
const databases = new Map();

function openQueue(storeName) {
  // Keep the original upload database usable by open tabs from the previous release.
  const name = storeName === 'uploads' ? dbName : dbName + ':' + storeName;
  if (!databases.has(name)) {
    const opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(storeName, {keyPath:'id'}).createIndex('owner','owner');
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {request.result.close(); databases.delete(name);};
        resolve(request.result);
      };
      request.onerror = () => {databases.delete(name); reject(request.error);};
    });
    databases.set(name, opening);
  }
  return databases.get(name);
}

async function access(mode, operation, storeName = 'uploads') {
  const db = await openQueue(storeName);
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const request = operation(transaction.objectStore(storeName));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error || new Error('Device storage is unavailable.'));
  });
}

const queueStores = ['uploads', 'attendance'];
export const queuedRecords = async owner => {
  const lists = await Promise.all(queueStores.map(name => access('readonly', store => store.index('owner').getAll(owner),name)));
  return lists.flat().sort((a,b) => a.created - b.created);
};
const changed = () => window.dispatchEvent(new Event('record-queue-changed'));
const wake = () => window.dispatchEvent(new Event('record-queue-wake'));
const signedIn = owner => auth.getUser()?.user_id === owner && !!auth.getToken();

export const savedRosters = owner => access('readonly', store => store.index('owner').getAll(owner), 'rosters');
export const countQueued = async owner => {
  const counts = await Promise.all(queueStores.map(name => access('readonly', store => store.index('owner').count(owner),name)));
  return counts[0] + counts[1];
};
export const syncTimeKey = owner => dbName + ':last-sync:' + owner;
export async function prepareRoster(owner, event) {
  if (!signedIn(owner)) throw new Error('Sign in again before saving attendance.');
  const id = owner + ':' + event.event_id;
  const people = event.registrations.map(({youth_id, full_name}) => ({youth_id,full_name}));
  await access('readwrite', store => store.put({id, owner, eventId:event.event_id, title:event.title, people}), 'rosters');
  changed();
}
export async function removeRoster(owner, eventId) {
  await access('readwrite', store => store.delete(owner + ':' + eventId), 'rosters');
  changed();
}
export async function queueAttendance(owner, roster, youthIds) {
  if (!signedIn(owner) || roster.owner !== owner) throw new Error('Sign in again to record attendance.');
  const entry = {id:crypto.randomUUID(), owner, kind:'attendance', eventId:roster.eventId, youthIds,
    form:{title:roster.title + ' · Attendance (' + youthIds.length + ')'}, status:'waiting', created:Date.now()};
  await access('readwrite', store => store.add(entry), 'attendance');
  changed();
  wake();
}

export async function saveUpload(owner, form, file) {
  if (!signedIn(owner)) throw new Error('Sign in to your account before saving a file.');
  if (!file || file.size > 8 * 1024 * 1024) throw new Error('Select a file of up to 8 MB.');
  const entry = { id: crypto.randomUUID(), owner, form, file, status: 'waiting', created: Date.now() };
  await access('readwrite', store => store.add(entry));
  changed();
  wake();
}

export async function manageUpload(id, owner, retry, kind) {
  await navigator.locks.request(dbName + ':' + owner, async () => {
    const name = kind === 'attendance' ? 'attendance' : 'uploads';
    const entry = await access('readonly', store => store.get(id), name);
    if (!entry || entry.owner !== owner || !signedIn(owner)) return;
    if (retry) {
      await access('readwrite', store => store.put({ ...entry, status: 'waiting', message: '' }), name);
    } else {
      await access('readwrite', store => store.delete(id), name);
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
      if (entry.kind === 'attendance') {
        try {
          await api.markAttendance(entry.eventId, entry.youthIds);
        } catch (err) {
          // Each event/youth pair is unique. Transient failures can be retried safely.
          if (!err.status || err.status >= 500 || err.status === 429) break;
          await access('readwrite', store => store.put({...entry, status:'unconfirmed', message:err.message}), 'attendance');
          changed();
          continue;
        }
        await access('readwrite', store => store.delete(entry.id), 'attendance');
        localStorage.setItem(syncTimeKey(owner), String(Date.now()));
        changed();
        window.dispatchEvent(new Event('attendance-synced'));
        continue;
      }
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
        window.dispatchEvent(new CustomEvent('record-upload-progress',{detail:{owner,active:true}}));
        await api.createRecord(body);
      } catch (err) {
        entry.message = err.message;
        await access('readwrite', store => store.put(entry));
        changed();
        continue;
      } finally {
        window.dispatchEvent(new CustomEvent('record-upload-progress',{detail:{owner,active:false}}));
      }
      await access('readwrite', store => store.delete(entry.id));
      localStorage.setItem(syncTimeKey(owner), String(Date.now()));
      changed();
      window.dispatchEvent(new Event('record-uploaded'));
    }
  });
}
