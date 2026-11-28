/** Dev tool: renders every sprite, tile and prop on one page to eyeball the art. Open /prototypes/artsheet/. */
import { battleBackdrop, heroBattleSvg, owlBattleSvg, wardenBattleSvg } from '../art/battlers';
import { LOOKS, gloomshardSvg, owlWalkerSvg, shardlingSvg, walkerSvg, type Facing, type Frame } from '../art/walkers';
import { GROUND_KEYS, PROP_KINDS, groundSvg, propArt } from '../art/world';
import { appearanceOf, newHero } from '../hero/hero';
import { HAIR_COLORS, SKIN_TONES, type BaseLook } from '../hero/appearance';
import { heroLook } from '../art/walkers';

const app = document.getElementById('app')!;
const url = (s: string): string => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const row = (items: [string, string][]): string => `<div class="row">${items.map(([label, s]) => `<figure><img src="${url(s)}" alt=""><figcaption>${label}</figcaption></figure>`).join('')}</div>`;
let html = '';
// the hero in different outfits: hats, outfits and held items, front/back/side + battle
{
  const base = newHero('A');
  const combos: [string, string | null, string, string, Partial<BaseLook>][] = [
    ['tunic+staff', null, 'outfit-tunic', 'staff-crystal', {}],
    ['wizard+robe+wand', 'hat-wizard', 'outfit-robe', 'wand-star', { hairStyle: 'long', hair: HAIR_COLORS[3]!, skin: SKIN_TONES[4]! }],
    ['cap+coat+sword', 'hat-cap', 'outfit-coat', 'sword-wood', { hairStyle: 'curly', hair: HAIR_COLORS[2]!, skin: SKIN_TONES[3]! }],
    ['hood+vest+slingshot', 'hat-hood', 'outfit-vest', 'slingshot', { hairStyle: 'short', hair: HAIR_COLORS[1]! }],
    ['crown+tunic+lantern', 'hat-crown', 'outfit-tunic', 'lantern', { hairStyle: 'bun', hair: HAIR_COLORS[6]!, skin: SKIN_TONES[5]! }],
    ['flowers+robe+book', 'hat-flowers', 'outfit-robe', 'book', { hairStyle: 'pigtails', hair: HAIR_COLORS[5]! }],
  ];
  for (const [label, head, body, hand, look] of combos) {
    const h = { ...base, look: { ...base.look, ...look }, owned: [...base.owned, ...(head ? [head] : []), body, hand], gear: { ...base.gear, head, body, hand } };
    const ap = appearanceOf(h), L = heroLook(ap);
    const items: [string, string][] = [];
    for (const d of ['down', 'up', 'right'] as Facing[]) items.push([`${label} ${d}`, walkerSvg(L, d, 0)]);
    items.push([`${label} step`, walkerSvg(L, 'down', 1)]);
    items.push([`${label} battle`, heroBattleSvg(ap)]);
    html += row(items);
  }
}
for (const [who, L] of Object.entries(LOOKS)) {
  const items: [string, string][] = [];
  for (const d of ['down', 'up', 'right'] as Facing[]) for (const f of [0, 1, 2] as Frame[]) items.push([`${who} ${d}${f}`, walkerSvg(L, d, f)]);
  html += row(items);
}
html += row([['owl0', owlWalkerSvg(0)], ['owl1', owlWalkerSvg(1)], ['teal', shardlingSvg('teal')], ['veil', shardlingSvg('veil')], ['gold', shardlingSvg('gold')], ['boss', gloomshardSvg()]]);
html += row(GROUND_KEYS.map(k => [k, groundSvg(k)]));
html += row(PROP_KINDS.map(k => [k, propArt(k).svg]));
html += row([['hero', heroBattleSvg()], ['owl', owlBattleSvg()], ['warden', wardenBattleSvg()], ['shard x3', shardlingSvg('veil', 3, true)], ['boss x2', gloomshardSvg(2)]]);
html += `<div class="row">${(['forest', 'shrine', 'cave', 'village'] as const).map(k => `<img src="${url(battleBackdrop(k))}" width="480" alt="">`).join('')}</div>`;
app.innerHTML = html;
