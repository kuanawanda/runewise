/** Small code-native thumbnails matching the game's outlined, flat-color art. */
import { gearDef, itemDef } from '../hero/hero';
import type { Stock } from '../content/shops';
import { esc } from './markup';
export function itemIcon(stock: Stock): string {
  const def = stock.kind === 'gear' ? gearDef(stock.id) : itemDef(stock.id);
  const gear = stock.kind === 'gear' ? gearDef(stock.id) : undefined;
  const color = esc(gear?.look?.colors[0] ?? '#58b5a4');
  const shade = esc(gear?.look?.colors[1] ?? '#247a75');
  const path = (d: string, fill = color) => `<path d="${d}" fill="${fill}"/>`;
  let art: string;
  if (stock.kind === 'item') {
    switch (stock.id) {
      case 'bun': art = '<ellipse cx="32" cy="37" rx="25" ry="17" fill="#d9974a"/><path d="M12 33 Q32 8 52 33" fill="#f5c982"/><path d="M25 22 L22 32 M37 21 L34 31" fill="none"/>'; break;
      case 'lens': art = '<path d="M40 40 L56 56" stroke="#d5a45d" stroke-width="9"/><circle cx="27" cy="27" r="20" fill="#d7b25c"/><circle cx="27" cy="27" r="14" fill="#b5eee7"/><path d="M19 27 L27 19" stroke="#fff"/>'; break;
      case 'feather': art = path('M13 52 Q5 13 51 8 Q59 38 13 52', '#e86a62') + '<path d="M10 58 L43 17 M20 44 L39 41 M28 34 L28 20" fill="none"/>'; break;
      case 'glowcap': art = path('M27 29 H38 L42 57 H23 Z', '#f7dfb2') + path('M7 32 Q30 -8 57 32 Z', '#74d5b6'); break;
      default: art = path('M32 8 L54 31 L32 56 L10 31 Z', '#7bd3db') + '<path d="M32 8 V56 M10 31 H54" fill="none"/>';
    }
  } else if (gear?.slot === 'body') {
    art = path('M20 9 L10 15 L4 31 L17 36 L20 25 L16 56 H48 L44 25 L47 36 L60 31 L54 15 L44 9 L38 15 H26 Z') + path('M17 44 H47 V50 H17 Z', '#e8bd67');
  } else if (gear?.slot === 'cape') {
    art = path('M24 9 H40 L58 55 Q32 46 6 55 Z') + path('M24 9 L32 18 L40 9 L43 21 L21 21 Z', shade);
  } else if (gear?.slot === 'head') {
    const style = gear.look?.slot === 'head' ? gear.look.style : '';
    art = style === 'wizard' ? path('M15 44 L31 5 L45 44 Z') + path('M5 43 Q32 35 59 43 L57 52 H7 Z', shade)
      : style === 'hood' ? path('M8 52 V29 Q9 4 32 6 Q55 4 56 29 V52 L43 43 V27 Q32 14 21 27 V43 Z')
      : path('M10 40 V29 Q11 10 32 10 Q53 10 54 29 V40 Z') + path('M7 37 H57 V49 H7 Z', shade);
    if (style === 'flowers') art = '<ellipse cx="32" cy="37" rx="25" ry="10" fill="none" stroke="#5e9a64" stroke-width="6"/>' + [13,25,39,51].map((x,i)=>`<circle cx="${x}" cy="${32 + (i % 2) * 6}" r="7" fill="${color}"/><circle cx="${x}" cy="${32 + (i % 2) * 6}" r="2" fill="#ffe6a1"/>`).join('');
    if (style === 'crown') art = path('M9 43 L6 20 L20 30 L32 12 L44 30 L58 20 L55 43 Z') + path('M10 43 H54 V51 H10 Z', shade);
  } else if (gear?.slot === 'boots') {
    art = path('M12 10 H29 V41 L34 48 V56 H7 V43 H12 Z', '#a06c43') + path('M36 10 H53 V41 L59 48 V56 H32 V43 H36 Z', '#c18b53');
  } else if (stock.id === 'abacus') {
    art = '<rect x="9" y="8" width="46" height="48" rx="4" fill="#bc8048"/><path d="M15 19 H49 M15 32 H49 M15 45 H49" fill="none" stroke="#f8d89d"/>' + [19,32,45].map((y,i)=>`<circle cx="${22+i*6}" cy="${y}" r="5" fill="#78c6b4"/>`).join('');
  } else if (stock.id === 'quill') {
    art = path('M12 51 Q10 16 52 8 Q52 43 12 51', '#f4dcac') + '<path d="M9 58 L43 17" fill="none"/>';
  } else if (gear?.look?.slot === 'hand') {
    const style = gear.look.style;
    if (style === 'book') art = path('M9 10 H48 L55 17 V55 H9 Z') + path('M17 17 H48 V48 H17 Z', '#fff1d2');
    else if (style === 'lantern') art = '<path d="M22 13 V9 Q32 -1 42 9 V13" fill="none"/>' + path('M15 16 H49 L45 53 H19 Z') + path('M23 22 H41 V45 H23 Z', '#ffe6a1');
    else if (style === 'slingshot') art = path('M26 57 V33 L10 17 L17 9 L32 24 L47 9 L54 17 L38 33 V57 Z') + '<path d="M17 10 Q32 21 47 10" fill="none"/>';
    else if (style === 'sword') art = path('M30 4 L39 14 L36 40 H28 L25 14 Z') + path('M17 39 H47 V46 H36 V59 H28 V46 H17 Z', shade);
    else if (style === 'staff') art = path('M28 23 H36 V59 H28 Z') + path('M32 3 L43 16 L32 31 L21 16 Z', '#7ff0e6');
    else art = path('M27 23 H35 V57 H27 Z', shade) + path('M32 3 L38 15 L52 17 L42 27 L45 41 L32 34 L19 41 L22 27 L12 17 L26 15 Z', color);
  } else art = path('M32 8 L51 29 L32 53 L13 29 Z') + '<circle cx="32" cy="28" r="6" fill="#f8dd8e"/>';
  return `<svg class="item-thumb" viewBox="0 0 64 64" role="img" aria-label="${esc(def.name)}"><g stroke="#292036" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
}
