import { eatFood, buyRest, restCost } from '../../hero/balance';
import { equipmentHtml, itemsHtml } from './equipment';
/** Full-window panels: hero sheet, journal, shops, talent picks, and the brain view. */
import { GRADE4 } from '../../content/campaign';
import {
  FIELD_VERBS, GEAR_SLOTS, STORY_TALENTS, gearDef, ITEMS, itemDef, POWERS, TALENTS, checkBonuses, equip, learnTalent, priceFor, statMod, talentChoices, unequip,
  type GearId, type GearSlot, type ItemId, type TalentId,
} from '../../hero/hero';
import { SKILLS, STATS, type SkillId, type StatId } from '../../learning/skills';
import { $, esc } from '../../ui/markup';
import { sfx } from '../audio';
import { BOUNTIES, QUESTS, bountyProgress, mainQuestId, questState } from '../quests';
import { G, autosave, bump, changed, giveItem, hero, learner, spendGlimmer, toast, world, counter, flag, setFlag } from '../state';
import { EYE_COLORS, HAIR_COLORS, HAIR_STYLES, SKIN_TONES, type HairStyle } from '../../hero/appearance';
import { ensureHeroArt, heroWalkKey } from '../heroArt';
import { getArt } from '../portraits';
import { chapterById, doneChapterIds } from '../chapters';
import { heroCode } from '../heroSheetIO';

const rank = (v: number): string => (v <= 1 ? 'Novice' : v <= 3 ? 'Apprentice' : v <= 5 ? 'Adept' : v <= 8 ? 'Expert' : v <= 12 ? 'Master' : 'Sage');
const sign = (n: number): string => (n >= 0 ? `+${n}` : String(n));

/** Draws the hero (front, side, back) into a preview box from the current textures. */
function drawPreview(box: HTMLElement, one = false): void {
  const art = getArt();
  box.innerHTML = '';
  for (const d of one ? ['down'] as const : ['down', 'right', 'up'] as const) {
    const src = art.canvases[heroWalkKey(d, 0)];
    if (!src) continue;
    const c = document.createElement('canvas'); c.width = 64 * 2; c.height = 96 * 2;
    const g = c.getContext('2d')!; g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, 128, 192);
    box.appendChild(c);
  }
}

/** Opens #panel with content; resolves when the player closes it. */
export function openPanel(render: (el: HTMLElement, close: () => void) => void, opts: { closable?: boolean } = {}): Promise<void> {
  const el = $('#panel');
  const prev = G.mode;
  G.mode = 'menu';
  el.hidden = false;
  return new Promise(resolve => {
    const close = (): void => {
      el.hidden = true; el.innerHTML = '';
      window.removeEventListener('keydown', onKey);
      G.mode = prev === 'menu' ? 'explore' : prev;
      changed();
      resolve();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement) return;
      if (opts.closable !== false && (e.code === 'Escape' || e.code === 'KeyX')) { e.preventDefault(); close(); }
    };
    render(el, close);
    setTimeout(() => window.addEventListener('keydown', onKey), 0);
  });
}

export function tabs(el: HTMLElement, names: [string, string][], active: string, draw: (tab: string) => string, wire: (tab: string, rerender: () => void) => void, close: () => void, title: string): void {
  let cur = active;
  const render = (): void => {
    el.innerHTML = `<div class="phead"><h2>${title}</h2><div class="ptabs" role="tablist">${names.map(([k, n]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === cur}">${n}</button>`).join('')}</div>
      <button type="button" class="pclose" aria-label="Close">Close <kbd>Esc</kbd></button></div><div class="pbody">${draw(cur)}</div>`;
    el.querySelectorAll<HTMLButtonElement>('[data-t]').forEach(b => (b.onclick = () => { cur = b.dataset.t!; render(); }));
    (el.querySelector('.pclose') as HTMLButtonElement).onclick = close;
    wire(cur, render);
  };
  render();
}

/* ---------------- hero sheet ---------------- */
export function heroSheet(start = 'stats'): Promise<void> {
  let choices: TalentId[] = [];
  let selectedGear = hero().gear.hand ?? '';
  const storyRoad = world().map.startsWith('story-');
  return openPanel((el, close) => tabs(el, [['stats', 'Stats'], ['powers', 'Abilities'], ['gear', 'Gear'], ['look', 'Look'], ['items', 'Items'], ['talents', `Talents${hero().talentPicks ? ' ★' : ''}`], ['sheet', 'Character sheet']], start==='stats' && hero().talentPicks ? 'talents' : start, tab => {
    const h = hero();
    if (tab === 'stats') {
      return `<p class="dim">Stats grow only by learning: pass a chapter trial, or keep going after misses (Grit). Each stat also powers a dice check out in the world.</p>
        <div class="statgrid">${(Object.keys(STATS) as StatId[]).map(s => {
          const total = checkBonuses(h, s).reduce((t, b) => t + b.value, 0);
          return `<div class="statcard"><div class="r"><b>${s}</b><span class="big num">${h.stats[s]}</span></div>
            <div class="dim small">${STATS[s]} · ${rank(h.stats[s])}</div>
            <div class="small"><span class="hl">${FIELD_VERBS[s].verb}</span> ${FIELD_VERBS[s].desc}</div>
            <div class="small">Check bonus <b class="num">${sign(total)}</b> <span class="dim">(stat ${sign(statMod(h.stats[s]))}${total !== statMod(h.stats[s]) ? ', gear and talents' : ''})</span></div></div>`;
        }).join('')}</div>
        <div class="r small"><span>Level <b>${h.level}</b> · XP ${h.xp}</span><span>Glimmer <b class="gl">◆ ${h.glimmer}</b> · Inspiration <b class="tl">${'✦'.repeat(h.inspiration) || 'none'}</b></span></div>`;
    }
    if (tab === 'powers') {
      return `<p class="dim">Battle abilities come from lessons and trials. Field abilities are dice checks using your stats.</p>
        <h4>Battle</h4>${(Object.keys(POWERS) as (keyof typeof POWERS)[]).map(p => `<div class="srow ${h.powers.includes(p) ? '' : 'off'}"><span><b>${p}</b> <span class="dim">${POWERS[p]}</span></span><span>${h.powers.includes(p) ? 'Learned' : 'Locked'}</span></div>`).join('')}
        <h4>Field</h4>${(Object.keys(STATS) as StatId[]).map(s => `<div class="srow"><span><b>${FIELD_VERBS[s].verb}</b> <span class="dim">(${s}) ${FIELD_VERBS[s].desc}</span></span><span class="num">${sign(checkBonuses(h, s).reduce((t, b) => t + b.value, 0))}</span></div>`).join('')}
        <h4>Inspiration ✦</h4><p class="small">Spend one for <b>advantage</b> on a dice check: roll two d20s and keep the higher. Earned from Perfect Strikes, bounties and secrets. You can hold three.</p>`;
    }
    if (tab === 'gear') return equipmentHtml(h,selectedGear);
    if (tab === 'look') {
      const L = h.look;
      const sw = (kind: string, list: readonly (readonly string[] | string)[], cur: string): string => list.map((c, i) => { const col = typeof c === 'string' ? c : c[0]!; return `<button type="button" class="swatch ${col === cur ? 'on' : ''}" data-look="${kind}:${i}" style="background:${col}" aria-label="${kind} ${i + 1}"></button>`; }).join('');
      return `<div class="gearwrap"><div class="preview" data-preview></div><div class="gearlist">
        <p class="dim small">Change your look any time. It’s just for fun.</p>
        <h4>Hair</h4><div class="chips">${HAIR_STYLES.map(st => `<button type="button" class="qbtn ${L.hairStyle === st ? 'on' : ''}" data-look="style:${st}">${st}</button>`).join('')}</div>
        <div class="swatches">${sw('hair', HAIR_COLORS, L.hair[0])}</div>
        <h4>Skin</h4><div class="swatches">${sw('skin', SKIN_TONES, L.skin[0])}</div>
        <h4>Eyes</h4><div class="swatches">${sw('eye', EYE_COLORS, L.eye)}</div></div></div>`;
    }
    if (tab === 'sheet') {
      const done = doneChapterIds();
      const skills = Object.entries(learner().skills).filter(([, v]) => v.attempts > 0);
      return `<div class="csheet win"><div class="cshead"><div class="preview small" data-preview="1"></div><div><div class="csname">${esc(h.name)}</div><div class="dim">Level ${h.level} · ${h.xp} XP · ◆ ${h.glimmer}</div>
          <div class="small">${done.length ? `Finished: ${done.map(id => esc(chapterById(id)?.region ?? id)).join(', ')}` : 'No chapters finished yet'}</div></div></div>
        <div class="csgrid">${(Object.keys(STATS) as StatId[]).map(st => `<div><b>${st}</b><span class="big num">${h.stats[st]}</span><span class="dim small">${rank(h.stats[st])}</span></div>`).join('')}</div>
        <div class="small"><b>Abilities</b> ${h.powers.map(esc).join(', ')}</div>
        <div class="small"><b>Talents</b> ${h.talents.map(t => TALENTS[t]?.name ?? t).join(', ') || 'none yet'}</div>
        <div class="small"><b>Wearing</b> ${GEAR_SLOTS.map(sl => h.gear[sl]).filter((g): g is string => !!g).map(g => esc(gearDef(g).name)).join(', ')}</div>
        <div class="small"><b>Skills</b> ${skills.map(([k, v]) => `${esc(SKILLS[k as SkillId]?.label ?? k)} (tier ${v.tier})`).join(' · ') || 'none practiced yet'}</div></div>
        <h4>Your hero code</h4>
        <p class="dim small">This code is your character sheet. Paste it into “Bring a hero” on the title screen, on any device or in a newer version of Runewise, to keep playing with this hero: stats, level, gear, look and what you’ve learned. (Map position and chests stay in your save.)</p>
        <textarea id="csCode" rows="4" readonly>${esc(heroCode())}</textarea>
        <div class="qrow"><button type="button" class="qbtn go" id="csCopy">Copy code</button><span class="dim small" id="csNote"></span></div>`;
    }
    if (tab === 'items') return itemsHtml(h);
    if (h.talentPicks && !choices.length) choices = storyRoad ? [...STORY_TALENTS.filter(t=>!h.talents.includes(t)),...talentChoices(h,G.rng.next)].slice(0,3) : talentChoices(h, G.rng.next);
    if(storyRoad && !h.talentPicks)choices=STORY_TALENTS.filter(t=>!h.talents.includes(t));
    return `<p class="dim">${storyRoad?'Story Road talents · ':''}Talents are perks you choose at each level up. They change how you play, not what you learn.</p>
      ${h.talentPicks || storyRoad && choices.length ? `<h4>${h.talentPicks?'Choose a talent':'Level up to learn'} <span class="hl">(${h.talentPicks} to pick)</span></h4><div class="cards3 ${storyRoad?'story-talents':''}">${choices.map(t => `<button type="button" class="tcard" data-talent="${t}" ${h.talentPicks?'':'disabled'}>${STORY_TALENTS.includes(t)?`<span class="talent-icon" aria-hidden="true">${{lanternKeeper:'✧',marginGuard:'◇',threadkeeper:'⌁'}[t as 'lanternKeeper'|'marginGuard'|'threadkeeper']}</span>`:''}<b>${TALENTS[t].name}</b><span>${TALENTS[t].desc}</span></button>`).join('')}</div>` : ''}
      <h4>Your talents</h4>${h.talents.length ? h.talents.map(t => `<div class="srow"><span><b>${TALENTS[t].name}</b> <span class="dim">${TALENTS[t].desc}</span></span></div>`).join('') : '<p class="dim">None yet. Level up to choose one.</p>'}`;
  }, (tab, rerender) => {
    el.querySelectorAll<HTMLButtonElement>('[data-select-gear]').forEach(b=>b.onclick=()=>{selectedGear=b.dataset.selectGear!;rerender();});
    const redraw = (): void => { changed(); void ensureHeroArt().then(() => { G.hooks.refreshWorld?.(); rerender(); }); };
    el.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach(b => (b.onclick = () => { equip(hero(), b.dataset.equip as GearId); sfx('open'); autosave('equip'); redraw(); }));
    el.querySelectorAll<HTMLButtonElement>('[data-unequip]').forEach(b => (b.onclick = () => { unequip(hero(), b.dataset.unequip as GearSlot); autosave('equip'); redraw(); }));
    el.querySelectorAll<HTMLButtonElement>('[data-look]').forEach(b => (b.onclick = () => {
      const [k, v] = b.dataset.look!.split(':') as [string, string];
      const L = hero().look, i = Number(v);
      if (k === 'style') L.hairStyle = v as HairStyle;
      else if (k === 'hair') L.hair = HAIR_COLORS[i]!;
      else if (k === 'skin') L.skin = SKIN_TONES[i]!;
      else if (k === 'eye') L.eye = EYE_COLORS[i]!;
      sfx('blip'); autosave('look'); redraw();
    }));
    el.querySelectorAll<HTMLElement>('[data-preview]').forEach(p => drawPreview(p, p.dataset.preview === '1'));
    const copy = el.querySelector('#csCopy') as HTMLButtonElement | null;
    if (copy) copy.onclick = () => { const t = $('#csCode') as HTMLTextAreaElement; t.select(); const note = $('#csNote'); navigator.clipboard?.writeText(t.value).then(() => { note.textContent = 'Copied! Keep it somewhere safe.'; }, () => { note.textContent = 'Select the code and copy it.'; }); };
    el.querySelectorAll<HTMLButtonElement>('[data-talent]').forEach(b => (b.onclick = () => { learnTalent(hero(), b.dataset.talent as TalentId); choices = []; sfx('lvl'); toast(`Talent: ${TALENTS[b.dataset.talent as TalentId].name}`, 'teal'); changed(); autosave('talent'); rerender(); }));
    el.querySelectorAll<HTMLButtonElement>('[data-food]').forEach(b=>b.onclick=()=>{if(!eatFood(hero(),b.dataset.food!))return;sfx('heal');changed();autosave('use-food');rerender();});
    const oil=el.querySelector<HTMLButtonElement>('#useLanternOil');
    if(oil)oil.onclick=()=>{if(!hero().items['lantern-oil'])return;hero().items['lantern-oil']!--;world().counters['story:lantern:charges']=(flag('story:lantern:received')?counter('story:lantern:charges'):3)+3;setFlag('story:lantern:received');changed();autosave('lantern-oil');toast('Word Lantern · +3 charges','teal');rerender();};
    void tab;
  }, close, `${esc(hero().name)} <span class="dim">· Lv ${hero().level}</span>`));
}

/* ---------------- journal ---------------- */
export function journal(): Promise<void> {
  return openPanel((el, close) => tabs(el, [['quests', 'Quests'], ['bounties', 'Bounties'], ['campaign', 'Grade 4 campaign']], 'quests', tab => {
    if (tab === 'quests') {
      const mq = mainQuestId(), main = QUESTS[mq] ?? QUESTS.lumen!, ms = questState(main.id);
      const sides = Object.values(QUESTS).filter(q => q.kind === 'side' && questState(q.id));
      return `<h4>Main quest · ${main.title}</h4><ol class="steps">${main.steps.map((s, i) => {
        const st = !ms ? 'todo' : ms.status === 'done' || i < ms.step ? 'done' : i === ms.step ? 'now' : 'todo';
        return `<li class="${st}">${esc(s)}</li>`;
      }).join('')}</ol>
        <h4>Side quests</h4>${sides.length ? sides.map(q => { const s = questState(q.id)!; return `<div class="srow ${s.status === 'done' ? 'off' : ''}"><span><b>${q.title}</b> <span class="dim">from ${q.giver}. ${esc(s.status === 'done' ? 'Done!' : q.steps[s.step] ?? '')}</span></span><span>${s.status === 'done' ? '✓' : ''}</span></div>`; }).join('') : '<p class="dim">None yet. Talk to people and explore.</p>'}`;
    }
    if (tab === 'bounties') {
      return `<p class="dim">Bounties are short practice goals posted on the board in the village square. Accept them there; claim rewards there too.</p>` +
        BOUNTIES.map(id => { const q = QUESTS[id]!, s = questState(id), p = bountyProgress(id); return `<div class="srow ${s?.status === 'done' ? 'off' : ''}"><span><b>${q.title}</b> <span class="dim">${q.steps[0]}</span></span><span class="num">${!s ? 'not taken' : s.status === 'done' ? 'claimed' : `${p.have}/${p.need}`}</span></div>`; }).join('');
    }
    return `<p>${esc(GRADE4.premise)}</p><p class="dim small">One campaign per grade. Your hero (stats, level, gear) carries into the next grade’s campaign.</p>
      <div class="chapters">${GRADE4.chapters.map(c => `<div class="chap ${c.status}"><div class="r"><b>Ch. ${c.n} · ${esc(c.region)}</b><span class="tag">${c.status === 'playable' ? 'Playable' : 'Planned'}</span></div>
        <div class="small">${esc(c.title)}: ${esc(c.focus)}</div><div class="dim small">${c.stats.join(', ')} · ${esc(c.standards)} · ~${c.weeks} weeks</div></div>`).join('')}</div>`;
  }, () => {}, close, 'Journal'));
}

/* ---------------- shops ---------------- */
export type Stock = { kind: 'item'; id: ItemId } | { kind: 'gear'; id: GearId };

function restOffer():string {
  const h=hero(),cost=restCost(h);
  return `<div class="srow rest-offer"><span><b>Warm meal & rest</b><span class="dim"> ${h.hp} / ${h.maxHp} HP · ${cost?'restore '+(h.maxHp-h.hp)+' HP':'already fully rested'}</span></span><button class="qbtn" data-paid-rest ${!cost||h.glimmer<cost?'disabled':''}>${cost?`Recover · ◆ ${cost}`:'Full HP'}</button></div>`;
}
function recoverAtRest():void {
  const spent=buyRest(hero());if(!spent)return;
  bump('glimmerSpent',spent);sfx('heal');changed();autosave('paid-rest');toast('Warm meal · HP restored','teal');
}
/** Benches and supply merchants share the same explicit, priced recovery action. */
export function paidRest(title:string):Promise<void> {
  return openPanel((el,close)=>{
    const render=():void=>{
      el.innerHTML=`<div class="phead"><h2>${esc(title)}</h2><span>◆ ${hero().glimmer} Glimmer</span><button class="pclose">Leave <kbd>Esc</kbd></button></div><div class="pbody"><p>Rest and eat a warm meal here, or use food from your pack. More healing costs more Glimmer.</p>${restOffer()}</div>`;
      el.querySelector<HTMLButtonElement>('.pclose')!.onclick=close;
      el.querySelector<HTMLButtonElement>('[data-paid-rest]')!.onclick=()=>{recoverAtRest();render();};
    };render();
  });
}

export function shop(title: string, greeting: string, stock: Stock[], haggled: boolean): Promise<void> {
  const supplies=stock.some(s=>s.kind==='item'&&s.id==='bun');
  if(supplies&&hero().level>=6&&!stock.some(s=>s.id==='honey-cake'))stock=[...stock,{kind:'item',id:'honey-cake'}];
  return openPanel((el, close) => {
    const render = (): void => {
      const h = hero();
      el.innerHTML = `<div class="phead"><h2>${esc(title)}</h2><span class="purse"><span class="gl">◆</span> ${h.glimmer} Glimmer</span><button type="button" class="pclose">Leave <kbd>Esc</kbd></button></div>
        <div class="pbody"><p class="dim">${esc(greeting)}${haggled ? ' <span class="tl">(25% off: you talked a good deal)</span>' : ''}</p>
        ${supplies?restOffer():''}${stock.map((s, i) => {
          const def = s.kind === 'item' ? itemDef(s.id) : gearDef(s.id);
          const base = s.kind === 'item' ? itemDef(s.id).price ?? 0 : gearDef(s.id).price;
          const price = priceFor(h, base, haggled);
          const owned = s.kind === 'gear' && h.owned.includes(s.id);
          const have = s.kind === 'item' ? ` <span class="dim">(have ${h.items[s.id] ?? 0})</span>` : '';
          return `<div class="srow"><span><b>${def.name}</b>${have} <span class="dim">${def.desc}</span></span><span class="buy"><span class="num gl">◆ ${price}</span>
            <button type="button" class="qbtn" data-i="${i}" ${owned || h.glimmer < price ? 'disabled' : ''}>${owned ? 'Owned' : 'Buy'}</button></span></div>`;
        }).join('')}</div>`;
      (el.querySelector('.pclose') as HTMLButtonElement).onclick = close;
      const rest=el.querySelector<HTMLButtonElement>('[data-paid-rest]');if(rest)rest.onclick=()=>{recoverAtRest();render();};
      el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => (b.onclick = () => {
        const s = stock[Number(b.dataset.i)]!;
        const base = s.kind === 'item' ? itemDef(s.id).price ?? 0 : gearDef(s.id).price;
        if (!spendGlimmer(priceFor(hero(), base, haggled))) return;
        sfx('coin');
        if (s.kind === 'item') giveItem(s.id, 1, true);
        else { hero().owned.push(s.id); const slot = gearDef(s.id).slot; if (!hero().gear[slot] || ['head', 'body', 'hand', 'cape'].includes(slot)) equip(hero(), s.id); G.hooks.refreshWorld?.(); }
        toast(`Bought ${s.kind === 'item' ? itemDef(s.id).name : gearDef(s.id).name}`, 'leaf');
        changed(); autosave('shop'); render();
      }));
    };
    render();
  });
}

/* ---------------- level-up talent pick ---------------- */
export async function offerTalents(): Promise<void> {
  if (hero().talentPicks > 0) await heroSheet('talents');
}

/* ---------------- brain view (non-blocking side panel) ---------------- */
let brainOpen = false;
export function toggleBrain(): void {
  brainOpen = !brainOpen;
  $('#brain').hidden = !brainOpen;
  renderBrain();
}
export function renderBrain(): void {
  if (!brainOpen) return;
  const L = learner();
  const used = (Object.keys(SKILLS) as SkillId[]).filter(k => ['simplify', 'addLike', 'addUnlike'].includes(k) || L.skills[k].attempts > 0);
  const rows = used.map(k => {
    const s = L.skills[k];
    const hist = s.history.map(o => (o === 'ok' ? '<span class="ok">●</span>' : o === 'hint' ? '<span class="hl">◐</span>' : '<span class="no">○</span>')).join('') || '<span class="dim">none yet</span>';
    return `<div class="bsk"><div class="r"><b>${SKILLS[k].label}</b><span class="num">${Math.round(s.mastery * 100)}%</span></div><div class="meter"><span style="width:${s.mastery * 100}%"></span></div>
      <div class="r dim"><span>Tier ${s.tier}: ${SKILLS[k].tiers[s.tier - 1]}</span><span class="hist">${hist}</span></div></div>`;
  }).join('');
  const lines = G.brainLines.slice(-6).reverse().map(l => `<div class="${l.cls}">${esc(l.text)}</div>`).join('') || '<div>Answer a riddle to watch the game adapt.</div>';
  $('#brain').innerHTML = `<h4>Game master’s brain</h4><p>Practice estimate for choosing riddles, not a mastery score. Only independent answers raise it; support never lowers it. Older saves retain their previous estimate. ● independently solved, ◐ solved with support or retry, ○ not solved yet.</p>${rows}<div class="blogs">${lines}</div>`;
}
G.listeners.add(renderBrain);
