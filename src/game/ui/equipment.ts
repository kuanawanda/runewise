import './equipment.css';
import { appearanceOf, gearDef, GEAR_SLOTS, itemDef, ITEMS, type Hero, type GearSlot } from '../../hero/hero';
import { heroBattleSvg } from '../../art/battlers';
import { esc } from '../../ui/markup';
import { type StatId } from '../../learning/skills';

export const SLOT_NAME: Record<GearSlot,string> = { head:'Head',body:'Outfit',hand:'In hand',cape:'Cape',charm:'Charm',boots:'Boots' };
/** Small code-native illustrations share the colors of the actual equipped art. */
export function itemIcon(id: string): string {
  const def=gearDef(id), look=def.look, color=esc(look?.colors[0]??'#91b9b5');
  const style=look&&'style' in look?look.style:def.slot;
  let shape=`<path d="m32 8 20 24-20 24L12 32Z" fill="${color}"/><circle cx="32" cy="32" r="7" fill="#ffdf95"/>`;
  if(style==='book')shape=`<path d="M14 12 48 7 51 51 17 57 12 51Z" fill="${color}"/><path d="M17 57 16 49 50 43" fill="#f6e7c7"/><path d="M19 13 22 45" fill="none" stroke="#e3bd6e"/><path d="m33 19 4 8 8 2-6 6 1 8-8-4-7 4 1-8-6-6 9-2Z" fill="#ffdb72" stroke="none"/>`;
  else if(def.slot==='head')shape=style==='wizard'?`<path d="M9 46 28 9 43 44 Q63 50 51 55 H10 Q0 51 9 46Z" fill="${color}"/><path d="m28 28 4 5 6 1-5 4 1 6-6-3-5 3 1-6-5-4 6-1Z" fill="#eac578" stroke="none"/>`:`<path d="M11 38 Q10 12 33 13 Q54 16 52 38 L60 45 H8Z" fill="${color}"/><path d="M12 37 H51" stroke="#eac578"/>`;
  else if(def.slot==='body')shape=`<path d="m21 10-13 7-5 17 11 4 4-7-4 25h36l-4-25 4 7 11-4-5-17-13-7q-11 11-22 0Z" fill="${color}"/><path d="M18 40 H46 M31 16 V51" stroke="#eac578"/>`;
  else if(def.slot==='cape')shape=`<path d="M22 9 8 54 Q32 43 56 54 L42 9 Q32 18 22 9Z" fill="${color}"/><circle cx="32" cy="15" r="4" fill="#eac578"/>`;
  else if(def.slot==='boots')shape='<path d="M14 10H29V44L38 49V56H11V42Z M36 9H50V40L59 45V52H34Z" fill="#986e4d"/>';
  else if(style==='staff'||style==='wand')shape=`<path d="M21 57 39 15" stroke="${color}" stroke-width="6"/><path d="m41 4 9 12-14 10-7-13Z" fill="#89e8e0"/>`;
  else if(style==='sword')shape='<path d="m47 6 3 16-23 26-8-8Z" fill="#d1e2e1"/><path d="m14 36 18 16 M22 45 11 57" stroke="#ddb86e" stroke-width="6"/>';
  if(id==='bun'||id==='honey-cake')shape='<path d="M6 38Q3 17 31 13Q58 12 59 38Q61 54 33 56Q5 56 6 38Z" fill="#e5ae65"/><path d="m18 23 9 9 m5-13 8 11 m5-6 7 8" stroke="#a06c44"/>';
  if(id==='lantern-oil')shape='<path d="M23 6H41V18L48 27V54H16V27L23 18Z" fill="#9dced0"/><path d="M18 35Q32 29 46 35V52H18Z" fill="#f2cc6b" stroke="none"/><path d="M22 6H42V15H22Z" fill="#9d704a"/>';
  if(id==='feather')shape='<path d="M14 56Q40 43 53 9Q29 5 21 31Q16 43 14 56Z" fill="#dba4a6"/><path d="m14 56 31-34 m-21 21 15-3 m-9-8 15-3" fill="none"/>';
  if(id==='lens')shape='<circle cx="27" cy="25" r="17" fill="#92d8d2"/><path d="m40 39 17 18" stroke="#dfb464" stroke-width="9"/>';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#243146" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${shape}</g></svg>`;
}
export function equipmentHtml(h:Hero, selectedId:string):string {
  const owned=[...new Set(h.owned)], id=owned.includes(selectedId)?selectedId:h.gear.hand??owned[0];
  const chosen=id?gearDef(id):undefined, equipped=chosen&&h.gear[chosen.slot]===id;
  const current=chosen&&h.gear[chosen.slot]?gearDef(h.gear[chosen.slot]!):undefined;
  const slots=GEAR_SLOTS.map(slot=>{
    const item=h.gear[slot];return `<button class="equipment-slot ${item===id?'is-selected':''}" data-select-gear="${esc(item??'')}" aria-label="${SLOT_NAME[slot]}: ${item?esc(gearDef(item).name):'empty'}" ${item?'':'disabled'}><span>${SLOT_NAME[slot]}</span>${item?itemIcon(item):'<span class="empty-slot">◇</span>'}<small>${item?esc(gearDef(item).name):'Empty'}</small></button>`;
  });
  const compare=chosen?[{label:'Max HP',diff:(chosen.hp??0)-(current?.hp??0)},...(Object.keys({...current?.checks,...chosen.checks}) as StatId[]).map(stat=>({label:`${stat} checks`,diff:(chosen.checks?.[stat]??0)-(current?.checks?.[stat]??0)}))].filter(x=>x.diff!==0):[];
  return `<div class="equipment-screen"><section class="equipment-doll" aria-label="Equipped gear"><div class="equipment-doll-title"><span>ADVENTURER</span><h3>${esc(h.name)}</h3><p>Level ${h.level} · ${h.hp} / ${h.maxHp} HP</p></div><div class="equipment-paperdoll"><div class="equipment-slots">${slots.slice(0,3).join('')}</div><div class="equipment-hero">${heroBattleSvg(appearanceOf(h))}<span class="equipment-pedestal"></span></div><div class="equipment-slots">${slots.slice(3).join('')}</div></div></section><section class="equipment-bag" aria-label="Gear inventory"><div class="equipment-label"><h3>Your pack</h3><span>◆ ${h.glimmer}</span></div><p>Select an item to inspect it.</p><div class="equipment-grid">${owned.map(g=>`<button data-select-gear="${esc(g)}" class="equipment-cell ${g===id?'is-selected':''} ${g==='sunbound-grimoire'?'is-treasure':''}" aria-pressed="${g===id}" aria-label="${esc(gearDef(g).name)}${h.gear[gearDef(g).slot]===g?', equipped':''}">${itemIcon(g)}<span>${esc(gearDef(g).name)}</span>${h.gear[gearDef(g).slot]===g?'<b class="equipped-mark" aria-hidden="true">◆</b>':''}</button>`).join('')}${Array.from({length:Math.max(0,12-owned.length)},()=>'<div class="equipment-cell empty-cell" aria-hidden="true"></div>').join('')}</div><small>◆ Equipped · Your replaced gear stays in your pack.</small></section><section class="equipment-inspector ${id==='sunbound-grimoire'?'is-treasure':''}" aria-label="Item details" aria-live="polite">${chosen&&id?`<div class="equipment-inspector-art">${itemIcon(id)}</div><span class="equipment-rarity">${id==='sunbound-grimoire'?'BOSS TREASURE':'ADVENTURER’S GEAR'} · ${SLOT_NAME[chosen.slot]}</span><h3>${esc(chosen.name)}</h3><p>${esc(chosen.desc)}</p>${equipped?'<div class="equipment-equipped">◆ Equipped</div>':`<div class="equipment-compare"><span>Replaces ${current?esc(current.name):'empty slot'}</span>${compare.length?compare.map(x=>`<b class="${x.diff>0?'gain':'loss'}">${x.diff>0?'+':''}${x.diff} ${x.label}</b>`).join(''):'<b>Same bonuses · a different look</b>'}</div><button class="equipment-equip" data-equip="${esc(id)}">Equip ${SLOT_NAME[chosen.slot].toLowerCase()}</button>`}${equipped&&!['body','hand'].includes(chosen.slot)?`<button data-unequip="${chosen.slot}">Take off</button>`:''}`:'<p>Find gear on your adventure.</p>'}</section></div>`;
}
export function itemsHtml(h:Hero):string {
  return `<div class="pack-heading"><h3>Supplies</h3><span>${h.hp} / ${h.maxHp} HP</span></div><div class="supply-grid">${Object.keys(ITEMS).filter(id=>(itemDef(id).minLevel??1)<=h.level||(h.items[id]??0)>0).map(id=>`<article class="supply-card ${h.items[id]?'':'supply-empty'}">${itemIcon(id)}<div><h4>${esc(itemDef(id).name)} <span>× ${h.items[id]??0}</span></h4><p>${esc(itemDef(id).desc)}</p>${itemDef(id).healing?`<button ${id==='bun'?'id="eatBun"':''} data-food="${id}" ${!h.items[id]||h.hp>=h.maxHp?'disabled':''}>Eat · restore ${itemDef(id).healing} HP</button>`:id==='lantern-oil'?`<button id="useLanternOil" ${!h.items[id]?'disabled':''}>Refill Lantern</button>`:''}</div></article>`).join('')}</div>`;
}
