/**
 * Where saves live. Everything goes through a tiny async key-value interface so
 * the backing store can change (browser IndexedDB now, cloud sync later)
 * without touching game code.
 */
export interface KV {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

export function memoryKV(): KV {
  const m = new Map<string, string>();
  return {
    get: async k => m.get(k) ?? null,
    set: async (k, v) => void m.set(k, v),
    remove: async k => void m.delete(k),
    keys: async p => [...m.keys()].filter(k => k.startsWith(p)),
  };
}

/** Browser IndexedDB. Much more room than localStorage and doesn't block the page. */
export function indexedDbKV(dbName = 'runewise', store = 'kv'): KV {
  let dbp: Promise<IDBDatabase> | null = null;
  const db = (): Promise<IDBDatabase> =>
    (dbp ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  const run = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const tx = (await db()).transaction(store, mode);
    const req = fn(tx.objectStore(store));
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  };
  return {
    get: async k => ((await run('readonly', s => s.get(k))) as string | undefined) ?? null,
    set: async (k, v) => void (await run('readwrite', s => s.put(v, k))),
    remove: async k => void (await run('readwrite', s => s.delete(k))),
    keys: async p => ((await run('readonly', s => s.getAllKeys())) as IDBValidKey[]).map(String).filter(k => k.startsWith(p)),
  };
}

/** Fallback when IndexedDB is unavailable (some private-browsing modes). */
export function localStorageKV(prefix = ''): KV {
  const ls = (): Storage | null => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
  return {
    get: async k => ls()?.getItem(prefix + k) ?? null,
    set: async (k, v) => ls()?.setItem(prefix + k, v),
    remove: async k => ls()?.removeItem(prefix + k),
    keys: async p => {
      const s = ls();
      if (!s) return [];
      const out: string[] = [];
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k && k.startsWith(prefix + p)) out.push(k.slice(prefix.length));
      }
      return out;
    },
  };
}

/** Best available browser store; falls back to memory so the game still runs (without saving). */
export async function browserKV(): Promise<{ kv: KV; persistent: boolean }> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const kv = indexedDbKV();
      await kv.get('__probe__');
      return { kv, persistent: true };
    }
  } catch {
    /* fall through */
  }
  try {
    globalThis.localStorage.setItem('__probe__', '1');
    globalThis.localStorage.removeItem('__probe__');
    return { kv: localStorageKV('runewise:'), persistent: true };
  } catch {
    return { kv: memoryKV(), persistent: false };
  }
}
