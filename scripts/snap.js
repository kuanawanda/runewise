// Drives the prototypes to one mid-level state for a screenshot. window.__SNAP picks which.
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  for (let i = 0; i < 200 && !window.__rw; i++) await sleep(50);
  const RW = window.__rw, which = window.__SNAP;
  if (which === 'reading') {
    location.hash = 'reading'; await sleep(400); $('#ready').click(); await sleep(400);
    $('.s[data-id="s1"]').click(); $('#cite').click(); await sleep(1800);
    $('#hint').click(); await sleep(100); $('#hint').click(); await sleep(300);
    $('.s[data-id="s3"]').click();
  } else if (which === 'algebra') {
    RW.S.learner.skills.linearSolve.tier = 3;
    location.hash = 'algebra'; await sleep(500);
    $('.move[data-k="distribute"]').click(); $('#apply').click(); await sleep(300);
    const q = window.__rwEq();
    $('#eqIn').value = `${q.group.k}x + ${q.group.c} = ${RW.algebra.fmtLin(q.R)}`.replace('+ -', '- ');
    $('#check').click(); await sleep(250);
    window.scrollTo(0, 420);
  } else if (which === 'lore') {
    RW.S.learner.skills.geography.tier = window.__SNAP_TIER || 2;
    location.hash = 'lore'; await sleep(500);
    const cards = $$('.tl-cards .ev').map(b => ({ id: b.dataset.id, y: -Number(b.querySelector('.yr').textContent.match(/\d+/)[0]) }));
    const want = [...cards].sort((a, b) => a.y - b.y).map(c => c.id);
    for (let i = 0; i < want.length; i++) { const cur = $$('.tl-cards .ev').map(b => b.dataset.id); if (cur[i] !== want[i]) { $(`.ev[data-id="${want[i]}"]`).click(); $$('.tl-cards .ev')[i].click(); } }
    $('#lock').click(); await sleep(3000);
    for (const row of $$('.srcrow')) { const c = RW.riverValleys.SOURCE_CARDS.find(x => x.label === row.querySelector('span').textContent); $(`.seg button[data-c="${c.id}"][data-b="${c.bin}"]`).click(); }
    $('#lock').click(); await sleep(3200);
    const egypt = $('#r-egypt'); egypt.value = 'nile'; egypt.dispatchEvent(new Event('change'));
    window.scrollTo(0, 560);
  }
  console.log('SNAP ready', which);
})();
