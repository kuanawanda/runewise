import { describe, expect, it } from 'vitest';
import { cloudPayload, isConfig, parseSetupHash, sendBackup } from './cloud';

const cfg = { player: 'robin', key: 'abcdefghijklmnop_-12' };
const backup = JSON.stringify({ game: 'runewise', kind: 'save-export', save: { hero: { name: 'robin ’' } }, log: [] });

describe('cloud backup', () => {
  it('reads setup links', () => {
    expect(parseSetupHash('#sync=robin.abcdefghijklmnop_-12')).toEqual(cfg);
    expect(parseSetupHash('sync=robin.abcdefghijklmnop_-12')).toEqual(cfg);
    expect(parseSetupHash('#sync=off')).toBe('off');
    for (const bad of ['#ch2', '#sync=', '#sync=robin', '#sync=robin.short', '#sync=Robin.abcdefghijklmnop', '#sync=a/b.abcdefghijklmnop', '#sync=robin.abcdefghijklmnop&x=1'])
      expect(parseSetupHash(bad)).toBeNull();
  });
  it('checks stored settings', () => {
    expect(isConfig(cfg)).toBe(true);
    expect(isConfig({ player: 'robin' })).toBe(false);
    expect(isConfig(null)).toBe(false);
    expect(isConfig({ player: '../x', key: cfg.key })).toBe(false);
  });
  it('wraps the backup verbatim', () => {
    const p = JSON.parse(cloudPayload(cfg, 'lesson', backup, 'T'));
    expect(p).toEqual({ app: 'runewise', v: 1, player: 'robin', key: cfg.key, reason: 'lesson', sentAt: 'T', data: JSON.parse(backup) });
  });
  it('sends a simple POST and reads the reply', async () => {
    let seen: RequestInit | undefined;
    const ok = await sendBackup('https://inbox.example/exec', cfg, 'play', backup, (async (_u: unknown, init?: RequestInit) => { seen = init; return new Response('{"ok":true,"name":"f.json"}'); }) as typeof fetch);
    expect(ok).toEqual({ ok: true, name: 'f.json' });
    expect(seen?.method).toBe('POST');
    expect(typeof seen?.body).toBe('string'); // text/plain: no CORS preflight
    expect(seen?.headers).toBeUndefined();
    expect(seen?.credentials).toBe('omit');
    expect(seen?.keepalive).toBe(true);
  });
  it('skips keepalive for big backups', async () => {
    let seen: RequestInit | undefined;
    await sendBackup('u', cfg, 'play', JSON.stringify({ log: 'x'.repeat(70_000) }), (async (_u: unknown, init?: RequestInit) => { seen = init; return new Response('{"ok":true}'); }) as typeof fetch);
    expect(seen?.keepalive).toBe(false);
  });
  it('reports refusals, server errors and being offline', async () => {
    const reply = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
    expect(await sendBackup('u', cfg, 'p', backup, reply('{"ok":false,"error":"bad-key"}'))).toEqual({ ok: false, error: 'bad-key' });
    expect(await sendBackup('u', cfg, 'p', backup, reply('oops', 500))).toEqual({ ok: false, error: 'http-500' });
    expect(await sendBackup('u', cfg, 'p', backup, reply('<html>not json</html>'))).toEqual({ ok: false, error: 'bad-reply' });
    expect(await sendBackup('u', cfg, 'p', backup, (async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch)).toEqual({ ok: false, error: 'offline' });
  });
});
