/** The Chronicler's report at the end of a chapter: what a parent or teacher would see. */
import { GRADE4 } from '../../content/campaign';
import { GEAR, TALENTS } from '../../hero/hero';
import { SKILLS, type SkillId } from '../../learning/skills';
import { $, esc } from '../../ui/markup';
import { G, counter, hero, learner, playMinutes } from '../state';

export function showReport(): Promise<void> {
  const el = $('#end');
  const prev = G.mode;
  G.mode = 'end';
  $('#hud').hidden = true;
  const h = hero(), L = learner();
  const mins = playMinutes();
  const skills = (['simplify', 'addLike', 'addUnlike'] as SkillId[]).map(k => {
    const s = L.skills[k];
    return `<div class="srow stack"><div class="r"><b>${SKILLS[k].label}</b><span class="dim num">Tier ${s.tier} · ${s.correct} of ${s.attempts} solved · ${s.hintsUsed} hints</span></div><div class="meter"><span style="width:${Math.round(s.mastery * 100)}%"></span></div></div>`;
  }).join('');
  const next = GRADE4.chapters[1]!;
  el.hidden = false;
  el.innerHTML = `<div class="eyebrow">Chronicler’s report · Grade 4, Chapter 1</div><h1>The Lumen shines again</h1>
    <p>${esc(h.name)} finished <b>The First Shard</b> in about ${mins} minute${mins > 1 ? 's' : ''} of play. In the full game, a summary like this goes to a parent or teacher.</p>
    <div class="report">
      <div class="card"><h4>Learning</h4><div class="num">${counter('riddles')} riddle${counter('riddles') === 1 ? '' : 's'} · ${counter('firstTry')} right first try</div><div class="num">${counter('hints')} hints used</div><div class="num">${counter('perfects')} Perfect Strike${counter('perfects') === 1 ? '' : 's'}</div><div class="num">${counter('lessons')} lesson${counter('lessons') === 1 ? '' : 's'}${counter('defeats') ? ` · ${counter('defeats')} retaken after a defeat` : ''}</div></div>
      <div class="card"><h4>Growth</h4><div class="num">Level ${h.level} · Logic ${h.stats.Logic} · Grit ${h.stats.Grit}</div><div>Talents: ${h.talents.map(t => TALENTS[t].name).join(', ') || 'none yet'}</div></div>
      <div class="card"><h4>Adventure</h4><div class="num">${counter('wins')} battle${counter('wins') === 1 ? '' : 's'} won</div><div class="num">Dice: ${counter('checksPassed')} passed, ${counter('checksFailed')} failed${counter('crits') ? `, ${counter('crits')} natural 20s` : ''}</div><div class="num">Glimmer: ${counter('glimmerEarned')} earned, ${counter('glimmerSpent')} spent</div><div>Gear: ${h.owned.filter(g => !g.startsWith('cape')).map(g => GEAR[g].name).join(', ') || 'none'}</div></div>
      <div class="card wide"><h4>Skills</h4>${skills}</div>
      <div class="card wide"><h4>Next in the Grade 4 campaign</h4><div><b>Chapter ${next.n} · ${esc(next.region)}</b>: ${esc(next.focus)} <span class="dim">(${esc(next.standards)})</span></div></div>
    </div>
    <div class="qrow center"><button type="button" class="bigbtn" id="keepGoing">Keep exploring</button><button type="button" class="qbtn" id="toTitle">Back to title</button></div>`;
  return new Promise(res => {
    ($('#keepGoing') as HTMLButtonElement).onclick = () => { el.hidden = true; $('#hud').hidden = false; G.mode = prev === 'end' ? 'explore' : 'explore'; res(); };
    ($('#toTitle') as HTMLButtonElement).onclick = () => location.reload();
  });
}
