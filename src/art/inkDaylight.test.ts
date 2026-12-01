// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules(); });
it('requires the explicit art preview and safely defaults unknown avatars', async () => {
  const { inkSelection } = await import('./inkDaylight');
  expect(inkSelection('')).toBeNull();
  expect(inkSelection('?avatar=mika')).toBeNull();
  expect(inkSelection('?art=ink-daylight&avatar=mika')).toBe('mika');
  expect(inkSelection('?art=ink-daylight&avatar=unknown')).toBe('juniper');
});
it('loads the shared world and selected avatar before enabling the preview and reuses it', async () => {
  let images = 0;
  vi.stubGlobal('Image', class { onload = () => {}; onerror = () => {}; set src(value: string) { expect(value).toMatch(/^data:image\/webp;base64,/); images++; queueMicrotask(() => this.onload()); } });
  window.location.href = 'http://localhost/?art=ink-daylight&avatar=sora';
  const art = await import('./inkDaylight');
  expect(art.activeInkAvatar()).toBeNull();
  await Promise.all([art.loadInkDaylight(location.search), art.loadInkDaylight(location.search)]);
  expect(art.activeInkAvatar()).toBe('sora');
  const initial = images; expect(initial).toBeGreaterThan(0);
  await art.loadInkDaylight(location.search); expect(images).toBe(initial);
});
it('falls back as a whole when an image fails, then permits retry', async () => {
  let fail = true;
  vi.stubGlobal('Image', class { onload = () => {}; onerror = () => {}; set src(_: string) { queueMicrotask(() => fail ? this.onerror() : this.onload()); } });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  window.location.href = 'http://localhost/?art=ink-daylight';
  const art = await import('./inkDaylight');
  await Promise.all([art.loadInkDaylight(location.search), art.loadInkDaylight(location.search)]);
  expect(art.activeInkAvatar()).toBeNull();
  expect(art.inkCanvas('juniper-walk')).toBeNull();
  fail = false; await art.loadInkDaylight(location.search);
  expect(art.activeInkAvatar()).toBe('juniper');
});

it('decodes only the chosen hero while retaining shared NPC and world art', async () => {
  const { inkAssetNeeded } = await import('./inkDaylight');
  expect(inkAssetNeeded('/assets/mika-walk.webp', 'mika')).toBe(true);
  expect(inkAssetNeeded('/assets/mika-portrait.webp', 'mika')).toBe(true);
  for(const name of ['juniper-walk','sora-portrait','rowan-bust']) expect(inkAssetNeeded('/assets/'+name+'.webp', 'mika')).toBe(false);
  for(const name of ['hollis-idle','ground-grass','prop-house','echo-0']) expect(inkAssetNeeded('/assets/'+name+'.webp', 'mika')).toBe(true);
});
