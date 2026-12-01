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
import { activeInkAvatar, inkCanvas } from '../art/inkDaylight';
import { INK_SOURCE_WIDTH, INK_SOURCE_HEIGHT, INK_POSES, type InkFrame } from '../art/inkMotion';
import { inkRigFrame } from '../art/inkRig';

let current = '';
const built = new Set<string>();
let pending: Promise<void> | null = null;

export const heroWalkKey = (dir: Facing, f: Frame | InkFrame): string => `hero@${current}-${dir}-${f}`;
export const heroBattleKey = (): string => `heroB@${current}`;
export const heroPortraitKey = (): string => `hero@${current}`;
export const heroSheetKey = (): string => `heroSheet@${current}`;
const currentAppearanceId = (): string => { const preset = activeInkAvatar(); return preset ? `ink:${preset}` : lookKey(appearanceOf(hero())); };

/** Makes sure the current appearance has textures, and switches to them. */
export async function ensureHeroArt(): Promise<void> {
  const app = appearanceOf(hero()), id = currentAppearanceId();
  if (built.has(id)) { current = id; return; }
  const art = getArt(), L = heroLook(app);
  const jobs: Promise<void>[] = [];
  const put = (key: string, c: HTMLCanvasElement): void => {
    art.canvases[key] = c;
    const tm = ref.game?.textures;
    if (tm && !tm.exists(key)) tm.addCanvas(key, c);
  };
  const preset = activeInkAvatar();
  if (preset) {
    for (const [row, dir] of (['down', 'up', 'right'] as const).entries()) {
      const idle = inkCanvas(`${preset}-walk`, 128, 192, [0, row * INK_SOURCE_HEIGHT, INK_SOURCE_WIDTH, INK_SOURCE_HEIGHT])!;
      put(`hero@${id}-${dir}-0`, inkRigFrame(idle, dir, -1, preset));
      for (let f = 0; f < INK_POSES; f++) put(`hero@${id}-${dir}-${f+1}`, inkRigFrame(idle, dir, f, preset));
    }
    put(`heroB@${id}`, inkCanvas(`${preset}-portrait`, 260, 390)!);
    put(`heroSheet@${id}`, inkCanvas(`${preset}-portrait`)!);
    art.portraits[`hero@${id}`] = inkCanvas(`${preset}-bust`, 96, 96)!;
    built.add(id); current = id;
    return;
  }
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
    if (pending || currentAppearanceId() === current) return;
    pending = ensureHeroArt().then(() => { pending = null; G.hooks.refreshWorld?.(); }, () => { pending = null; });
  });
}
