/**
 * Cloud backup for playtests (docs/cloud-backup.md): sends a save's backup
 * (the same text as "Back up a save", learning log included) to a private
 * inbox that files it in a Drive folder. Write-only: nothing is ever read back.
 */
export interface CloudConfig { player: string; key: string }
export interface SendResult { ok: boolean; name?: string; error?: string }

const PLAYER = '[a-z0-9_-]{1,24}';
const KEY = '[A-Za-z0-9_-]{16,128}';
export const isConfig = (c: unknown): c is CloudConfig =>
  !!c && typeof c === 'object' && new RegExp(`^${PLAYER}$`).test(String((c as CloudConfig).player)) && new RegExp(`^${KEY}$`).test(String((c as CloudConfig).key));

/** A setup link's hash: `#sync=<player>.<key>` turns backup on, `#sync=off` turns it off. Anything else: null. */
export function parseSetupHash(hash: string): CloudConfig | 'off' | null {
  const m = new RegExp(`^#?sync=(?:(off)|(${PLAYER})\\.(${KEY}))$`).exec(hash);
  if (!m) return null;
  return m[1] ? 'off' : { player: m[2]!, key: m[3]! };
}

/** The request body. The backup text goes in verbatim (it's already JSON). */
export function cloudPayload(cfg: CloudConfig, reason: string, backup: string, sentAt = new Date().toISOString()): string {
  return `{"app":"runewise","v":1,"player":${JSON.stringify(cfg.player)},"key":${JSON.stringify(cfg.key)},"reason":${JSON.stringify(reason)},"sentAt":${JSON.stringify(sentAt)},"data":${backup}}`;
}

/** Bodies over this can't use keepalive (browsers cap it at 64 KB). */
const KEEPALIVE_MAX = 60_000;

/**
 * Posts a backup. A plain-text body keeps it a "simple" cross-origin request
 * (no preflight), which is what an Apps Script web app can answer.
 */
export async function sendBackup(url: string, cfg: CloudConfig, reason: string, backup: string, fetchImpl: typeof fetch = fetch): Promise<SendResult> {
  const body = cloudPayload(cfg, reason, backup);
  let res: Response;
  try {
    res = await fetchImpl(url, { method: 'POST', body, redirect: 'follow', credentials: 'omit', keepalive: body.length < KEEPALIVE_MAX });
  } catch {
    return { ok: false, error: 'offline' };
  }
  if (!res.ok) return { ok: false, error: `http-${res.status}` };
  let j: Partial<SendResult> | null;
  try { j = (await res.json()) as Partial<SendResult> | null; } catch { return { ok: false, error: 'bad-reply' }; } // e.g. Google's "authorization needed" page
  return j?.ok ? { ok: true, name: typeof j.name === 'string' ? j.name : undefined } : { ok: false, error: typeof j?.error === 'string' ? j.error : 'refused' };
}
