/** Level 3 · Grade 6 social studies: "The Time Wraith". Restore the river kingdoms' history, one shard at a time. */
import { ARTIFACTS, CHAIN, CHAIN_BY_TIER, CIVS, EVENTS, RIVERS, SOURCE_BINS, SOURCE_CARDS, SOURCES_BY_TIER, TIMELINE_BY_TIER } from '../../content/lore/river-valleys';
import { takeHintOffer } from '../../learning/learner';
import { makeRng } from '../../learning/rng';
import type { SkillId } from '../../learning/skills';
import { checkChain, checkMatch, checkSort, checkTimeline, fmtYear, type LoreCheck } from '../../learning/subjects/lore';
import { bgDesert, INK, wraith } from './art';
import { S, echo, esc, h, levelStatUp, makeStage, md, record, report, sleep, tierOf, type LevelDef, type Stage } from './kit';

export const LORE: LevelDef = {
  id: 'lore', title: 'The Time Wraith', grade: 'Grade 6', subject: 'Social studies: early civilizations', stat: 'Lore', cls: 'c-lore', foe: 'The Time Wraith',
  blurb: 'A wraith shattered the Chronicle of the River Kingdoms. Rebuild the timeline, sort the sources and redraw the map.',
  skills: ['chronology', 'sources', 'geography', 'causeEffect'],
  art: () => `${bgDesert()}<g transform="translate(200 8)">${wraith()}</g>`,
  plug: [
    ['Hero stat', 'Lore (history and social studies)'],
    ['Skills', 'Timelines with BCE · primary vs. secondary sources · geography · cause and effect'],
    ['Where items come from', 'A curated fact bank (dates, artifacts, rivers) that a teacher reviews. An AI can draft new cards, and each one is checked against a source before it ships.'],
    ['How answers are checked', 'Code: orderings, sortings and matchings against the key. It recognizes patterns like reading BCE backwards, or “ancient means primary”.'],
    ['How it adapts', 'Tier 1 uses fewer, far-apart events with names on the map. Tier 3 has close dates, tricky sources (an ancient writer who wasn’t there) and no map labels.'],
    ['Mechanic', 'Each shard is a different puzzle type, so one level covers four skills in about five minutes.'],
    ['Later, with AI', 'A “talk to the scribe” NPC who answers questions in character, limited to the reviewed fact bank, with sources shown.'],
  ],
  run,
};

const rng = makeRng((Date.now() ^ 0x51ed) >>> 0);
const shuffledNot = <T>(arr: T[], bad: string): T[] => { for (let i = 0; i < 20; i++) { const s = rng.shuffle([...arr]); if (JSON.stringify(s) !== bad) return s; } return [...arr].reverse(); };

interface RoundCtx { stage: Stage; work: HTMLElement }

async function round(ctx: RoundCtx, skill: SkillId, kind: string, title: string, body: string, hints: [string, string],
  wire: (box: HTMLElement, submit: () => void) => void, read: () => unknown, check: () => LoreCheck, mark: (ids: string[]) => void, item: unknown): Promise<void> {
  const { stage, work } = ctx;
  const tier = tierOf(skill);
  const t0 = performance.now();
  let wrong = 0, helped = false, hintLv = 0;
  const responses: unknown[] = [], mistakes: string[] = [];
  work.innerHTML = `<h3>${title} <span class="tierflag">Tier ${tier}</span></h3>${body}
    <div class="row"><button type="button" class="btn go" id="lock">Restore this shard</button><button type="button" class="btn" id="hint">Ask Echo</button></div>
    <div class="fb" aria-live="polite"></div><div class="hintbox"></div>`;
  const fb = work.querySelector('.fb') as HTMLElement, hintbox = work.querySelector('.hintbox') as HTMLElement;
  const hint = (free = false): void => { if (hintLv >= 2) return; helped = true; echo(hintbox, `${free ? '<b>Let’s do this one together.</b> ' : ''}${hints[hintLv]!}`); hintLv++; };
  (work.querySelector('#hint') as HTMLButtonElement).onclick = () => hint();
  if (takeHintOffer(S.learner, skill)) hint(true);
  await new Promise<void>(resolve => {
    const submit = async (): Promise<void> => {
      responses.push(read());
      const r = check();
      mark([]);
      if (r.ok) {
        fb.className = 'fb ok'; fb.innerHTML = md(r.msg);
        record({ skill, kind, item, responses, outcome: wrong ? 'bad' : helped ? 'hint' : 'ok', recovered: wrong > 0, wrong, hints: hintLv, mistakes, ms: performance.now() - t0, context: `level:lore:${kind}` });
        (work.querySelector('#lock') as HTMLButtonElement).disabled = true;
        await sleep(1200);
        resolve();
        return;
      }
      mistakes.push(r.mistake);
      fb.className = 'fb no'; fb.innerHTML = md(r.msg);
      mark(r.wrongIds ?? []);
      if (r.partial) { helped = true; return; }
      wrong++;
      stage.say('<b>The Time Wraith</b> hisses and the sands lash out!');
      await stage.hurtHero(4);
      if (hintLv === 0) hint();
    };
    (work.querySelector('#lock') as HTMLButtonElement).onclick = () => void submit();
    wire(work, () => void submit());
  });
}

function mapSvg(tier: number): string {
  const named = tier === 1;
  const river = (n: number, d: string, lx: number, ly: number, name: string): string =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#3aa0e0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="${lx}" cy="${ly}" r="12" fill="#f5c451" stroke="${INK}" stroke-width="2.5"/><text x="${lx}" y="${ly + 5}" text-anchor="middle" font-weight="900" font-size="14" fill="${INK}">${n}</text>` +
    (named ? `<text x="${lx + 16}" y="${ly + 5}" font-weight="800" font-size="13" fill="${INK}" paint-order="stroke" stroke="#f3e2b8" stroke-width="4">${name}</text>` : '');
  const sea = (x: number, y: number, t: string): string => `<text x="${x}" y="${y}" font-style="italic" font-size="12" font-weight="700" fill="#e8f7ff" text-anchor="middle">${t}</text>`;
  return `<svg viewBox="0 0 600 300" role="img" aria-label="Schematic map of four river valleys, numbered 1 to 4 from west to east">
    <rect width="600" height="300" fill="#3a86b8"/>
    <!-- Eurasia: north shore of the Mediterranean, Levant, Arabia, Persian Gulf (a notch), India, China coast -->
    <path d="M0 0 H600 V22 L574 46 L540 70 L552 96 L530 126 L546 160 L516 214 L476 250 L462 300 L454 300 L456 236 L430 216 L410 226 L374 292 L362 292 L346 250 L330 212 L302 198 L262 142 L246 134 L258 160 L292 190 L306 206 L290 224 L250 214 L216 160 L188 102 L196 92 L200 52 L130 44 L60 52 L0 48 Z" fill="#e8cf98" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- Africa -->
    <path d="M0 92 L70 88 L130 94 L182 98 L208 150 L236 206 L262 226 L244 250 L232 300 H0 Z" fill="#e8cf98" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g fill="#f4f1ff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M372 138 l14 -24 l14 24 Z"/><path d="M392 140 l16 -30 l16 30 Z"/><path d="M416 142 l14 -24 l14 24 Z"/><path d="M438 140 l12 -20 l12 20 Z"/></g>
    ${sea(96, 74, 'Mediterranean Sea')}${sea(330, 266, 'Arabian Sea')}<text x="594" y="200" font-style="italic" font-size="11" font-weight="700" fill="#e8f7ff" text-anchor="end">Yellow Sea</text>
    <text x="272" y="176" font-style="italic" font-size="10" font-weight="700" fill="#e8f7ff" transform="rotate(42 272 176)">Persian Gulf</text>
    <text x="410" y="160" font-size="11" font-weight="800" fill="${INK}" text-anchor="middle">Himalaya</text>
    ${river(1, 'M172 262 Q164 220 160 182 Q168 140 160 96', 136, 176, 'Nile')}
    ${river(2, 'M222 62 Q228 100 247 134 M258 58 Q252 100 249 134', 240, 36, 'Tigris & Euphrates')}
    ${river(3, 'M366 92 Q352 140 342 176 Q334 196 331 210', 374, 186, 'Indus')}
    ${river(4, 'M444 94 Q458 58 486 60 Q500 92 524 94 Q538 92 546 96', 488, 118, 'Huang He')}
    <text x="594" y="292" font-size="10" fill="#e8f7ff" text-anchor="end">Schematic, not to scale</text>
  </svg>`;
}
const RIVER_BY_NUM = ['nile', 'tigris', 'indus', 'huang'];

async function run(root: HTMLElement): Promise<void> {
  let hp = 4;
  const stage = makeStage(bgDesert(), wraith(), 'The Time Wraith', hp);
  root.append(stage.el);
  const work = h(`<section class="win work"></section>`);
  root.append(work);
  const ctx = { stage, work };
  const hit = async (msg: string): Promise<void> => { hp--; stage.setFoe(hp, 4); stage.say(msg); await stage.hitFoe(); };
  stage.say('<b>The Time Wraith:</b> “The Chronicle is SHATTERED. Without it, who will remember the river kingdoms?”');

  /* --- shard 1: timeline --- */
  {
    const tier = tierOf('chronology');
    const evs = EVENTS.filter(e => TIMELINE_BY_TIER[tier].includes(e.id));
    const correct = [...evs].sort((a, b) => a.year - b.year).map(e => e.id);
    let order = shuffledNot(evs.map(e => e.id), JSON.stringify(correct));
    let picked: string | null = null;
    const body = `<p class="prompt">Put the events in order from <b>longest ago</b> to <b>most recent</b>. Tap two cards to swap them.</p>
      <div class="tl"><div class="tl-axis"><span>◀ longest ago</span><span>most recent ▶</span></div><div class="tl-cards"></div></div>`;
    let bad: string[] = [];
    const draw = (box: HTMLElement): void => {
      const by = new Map(evs.map(e => [e.id, e]));
      box.querySelector('.tl-cards')!.innerHTML = order.map(id => { const e = by.get(id)!; return `<button type="button" class="ev${picked === id ? ' sel' : ''}${bad.includes(id) ? ' badpos' : ''}" data-id="${id}"><span>${esc(e.label)}</span><span class="yr">${fmtYear(e.year, e.approx)}</span></button>`; }).join('');
      box.querySelectorAll<HTMLButtonElement>('.ev').forEach(b => (b.onclick = () => {
        const id = b.dataset.id!;
        if (!picked) picked = id;
        else if (picked === id) picked = null;
        else { const i = order.indexOf(picked), j = order.indexOf(id); [order[i], order[j]] = [order[j]!, order[i]!]; order = [...order]; picked = null; bad = []; }
        draw(box);
      }));
    };
    const oldest = [...evs].sort((a, b) => a.year - b.year)[0]!;
    await round(ctx, 'chronology', 'timeline', 'Shard 1 · The Broken Timeline', body,
      ['With BCE, years count <i>down</i> toward year 1. So the <b>biggest</b> BCE number is the <b>oldest</b>.', `The oldest event here is <b>${esc(oldest.label)}</b> (${fmtYear(oldest.year)}). Start there.`],
      box => draw(box), () => [...order], () => checkTimeline(evs, order), ids => { bad = ids; draw(work); }, { events: evs.map(e => e.id) });
    await hit('Shard 1 restored: the timeline glows gold again!');
  }

  /* --- shard 2: sources --- */
  {
    const tier = tierOf('sources');
    const cards = rng.shuffle(SOURCE_CARDS.filter(c => SOURCES_BY_TIER[tier].includes(c.id)));
    const placed: Record<string, string> = {};
    let bad: string[] = [];
    const body = `<p class="prompt">The Wraith mixed up the archive. Is each one a <b>primary</b> source (${esc(SOURCE_BINS[0]!.blurb)}) or a <b>secondary</b> source (${esc(SOURCE_BINS[1]!.blurb)})?</p><div class="sortlist"></div>`;
    const draw = (box: HTMLElement): void => {
      box.querySelector('.sortlist')!.innerHTML = cards.map(c => `<div class="srcrow${bad.includes(c.id) ? ' badpos' : ''}"><span>${esc(c.label)}</span><span class="seg" role="group" aria-label="Source type">${SOURCE_BINS.map(b => `<button type="button" data-c="${c.id}" data-b="${b.id}" aria-pressed="${placed[c.id] === b.id}">${b.id === 'primary' ? 'Primary' : 'Secondary'}</button>`).join('')}</span></div>`).join('');
      box.querySelectorAll<HTMLButtonElement>('.seg button').forEach(b => (b.onclick = () => { placed[b.dataset.c!] = b.dataset.b!; bad = bad.filter(x => x !== b.dataset.c); draw(box); }));
      (box.querySelector('#lock') as HTMLButtonElement | null)?.toggleAttribute('disabled', cards.some(c => !placed[c.id]));
    };
    const tricky = cards.find(c => c.mistake) ?? cards[0]!;
    await round(ctx, 'sources', 'sources', 'Shard 2 · The Scrambled Archive', body,
      ['Ask two questions about each one: <b>Was the maker there?</b> <b>Was it made at the time?</b> Two yeses make it primary.', `Look closely at: “${esc(tricky.label)}”. When was it made, compared with what it describes?`],
      box => draw(box), () => ({ ...placed }), () => checkSort(cards, placed), ids => { bad = ids; draw(work); }, { cards: cards.map(c => c.id) });
    await hit('Shard 2 restored: the archive is in order!');
  }

  /* --- shard 3: map --- */
  {
    const tier = tierOf('geography');
    const withArtifacts = tier >= 2;
    const rivers: Record<string, string> = {}, arts: Record<string, string> = {};
    let bad: string[] = [];
    const civs = rng.shuffle([...CIVS]);
    const clues = tier === 2 ? `<ul class="clues">${RIVERS.map(r => `<li><b>${esc(r.label)}</b> ${esc(r.clue)}</li>`).join('')}</ul>` : '';
    const body = `<p class="prompt">Put each civilization back on its river${withArtifacts ? ', and return its artifact' : ''}.</p>
      <div class="mapgrid"><div>${mapSvg(tier)}${clues}</div><div class="civs" style="display:grid;gap:8px"></div></div>`;
    const draw = (box: HTMLElement): void => {
      box.querySelector('.civs')!.innerHTML = civs.map(c => `<div class="civ${bad.includes(c.id) ? ' badpos' : ''}"><b>${esc(c.label)}</b>
        <label class="small dim">River <select data-c="${c.id}" data-k="river" id="r-${c.id}"><option value="">choose…</option>${RIVER_BY_NUM.map((r, i) => `<option value="${r}" ${rivers[c.id] === r ? 'selected' : ''}>River ${i + 1}</option>`).join('')}</select></label>
        ${withArtifacts ? `<label class="small dim">Artifact <select data-c="${c.id}" data-k="art" id="a-${c.id}"><option value="">choose…</option>${ARTIFACTS.map(a => `<option value="${a.id}" ${arts[c.id] === a.id ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}</select></label>` : ''}</div>`).join('');
      box.querySelectorAll<HTMLSelectElement>('.civs select').forEach(s => (s.onchange = () => { (s.dataset.k === 'river' ? rivers : arts)[s.dataset.c!] = s.value; bad = bad.filter(x => x !== s.dataset.c); }));
    };
    const fill = (): void => { for (const c of CIVS) if (!withArtifacts) arts[c.id] = c.artifact; };
    fill();
    await round(ctx, 'geography', 'map', 'Shard 3 · The Torn Map', body,
      [tier === 3 ? 'West to east: Africa, then Mesopotamia, then South Asia, then China. Rivers are numbered west to east too.' : 'Find the seas first, then follow each river inland. Ancient Egypt is in Africa; Shang China is farthest east.', 'Ancient Egypt grew up along <b>River 1</b>, the Nile, flowing north into the Mediterranean.'],
      box => draw(box), () => ({ rivers: { ...rivers }, artifacts: { ...arts } }), () => checkMatch(CIVS, rivers, arts), ids => { bad = ids; draw(work); }, { civs: CIVS.map(c => c.id), withArtifacts });
    await hit('Shard 3 restored: the rivers flow back onto the map!');
  }

  /* --- shard 4: cause and effect --- */
  {
    const tier = tierOf('causeEffect');
    const ids = CHAIN_BY_TIER[tier];
    const links = CHAIN.filter(c => ids.includes(c.id));
    let order = shuffledNot(ids, JSON.stringify(ids));
    let bad: string[] = [];
    const body = `<p class="prompt">Why did the first cities grow up beside rivers? Forge the chain so that <b>each link causes the next</b>.</p><div class="chain"></div>`;
    const draw = (box: HTMLElement): void => {
      const by = new Map(links.map(l => [l.id, l]));
      box.querySelector('.chain')!.innerHTML = order.map((id, i) => `${i ? '<div class="arrow" aria-hidden="true">▼ causes ▼</div>' : ''}<div class="link${bad.includes(id) ? ' badpos' : ''}"><span class="n">${i + 1}</span><span>${esc(by.get(id)!.label)}</span>
        <span class="ud"><button type="button" data-i="${i}" data-d="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>▲</button><button type="button" data-i="${i}" data-d="1" aria-label="Move down" ${i === order.length - 1 ? 'disabled' : ''}>▼</button></span></div>`).join('');
      box.querySelectorAll<HTMLButtonElement>('.ud button').forEach(b => (b.onclick = () => {
        const i = Number(b.dataset.i), j = i + Number(b.dataset.d);
        [order[i], order[j]] = [order[j]!, order[i]!]; order = [...order]; bad = []; draw(box);
      }));
    };
    await round(ctx, 'causeEffect', 'chain', 'Shard 4 · The Chain of Causes', body,
      ['Start with something nature does on its own, before people get involved.', 'The first link is <b>Rivers flood every year</b>. What do floods leave behind?'],
      box => draw(box), () => [...order], () => checkChain(ids, order), w => { bad = w; draw(work); }, { chain: ids });
    await hit('Shard 4 restored: the Chronicle is whole!');
  }

  stage.say('The Time Wraith unravels into harmless sand. The Chronicle remembers.');
  await stage.defeatFoe();
  levelStatUp('Lore', 'restored the Chronicle');
  work.hidden = true;
  report(root, () => (location.hash = ''), () => window.dispatchEvent(new CustomEvent('replay')));
}
