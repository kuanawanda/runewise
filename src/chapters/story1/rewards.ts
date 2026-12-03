import { equip } from '../../hero/hero';
import { changed, flag, hero, setFlag, toast } from '../../game/state';

export function claimMimicReward(): void {
  if (!flag('story:combat:v2:story-cloak-gate:won') || flag('story:reward:sunbound')) return;
  setFlag('story:reward:sunbound');
  if (!hero().owned.includes('sunbound-grimoire')) hero().owned.push('sunbound-grimoire');
  equip(hero(), 'sunbound-grimoire');
  changed();
  toast('Sunbound Grimoire equipped · +4 max HP · +1 Eloquence & Lore · C: Gear', 'gold');
}
