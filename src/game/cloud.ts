/**
 * Cloud backup in the game (docs/cloud-backup.md). Off unless the build has an
 * inbox URL (VITE_SYNC_URL) and this browser was set up with a link like
 * `…/runewise/#sync=<player>.<key>`. Then, after a save, the game sends the
 * slot's full backup when a lesson or chapter was finished, every 10 minutes of
 * play, and when the tab is hidden or closed.
 */
import { isConfig, parseSetupHash, sendBackup, type CloudConfig } from '../save/cloud';
import { esc } from '../ui/markup';
import { doneChapterIds } from './chapters';
import { G, counter, toast } from './state';

const INBOX = String(import.meta.env.VITE_SYNC_URL ?? '');
const CFG = 'rw-cloud', STATE = 'rw-cloud-state';
const EVERY_MS = 10 * 60_000, RETRY_MS = 60_000, AWAY_GAP_MS = 2 * 60_000;

/** What was last sent (or tried), so the next save knows whether a backup is due. */
interface CloudState { slot?: number; savedAt?: string; lessons?: number; chapters?: number; lastOkAt?: string; lastTryAt?: string; lastError?: string }
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: nothing to remember */ } };

export const cloudConfig = (): CloudConfig | null => { const c = read(CFG); return INBOX && isConfig(c) ? c : null; };
const cloudState = (): CloudState => (read(STATE) as CloudState | null) ?? {};
let setupNote = '';

/** A setup link turns backup on (or off) for this browser, then leaves the address bar. Runs before anything reads the hash. */
export function takeSetupLink(): void {
  const s = parseSetupHash(location.hash);
  if (!s) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (!INBOX) { setupNote = 'This copy of the game has no cloud backup.'; return; }
  write(STATE, null);
  if (s === 'off') { write(CFG, null); setupNote = 'Cloud backup is off on this device.'; return; }
  write(CFG, s);
  setupNote = `Cloud backup is on for <b>${esc(s.player)}</b>. Your game backs itself up while you play.`;
}

export function installCloud(): void {
  if (!INBOX) return;
  document.addEventListener('rw:saved', e => void afterSave(String((e as CustomEvent).detail ?? '')));
}

const since = (iso: string | undefined): number => (iso ? Date.now() - Date.parse(iso) : Infinity);
async function afterSave(saveReason: string): Promise<void> {
  if (!cloudConfig() || G.demo || !G.persistent || busy) return;
  const st = cloudState();
  if (st.lastError && since(st.lastTryAt) < RETRY_MS) return;
  const fresh = st.slot !== G.slot;
  const reason = fresh ? 'start'
    : doneChapterIds().length > (st.chapters ?? 0) ? 'chapter'
    : counter('lessons') > (st.lessons ?? 0) ? 'lesson'
    : saveReason === 'hidden' && since(st.lastOkAt) >= AWAY_GAP_MS ? 'away'
    : since(st.lastOkAt) >= EVERY_MS ? 'play' : '';
  if (reason) await backupNow(reason);
}

let busy = false;
/** Sends the current slot's backup. */
async function backupNow(reason: string): Promise<boolean> {
  const cfg = cloudConfig();
  if (!cfg || !G.saves || busy) return false;
  busy = true;
  const slot = G.slot, savedAt = G.save.savedAt, lessons = counter('lessons'), chapters = doneChapterIds().length;
  const at = new Date().toISOString();
  try {
    const r = await sendBackup(INBOX, cfg, reason, await G.saves.exportSlot(slot));
    write(STATE, r.ok ? { slot, savedAt, lessons, chapters, lastOkAt: at, lastTryAt: at } : { ...cloudState(), lastTryAt: at, lastError: r.error });
    if (r.ok && (reason === 'lesson' || reason === 'chapter')) toast('Progress backed up', 'teal');
    if (!r.ok) console.warn('cloud backup failed:', r.error);
    return r.ok;
  } catch (e) {
    write(STATE, { ...cloudState(), lastTryAt: at, lastError: 'export' });
    console.warn('cloud backup failed:', e);
    return false;
  } finally {
    busy = false;
  }
}

const ago = (iso: string): string => { const m = Math.round(since(iso) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
/** One line for the title screen. Empty when this browser isn't set up. */
export function cloudLine(): string {
  const cfg = cloudConfig();
  if (!cfg) return setupNote ? `<p class="note">${setupNote}</p>` : '';
  const st = cloudState();
  const last = st.lastOkAt ? `last backup ${ago(st.lastOkAt)}` : 'no backup yet';
  const trouble = st.lastError && (!st.lastOkAt || st.lastTryAt! > st.lastOkAt) ? ' · the last try didn’t go through; it will try again' : '';
  return `<p class="note">${setupNote ? `${setupNote}<br>` : ''}Cloud backup on for ${esc(cfg.player)} · ${last}${trouble}</p>`;
}
