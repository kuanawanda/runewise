/** Dev tool: renders every sprite, tile and prop on one page to eyeball the art. Open /prototypes/artsheet/. */
import { battleBackdrop, heroBattleSvg, owlBattleSvg, wardenBattleSvg } from '../art/battlers';
import { LOOKS, gloomshardSvg, owlWalkerSvg, shardlingSvg, walkerSvg, type Facing, type Frame } from '../art/walkers';
import { GROUND_KEYS, PROP_KINDS, groundSvg, propArt } from '../art/world';

const app = document.getElementById('app')!;
const url = (s: string): string => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const row = (items: [string, string][]): string => `<div class="row">${items.map(([label, s]) => `<figure><img src="${url(s)}" alt=""><figcaption>${label}</figcaption></figure>`).join('')}</div>`;
let html = '';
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
