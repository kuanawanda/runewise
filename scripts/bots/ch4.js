// Chapter 4 (Millbrook Granary) playthrough, from the #ch4 demo link: every lesson, battles with each
// foe, both dice checks, the market stall, the Old Miller's Sieve, the Miller's Scales, the Thresher Rat
// King, relighting the Lumen, the finale and the report. Helpers come from scripts/gamebot.js.
(() => {
  window.__botScenarios = window.__botScenarios || {};
  // The chapter opening plays before a scenario starts; keep its dialog moving.
  const press = code => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: ' ' })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, key: ' ' })), 30); };
  const early = setInterval(() => {
    if (window.__ch4Started) { clearInterval(early); return; }
    const d = document.querySelector('#dialog');
    if (d && !d.hidden && !document.querySelector('#choices .mbtn')) press('Space');
  }, 200);

  window.__botScenarios.ch4 = async bot => {
    window.__ch4Started = true;
    const { R, $, $$, vis, log, halt, sleep, use, at, walk, fight } = bot;
    const snapped = new Set();
    const once = async label => { if (!snapped.has(label)) { snapped.add(label); await halt(label); } };

    // our card pickers: the exact pile, the biggest chunk, composite swarms before the prime one
    bot.custom.hand = async () => {
      await once('ch4-cards');
      const hp = Number($('#ehp .ch4ehp')?.dataset.hp);
      const cards = $$('#hand [data-r]').map(b => ({ b, c: b.querySelector('.ch4card')?.dataset || {} }));
      const pick = cards.find(x => x.c.q !== undefined && Number(x.c.q) === hp) || cards.find(x => x.c.best === '1')
        || cards.find(x => x.c.prime === '0') || cards.find(x => x.c.prime === '1') || cards[0];
      pick.b.click(); await sleep(500);
    };
    const by = (items, t) => items.find(b => !b.disabled && (b.querySelector('.ml')?.textContent || '').startsWith(t));
    bot.custom.menu = items => by(items, 'Unmask') || by(items, 'Count Strike') || null;

    // the sieve, and a look at the boss
    bot.handle = async () => {
      if (vis('#cmd') && /Rat King/.test($('#ehp')?.textContent || '')) await once(/phase 2/.test($('#ehp').textContent) ? 'ch4-boss2' : 'ch4-boss');
      const sv = vis('#panel') && $('.ch4sieve');
      if (!sv) return false;
      const step = sv.dataset.step;
      if (step === 'one') $('.ch4sieve [data-n="1"]').click();
      else if (step === 'circle') $$('.ch4sieve [data-n]').find(b => b.dataset.n !== '1' && !b.classList.contains('x') && !b.classList.contains('o')).click();
      else if (step === 'sweep') { $('#svSweep').click(); await sleep(2600); }
      else if (step === 'rest') $('#svRest').click();
      else if (step === 'done') { await halt('ch4-sieve'); $('#svDone').click(); }
      await sleep(250);
      return true;
    };

    const W = () => R.world();
    const lesson = id => R.flag(`lesson:${id}`);
    const need = (ok, what) => { if (!ok) throw new Error(`expected ${what}`); };

    // ---- Millbrook Village ----
    await halt('ch4-mill');
    log('start; quest:', R.quests.questLine());
    await use(14, 7, 'up');                 // Old Tamm: Fair Shares
    need(lesson('ch4-fair-shares'), 'lesson 1');
    await use(4, 10, 'up');                 // Pip and Poppy: What's Left Over?
    need(lesson('ch4-left-over'), 'lesson 2');
    log('village lessons done; checkpoint', R.G.save.checkpoint?.id, '| quest:', R.quests.questLine());
    await use(7, 10, 'up');                 // the last pie (Eloquence)
    await use(19, 9, 'up');                 // Bess's stall
    await fight('ch4sprite');
    await fight('ch4sprite');
    await at(28, 10, 'right'); await walk('right');
    need(W().def.id === 'ch4-fields', 'the fields');

    // ---- Millbrook Fields ----
    await halt('ch4-fields');
    await fight('ch4mouse');
    await fight('ch4mouse');
    await fight('ch4sprite');
    await use(18, 11, 'down');              // the crates (Insight)
    await use(20, 6, 'up');                 // The Long Share: rune gate on the granary door
    need(lesson('ch4-long-share') && R.hero().powers.includes('Chunk Cleave'), 'lesson 3 and Chunk Cleave');
    await at(20, 5, 'up'); await walk('up');
    need(W().def.id === 'ch4-granary', 'the granary');

    // ---- The Granary, ground floor ----
    await halt('ch4-granary');
    await fight('ch4golem');
    await fight('ch4golem');
    await use(13, 11, 'up');                // the Scales send us to Hazel first
    need(!R.flag('ch4:trial'), 'the Scales to wait for lesson 4');
    await at(11, 14, 'down'); await walk('down');

    // ---- Hazel and the orchard ----
    await use(28, 10, 'up');                // Rows in the Orchard
    need(lesson('ch4-orchard-rows'), 'lesson 4');
    log('orchard lesson done; checkpoint', R.G.save.checkpoint?.id, 'hp', `${R.hero().hp}/${R.hero().maxHp}`);
    await at(31, 10, 'right'); await halt('ch4-orchard');
    await fight('ch4wisp');
    await fight('ch4mimic');
    await fight('ch4wisp');
    await use(25, 7, 'up');                 // the Old Miller's Sieve
    log('sieve quest', R.quests.isDone('ch4-sieve'));

    // ---- The Miller's Scales and the Rat King ----
    await at(20, 5, 'up'); await walk('up');
    await use(13, 11, 'up');
    need(R.flag('ch4:trial'), 'the trial');
    log('after trial: Logic', R.hero().stats.Logic, '| quest:', R.quests.questLine());
    await at(11, 9, 'up'); await walk('up');
    need(R.flag('ch4:boss'), 'the Rat King beaten');
    log('boss beaten: Logic', R.hero().stats.Logic);
    await use(11, 3, 'up');                 // relight the Lumen -> finale -> report
    need(R.flag('ch4:complete') && R.quests.isDone('ch4-main'), 'the chapter complete');
    await use(14, 7, 'up');                 // Old Tamm, afterwards
    const h = R.hero(), w = R.G.save.world;
    log('SUMMARY', JSON.stringify({ map: W().def.id, lv: h.level, hp: `${h.hp}/${h.maxHp}`, glimmer: h.glimmer, insp: h.inspiration, stats: h.stats, powers: h.powers,
      quests: Object.fromEntries(Object.entries(w.quests).map(([k, v]) => [k, v.status])), counters: w.counters, checks: bot.stats.checks, riddles: bot.stats.riddles, battles: bot.stats.battles }));
  };
})();
