/** What each interactive prop looks like given story state: chests opened, gates unlocked, glowcaps picked. Shared by the world and the map. */
import type { PropKind } from '../art/world';
import type { PropDef } from '../content/maps';
import { flag, world } from './state';

export function propState(p: PropDef): PropKind | null {
  const done = (id: string): boolean => !!world().checks[id]?.done;
  switch (p.id) {
    case 'chest1': return flag('chest1') ? 'chestOpen' : 'chest';
    case 'gladeChest': return flag('gladeChest') ? 'chestOpen' : 'chest';
    case 'nookChest': return flag('nookChest') ? 'chestOpen' : 'chest';
    case 'bridge': return done('bridge') ? 'bridge' : 'bridgeBroken';
    case 'thicket': return done('thicket') ? null : 'thicket';
    case 'runebox': return done('runebox') ? 'runeboxOpen' : 'runebox';
    case 'shrine': return flag('trial') ? 'shrineLit' : 'shrine';
    case 'gateSums': return flag('lesson:rune-combo') ? 'runegateOpen' : 'runegate';
    case 'gateWholes': return flag('lesson:one-whole') ? 'runegateOpen' : 'runegate';
    default:
      if (p.id?.startsWith('glowcap')) return flag(`picked:${p.id}`) ? null : 'glowcap';
      return p.kind;
  }
}
