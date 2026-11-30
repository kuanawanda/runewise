/** The Chronicler's report at the end of a chapter: what a parent or teacher would see. */
import { GRADE4 } from '../../content/campaign';
import { GEAR, gearDef, TALENTS } from '../../hero/hero';
import { SKILLS, type SkillId } from '../../learning/skills';
import { $, esc } from '../../ui/markup';
import { G, counter, hero, learner, playMinutes } from '../state';
import { currentChapter, nextOnRoad, type ChapterModule } from '../chapters';

export function showReport(chapter: ChapterModule | undefined = currentChapter()): Promise<void> {
  const el = $('#end');
  const prev = G.mode;
  G.mode = 'end';
  $('#hud').hidden = true;
  const h = hero(), L = learner();
  const mins = playMinutes();
  const skills = (chapter?.report.skills ?? (['simplify', 'addLike', 'addUnlike'] as SkillId[])).map(k => {
    const s = L.skills[k];
    const older = s.correct > s.independentCorrect + s.assistedCorrect;
    return `<div class="srow stack"><div class="r"><b>${SKILLS[k].label}</b><span class="dim num">Tier ${s.tier} · ${s.correct} of ${s.attempts} solved · ${s.hintsUsed} hints</span></div><div class="dim small">${s.independentCorrect} independently · ${s.assistedCorrect} with support or retry${older ? ' · older results have no detailed breakdown' : ''}</div><div class="meter"><span style="width:${Math.round(s.mastery * 100)}%"></span></div></div>`;
  }).join('');
  const nextMod = chapter ? nextOnRoad(chapter) : undefined;
  const next = GRADE4.chapters.filter(c => c.road === (chapter?.road ?? 'math'))[chapter?.n ?? 1] ?? GRADE4.chapters[1]!;
  el.hidden = false;
  el.innerHTML = `<div class="eyebrow">Chronicler’s report · Grade ${chapter?.grade ?? 4}, ${esc(chapter?.region ?? 'Whisperwood')}</div><h1>${esc(chapter?.report.heading ?? 'The Lumen shines again')}</h1>
    <p>${esc(h.name)} finished <b>${esc(chapter?.title ?? 'The First Shard')}</b>, with about ${mins} minute${mins > 1 ? 's' : ''} of play so far. In the full game, a summary like this goes to a parent or teacher.</p>
    <div class="report">
      <div class="card"><h4>Learning</h4><div class="num">${counter('riddles')} riddle${counter('riddles') === 1 ? '' : 's'} · ${counter('firstTry')} right first try</div><div class="num">${counter('hints')} hints used</div><div class="num">${counter('perfects')} Perfect Strike${counter('perfects') === 1 ? '' : 's'}</div><div class="num">${counter('lessons')} lesson${counter('lessons') === 1 ? '' : 's'}${counter('defeats') ? ` · ${counter('defeats')} retaken after a defeat` : ''}</div></div>
      <div class="card"><h4>Growth</h4><div class="num">Level ${h.level} · Logic ${h.stats.Logic} · Grit ${h.stats.Grit}</div><div>Talents: ${h.talents.map(t => TALENTS[t].name).join(', ') || 'none yet'}</div></div>
      <div class="card"><h4>Adventure</h4><div class="num">${counter('wins')} battle${counter('wins') === 1 ? '' : 's'} won</div><div class="num">Dice: ${counter('checksPassed')} passed, ${counter('checksFailed')} failed${counter('crits') ? `, ${counter('crits')} natural 20s` : ''}</div><div class="num">Glimmer: ${counter('glimmerEarned')} earned, ${counter('glimmerSpent')} spent</div><div>Gear: ${h.owned.filter(g => !g.startsWith('cape')).map(g => gearDef(g).name).join(', ') || 'none'}</div></div>
      <div class="card wide"><h4>Skills</h4><p class="dim small">Bars are practice estimates used to choose riddles, not mastery scores. Independent answers raise the estimate; supported completion does not. Older saves retain their previous estimate. Trial rewards mark adventure progress.</p>${skills}</div>
      <div class="card wide"><h4>Next on this road</h4><div><b>${esc(nextMod?.region ?? next.region)}</b>: ${esc(next.focus)} <span class="dim">(${esc(next.standards)})</span>${nextMod ? ' · <span class="hl">Open now: travel there from the map (M)</span>' : ''}</div></div>
    </div>
    <div class="qrow center"><button type="button" class="bigbtn" id="keepGoing">Keep exploring</button><button type="button" class="qbtn" id="toTitle">Back to title</button></div>`;
  return new Promise(res => {
    ($('#keepGoing') as HTMLButtonElement).onclick = () => { el.hidden = true; $('#hud').hidden = false; G.mode = prev === 'end' ? 'explore' : 'explore'; res(); };
    ($('#toTitle') as HTMLButtonElement).onclick = () => location.reload();
  });
}
