/** Exposes game internals for the automated playthrough (scripts/gamebot.js). Inert unless the test page sets __RW_TEST__. */
import * as heroRules from '../hero/hero';
import * as quests from './quests';
import * as state from './state';
import { MAPS } from '../content/maps';
import { ref } from './battle/battle';
import * as chapters from './chapters';

export function install(): void {
  (window as unknown as Record<string, unknown>).__rwg = { ...state, quests, heroRules, chapters, MAPS, ref, world: () => ref.game?.scene.getScene('world') };
}
