// Chapter 2 playthrough (Brightwater Docks), from the #ch2 demo link:
//   SCENARIO=ch2 TIMEOUT=900000 node scripts/playtest.mjs
// Plays like a careful kid: all four lessons, the safe and the old boat (dice), the shop,
// battles with every foe, the Customs House trial, Wim's ledger, the Kraken, the finale and the report.
// Screenshots: SNAP=ch2-docks,ch2-wharf,ch2-hold,hand,battle-Tally_Crab,riddle:ch2add,boss1,boss2,report ...
(window.__botScenarios ??= {}).ch2 = async bot => {
  const { $, $$, vis, log, halt, at, use, walk, fight, sleep, custom } = bot;
  const R = () => bot.R;
  const label = b => b.querySelector('.ml')?.textContent || '';

  // Battle commands, in the order a careful player would try them (eat a bun when low).
  const PREFER = ['Ledger Sight', 'Shell Read', 'Lantern Beam', 'Pry Plates', 'Head Count', 'Sever Tentacle', 'Weigh the Claim', 'True Total', 'Break the seal'];
  custom.menu = items => {
    const h = R().hero(), live = items.filter(b => !b.disabled);
    const bun = live.find(b => label(b).startsWith('Honey Bun'));
    if (bun) return bun;
    if (h.hp < h.maxHp * 0.4 && h.items.bun > 0) { const it = live.find(b => label(b).startsWith('Items')); if (it) return it; }
    for (const p of PREFER) { const b = live.find(x => label(x).startsWith(p)); if (b) return b; }
    return live.find(b => !/^(Items|Check|Run)/.test(label(b))) || live[0];
  };
  // Cards: pick the one whose value is exactly the foe's health (a Perfect Strike).
  custom.hand = async () => {
    await halt('hand');
    const hp = Number($('#ehp [data-hp]')?.dataset.hp);
    const btns = $$('#hand [data-r]');
    const exact = btns.find(b => Number(b.querySelector('[data-v]')?.dataset.v) === hp);
    (exact || btns[0]).click();
    await sleep(600);
  };
  // Snapshots of each foe's battle, and of both boss phases.
  bot.handle = async () => {
    if (vis('#cmd') && vis('#ehp') && $$('#cmd .mbtn').length) {
      const name = $('#ehp .top b')?.textContent || '';
      const phase = /phase (\d)/.exec($('#ehp').textContent || '')?.[1];
      await halt(name === 'Ledger Kraken' ? `boss${phase}` : `battle-${name.replace(/\s+/g, '_')}`);
    }
    return false;
  };
  const where = () => `${R().world().def.id} (${R().G.save.world.x},${R().G.save.world.y})`;
  const need = (ok, what) => { if (!ok) throw new Error(`expected: ${what} at ${where()}`); };

  // ---------- Brightwater Docks ----------
  await halt('ch2-docks');
  log('quest:', R().quests.questLine());
  await use(12, 6, 'up');          // Marisol: the Harbormaster's Ledger (Ledger Sight)
  need(R().flag('lesson:ch2-ledger') && R().hero().powers.includes('Ledger Sight'), 'lesson 1 and Ledger Sight');
  await use(16, 4, 'up');          // the Harbormaster's Safe (Logic)
  await use(4, 14, 'up');          // Keeper Tobiah: Fog on the Water
  need(R().flag('lesson:ch2-fog'), 'lesson 2');
  await use(4, 5, 'up');           // Nettie's stall
  log('docks done; glimmer', R().hero().glimmer, 'buns', R().hero().items.bun, 'quest:', R().quests.questLine());
  await at(28, 11, 'right'); await walk('right');
  need(R().world().def.id === 'ch2-wharf', 'on the wharf');

  // ---------- The Long Wharf ----------
  await halt('ch2-wharf');
  await use(8, 8, 'right');        // the Loading Crane's rune gate
  need(R().flag('lesson:ch2-crane'), 'lesson 3');
  await fight('ch2wisp');
  await fight('ch2crab');
  await use(16, 13, 'up');         // chest on the sandbar
  await fight('ch2wispV');
  await use(18, 2, 'up');          // Old Ship Names (Lore)
  await fight('ch2brute');
  await use(29, 2, 'right');       // chest on the northeast sandbar
  await fight('ch2brute');
  log('wharf battles done; wins', R().counter('wins'), 'perfects', R().counter('perfects'), 'lv', R().hero().level, 'hp', `${R().hero().hp}/${R().hero().maxHp}`);
  await use(39, 6, 'up');          // the Customs House trial
  need(R().flag('ch2:trial'), 'trial passed');
  log('after trial: Logic', R().hero().stats.Logic, 'quest:', R().quests.questLine());
  await at(1, 8, 'left'); await walk('left');
  need(R().world().def.id === 'ch2-docks', 'back in town');

  // ---------- Back in town: Wim, then Pell ----------
  await use(9, 6, 'up');           // Balance the Books
  need(R().quests.isDone('ch2-books'), 'Balance the Books done');
  await use(16, 12, 'left');       // Pell: the Leaky Hold (checkpoint)
  need(R().flag('lesson:ch2-hold'), 'lesson 4');
  await at(16, 13, 'down'); await walk('down');
  need(R().world().def.id === 'ch2-hold', 'in the hold');

  // ---------- The hold ----------
  await halt('ch2-hold');
  await fight('ch2rat');
  await fight('ch2rat');
  await fight('ch2rat');
  log('rats done; hp', `${R().hero().hp}/${R().hero().maxHp}`, 'buns', R().hero().items.bun);
  await at(11, 8, 'up'); await walk('up'); // the Ledger Kraken
  need(R().flag('ch2:boss'), 'Kraken defeated');
  await use(11, 4, 'up');          // take the Brightwater Lumen
  need(R().flag('ch2:lumen'), 'Lumen taken');
  await at(11, 14, 'down'); await walk('down');
  need(R().world().def.id === 'ch2-docks', 'back on the quay');
  await use(4, 14, 'up');          // Tobiah: the finale and the report
  need(R().flag('ch2:restored'), 'lighthouse restored');
  await halt('finale');
  log('quest:', R().quests.questLine());
  const h = R().hero(), w = R().G.save.world;
  log('SUMMARY', JSON.stringify({ lv: h.level, glimmer: h.glimmer, insp: h.inspiration, stats: h.stats, powers: h.powers,
    quests: Object.fromEntries(Object.entries(w.quests).map(([k, v]) => [k, v.status])), counters: w.counters, checks: bot.stats.checks, riddles: bot.stats.riddles }));
};
