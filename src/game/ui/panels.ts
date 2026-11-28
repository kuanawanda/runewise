/** Full-window panels: hero sheet, journal, shops, talent picks, and the brain view. */
import { GRADE4 } from '../../content/campaign';
import {
  FIELD_VERBS, GEAR, ITEMS, itemDef, POWERS, TALENTS, checkBonuses, equip, learnTalent, priceFor, statMod, talentChoices, unequip,
  type GearId, type GearSlot, type ItemId, type TalentId,
} from '../../hero/hero';
import { SKILLS, STATS, type SkillId, type StatId } from '../../learning/skills';
import { $, esc } from '../../ui/markup';
import { sfx } from '../audio';
import { BOUNTIES, QUESTS, bountyProgress, questState } from '../quests';
import { G, autosave, changed, giveItem, hero, learner, spendGlimmer, toast } from '../state';

const rank = (v: number): string => (v <= 1 ? 'Novice' : v <= 3 ? 'Apprentice' : v <= 5 ? 'Adept' : v <= 8 ? 'Expert' : v <= 12 ? 'Master' : 'Sage');
const sign = (n: number): string => (n >= 0 ? `+${n}` : String(n));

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
  return openPanel((el, close) => tabs(el, [['stats', 'Stats'], ['powers', 'Abilities'], ['gear', 'Gear'], ['items', 'Items'], ['talents', `Talents${hero().talentPicks ? ' ★' : ''}`]], hero().talentPicks ? 'talents' : start, tab => {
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
    if (tab === 'gear') {
      const slots: [GearSlot, string][] = [['charm', 'Charm'], ['boots', 'Boots'], ['cape', 'Cape']];
      return `<p class="dim">Gear helps with dice checks and comfort in battle. It never makes riddles easier, so friends at different levels can play together fairly.</p>
        ${slots.map(([s, n]) => { const g = h.gear[s]; return `<div class="srow"><span><b>${n}</b> ${g ? `${GEAR[g].name} <span class="dim">${GEAR[g].desc}</span>` : '<span class="dim">empty</span>'}</span>${g && s !== 'cape' ? `<button type="button" class="qbtn" data-unequip="${s}">Remove</button>` : ''}</div>`; }).join('')}
        <h4>Owned</h4>${h.owned.map(id => `<div class="srow"><span><b>${GEAR[id].name}</b> <span class="dim">${GEAR[id].desc}</span></span>${h.gear[GEAR[id].slot] === id ? '<span class="dim">Equipped</span>' : `<button type="button" class="qbtn" data-equip="${id}">Equip</button>`}</div>`).join('')}`;
    }
    if (tab === 'items') {
      return (Object.keys(ITEMS) as ItemId[]).map(i => `<div class="srow ${h.items[i] ? '' : 'off'}"><span><b>${itemDef(i).name}</b> <span class="dim">${itemDef(i).desc}</span></span><span class="num">× ${h.items[i] ?? 0}</span></div>`).join('') +
        `<p class="dim small">Honey Buns can be eaten here or in battle. Lenses and Feathers are offered inside riddles.</p>${h.items.bun && h.hp < h.maxHp ? '<button type="button" class="qbtn" id="eatBun">Eat a Honey Bun (+15 HP)</button>' : ''}`;
    }
    if (h.talentPicks && !choices.length) choices = talentChoices(h, G.rng.next);
    return `<p class="dim">Talents are perks you choose at each level up. They change how you play, not what you learn.</p>
      ${h.talentPicks ? `<h4>Choose a talent <span class="hl">(${h.talentPicks} to pick)</span></h4><div class="cards3">${choices.map(t => `<button type="button" class="tcard" data-talent="${t}"><b>${TALENTS[t].name}</b><span>${TALENTS[t].desc}</span></button>`).join('')}</div>` : ''}
      <h4>Your talents</h4>${h.talents.length ? h.talents.map(t => `<div class="srow"><span><b>${TALENTS[t].name}</b> <span class="dim">${TALENTS[t].desc}</span></span></div>`).join('') : '<p class="dim">None yet. Level up to choose one.</p>'}`;
  }, (tab, rerender) => {
    el.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach(b => (b.onclick = () => { equip(hero(), b.dataset.equip as GearId); sfx('open'); changed(); G.hooks.refreshWorld?.(); autosave('equip'); rerender(); }));
    el.querySelectorAll<HTMLButtonElement>('[data-unequip]').forEach(b => (b.onclick = () => { unequip(hero(), b.dataset.unequip as GearSlot); changed(); autosave('equip'); rerender(); }));
    el.querySelectorAll<HTMLButtonElement>('[data-talent]').forEach(b => (b.onclick = () => { learnTalent(hero(), b.dataset.talent as TalentId); choices = []; sfx('lvl'); toast(`Talent: ${TALENTS[b.dataset.talent as TalentId].name}`, 'teal'); changed(); autosave('talent'); rerender(); }));
    const eat = el.querySelector('#eatBun') as HTMLButtonElement | null;
    if (eat) eat.onclick = () => { const h = hero(); h.items.bun--; h.hp = Math.min(h.maxHp, h.hp + 15); sfx('heal'); changed(); rerender(); };
    void tab;
  }, close, `${esc(hero().name)} <span class="dim">· Lv ${hero().level}</span>`));
}

/* ---------------- journal ---------------- */
export function journal(): Promise<void> {
  return openPanel((el, close) => tabs(el, [['quests', 'Quests'], ['bounties', 'Bounties'], ['campaign', 'Grade 4 campaign']], 'quests', tab => {
    if (tab === 'quests') {
      const main = QUESTS.lumen!, ms = questState('lumen');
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

export function shop(title: string, greeting: string, stock: Stock[], haggled: boolean): Promise<void> {
  return openPanel((el, close) => {
    const render = (): void => {
      const h = hero();
      el.innerHTML = `<div class="phead"><h2>${esc(title)}</h2><span class="purse"><span class="gl">◆</span> ${h.glimmer} Glimmer</span><button type="button" class="pclose">Leave <kbd>Esc</kbd></button></div>
        <div class="pbody"><p class="dim">${esc(greeting)}${haggled ? ' <span class="tl">(25% off: you talked a good deal)</span>' : ''}</p>
        ${stock.map((s, i) => {
          const def = s.kind === 'item' ? itemDef(s.id) : GEAR[s.id];
          const base = s.kind === 'item' ? itemDef(s.id).price ?? 0 : GEAR[s.id].price;
          const price = priceFor(h, base, haggled);
          const owned = s.kind === 'gear' && h.owned.includes(s.id);
          const have = s.kind === 'item' ? ` <span class="dim">(have ${h.items[s.id] ?? 0})</span>` : '';
          return `<div class="srow"><span><b>${def.name}</b>${have} <span class="dim">${def.desc}</span></span><span class="buy"><span class="num gl">◆ ${price}</span>
            <button type="button" class="qbtn" data-i="${i}" ${owned || h.glimmer < price ? 'disabled' : ''}>${owned ? 'Owned' : 'Buy'}</button></span></div>`;
        }).join('')}</div>`;
      (el.querySelector('.pclose') as HTMLButtonElement).onclick = close;
      el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => (b.onclick = () => {
        const s = stock[Number(b.dataset.i)]!;
        const base = s.kind === 'item' ? itemDef(s.id).price ?? 0 : GEAR[s.id].price;
        if (!spendGlimmer(priceFor(hero(), base, haggled))) return;
        sfx('coin');
        if (s.kind === 'item') giveItem(s.id, 1, true);
        else { hero().owned.push(s.id); if (!hero().gear[GEAR[s.id].slot] || GEAR[s.id].slot === 'cape') equip(hero(), s.id); G.hooks.refreshWorld?.(); }
        toast(`Bought ${s.kind === 'item' ? itemDef(s.id).name : GEAR[s.id].name}`, 'leaf');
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
  $('#brain').innerHTML = `<h4>Game master’s brain</h4><p>What the game thinks you know, and why the next riddle looks the way it does. ● right first try, ◐ with help, ○ missed.</p>${rows}<div class="blogs">${lines}</div>`;
}
G.listeners.add(renderBrain);
