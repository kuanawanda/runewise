/**
 * Mod packs: JSON files that add clothing and items (hats, outfits, capes,
 * things to hold, trinkets). See docs/mods.md for the format.
 *
 * Packs come from the repo's mods/ folder (built in) or are pasted on the title
 * screen (kept in this browser). Everything is checked: ids, slots, colors and
 * custom SVG (shapes only). Bonuses are capped, because gear is the equalizer,
 * never a shortcut: at most +1 to a stat's dice checks, +5 max HP, and nothing
 * that touches riddles.
 */
import { GEAR, defineGear, type GearDef, type GearSlot } from '../hero/hero';
import { HAT_STYLES, HELD_STYLES, OUTFIT_STYLES, sanitizeModSvg, type ModSvg, type WearLook } from '../hero/appearance';
import { STATS, type StatId } from '../learning/skills';

export const MOD_FORMAT = 'runewise-mod';
export const MOD_VERSION = 1;

export interface ModPack { format: typeof MOD_FORMAT; version: number; id: string; name: string; author?: string; description?: string; gear: (GearDef & { id: string })[] }

const SLOTS: GearSlot[] = ['head', 'body', 'hand', 'cape', 'charm', 'boots'];
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const COLOR = /^#[0-9a-fA-F]{6}$/;
const ID = /^[a-z0-9][a-z0-9-]{1,30}$/;

/** Checks a pack. Returns the cleaned pack, or every problem in plain words. */
export function validateModPack(raw: unknown): { pack: ModPack } | { errors: string[] } {
  const errors: string[] = [];
  if (!isObj(raw) || raw.format !== MOD_FORMAT) return { errors: ['This isn’t a Runewise mod pack (it needs "format": "runewise-mod").'] };
  if (raw.version !== MOD_VERSION) errors.push(`"version" must be ${MOD_VERSION}.`);
  const id = typeof raw.id === 'string' ? raw.id : '';
  if (!ID.test(id)) errors.push('"id" must be 2–31 lowercase letters, digits or dashes (for example "sky-pirates").');
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : '';
  if (!name) errors.push('"name" is missing.');
  const list = Array.isArray(raw.gear) ? raw.gear : [];
  if (!list.length) errors.push('"gear" must list at least one item.');
  if (list.length > 40) errors.push('A pack can add at most 40 items.');
  const gear: ModPack['gear'] = [];
  list.slice(0, 40).forEach((g, i) => {
    const where = `Item ${i + 1}`;
    if (!isObj(g)) { errors.push(`${where} isn’t an object.`); return; }
    const gid = typeof g.id === 'string' ? g.id : '';
    if (!ID.test(gid)) { errors.push(`${where}: "id" must be lowercase letters, digits or dashes.`); return; }
    const slot = g.slot as GearSlot;
    if (!SLOTS.includes(slot)) { errors.push(`${where} (${gid}): "slot" must be one of ${SLOTS.join(', ')}.`); return; }
    const gname = typeof g.name === 'string' ? g.name.trim().slice(0, 30) : '';
    if (!gname) errors.push(`${where} (${gid}): "name" is missing.`);
    const checks: Partial<Record<StatId, number>> = {};
    if (isObj(g.checks)) for (const [k, v] of Object.entries(g.checks)) {
      if (!(k in STATS)) errors.push(`${where} (${gid}): "${k}" isn’t a stat (${Object.keys(STATS).join(', ')}).`);
      else if (typeof v === 'number' && v > 0) checks[k as StatId] = Math.min(1, Math.floor(v));
    }
    const hp = typeof g.hp === 'number' ? Math.max(0, Math.min(5, Math.floor(g.hp))) : 0;
    const look = readLook(g.look, slot, `${where} (${gid})`, errors);
    gear.push({ id: gid, name: gname, slot, desc: typeof g.desc === 'string' ? g.desc.slice(0, 120) : '', price: typeof g.price === 'number' ? Math.max(0, Math.min(200, Math.floor(g.price))) : 0, ...(Object.keys(checks).length ? { checks } : {}), ...(hp ? { hp } : {}), ...(look ? { look } : {}) });
  });
  return errors.length ? { errors } : { pack: { format: MOD_FORMAT, version: MOD_VERSION, id, name, author: typeof raw.author === 'string' ? raw.author.slice(0, 40) : undefined, description: typeof raw.description === 'string' ? raw.description.slice(0, 200) : undefined, gear } };
}

function readLook(l: unknown, slot: GearSlot, where: string, errors: string[]): WearLook | undefined {
  if (slot === 'charm' || slot === 'boots') return undefined;
  if (!isObj(l)) { errors.push(`${where}: "look" is missing (it says how the item looks).`); return undefined; }
  const colors = Array.isArray(l.colors) && l.colors.length === 2 && l.colors.every(c => typeof c === 'string' && COLOR.test(c)) ? (l.colors as [string, string]) : null;
  if (!colors) { errors.push(`${where}: "look.colors" must be two colors like ["#d94a4a", "#922a35"] (main, shadow).`); return undefined; }
  let svg: ModSvg | undefined;
  if (isObj(l.svg)) {
    svg = {};
    for (const view of ['down', 'up', 'right', 'battle'] as const) {
      const v = l.svg[view];
      if (v === undefined) continue;
      if (typeof v !== 'string') { errors.push(`${where}: "look.svg.${view}" must be a string of SVG shapes.`); continue; }
      const r = sanitizeModSvg(v);
      if ('error' in r) errors.push(`${where}: look.svg.${view}: ${r.error}.`); else svg[view] = r.svg;
    }
  }
  const color = (k: string): string | undefined => (typeof l[k] === 'string' && COLOR.test(l[k] as string) ? (l[k] as string) : undefined);
  if (slot === 'cape') return { slot, colors, svg };
  if (slot === 'head') {
    const style = l.style;
    if (!HAT_STYLES.includes(style as never)) { errors.push(`${where}: hat "look.style" must be one of ${HAT_STYLES.join(', ')} (use one close to your SVG; it's the fallback).`); return undefined; }
    return { slot, style: style as never, colors, trim: color('trim'), svg };
  }
  if (slot === 'body') {
    if (!OUTFIT_STYLES.includes(l.style as never)) { errors.push(`${where}: outfit "look.style" must be one of ${OUTFIT_STYLES.join(', ')}.`); return undefined; }
    const bottom = Array.isArray(l.bottom) && l.bottom.length === 2 && l.bottom.every(c => typeof c === 'string' && COLOR.test(c)) ? (l.bottom as [string, string]) : undefined;
    const pattern = l.pattern === 'stars' || l.pattern === 'stripes' || l.pattern === 'dots' ? l.pattern : undefined;
    return { slot, style: l.style as never, colors, bottom, trim: color('trim'), pattern, svg };
  }
  if (!HELD_STYLES.includes(l.style as never)) { errors.push(`${where}: held "look.style" must be one of ${HELD_STYLES.join(', ')}.`); return undefined; }
  return { slot: 'hand', style: l.style as never, colors, gem: color('gem'), svg };
}

/** Registers a pack's gear. Ids become "<pack>.<item>" so packs never clash with the game or each other. */
export function applyModPack(pack: ModPack): string[] {
  return pack.gear.map(({ id, ...g }) => { const full = `${pack.id}.${id}`; defineGear(full, { ...g, source: pack.id }); return full; });
}
export const modGearIds = (): string[] => Object.entries(GEAR).filter(([, g]) => g.source && g.source !== 'base' && !/^ch\d/.test(g.source)).map(([id]) => id);

/* ---------- where packs come from ---------- */
const BUILT_IN = import.meta.glob('../../mods/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const STORE = 'rw-mods';
export const loaded: { pack: ModPack; builtIn: boolean }[] = [];

function storedPacks(): unknown[] { try { const v = JSON.parse(localStorage.getItem(STORE) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }

/** Loads built-in and stored packs. Call once at boot. Bad packs are skipped (and reported). */
export function loadMods(): string[] {
  const problems: string[] = [];
  const add = (raw: unknown, builtIn: boolean): void => {
    const r = validateModPack(raw);
    if ('errors' in r) { problems.push(...r.errors.map(e => `${isObj(raw) && typeof raw.name === 'string' ? raw.name : 'A mod'}: ${e}`)); return; }
    if (loaded.some(l => l.pack.id === r.pack.id)) return;
    applyModPack(r.pack); loaded.push({ pack: r.pack, builtIn });
  };
  for (const raw of Object.values(BUILT_IN)) add(raw, true);
  for (const raw of storedPacks()) add(raw, false);
  return problems;
}

/** Adds a pasted pack (JSON text) and keeps it in this browser. */
export function addMod(text: string): { pack: ModPack } | { errors: string[] } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { errors: ['That isn’t valid JSON. Check for a missing comma or quote.'] }; }
  const r = validateModPack(raw);
  if ('errors' in r) return r;
  if (loaded.some(l => l.pack.id === r.pack.id && l.builtIn)) return { errors: [`A built-in pack already uses the id "${r.pack.id}".`] };
  const i = loaded.findIndex(l => l.pack.id === r.pack.id);
  if (i >= 0) loaded.splice(i, 1);
  applyModPack(r.pack); loaded.push({ pack: r.pack, builtIn: false });
  try { localStorage.setItem(STORE, JSON.stringify([...storedPacks().filter(p => !(isObj(p) && p.id === r.pack.id)), r.pack])); } catch { /* storage may be blocked: the pack works until the tab closes */ }
  return r;
}
export function removeMod(id: string): void {
  const i = loaded.findIndex(l => l.pack.id === id && !l.builtIn);
  if (i >= 0) loaded.splice(i, 1);
  try { localStorage.setItem(STORE, JSON.stringify(storedPacks().filter(p => !(isObj(p) && p.id === id)))); } catch { /* ignore */ }
}
