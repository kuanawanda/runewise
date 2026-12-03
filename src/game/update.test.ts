import { describe, expect, it } from 'vitest';
import { commitOf, newerIn, newerRelease, releaseOf } from './update';

const OLD = 'runewise-af7718b62074-948261e3.html', NEW = 'runewise-f86b2700f386-431c51f5.html';
const index = (f: string): string => `<!doctype html><a id="play" href="./${f}">Play</a><script>const target = './${f}' + location.search + location.hash;</script>`;
const at = (file: string, protocol = 'https:') => ({ pathname: `/nginx_share/Aaron/runewise/${file}`, protocol });
const serve = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;

describe('newer release check', () => {
  it('reads release names and versions', () => {
    expect(releaseOf(at(NEW).pathname)).toBe(NEW);
    expect(releaseOf('/runewise/')).toBeNull();
    expect(commitOf(NEW)).toBe('f86b270');
    expect(commitOf(null)).toBe('');
  });
  it('offers the release index.html points to, when it differs', () => {
    expect(newerIn(index(NEW), OLD)).toBe(NEW);
    expect(newerIn(index(NEW), NEW)).toBeNull();
    expect(newerIn('<html>nothing</html>', OLD)).toBeNull();
    expect(newerIn(index(NEW), null)).toBeNull();
  });
  it('asks the server without the cache, and stays quiet on any trouble', async () => {
    let init: RequestInit | undefined;
    expect(await newerRelease(at(OLD), (async (_u: unknown, i?: RequestInit) => { init = i; return new Response(index(NEW)); }) as typeof fetch)).toBe(NEW);
    expect(init?.cache).toBe('no-store');
    expect(await newerRelease(at(NEW), serve(index(NEW)))).toBeNull();
    expect(await newerRelease(at(OLD), serve('gone', 404))).toBeNull();
    expect(await newerRelease(at(OLD), (async () => { throw new TypeError('offline'); }) as typeof fetch)).toBeNull();
    expect(await newerRelease(at(OLD, 'file:'), serve(index(NEW)))).toBeNull(); // local builds and the claude.ai artifact don't check
    expect(await newerRelease({ pathname: '/game.html', protocol: 'https:' }, serve(index(NEW)))).toBeNull();
  });
});
