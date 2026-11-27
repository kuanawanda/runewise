/** Level 2 · Grade 9 algebra: "The Alchemist's Scales". Break the golem's seals by solving equations, one balanced move at a time. */
import { takeHintOffer } from '../../learning/learner';
import { makeRng } from '../../learning/rng';
import { applyMove, checkWritten, fmtEq, fmtMove, genEquation, solved, type Equation, type Lin, type Move } from '../../learning/subjects/algebra';
import { bgWorkshop, golem, INK } from './art';
import { S, brainNote, echo, esc, h, levelStatUp, makeStage, md, record, report, sleep, tierOf, type LevelDef } from './kit';

export const ALGEBRA: LevelDef = {
  id: 'algebra', title: 'The Alchemist’s Scales', grade: 'Grade 9', subject: 'Algebra 1', stat: 'Logic', cls: 'c-logic', foe: 'The Brass Golem',
  blurb: 'A golem sealed by equations. Every spell must keep the scales balanced: do the same thing to both sides.',
  skills: ['linearSolve'],
  art: () => `${bgWorkshop()}<g transform="translate(200 10)">${golem()}</g>`,
  plug: [
    ['Hero stat', 'Logic (math)'],
    ['Skill', 'Solving linear equations (CCSS A-REI.A.1, A-REI.B.3)'],
    ['Where items come from', 'Generated in code, endlessly: every equation has a whole-number answer, and difficulty is set by tier.'],
    ['How answers are checked', 'Code applies each move to both sides exactly. When the player writes the next step, the game compares it to the right step and to common wrong ones (one side only, sign error, divided only the x-term, partial distribution).'],
    ['How it adapts', 'Tier 1: two-step, the game does the arithmetic. Tier 2: x on both sides, the player writes each step. Tier 3: parentheses first.'],
    ['Mechanic', 'A balance scale. A wrong step visibly tips it. Strategy matters: dividing too early is allowed but makes fractions, and Echo says why.'],
    ['Later, with AI', 'An AI tutor reads the step log (not just the final answer) and can explain the player’s own mistake back to them in words.'],
  ],
  run,
};

const rng = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
type MoveKind = 'add' | 'sub' | 'addX' | 'subX' | 'div' | 'distribute';
const MOVE_LABEL: Record<MoveKind, string> = { add: '+ number', sub: '− number', addX: '+ x-terms', subX: '− x-terms', div: '÷ both sides', distribute: 'Distribute' };

function pan(e: Lin | null, cx: number, group?: { k: number; c: number }): string {
  if (group) return `<g transform="translate(${cx - 52} 70)"><rect width="104" height="34" rx="8" fill="#7444b0" stroke="${INK}" stroke-width="2.5"/><text x="52" y="23" text-anchor="middle" font-weight="900" font-size="17" fill="#fff">${group.k}(x ${group.c < 0 ? '−' : '+'} ${Math.abs(group.c)})</text></g>`;
  if (!e) return '';
  const items: string[] = [];
  const nx = Math.abs(e.a);
  const xCol = e.a < 0 ? '#ff8f8f' : '#79e4ff';
  if (nx > 0 && nx <= 5) for (let i = 0; i < nx; i++) items.push(`<rect x="0" y="0" width="22" height="22" rx="4" fill="${xCol}" stroke="${INK}" stroke-width="2"/><text x="11" y="16" text-anchor="middle" font-weight="900" font-size="13" fill="${INK}">${e.a < 0 ? '−x' : 'x'}</text>`);
  else if (nx > 5) items.push(`<rect x="0" y="0" width="40" height="22" rx="4" fill="${xCol}" stroke="${INK}" stroke-width="2"/><text x="20" y="16" text-anchor="middle" font-weight="900" font-size="13" fill="${INK}">${e.a}x</text>`);
  if (e.b !== 0) items.push(e.b > 0
    ? `<circle cx="16" cy="11" r="15" fill="#f5c451" stroke="${INK}" stroke-width="2"/><text x="16" y="16" text-anchor="middle" font-weight="900" font-size="13" fill="${INK}">${e.b}</text>`
    : `<ellipse cx="16" cy="6" rx="15" ry="13" fill="#ff8f8f" stroke="${INK}" stroke-width="2"/><path d="M16 19 v8" stroke="${INK}" stroke-width="1.5"/><text x="16" y="11" text-anchor="middle" font-weight="900" font-size="12" fill="${INK}">${e.b}</text>`);
  const widths = items.map(s => (s.includes('width="40"') ? 44 : s.includes('circle') || s.includes('ellipse') ? 34 : 26));
  const total = widths.reduce((a, b) => a + b, 0);
  let x = cx - total / 2;
  return items.map((s, i) => { const g = `<g transform="translate(${x} 78)">${s}</g>`; x += widths[i]!; return g; }).join('');
}

function scaleSvg(q: Equation, tilt = 0): string {
  return `<svg viewBox="0 0 560 170" role="img" aria-label="Balance scale: ${esc(fmtEq(q))}">
    <path d="M280 60 L262 160 H298 Z" fill="#c9a46a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M280 60 L298 160 H284 Z" fill="#8a6a3a"/>
    <rect x="236" y="156" width="88" height="12" rx="4" fill="#8a6a3a" stroke="${INK}" stroke-width="2.5"/>
    <g style="transform-origin:280px 56px; transform: rotate(${tilt}deg); transition: transform .5s">
      <rect x="70" y="50" width="420" height="10" rx="5" fill="#d9a23f" stroke="${INK}" stroke-width="2.5"/>
      <path d="M110 60 L80 112 M110 60 L140 112 M450 60 L420 112 M450 60 L480 112" stroke="${INK}" stroke-width="2"/>
      <path d="M44 112 H176 Q170 130 110 130 Q50 130 44 112 Z" fill="#d9a23f" stroke="${INK}" stroke-width="2.5"/>
      <path d="M384 112 H516 Q510 130 450 130 Q390 130 384 112 Z" fill="#d9a23f" stroke="${INK}" stroke-width="2.5"/>
      <g transform="translate(0 -6)">${pan(q.L, 110, q.group)}${pan(q.R, 450)}</g>
    </g>
    <circle cx="280" cy="56" r="8" fill="#79e4ff" stroke="${INK}" stroke-width="2.5"/>
  </svg>`;
}

const eqHtml = (q: Equation): string => esc(fmtEq(q)).replace(/x/g, '<span class="x">x</span>');

/** The move an expert would make next (for Echo's second hint). */
function nextMove(q: Equation): Move | null {
  if (q.group) return { op: 'distribute' };
  if (q.L.a !== 0 && q.R.a !== 0) return { op: 'addX', k: -Math.min(q.L.a, q.R.a) };
  const xs = q.L.a !== 0 ? q.L : q.R;
  if (xs.b !== 0) return { op: 'add', k: -xs.b };
  if (xs.a !== 1) return { op: 'div', k: xs.a };
  return null;
}

async function run(root: HTMLElement): Promise<void> {
  const SEALS = 3;
  let hp = SEALS;
  const stage = makeStage(bgWorkshop(), golem(), 'The Brass Golem', hp, 0.95);
  root.append(stage.el);
  const work = h(`<section class="win work"></section>`);
  root.append(work);
  stage.say('<b>Brass Golem:</b> “THREE SEALS. EACH ONE AN EQUATION. KEEP. THE. BALANCE.”');

  for (let seal = 1; seal <= SEALS; seal++) {
    await solveOne(seal);
    hp--;
    stage.setFoe(hp, SEALS);
    await stage.hitFoe();
    if (seal < SEALS) stage.say(`Seal ${seal} shatters! ${SEALS - seal} to go.`);
  }
  stage.say('The last seal breaks and the golem powers down with a sigh of steam.');
  await stage.defeatFoe();
  levelStatUp('Logic', 'broke the golem’s seals');
  work.hidden = true;
  report(root, () => (location.hash = ''), () => window.dispatchEvent(new CustomEvent('replay')));

  async function solveOne(seal: number): Promise<void> {
    const tier = tierOf('linearSolve');
    const { eq: start, x } = genEquation(tier, rng);
    const write = tier >= 2;
    let q = start;
    let wrong = 0, helped = false, hintLv = 0, kind: MoveKind | null = null;
    const responses: unknown[] = [], mistakes: string[] = [], steps: string[] = [];
    const t0 = performance.now();
    brainNote(`Linear equations Tier ${tier}: ${write ? 'the player writes each step' : 'the game applies each move'}.`);

    work.innerHTML = `<h3>Seal ${seal} of ${SEALS} <span class="tierflag">Tier ${tier}</span></h3>
      <div class="eq" aria-live="polite"></div>
      <div class="scale-wrap"></div>
      <p class="prompt">Get <b>x</b> alone. Choose a move, then how much.</p>
      <div class="moves" role="group" aria-label="Moves"></div>
      <div class="row"><label for="kIn" class="dim small">Amount</label><input id="kIn" class="numin" inputmode="numeric" autocomplete="off" aria-label="Amount">
        <button type="button" class="btn go" id="apply">Cast</button><button type="button" class="btn" id="hint">Ask Echo</button></div>
      <div class="writebox" hidden><p class="prompt">You chose <b class="mvname"></b>. Write the new equation:</p>
        <div class="row"><input id="eqIn" class="eqin" autocomplete="off" spellcheck="false" placeholder="like 3x + 5 = 20" aria-label="New equation"><button type="button" class="btn go" id="check">Check step</button></div></div>
      <div class="fb" aria-live="polite"></div><div class="hintbox"></div><div class="steps"></div>`;
    const $ = <T extends HTMLElement>(s: string): T => work.querySelector(s) as T;
    const fb = $('.fb'), hintbox = $('.hintbox'), kIn = $<HTMLInputElement>('#kIn'), writebox = $('.writebox'), eqIn = $<HTMLInputElement>('#eqIn');
    const draw = (tilt = 0): void => { $('.eq').innerHTML = eqHtml(q); $('.scale-wrap').innerHTML = scaleSvg(q, tilt); };
    const say = (html: string, ok: boolean): void => { fb.className = `fb ${ok ? 'ok' : 'no'}`; fb.innerHTML = html; };
    const renderMoves = (): void => {
      const kinds: MoveKind[] = q.group ? ['distribute', 'div'] : ['add', 'sub', 'addX', 'subX', 'div'];
      $('.moves').innerHTML = kinds.map(k => `<button type="button" class="move" data-k="${k}" aria-pressed="${kind === k}">${MOVE_LABEL[k]}</button>`).join('');
      $('.moves').querySelectorAll<HTMLButtonElement>('.move').forEach(b => (b.onclick = () => { kind = b.dataset.k as MoveKind; renderMoves(); kIn.disabled = kind === 'distribute'; if (kind !== 'distribute') kIn.focus(); }));
    };
    const toMove = (): Move | null => {
      if (!kind) return null;
      if (kind === 'distribute') return { op: 'distribute' };
      const k = parseInt(kIn.value.replace('−', '-'), 10);
      if (!Number.isInteger(k)) return null;
      return kind === 'add' ? { op: 'add', k } : kind === 'sub' ? { op: 'add', k: -k } : kind === 'addX' ? { op: 'addX', k } : kind === 'subX' ? { op: 'addX', k: -k } : { op: 'div', k };
    };
    const hint = (free = false): void => {
      helped = true;
      if (hintLv === 0) {
        echo(hintbox, `${free ? '<b>Let’s do this one together.</b> ' : ''}${q.group ? 'Open the parentheses first: <b>Distribute</b> multiplies the outside number by <i>both</i> terms inside.' : q.L.a && q.R.a ? 'There’s x on both sides. Move all the x-terms to one side first.' : 'Undo in reverse order: first clear the number added to the x-term, then divide.'}`);
        hintLv = 1;
      } else {
        const m = nextMove(q);
        echo(hintbox, m ? `Try this: <b>${esc(fmtMove(m))}</b>.` : 'x is already alone!');
        hintLv = 2;
      }
    };
    $<HTMLButtonElement>('#hint').onclick = () => hint();
    if (takeHintOffer(S.learner, 'linearSolve')) hint(true);
    draw(); renderMoves();
    const W = window as unknown as Record<string, unknown>;
    if (W.__RW_TEST__) W.__rwEq = () => q;
    stage.say(`<b>Seal ${seal}:</b> ${eqHtml(q)}`);

    await new Promise<void>(resolve => {
      let pending: Move | null = null;
      const finishIfSolved = async (): Promise<void> => {
        const ans = solved(q);
        if (ans === null) return;
        say(`x = ${ans}. The seal cracks!`, true);
        record({ skill: 'linearSolve', kind: 'equation', item: { equation: fmtEq(start), x }, responses, outcome: wrong ? 'bad' : helped ? 'hint' : 'ok', recovered: wrong > 0, wrong, hints: hintLv, mistakes, ms: performance.now() - t0, context: `level:algebra:seal${seal}` });
        await sleep(1200);
        resolve();
      };
      const accept = async (m: Move, next: Equation): Promise<void> => {
        steps.push(`<div><span class="mv">${esc(fmtMove(m))}</span> → ${esc(fmtEq(next))}</div>`);
        q = next; pending = null; kind = null; kIn.value = ''; kIn.disabled = false;
        writebox.hidden = true; $<HTMLButtonElement>('#apply').disabled = false;
        $('.steps').innerHTML = steps.join(''); draw(); renderMoves();
        await finishIfSolved();
      };
      $<HTMLButtonElement>('#apply').onclick = async () => {
        const m = toMove();
        if (!m) { say(kind ? 'Type a whole number for the amount.' : 'Pick a move first.', false); return; }
        const r = applyMove(q, m);
        responses.push({ move: m });
        if (!r.ok) { helped = true; mistakes.push(r.mistake); say(md(r.msg), false); return; }
        if (!write) { say(`${esc(fmtMove(m))}: balanced.`, true); await accept(m, r.eq); return; }
        pending = m;
        $('.mvname').textContent = fmtMove(m);
        writebox.hidden = false; $<HTMLButtonElement>('#apply').disabled = true;
        say('Now write what the equation becomes.', true);
        eqIn.value = ''; eqIn.focus();
      };
      const checkStep = async (): Promise<void> => {
        if (!pending) return;
        const typed = eqIn.value;
        const r = checkWritten(q, pending, typed);
        responses.push({ move: pending, wrote: typed });
        if (r.ok) { const nx = applyMove(q, pending); if (nx.ok) { say('Balanced!', true); await accept(pending, nx.eq); } return; }
        mistakes.push(r.mistake);
        say(md(r.msg), false);
        if (r.mistake === 'unreadable') return;
        wrong++;
        draw(r.mistake === 'oneSideOnly' || r.mistake === 'signError' ? 9 : -7);
        stage.say('<b>Brass Golem:</b> “UNBALANCED.” *CLANG*');
        await stage.hurtHero(5);
        setTimeout(() => draw(0), 900);
        if (hintLv === 0) hint();
      };
      $<HTMLButtonElement>('#check').onclick = checkStep;
      eqIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); void checkStep(); } };
      kIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $<HTMLButtonElement>('#apply').click(); } };
    });
  }
}

