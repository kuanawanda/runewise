/**
 * The hero's textures are drawn from their appearance (base look + what they
 * wear), so any hat, outfit, cape, held item or hairstyle shows up on the map,
 * in battle and in the dialog portrait. Built on demand and cached by a key of
 * the appearance; rebuilt automatically whenever the state changes the look.
 */
import { heroBattleSvg } from '../art/battlers';
import { heroLook, walkerSvg, type Facing, type Frame } from '../art/walkers';
import { lookKey } from '../hero/appearance';
import { appearanceOf } from '../hero/hero';
import { ref } from './battle/battle';
import { getArt } from './portraits';
import { G, hero } from './state';
import { rasterize } from './textures';

let current = '';
const built = new Set<string>();
let pending: Promise<void> | null = null;

export const heroWalkKey = (dir: Facing, f: Frame): string => `hero@${current}-${dir}-${f}`;
export const heroBattleKey = (): string => `heroB@${current}`;
export const heroPortraitKey = (): string => `hero@${current}`;

/** Makes sure the current appearance has textures, and switches to them. */
export async function ensureHeroArt(): Promise<void> {
  const app = appearanceOf(hero()), id = lookKey(app);
  if (built.has(id)) { current = id; return; }
  const art = getArt(), L = heroLook(app);
  const jobs: Promise<void>[] = [];
  const put = (key: string, c: HTMLCanvasElement): void => {
    art.canvases[key] = c;
    const tm = ref.game?.textures;
    if (tm && !tm.exists(key)) tm.addCanvas(key, c);
  };
  for (const d of ['down', 'up', 'right'] as Facing[]) for (const f of [0, 1, 2] as Frame[])
    jobs.push(rasterize(walkerSvg(L, d, f), 64, 96).then(c => put(`hero@${id}-${d}-${f}`, c)));
  jobs.push(rasterize(heroBattleSvg(app), 260, 390).then(c => put(`heroB@${id}`, c)));
  await Promise.all(jobs);
  const p = document.createElement('canvas'); p.width = p.height = 96;
  p.getContext('2d')!.drawImage(art.canvases[`hero@${id}-down-0`]!, 0, 0, 64, 64, 0, 4, 96, 96);
  art.portraits[`hero@${id}`] = p;
  built.add(id);
  current = id;
}

/** Watches for look changes (equipping, loading, rewinding) and redraws the hero. */
export function watchHeroArt(): void {
  G.listeners.add(() => {
    if (pending || lookKey(appearanceOf(hero())) === current) return;
    pending = ensureHeroArt().then(() => { pending = null; G.hooks.refreshWorld?.(); }, () => { pending = null; });
  });
}
