// DEV-ONLY (ADR-0053): imported only by lab pages; `npm run lab-check` asserts no trace in dist/.
//
// Finished kernel-review results, saved in this browser's IndexedDB on this computer (Tony,
// 2026-12-07: "every refresh it recalculates ... about 5 minutes. why not save?"). Nothing leaves
// the machine. A result is found again only under the exact key it was saved with, and the key
// holds everything the numbers depend on (see `resultKey`), so a changed recording file, setting
// or analysis code can never bring back an old result: it simply misses and is recomputed.
// Values are stored by structured clone, which keeps typed arrays and NaN exactly as computed.

const DB_NAME = 'ck-lab-results';
const STORE = 'results';
let dbPromise = null;

function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function run(mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const tx = d.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req?.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

/** The saved value for `key`, or null (also when storage is unavailable). */
export const getSaved = (key) => run('readonly', (s) => s.get(key)).then((v) => v ?? null, () => null);
/** Save; failures (quota, private window) are reported, never thrown: the page works without saving. */
export const putSaved = (key, value) => run('readwrite', (s) => s.put(value, key)).then(() => true, () => false);
export const countSaved = () => run('readonly', (s) => s.count()).then((n) => n ?? 0, () => 0);
export const clearSaved = () => run('readwrite', (s) => s.clear()).then(() => true, () => false);

/** Lower-case hex SHA-256 of a string (the recording file's text). */
export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * The key a result is saved under: every input the numbers depend on.
 * @param {{ codeHash: string, fileSha256: string, roiIndex: number, window: string, lambda: number, pensubK: number, fvMode: string }} k
 */
export const resultKey = (k) =>
  JSON.stringify(['kernel-review/1', k.codeHash, k.fileSha256, k.roiIndex, k.window, k.lambda, k.pensubK, k.fvMode]);
