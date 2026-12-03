// Automated playthrough of Chapter 1 (runs inside the page; see scripts/gametest.sh).
// It plays like a careful kid: talks to everyone, takes bounties, fights, tries every dice
// check (using Focus), shops, beats the boss, rebuilds the Lumen, and logs what happened.
// window.__BOT_STOP = '<label>' halts at a labelled moment so a screenshot can show it.
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const vis = s => { const e = $(s); return e && !e.hidden; };
  const log = (...a) => console.log('BOT', ...a);
  window.addEventListener('error', e => console.log('BOT ERROR', e.message, e.filename?.slice(-30), e.lineno));
  window.addEventListener('unhandledrejection', e => console.log('BOT ERROR', String(e.reason?.stack || e.reason).slice(0, 400)));
  const key = (code, type = 'keydown') => window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Space' ? ' ' : code }));
  const tap = async (code, ms = 60) => { key(code); await sleep(ms); key(code, 'keyup'); };
  const STOP = window.__BOT_STOP || '';
  const halt = async label => {
    if (window.__snap) await window.__snap(label);
    if (STOP === label) { log('STOPPED at', label); await new Promise(() => {}); }
  };
  let R = null, W = null;
  const tried = new Set();
  // Chapter bots can handle their own battle UI: custom.hand() for a card picker, custom.menu(items) returning the command button to press.
  const custom = {};
  const stats = { riddles: 0, battles: 0, checks: [], shops: 0 };

  // ---------- solving whatever UI is up ----------
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  async function solveRiddle() {
    if (vis('#quiz') && $('#pzGo')) { // shard puzzle: 1/2 + 1/3 + 1/6
      await halt('puzzle');
      for (const i of [0, 1, 3]) { $(`#quiz [data-i="${i}"]`).click(); await sleep(40); }
      $('#pzGo').click(); await sleep(2600); return;
    }
    const q = window.__rwRiddle;
    await halt(`riddle:${q.kind}`);
    if (q.choices?.length) { $(`#quiz [data-c="${q.answer.n}"]`).click(); stats.riddles++; await sleep(1700); return; }
    const ins = $$('#quiz input');
    let vals;
    if (q.solution) vals = q.solution.map(v => [v.n, v.d]);
    else if (q.blanks.length === 3) {
      const [a, b] = q.parts, D = q.answer.d;
      vals = [[a.n * D / a.d, D], [b.n * D / b.d, D], [q.answer.n, D]];
    } else vals = [[q.answer.n, q.answer.d]];
    let k = 0;
    for (const [n, d] of vals) { ins[k++].value = String(n); if (k < ins.length && !q.blanks[vals.indexOf([n, d])]?.den && ins[k] && ins[k].id.startsWith('qd')) ins[k++].value = String(d); }
    // simpler: fill by id
    vals.forEach(([n, d], i) => { const qn = $(`#qn${i}`), qd = $(`#qd${i}`); if (qn) qn.value = String(n); if (qd) qd.value = String(d); });
    $('#qGo').click();
    stats.riddles++;
    await sleep(1700);
  }
  async function pickRunes() {
    await halt('runes');
    const ehp = $('#ehp .top .frac');
    const h = Number(ehp.querySelector('b').textContent), disp = Number(ehp.querySelectorAll('b')[1].textContent);
    const rows = $$('#hand .cards').filter(c => c.querySelector('[data-r]'));
    const runes = rows.map(r => [...r.querySelectorAll('[data-r]')].map(b => ({ b, n: Number(b.querySelectorAll('b')[0].textContent), d: Number(b.querySelectorAll('b')[1].textContent) })));
    const val = x => x.n / x.d;
    let choice = null;
    if (rows.length === 1) {
      const rr = runes[0];
      for (let i = 0; i < rr.length && !choice; i++) for (let j = i + 1; j < rr.length; j++) if (Math.abs(val(rr[i]) + val(rr[j]) - h / disp) < 1e-9) { choice = [rr[i], rr[j]]; break; }
      choice ??= [rr[0], rr[1]];
    } else {
      for (const a of runes[0]) for (const b of runes[1]) if (!choice && Math.abs(val(a) + val(b) - h / disp) < 1e-9) choice = [a, b];
      choice ??= [runes[0][0], runes[1][0]];
    }
    for (const c of choice) { c.b.click(); await sleep(60); }
    await sleep(500);
  }
  async function battleMenu() {
    const items = $$('#cmd .mbtn');
    const by = t => items.find(b => b.querySelector('.ml')?.textContent.startsWith(t) && !b.disabled);
    const title = $('#cmd .mtitle')?.textContent || '';
    if (title === 'Bounty board') {
      const take = items.find(b => !b.disabled && /Take|Claim/.test(b.querySelector('.mr')?.textContent || ''));
      (take || by('Done')).click(); await sleep(300); return;
    }
    await halt('battlemenu');
    const pick = custom.menu?.(items) || by('Face the seal') || by('True Sight') || by('Twin Strike') || by('Rune Combo')
      || items.find(b => !b.disabled && !/^(Items|Check|Run)/.test(b.querySelector('.ml')?.textContent || ''));
    pick.click(); await sleep(300);
  }
  async function dialog() {
    const choices = $$('#choices .mbtn');
    if (choices.length) {
      const texts = choices.map(c => c.textContent);
      let i = 0;
      const hag = texts.findIndex(t => t.includes('Haggle'));
      if (hag >= 0 && !tried.has('haggle')) { tried.add('haggle'); i = hag; }
      else { const br = texts.findIndex(t => t.startsWith('Browse') || t.startsWith('Buy')); if (br >= 0 && !tried.has(texts[br])) { tried.add(texts[br]); i = br; } else { const bye = texts.findIndex(t => /Bye|Goodbye|Just saying hi/.test(t)); i = bye >= 0 && !texts[0].startsWith('Sure') && !texts[0].startsWith('Face') ? bye : 0; } }
      choices[i].click(); await sleep(250); return;
    }
    await halt('dialog');
    await tap('Space', 30); await sleep(40); await tap('Space', 30); await sleep(120);
  }
  async function panel() {
    if ($('.dicebody')) {
      await halt('dice');
      const focus = $('#dFocus');
      if ($('#dRoll') && focus && !focus.disabled) { focus.click(); await sleep(400); return; }
      if ($('#dRoll')) { $('#dRoll').click(); await sleep(1400); await halt('diceResult'); const res = $('.dres').textContent; stats.checks.push(`${$('.phead h2').textContent}: ${res.split('.')[0]}`); return; }
      if ($('#dOk')) { $('#dOk').click(); await sleep(300); return; }
    }
    if ($('.tcard')) { await halt('talents'); $('.tcard').click(); await sleep(300); if (!$('.tcard')) { $('.pclose')?.click(); } await sleep(200); return; }
    const buy = $$('#panel [data-i]').find(b => !b.disabled && /Buy/.test(b.textContent));
    if (buy && stats.shops < 3) { await halt('shop'); stats.shops++; buy.click(); await sleep(200); }
    $('.pclose')?.click(); await sleep(250);
  }
  /** Handles UI until the game is back to free exploration. */
  async function settle(maxSteps = 400) {
    for (let i = 0; i < maxSteps; i++) {
      await sleep(60);
      if (vis('#loading')) continue;
      if (bot.handle && await bot.handle()) continue; // a chapter scenario's own UI (scripts/bots/<name>.js sets bot.handle)
      if (vis('#quiz')) { await solveRiddle(); continue; }
      if (vis('#defeat')) { await halt('defeat'); log('DEFEAT screen:', $('#defeat p').textContent.slice(0, 120)); $('#defeatGo').click(); await sleep(600); continue; }
      if (vis('#end')) { await halt('report'); log('REPORT', $('#end h1').textContent, '|', [...$$('#end .card')].map(c => c.textContent.replace(/\s+/g, ' ').trim()).join(' | ').slice(0, 600)); $('#keepGoing').click(); await sleep(300); continue; }
      if (vis('#panel')) { await panel(); continue; }
      if (vis('#hand')) { await (custom.hand ? custom.hand() : pickRunes()); continue; }
      if (vis('#dialog')) { await dialog(); continue; }
      if (vis('#cmd') && $$('#cmd .mbtn').length) { await battleMenu(); continue; }
      if (R.G.mode === 'explore') { await sleep(150); if (R.G.mode === 'explore' && !vis('#dialog') && !vis('#panel') && !vis('#quiz')) return; }
    }
    const shown = ['#dialog', '#quiz', '#panel', '#hand', '#cmd', '#end', '#defeat', '#title', '#blog'].filter(vis).join(',');
    log('settle gave up; mode', R.G.mode, '| visible:', shown || 'none', '| dialog:', ($('#dline')?.textContent || '').slice(0, 80), '| panel:', ($('#panel h2')?.textContent || '').slice(0, 40), '| map', R.world()?.def?.id, R.G.save.world.x, R.G.save.world.y);
    await halt('stall');
    throw new Error(`UI stalled in ${R.G.mode} on ${R.world()?.def?.id}`);
  }

  // ---------- moving around ----------
  const OFF = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  async function at(x, y, dir) { W = R.world(); W.place(x, y, dir); await sleep(120); }
  async function use(x, y, dir) { await at(x, y, dir); await tap('Space'); await sleep(200); await settle(); }
  async function walk(dir, steps = 1) { for (let i = 0; i < steps; i++) { key({ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir]); await sleep(230); key({ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir], 'keyup'); await sleep(60); } await sleep(400); await settle(); }
  async function fight(foeKey) {
    W = R.world();
    const f = W.foes.find(o => o.key === foeKey && o.alive);
    if (!f) { log('no foe', foeKey); return; }
    for (const [dir, [dx, dy]] of Object.entries(OFF)) {
      const px = f.x - dx, py = f.y - dy;
      if (W.walkable(px, py)) { f.cool = 99999; await at(px, py, dir); await walk(dir); stats.battles++; return; }
    }
    log('could not reach', foeKey);
  }

  // Chapter scenarios live in scripts/bots/<name>.js and register themselves in
  // window.__botScenarios[name] = async bot => { ... }. They start from the #<name> demo link.
  const bot = { sleep, $, $$, vis, log, key, tap, halt, settle, at, use, walk, fight, stats, custom, handle: null, get R() { return R; }, get W() { return R.world(); } };
  const plug = window.__botScenarios?.[window.__BOT_SCENARIO];
  if (plug) {
    try {
      if (['story','progression'].includes(window.__BOT_SCENARIO)) {
        const store='qa-'+window.__BOT_SCENARIO;
        for(let i=0;i<1200 && !(window.__rwg && vis('#title') && $('#tImport'));i++)await sleep(100);
        R=window.__rwg;
        const resume=sessionStorage.getItem(store+'-resume');
        if(window.__BOT_SCENARIO==='progression'&&JSON.parse(resume||'null')?.restoreSave){
          $('#tRestore').click();await sleep(100);$('#rsText').value=JSON.parse(resume).restoreSave;$('#rsSlot').value=sessionStorage.getItem(store+'-slot');$('#rsGo').click();
          for(let i=0;i<100&&!$(`[data-cont="${sessionStorage.getItem(store+'-slot')}"]`);i++)await sleep(100);
          $(`[data-cont="${sessionStorage.getItem(store+'-slot')}"]`).click();
        } else if(window.__BOT_SCENARIO==='progression'&&JSON.parse(resume||'null')?.importCode){
          $('#tImport').click();await sleep(100);$('#imText').value=JSON.parse(resume).importCode;$('#imGo').click();
        } else if(resume) $(`[data-cont="${sessionStorage.getItem(store+'-slot')}"]`).click();
        else {
          const fresh=$('[data-new]'); if(!fresh)throw new Error('No empty synthetic save slot');
          sessionStorage.setItem(store+'-slot',fresh.dataset.new);fresh.click();
          for(let i=0;i<100&&!$('#nameIn');i++)await sleep(100);
          $('#nameIn').value='Robin';$('#startRoad').value=window.__BOT_SCENARIO==='story'?'reading':'math';$('#startRoad').dispatchEvent(new Event('change'));$('#startBtn').click();
        }
      }
      for (let i = 0; i < 1200 && !((R = window.__rwg) && R.G.save && vis('#hud')); i++) await sleep(100);
      await sleep(800); await settle();
      log('scenario', window.__BOT_SCENARIO, 'start; map', R.world().def.id);
      await plug(bot);
      log('DONE');
    } catch (e) { log('FAILED', e.message, e.stack?.split('\n').slice(0, 3).join(' / ')); }
    return;
  }

  async function caveScenario() { // starts from the #cave demo shortcut
    for (let i = 0; i < 1200 && !((R = window.__rwg) && R.G.save && vis('#hud')); i++) await sleep(100);
    await sleep(800); await settle();
    log('cave scenario start; map', R.world().def.id, 'mode', R.G.mode);
    await halt('cave');
    await use(11, 12, 'up');    // the Gate of Wholes lesson
    log('gate', R.flag('lesson:one-whole'), 'checkpoint', R.G.save.checkpoint?.id, 'variants', R.G.save.lessons['one-whole'].seen.join(','));
    key('KeyM'); await sleep(700); await halt('map'); $('.ptabs [data-t="realm"]')?.click(); await sleep(400); await halt('realm'); $('.pclose')?.click(); await sleep(300);
    if (window.__BOT_SCENARIO === 'defeat') {
      // lose to the boss on purpose: 1 HP, then let it hit us
      const h = R.hero(); h.hp = 1; h.glimmer = 777; R.changed();
      await at(11, 10, 'up'); await walk('up');
      const L = R.G.save.lessons['one-whole'];
      log('after defeat: map', R.world().def.id, 'pos', R.G.save.world.x, R.G.save.world.y, 'hp', `${R.hero().hp}/${R.hero().maxHp}`, 'glimmer', R.hero().glimmer, 'defeats', R.counter('defeats'), 'variants', L.seen.join(','), 'gate open again', R.flag('lesson:one-whole'), 'boss', R.flag('boss'));
      if (L.seen.length !== 2 || L.seen[0] === L.seen[1]) throw new Error('retry did not use a different variant');
      if (R.hero().glimmer === 777 || R.counter('defeats') !== 1) throw new Error('rewind did not happen');
    }
    await use(5, 6, 'up');
    await at(11, 10, 'up'); await walk('up');
    log('boss flag', R.flag('boss'));
    await use(11, 4, 'up');
    log('restored', R.flag('restored'), 'quest', R.quests.questLine(), 'map', R.world().def.id);
    await use(14, 11, 'up'); // talk to Hollis after the finale
    const h = R.hero();
    log('SUMMARY', JSON.stringify({ lv: h.level, glimmer: h.glimmer, insp: h.inspiration, stats: h.stats, quests: Object.fromEntries(Object.entries(R.G.save.world.quests).map(([k, v]) => [k, v.status])), counters: R.G.save.world.counters, checks: stats.checks }));
    log('DONE');
  }
  if (window.__BOT_SCENARIO === 'cave' || window.__BOT_SCENARIO === 'defeat') { try { await caveScenario(); } catch (e) { log('FAILED', e.message, e.stack?.split('\n').slice(0, 3).join(' / ')); } return; }

  try {
    for (let i = 0; i < 1200 && !(window.__rwg && vis('#title') && $('[data-new]')); i++) await sleep(100);
    R = window.__rwg;
    $('[data-new="0"]').click();
    for (let i = 0; i < 100 && !$('#nameIn'); i++) await sleep(100);
    $('#nameIn').value = 'Robin'; $('#startBtn').click();
    await sleep(800); await settle();
    log('opening done; quest:', R.quests.questLine());
    await halt('village');
    await use(20, 12, 'right'); // Tamsin
    await use(7, 6, 'up');      // Wren's lesson
    await use(12, 9, 'up');     // bounty board: take all three
    await use(12, 9, 'up');
    log('village done; buns', R.hero().items.bun, 'glimmer', R.hero().glimmer, 'powers', R.hero().powers.join(','));
    await at(30, 10, 'right'); await walk('right');
    log('map', R.world().def.id);
    await halt('forest');
    await use(3, 9, 'right');   // the Gate of Sums lesson (checkpoint)
    log('gate of sums open', R.flag('lesson:rune-combo'), 'checkpoint', R.G.save.checkpoint?.id, 'variant', R.G.save.lessons['rune-combo']?.seen.join(','));
    await fight('e1');
    await use(12, 7, 'down');   // chest
    for (const [x, y, d] of [[11, 7, 'up'], [21, 9, 'up'], [26, 10, 'down']]) await use(x, y, d); // glowcaps
    await fight('e2');
    await use(23, 10, 'up');    // shrine trial
    log('after trial: Logic', R.hero().stats.Logic, 'powers', R.hero().powers.join(','), 'step', R.quests.questLine());
    await use(32, 6, 'up');     // Fennick: haggle + shop
    await use(34, 5, 'up');     // monolith (Lore)
    await use(31, 7, 'up');     // glowcap at 31,6
    await fight('e3');
    await at(38, 5, 'up'); await walk('up'); await use(38, 3, 'right'); // bridge (Artifice)
    if (R.world().walkable(39, 3)) { await use(44, 2, 'right'); }
    await use(23, 12, 'down');  // thicket (Grit)
    if (R.world().walkable(23, 13)) await use(23, 14, 'down');
    await fight('e4');
    await at(42, 10, 'right'); await walk('right');
    log('map', R.world().def.id);
    await halt('cave');
    await use(11, 12, 'up');    // the Gate of Wholes lesson (checkpoint)
    key('KeyM'); await sleep(700); await halt('map'); $('.ptabs [data-t="realm"]')?.click(); await sleep(400); await halt('realm'); $('.pclose')?.click(); await sleep(300);
    await use(5, 6, 'up');      // rune box (Logic)
    await at(11, 10, 'up'); await walk('up'); // boss
    log('boss flag', R.flag('boss'));
    await use(11, 4, 'up');     // rebuild the Lumen -> finale -> report
    log('restored', R.flag('restored'), 'quest', R.quests.questLine());
    if (!R.flag('restored') || !R.flag('boss')) throw new Error('Chapter 1 finale did not complete');
    await use(18, 10, 'left');  // Wren (in the square after the finale): glowcaps turn-in if 3
    await use(12, 9, 'up');     // bounties: claim
    const h = R.hero(), w = R.G.save.world;
    log('SUMMARY', JSON.stringify({ lv: h.level, xp: h.xp, hp: `${h.hp}/${h.maxHp}`, glimmer: h.glimmer, insp: h.inspiration, stats: h.stats, items: h.items, gear: h.gear, owned: h.owned, talents: h.talents,
      quests: Object.fromEntries(Object.entries(w.quests).map(([k, v]) => [k, v.status])), counters: w.counters, checks: stats.checks, riddles: stats.riddles, battles: stats.battles }));
    const slots = await R.G.saves.list();
    log('SAVED SLOT', JSON.stringify(slots[0]));
    log('DONE');
  } catch (e) { log('FAILED', e.message, e.stack?.split('\n').slice(0, 3).join(' / ')); }
  if (!STOP) setTimeout(() => R?.ref?.game?.loop.stop(), 500); // let virtual time end early
})();
