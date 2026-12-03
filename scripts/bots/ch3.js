// Chapter 3 bot: plays Anvilridge Forge from the #ch3 demo link (see scripts/gamebot.js for the helpers).
//   npx vite build --mode game && node scripts/inline.mjs game && SCENARIO=ch3 node scripts/playtest.mjs
window.__botScenarios = window.__botScenarios || {};
window.__botScenarios.ch3 = async bot => {
  const { log, use, at, walk, fight, halt, sleep, $, $$, R } = bot;
  // Strike cards: pick the one that matches the foe's health exactly, or else the biggest.
  bot.custom.hand = async () => {
    const foe = ($('#ehp .top b')?.textContent || '').split(' ').slice(0, 2).join('-').toLowerCase();
    await halt(`cards:${foe}${foe === 'bellows-wyrm' && /phase 2/.test($('#ehp').textContent) ? '2' : ''}`);
    const hp = Number($('#ehp [data-hp]')?.dataset.hp || 0);
    const cards = $$('#hand [data-r]').map(b => ({ b, v: Number(b.querySelector('[data-v]')?.dataset.v || 0) }));
    const pick = cards.find(c => c.v === hp) || [...cards].sort((x, y) => y.v - x.v)[0];
    pick.b.click(); await sleep(500);
  };
  const where = () => `${R.world().def.id} ${R.G.save.world.x},${R.G.save.world.y}`;

  await halt('ch3-village');
  await use(12, 7, 'up');           // Brannoc: lesson 1 (times as many)
  log('lesson 1', R.flag('lesson:ch3-times-as-tall'), 'checkpoint', R.G.save.checkpoint?.id, 'step', R.quests.questLine());
  log('floor'); await use(12, 7, 'up');           // Brannoc: Tile the Forge Floor
  log('rivets'); await use(18, 16, 'up');          // Hilde: the Rivet Order
  log('chest'); await use(5, 4, 'up');            // chest
  log('village done; quests', JSON.stringify(Object.fromEntries(Object.entries(R.G.save.world.quests).map(([k, v]) => [k, v.status]))));
  await at(30, 10, 'right'); await walk('right');
  log('map', where());
  await halt('ch3-mine');
  await fight('ch3-imp'); await fight('ch3-imp');
  await use(6, 6, 'up');            // starsilver vein (Insight)
  await use(13, 8, 'right');        // the ore lift's rune gate: lesson 2
  log('lesson 2', R.flag('lesson:ch3-tens-of-tens'));
  await use(21, 7, 'up');           // Kes: lesson 3, Break Strike
  log('lesson 3', R.flag('lesson:ch3-ingot-grid'), 'powers', R.hero().powers.join(','));
  await fight('ch3-gremlin'); await fight('ch3-gremlin');
  await use(30, 4, 'up');           // the Great Bellows (Artifice)
  await fight('ch3-golem'); await fight('ch3-golem');
  await use(38, 11, 'down');        // chest
  await at(38, 8, 'right'); await walk('right');
  log('map', where());
  await halt('ch3-hall');
  await use(11, 14, 'up');          // the hall's rune gate: lesson 4 (checkpoint)
  log('lesson 4', R.flag('lesson:ch3-great-anvil'), 'checkpoint', R.G.save.checkpoint?.id);
  key('KeyM'); await sleep(700); await halt('ch3-map'); $('.pclose')?.click(); await sleep(300);
  await fight('ch3-mimic'); await fight('ch3-mimic');
  await use(5, 11, 'up');           // the Anvil of Proof (trial)
  log('trial', R.flag('ch3:trial'), 'Logic', R.hero().stats.Logic);
  await at(11, 9, 'up'); await halt('ch3-boss'); await walk('up'); // the Bellows Wyrm
  log('boss', R.flag('ch3:boss'), 'Artifice', R.hero().stats.Artifice);
  await use(11, 4, 'up');           // relight the Lumen -> finale -> report
  log('restored', R.flag('ch3:restored'), 'quest', R.quests.questLine(), 'map', where());
  if (!R.flag('ch3:boss') || !R.flag('ch3:restored') || !R.quests.isDone('ch3-main')) throw new Error('Chapter 3 finale did not complete');
  for (const id of ['ch3-times-as-tall','ch3-tens-of-tens','ch3-ingot-grid','ch3-great-anvil']) if (!R.flag(`lesson:${id}`)) throw new Error(`Missing lesson ${id}`);
  await halt('ch3-finale');
  const h = R.hero(), w = R.G.save.world;
  log('SUMMARY', JSON.stringify({ lv: h.level, hp: `${h.hp}/${h.maxHp}`, glimmer: h.glimmer, stats: h.stats, powers: h.powers,
    quests: Object.fromEntries(Object.entries(w.quests).map(([k, v]) => [k, v.status])), counters: w.counters, checks: bot.stats.checks, battles: bot.stats.battles, riddles: bot.stats.riddles }));
  function key(code) { bot.key(code); }
};
