const databaseName = 'smarttravel-private-storage';
const storeName = 'trip';
let connection: Promise<IDBDatabase> | undefined;

function openStorage(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      const timeout = setTimeout(() => reject(new Error('Trip storage did not open')), 2000);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      request.onerror = () => { clearTimeout(timeout); reject(request.error); };
      request.onsuccess = () => {
        clearTimeout(timeout);
        const db = request.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        resolve(db);
      };
    });
  }
  return connection;
}

export function readLocal(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeLocal(key: string, value: string) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

async function mirrorGet(key: string): Promise<string | null> {
  const db = await openStorage();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
    const timeout = setTimeout(() => reject(new Error('Trip storage did not respond')), 2000);
    request.onerror = () => { clearTimeout(timeout); reject(request.error); };
    request.onsuccess = () => { clearTimeout(timeout); resolve(typeof request.result === 'string' ? request.result : null); };
  });
}

async function mirrorPut(key: string, value: string): Promise<boolean> {
  try {
    const db = await openStorage();
    return await new Promise(resolve => {
      const tx = db.transaction(storeName, 'readwrite');
      const timeout = setTimeout(() => resolve(false), 2000);
      tx.oncomplete = () => { clearTimeout(timeout); resolve(true); };
      tx.onabort = tx.onerror = () => { clearTimeout(timeout); resolve(false); };
      const store = tx.objectStore(storeName);
      if (value) store.put(value, key);
      else store.delete(key);
    });
  } catch { return false; }
}

export async function restoreValue(key: string, validate?: (value: string) => unknown): Promise<string | null> {
  const valid = (value: string | null) => {
    if (!value) return false;
    try { validate?.(value); return true; } catch { return false; }
  };
  const local = readLocal(key);
  if (local === '') { void mirrorPut(key, ''); return null; } // This device explicitly removed it.
  if (valid(local) && local !== null) { void mirrorPut(key, local); return local; }
  try {
    const saved = await mirrorGet(key);
    // Don't overwrite an import or removal that happened while IndexedDB was opening.
    const latest = readLocal(key);
    if (latest !== local) return valid(latest) ? latest : null;
    if (valid(saved) && saved !== null) { writeLocal(key, saved); return saved; }
  } catch { /* Local storage remains usable if IndexedDB is blocked. */ }
  return null;
}

export async function saveValue(key: string, value: string | null): Promise<boolean> {
  // Retain a blank local marker on removal so a stale mirror cannot restore a deleted trip.
  const text = value ?? '';
  const local = writeLocal(key, text);
  const mirrored = await mirrorPut(key, text);
  return value === null ? mirrored || (local && !('indexedDB' in window)) : local || mirrored;
}
