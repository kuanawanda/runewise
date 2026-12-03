// The Apps Script inbox (tools/cloud-sync/Code.js), run here against fake Google services.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const CODE = readFileSync(new URL('../../tools/cloud-sync/Code.js', import.meta.url), 'utf8');
const KEY = 'k3y-for-tests-0123456789abcdef';
const sha = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');

interface FakeFile { id: string; name: string; mimeType: string; parents: string[]; trashed: boolean; content?: string }
function inbox(hashes: Record<string, string> | null = { robin: sha(KEY) }) {
  const files: FakeFile[] = [];
  const props = new Map<string, string>();
  let n = 0;
  const ctx: Record<string, unknown> = {
    console: { log() {}, error() {} },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      // Apps Script returns signed bytes.
      computeDigest: (_a: string, s: string) => [...createHash('sha256').update(s, 'utf8').digest()].map(b => (b > 127 ? b - 256 : b)),
      formatDate: () => '2026-12-01T020304Z',
      newBlob: (data: string, type: string, name: string) => ({ data, type, name }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v) }) },
    Drive: { Files: {
      create: (meta: { name: string; mimeType: string; parents?: string[] }, blob: { data: string } | null) => {
        const f: FakeFile = { id: `id${++n}`, name: meta.name, mimeType: meta.mimeType, parents: meta.parents ?? [], trashed: false, content: blob?.data };
        files.push(f);
        return { id: f.id };
      },
      get: (id: string) => { const f = files.find(x => x.id === id); if (!f) throw new Error('404'); return { id, trashed: f.trashed }; },
    } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s: string) => ({ s, setMimeType() { return this; } }) },
  };
  if (hashes) ctx.PLAYER_KEY_HASHES = hashes; // without Keys.js the variable doesn't exist at all
  runInNewContext(CODE, ctx);
  const post = (body: unknown): { ok: boolean; error?: string; name?: string } =>
    JSON.parse((ctx.doPost as (e: unknown) => { s: string })({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).s);
  return { ctx, files, post };
}
const backup = { game: 'runewise', kind: 'save-export', exportedAt: '2026-12-01T00:00:00Z', save: { hero: { name: 'robin' } }, log: [{ id: 'a1' }] };
const msg = (over: Record<string, unknown> = {}) => ({ app: 'runewise', v: 1, player: 'robin', key: KEY, reason: 'lesson', sentAt: 'x', data: backup, ...over });

describe('cloud backup inbox (Apps Script)', () => {
  it('files a backup under Runewise playtests/<player>/ and never stores the key', () => {
    const { files, post } = inbox();
    const r = post(msg());
    expect(r).toEqual({ ok: true, name: '2026-12-01T020304Z_lesson.json' });
    const root = files.find(f => f.name === 'Runewise playtests')!;
    const folder = files.find(f => f.name === 'robin')!;
    expect(folder.parents).toEqual([root.id]);
    const saved = files.find(f => f.name.endsWith('.json'))!;
    expect(saved.parents).toEqual([folder.id]);
    expect(JSON.parse(saved.content!)).toEqual(backup);
    expect(saved.content).not.toContain(KEY);
  });
  it('reuses its folders, and remakes one that was trashed', () => {
    const { files, post } = inbox();
    post(msg()); post(msg());
    expect(files.filter(f => f.name === 'robin')).toHaveLength(1);
    files.find(f => f.name === 'robin')!.trashed = true;
    post(msg());
    expect(files.filter(f => f.name === 'robin')).toHaveLength(2);
    expect(files.filter(f => f.name === 'Runewise playtests')).toHaveLength(1);
  });
  it('turns away wrong keys, unknown players and odd names without writing anything', () => {
    const { files, post } = inbox();
    expect(post(msg({ key: 'wrong-key-wrong-key-123' })).error).toBe('bad-key');
    expect(post(msg({ key: '' })).error).toBe('bad-key');
    expect(post(msg({ player: 'someone' })).error).toBe('bad-key');
    expect(post(msg({ player: '../robin' })).error).toBe('bad-key');
    expect(post(msg({ player: 'constructor' })).error).toBe('bad-key');
    expect(files).toHaveLength(0);
  });
  it('turns away things that aren’t save backups', () => {
    const { files, post } = inbox();
    expect(post('not json').error).toBe('bad-json');
    expect(post({ ...msg(), app: 'other' }).error).toBe('bad-json');
    expect(post(msg({ data: { game: 'runewise', kind: 'hero' } })).error).toBe('not-a-save');
    expect(post('x'.repeat(5_000_001)).error).toBe('too-big');
    expect(files).toHaveLength(0);
  });
  it('cleans the reason used in the file name', () => {
    const { post } = inbox();
    expect(post(msg({ reason: '../../evil name' })).name).toBe('2026-12-01T020304Z_evilname.json');
    expect(post(msg({ reason: undefined })).name).toBe('2026-12-01T020304Z_sync.json');
  });
  it('without a Keys.js nothing gets in', () => {
    const { post } = inbox(null);
    expect(post(msg()).error).toBe('bad-key');
  });
  it('the health check says nothing about saves', () => {
    const { ctx } = inbox();
    expect(JSON.parse((ctx.doGet as () => { s: string })().s)).toEqual({ ok: true, app: 'runewise-cloud-backup', v: 1 });
  });
});
