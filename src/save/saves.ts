/**
 * Save slots, the learning log, backups, and export/import.
 *
 * Layout in the key-value store:
 *   slot/<n>          current SaveFile (JSON)
 *   slot/<n>/backup   the previous SaveFile, kept in case the latest is damaged
 *   log/<n>           legacy Attempt[] (read for compatibility)
 *   log/<n>/attempt/<id>  one immutable attempt per key
 *   settings          per-device settings
 */
import { mergeLogs, type Attempt } from '../learning/attempts';
import { migrate, SaveError } from './migrations';
import { GAME_ID, SAVE_VERSION, summarize, type SaveFile, type SlotSummary } from './schema';
import type { KV } from './store';

export const SLOT_COUNT = 3;

export interface ExportBundle {
  game: typeof GAME_ID;
  kind: 'save-export';
  exportedAt: string;
  save: SaveFile;
  log: Attempt[];
}

export interface Settings {
  muted: boolean;
  textSpeed: 'slow' | 'normal' | 'fast';
  reducedMotion: boolean;
}
export const DEFAULT_SETTINGS: Settings = { muted: false, textSpeed: 'normal', reducedMotion: false };

const slotKey = (n: number): string => `slot/${n}`;
const backupKey = (n: number): string => `slot/${n}/backup`;
const logKey = (n: number): string => `log/${n}`;
const attemptPrefix = (n: number): string => `${logKey(n)}/attempt/`;
const snapshot = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function checkSlot(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n >= SLOT_COUNT) throw new RangeError(`Save slot must be 0–${SLOT_COUNT - 1}`);
}

export class Saves {
  private readonly writes = new Map<number, Promise<unknown>>();
  constructor(private readonly kv: KV) {}

  /** Order slot mutations; a failed write must not prevent later retries. */
  private write<T>(n: number, operation: () => Promise<T>): Promise<T> {
    checkSlot(n);
    const next = (this.writes.get(n) ?? Promise.resolve()).catch(() => {}).then(operation);
    this.writes.set(n, next);
    return next;
  }

  async list(): Promise<(SlotSummary | null)[]> {
    const out: (SlotSummary | null)[] = [];
    for (let n = 0; n < SLOT_COUNT; n++) {
      const s = await this.load(n).catch(() => null);
      out.push(s ? summarize(s) : null);
    }
    return out;
  }

  /** Loads a slot, falling back to its backup if the main copy is damaged. Null if empty. */
  async load(n: number): Promise<SaveFile | null> {
    checkSlot(n);
    const raw = await this.kv.get(slotKey(n));
    if (raw === null) return null;
    try {
      return migrate(JSON.parse(raw));
    } catch (e) {
      if (e instanceof SaveError && e.reason === 'tooNew') throw e;
      const bak = await this.kv.get(backupKey(n));
      if (bak === null) throw e;
      return migrate(JSON.parse(bak));
    }
  }

  async save(n: number, file: SaveFile): Promise<SaveFile> {
    checkSlot(n);
    // Freeze nested hero/world data before waiting for another write or storage.
    const out: SaveFile = { ...snapshot(file), game: GAME_ID, version: SAVE_VERSION, slot: n, savedAt: new Date().toISOString() };
    return this.write(n, () => this.saveSnapshot(n, out));
  }

  private async saveSnapshot(n: number, out: SaveFile): Promise<SaveFile> {
    const prev = await this.kv.get(slotKey(n));
    if (prev !== null) await this.kv.set(backupKey(n), prev);
    await this.kv.set(slotKey(n), JSON.stringify(out));
    return out;
  }

  async remove(n: number): Promise<void> {
    checkSlot(n);
    return this.write(n, async () => {
      await Promise.all([this.kv.remove(slotKey(n)), this.kv.remove(backupKey(n)), this.clearLog(n)]);
    });
  }

  async readLog(n: number): Promise<Attempt[]> {
    checkSlot(n);
    const keys = await this.kv.keys(attemptPrefix(n));
    const entries = await Promise.all(keys.map(async key => {
      const raw = await this.kv.get(key);
      if (!raw) return [];
      try { return [JSON.parse(raw) as Attempt]; } catch { return []; }
    }));
    return mergeLogs(await this.readLegacyLog(n), entries.flat());
  }

  private async readLegacyLog(n: number): Promise<Attempt[]> {
    const raw = await this.kv.get(logKey(n));
    if (!raw) return [];
    try {
      const v: unknown = JSON.parse(raw);
      return Array.isArray(v) ? (v as Attempt[]) : [];
    } catch {
      return [];
    }
  }

  /** Adds attempts to the slot's log. Attempts already present (same id) are ignored. */
  async appendLog(n: number, attempts: readonly Attempt[]): Promise<number> {
    checkSlot(n);
    const entries = snapshot(attempts);
    return this.write(n, async () => {
      await this.writeAttempts(n, entries);
      return (await this.readLog(n)).length;
    });
  }

  private async writeAttempts(n: number, attempts: readonly Attempt[]): Promise<void> {
    // Distinct IDs use distinct keys, including across tabs / Saves instances.
    // Each IndexedDB put is transactional; retries safely reuse the same ID.
    for (const entry of mergeLogs([], attempts)) {
      const key = attemptPrefix(n) + encodeURIComponent(entry.id);
      if (await this.kv.get(key) === null) await this.kv.set(key, JSON.stringify(entry));
    }
  }

  private async clearLog(n: number): Promise<void> {
    const keys = await this.kv.keys(attemptPrefix(n));
    await Promise.all([logKey(n), ...keys].map(key => this.kv.remove(key)));
  }

  async exportSlot(n: number): Promise<string> {
    return this.write(n, async () => {
      const save = await this.load(n);
      if (!save) throw new SaveError('That slot is empty.', 'notASave');
      const bundle: ExportBundle = { game: GAME_ID, kind: 'save-export', exportedAt: new Date().toISOString(), save, log: await this.readLog(n) };
      return JSON.stringify(bundle);
    });
  }

  /** Imports an exported file into slot n, replacing what's there. */
  async importSlot(n: number, text: string): Promise<SaveFile> {
    checkSlot(n);
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new SaveError('That file isn’t a Runewise save.', 'notASave');
    }
    const b = parsed as Partial<ExportBundle>;
    if (!b || b.game !== GAME_ID || b.kind !== 'save-export') throw new SaveError('That file isn’t a Runewise save.', 'notASave');
    const save = migrate(b.save);
    const log = Array.isArray(b.log) ? b.log : [];
    return this.write(n, async () => {
      const out: SaveFile = { ...snapshot(save), slot: n, savedAt: new Date().toISOString() };
      const saved = await this.saveSnapshot(n, out);
      await this.clearLog(n);
      await this.writeAttempts(n, log);
      return saved;
    });
  }

  async loadSettings(): Promise<Settings> {
    try {
      const raw = await this.kv.get('settings');
      return { ...DEFAULT_SETTINGS, ...(raw ? (JSON.parse(raw) as Partial<Settings>) : {}) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  async saveSettings(s: Settings): Promise<void> {
    await this.kv.set('settings', JSON.stringify(s));
  }
}
