/** Story dialog helpers: who's speaking, their portrait, and {name} substitution. */
import { choose, closeDialog, say as sayRaw, setPortraits } from '../ui/dialog';
import { portraitsFor } from './portraits';
import { hero } from './state';

/** Speaker id → the name shown in the dialog box. Chapters add their people: Object.assign(NAMES, { captain: 'Captain Rook' }). */
export const NAMES: Record<string, string> = {
  echo: 'Echo', hollis: 'Elder Hollis', wren: 'Wren', tamsin: 'Tamsin', fennick: 'Fennick', warden: 'Shrine Warden', gloom: 'Gloomshard',
};
const nm = (t: string): string => t.split('{name}').join(hero().name);

/** One line of dialog. `who` null = narration (no name, no portrait). */
export async function say(who: string | null, text: string): Promise<void> {
  setPortraits(portraitsFor());
  const name = who === 'hero' ? hero().name : who ? NAMES[who] ?? who : '';
  await sayRaw(name, nm(text), who ?? undefined);
}

export async function ask(who: string, text: string, options: string[]): Promise<number> {
  setPortraits(portraitsFor());
  return choose(NAMES[who] ?? who, nm(text), options.map(nm), who);
}

export const endTalk = closeDialog;
