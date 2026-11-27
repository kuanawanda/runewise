// Automated playthrough of the three level prototypes. Runs inside the page (see scripts/playtest.sh).
// It plays each level to the end, makes one deliberate mistake per level to exercise the
// misconception paths, forces tiers 2–3 on algebra, opens every drawer tab, and logs a summary.
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const log = (...a) => console.log('BOT', ...a);
  window.addEventListener('error', e => console.log('BOT ERROR', e.message));
  window.addEventListener('unhandledrejection', e => console.log('BOT ERROR', String(e.reason)));
  async function until(fn, label, tries = 400) { for (let i = 0; i < tries; i++) { const v = fn(); if (v) return v; await sleep(50); } throw new Error('timeout: ' + label); }
  let RW = null;
  const click = el => { if (!el) throw new Error('missing element'); el.click(); };

  async function reading() {
    location.hash = 'reading';
    await until(() => !$('.report') && $('.lvl-head'), 'reading start');
    await until(() => $('#ready'), 'ready'); click($('#ready'));
    const items = RW.GULL_POINT_ITEMS;
    let lastChoice = null, mistakeDone = false, trapDone = false;
    for (let step = 0; step < 80 && !$('.report'); step++) {
      await sleep(150);
      const prompt = $('.work .prompt')?.textContent ?? '';
      if ($('.opt') && !$('.opt.right')) {
        const item = items.find(i => i.type === 'choice' && prompt.startsWith(i.prompt.replace(/\*/g, '').slice(0, 24)));
        if (!item) throw new Error('unknown choice: ' + prompt);
        lastChoice = item;
        const right = item.options.findIndex(o => o.correct);
        if (!mistakeDone) { mistakeDone = true; click($$('.opt')[right === 0 ? 1 : 0]); await sleep(1600); }
        click($$('.opt')[right]); await sleep(1500); continue;
      }
      if ($('.passage.picking') && !$('.s.good')) {
        const ev = prompt.startsWith('Part B') ? lastChoice.partB : items.find(i => i.type === 'evidence' && prompt.startsWith(i.prompt.slice(0, 30)));
        if (!ev) throw new Error('unknown evidence: ' + prompt);
        const need = /Click 2 sentences/.test($('.work').textContent) ? 2 : 1;
        if (!trapDone && ev.traps) {
          trapDone = true;
          click($(`.s[data-id="${Object.keys(ev.traps)[0]}"]`)); click($('#cite')); await sleep(1600);
          if ($$('.s.sel').length) click($$('.s.sel')[0]);
        }
        for (const id of ev.key.slice(0, need)) click($(`.s[data-id="${id}"]`));
        click($('#cite')); await sleep(1500);
      }
    }
    await until(() => $('.report'), 'reading report', 600);
    log('reading done', $('.report h2').textContent);
  }

  function plan(q) {
    if (q.group) return { kind: 'distribute', m: { op: 'distribute' } };
    if (q.L.a && q.R.a) { const k = Math.min(q.L.a, q.R.a); return { kind: k > 0 ? 'subX' : 'addX', amt: Math.abs(k), m: { op: 'addX', k: -k } }; }
    const xs = q.L.a ? q.L : q.R;
    if (xs.b) return { kind: xs.b > 0 ? 'sub' : 'add', amt: Math.abs(xs.b), m: { op: 'add', k: -xs.b } };
    return { kind: 'div', amt: xs.a, m: { op: 'div', k: xs.a } };
  }

  async function algebra() {
    location.hash = 'algebra';
    await until(() => !$('.report') && $('.lvl-head'), 'algebra start');
    const A = RW.algebra;
    let blockedDone = false, writeMistakeDone = false, seal = 0;
    for (let step = 0; step < 120 && !$('.report'); step++) {
      await sleep(120);
      if (!window.__rwEq || !$('.eq')) continue;
      const title = $('.work h3')?.textContent ?? '';
      const n = Number(title.match(/Seal (\d)/)?.[1] ?? 0);
      if (n !== seal) { seal = n; }
      const q = window.__rwEq();
      if (A.solved(q) !== null) {
        const L = RW.S.learner.skills.linearSolve;
        if (seal === 1 && L.tier < 2) L.tier = 2;
        if (seal === 2 && L.tier < 3) L.tier = 3;
        await sleep(1500); continue;
      }
      if (!$('.writebox').hidden) {
        const p = window.__pending;
        const expect = A.fmtEq(A.applyMove(q, p.m).eq);
        if (!writeMistakeDone && p.m.op === 'add') {
          writeMistakeDone = true;
          $('#eqIn').value = A.fmtEq({ L: { a: q.L.a, b: q.L.b + p.m.k }, R: q.R }); click($('#check')); await sleep(1800);
        }
        $('#eqIn').value = expect; click($('#check')); await sleep(400); continue;
      }
      if (!blockedDone && !q.group && q.L.b && q.L.a > 1 && !q.R.a) {
        blockedDone = true;
        click($('.move[data-k="div"]')); $('#kIn').value = String(q.L.a); click($('#apply')); await sleep(300);
        log('blocked move feedback:', $('.fb').textContent.slice(0, 60));
      }
      const p = plan(q);
      window.__pending = p;
      click($(`.move[data-k="${p.kind}"]`));
      if (p.kind !== 'distribute') $('#kIn').value = String(p.amt);
      click($('#apply')); await sleep(300);
    }
    await until(() => $('.report'), 'algebra report', 600);
    log('algebra done; tiers used up to', RW.S.learner.skills.linearSolve.tier);
  }

  async function lore() {
    location.hash = 'lore';
    await until(() => !$('.report') && $('.lvl-head'), 'lore start');
    const C = RW.riverValleys;
    const yearOf = t => -Number(t.match(/(\d+)/)[1]);
    // shard 1: timeline, first backwards on purpose
    await until(() => $('.tl-cards .ev'), 'timeline');
    const arrange = async target => {
      for (let i = 0; i < target.length; i++) {
        const cur = $$('.tl-cards .ev').map(b => b.dataset.id);
        if (cur[i] !== target[i]) { click($(`.ev[data-id="${target[i]}"]`)); click($$('.tl-cards .ev')[i]); await sleep(30); }
      }
    };
    const cards = $$('.tl-cards .ev').map(b => ({ id: b.dataset.id, y: yearOf(b.querySelector('.yr').textContent) }));
    const correct = [...cards].sort((a, b) => a.y - b.y).map(c => c.id);
    await arrange([...correct].reverse()); click($('#lock')); await sleep(1800);
    log('timeline mistake feedback:', $('.fb').textContent.slice(0, 50));
    await arrange(correct); click($('#lock')); await sleep(2600);
    // shard 2: sources, Herodotus wrong first if present
    await until(() => $('.srcrow'), 'sources');
    const setAll = async wrongHerodotus => {
      for (const row of $$('.srcrow')) {
        const label = row.querySelector('span').textContent;
        const card = C.SOURCE_CARDS.find(c => c.label === label);
        const bin = wrongHerodotus && card.id === 'herodotus' ? 'primary' : card.bin;
        click($(`.seg button[data-c="${card.id}"][data-b="${bin}"]`)); await sleep(10);
      }
    };
    const hasHerodotus = $$('.srcrow').some(r => r.textContent.includes('Herodotus'));
    if (!hasHerodotus) RW.S.learner.skills.sources.tier = 1;
    await setAll(hasHerodotus); click($('#lock')); await sleep(1800);
    if (hasHerodotus) { log('sources feedback:', $('.fb').textContent.slice(0, 60)); await setAll(false); click($('#lock')); }
    await sleep(2600);
    // shard 3: map
    await until(() => $('.civs select'), 'map');
    for (const c of C.CIVS) {
      const r = $(`#r-${c.id}`); r.value = c.river; r.dispatchEvent(new Event('change'));
      const a = $(`#a-${c.id}`); if (a) { a.value = c.artifact; a.dispatchEvent(new Event('change')); }
    }
    click($('#lock')); await sleep(2600);
    // shard 4: chain
    await until(() => $('.chain .link'), 'chain');
    const tier = Number($('.tierflag').textContent.match(/\d/)[0]);
    const want = C.CHAIN_BY_TIER[tier];
    const label2id = Object.fromEntries(C.CHAIN.map(c => [c.label, c.id]));
    for (let pass = 0; pass < 10; pass++) {
      const cur = $$('.chain .link span:nth-child(2)').map(s => label2id[s.textContent]);
      const i = cur.findIndex((id, k) => id !== want[k]);
      if (i < 0) break;
      let j = cur.indexOf(want[i]);
      while (j > i) { click($$('.chain .link')[j].querySelector('button[data-d="-1"]')); await sleep(20); j--; }
    }
    click($('#lock'));
    await until(() => $('.report'), 'lore report', 600);
    log('lore done');
  }

  try {
    await until(() => (RW = window.__rw) && $('.cards'), 'hub');
    await reading();
    await algebra();
    await lore();
    for (const t of ['brain', 'plug', 'log']) { click($(`[data-open="${t}"]`)); await sleep(100); }
    const S = RW.S;
    log('SUMMARY', JSON.stringify({ lv: S.hero.level, xp: S.hero.xp, stats: S.hero.stats, attempts: S.log.length, mistakes: S.log.flatMap(a => a.mistakes), outcomes: S.log.map(a => a.outcome).join('') }));
    log('DONE');
  } catch (e) { log('FAILED', e.message); }
})();
