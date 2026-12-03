/**
 * The map (M). Two zoom levels:
 *  - Region: the chapter's maps drawn from the real tile data, with lesson
 *    checkpoints you can fast-travel to once they're done.
 *  - Realm: the whole grade. Each subject is a road out of the home town, with
 *    its chapters in order; every road ends at the finale dungeon.
 */
import { GRADE4, ROADS, type Chapter, type RoadId } from '../../content/campaign';
import { LESSONS } from '../../content/lessons';
import { FOOTPRINT, MAPS, type MapDef } from '../../content/maps';
import { CHAPTERS, currentChapter, travelTo, unlocked, type ChapterModule } from '../chapters';
import { terrainOf } from '../../content/terrain';
import type { StatId } from '../../learning/skills';
import { $, esc } from '../../ui/markup';
import { sfx } from '../audio';
import { lessonDone } from '../lessons';
import { propState } from '../propState';
import { G, flag, hero, world } from '../state';
import { openPanel, tabs } from './panels';

/* ---------- region view ---------- */

const T = 10; // minimap pixels per tile

const PROP_COLOR: Partial<Record<string, string>> = {
  tree: '#2a6b35', pine: '#235c33', bush: '#3f9a45', rock: '#8a8798', stump: '#8a5a2e', fence: '#a8743f', well: '#8f8a9c', sign: '#a8743f', board: '#a8743f',
  house: '#c0504d', bakery: '#d98a3d', elderhouse: '#5b6bc0', pedestal: '#efe9ff', shrine: '#8f8ca8', shrineLit: '#79e4ff', chest: '#f5c451', chestOpen: '#7a5a3a',
  crystals: '#7fe8dc', bridge: '#a8743f', bridgeBroken: '#6a4a2a', thicket: '#3c5a2a', glowcap: '#ffe08a', monolith: '#9a97b4', runebox: '#b48cf0', runeboxOpen: '#6a5a8a',
  runegate: '#a98ae0', runegateOpen: '#79e4ff', caveMouth: '#2a2340',
};
let LAYOUT: ChapterModule['minimap'] = [];
let SPOTS: ChapterModule['lessonSpots'] = {};
const W_PX = 1160, H_PX = 270;

function drawRegion(cv: HTMLCanvasElement): void {
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, W_PX, H_PX);
  // exits between maps
  g.strokeStyle = '#e8e4ff88'; g.lineWidth = 3; g.setLineDash([6, 6]);
  const seg = (a: [number, number], b: [number, number]): void => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  for (const L of LAYOUT) for (const e of MAPS[L.id]!.exits) {
    const to = LAYOUT.find(l => l.id === e.to);
    if (to && L.id < e.to) seg([L.x + (e.x + 0.5) * T, L.y + (e.y + 0.5) * T], [to.x + (e.tx + 0.5) * T, to.y + (e.ty + 0.5) * T]);
  }
  g.setLineDash([]);
  for (const L of LAYOUT) {
    const m = MAPS[L.id]!;
    g.fillStyle = '#0b0d2a'; g.fillRect(L.x - 4, L.y - 4, m.w * T + 8, m.h * T + 8);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { g.fillStyle = terrainOf(m.ground[y]![x]).color; g.fillRect(L.x + x * T, L.y + y * T, T, T); }
    for (const p of m.props) {
      const k = propState(p);
      if (!k) continue;
      const col = PROP_COLOR[k] ?? '#888';
      const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
      g.fillStyle = col;
      if (w > 1) { g.fillRect(L.x + p.x * T + 1, L.y + p.y * T + 1, w * T - 2, h * T - 2); continue; }
      const cx = L.x + (p.x + 0.5) * T, cy = L.y + (p.y + 0.5) * T;
      if (k === 'tree' || k === 'pine' || k === 'bush') { g.beginPath(); g.arc(cx, cy, T * 0.48, 0, 7); g.fill(); }
      else if (k === 'glowcap') { g.beginPath(); g.arc(cx, cy, T * 0.28, 0, 7); g.fill(); }
      else if (k === 'chest' || k === 'runegate' || k === 'runegateOpen') { g.fillRect(cx - T * 0.4, cy - T * 0.4, T * 0.8, T * 0.8); g.strokeStyle = '#1b1530'; g.lineWidth = 1.5; g.strokeRect(cx - T * 0.4, cy - T * 0.4, T * 0.8, T * 0.8); }
      else g.fillRect(cx - T * 0.35, cy - T * 0.35, T * 0.7, T * 0.7);
    }
    for (const n of m.npcs) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(L.x + (n.x + 0.5) * T, L.y + (n.y + 0.5) * T, T * 0.42, 0, 7); g.fill(); g.strokeStyle = '#1b1530'; g.lineWidth = 2; g.stroke(); }
    const bs = m.boss;
    if (bs && !flag(bs.flag)) { g.fillStyle = '#ff5d8f'; g.beginPath(); g.arc(L.x + (bs.x + 0.5) * T, L.y + (bs.y + 0.5) * T, T * 0.9, 0, 7); g.fill(); g.strokeStyle = '#1b1530'; g.lineWidth = 2; g.stroke(); }
    if (!L.seen()) {
      g.fillStyle = '#0b0d2ae6'; g.fillRect(L.x, L.y, m.w * T, m.h * T);
      g.fillStyle = '#847fae'; g.font = '700 42px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.fillText('?', L.x + (m.w * T) / 2, L.y + (m.h * T) / 2 + 14);
    }
    g.fillStyle = '#f5c451'; g.font = '700 17px Cinzel, Georgia, serif'; g.textAlign = 'left';
    g.fillText(L.seen() ? m.name : '???', L.x, L.y - 12);
  }
}

const pct = (px: number, total: number): string => `${((100 * px) / total).toFixed(3)}%`;
function spotStyle(map: string, x: number, y: number): string {
  const L = LAYOUT.find(l => l.id === map)!;
  return `left:${pct(L.x + (x + 0.5) * T, W_PX)};top:${pct(L.y + (y + 0.5) * T, H_PX)}`;
}

function regionHtml(): string {
  const w = world();
  const labels = currentChapter()?.lessonLabels ?? {};
  const info = (id: string) => labels[id] ?? LESSONS[id]!;
  const lessons = Object.entries(SPOTS).filter(([id]) => labels[id] || LESSONS[id]);
  const badges = lessons.map(([id, s], i) => {
    const L = info(id), lit = lessonDone(id), seen = LAYOUT.find(l => l.id === s.map)!.seen();
    if (!seen) return '';
    return `<button type="button" class="mmbadge ${lit ? 'lit' : ''}" data-lesson="${id}" style="${spotStyle(s.map, s.x, s.y)}" title="${esc(L.title)}">${i + 1}</button>`;
  }).join('');
  const cp = G.save.checkpoint;
  const list = lessons.map(([id], i) => {
    const L = info(id), lit = lessonDone(id);
    return `<li class="${lit ? 'lit' : ''}"><b class="n">${i + 1}</b> <b>${esc(L.title)}</b> <span class="dim">${esc(L.place)}</span>${cp?.id === id ? ' <span class="tag cp">Checkpoint</span>' : ''}${lit ? ` <button type="button" class="qbtn" data-go="${id}">Travel</button>` : ' <span class="dim small">not yet</span>'}</li>`;
  }).join('');
  return `<div class="mmwrap"><canvas id="mmCanvas" width="${W_PX}" height="${H_PX}"></canvas>
      ${badges}<div class="mmhero" style="${spotStyle(w.map, w.x, w.y)}" aria-label="You are here"></div></div>
    <div class="mmkey small"><span><i class="k hero"></i>You</span><span><i class="k npc"></i>People</span><span><i class="k lit"></i>Lesson done (fast travel)</span><span><i class="k gate"></i>Lesson waiting</span><span><i class="k chest"></i>Chest</span><span><i class="k boss"></i>Boss</span></div>
    <ol class="mmlist">${list}</ol>
    <p class="dim small">${esc(currentChapter()?.checkpointNote ?? 'Every lesson is a checkpoint. If you lose a battle, you wake up at your last checkpoint and go over that lesson again, told a different way. Glimmer, items and progress since then rewind; what you learned doesn’t.')}</p>`;
}

/* ---------- realm view ---------- */

interface Node { x: number; y: number; chapter?: Chapter }
/** Each road's course from the hub up to the Spire; chapters are spaced evenly along it. */
const COURSE: Record<RoadId, [number, number][]> = {
  reading: [[590, 580], [330, 545], [170, 430], [140, 290], [240, 175], [470, 105]],
  history: [[620, 560], [500, 470], [440, 360], [455, 245], [560, 140]],
  science: [[660, 560], [780, 470], [840, 360], [825, 245], [720, 140]],
  math: [[690, 580], [950, 545], [1110, 430], [1140, 290], [1040, 175], [810, 105]],
};
const HUB: [number, number] = [640, 585], SPIRE: [number, number] = [640, 92];

/** Points at equal distances along a polyline (ends excluded). */
function spaced(pts: [number, number][], n: number): [number, number][] {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]));
  const total = seg.reduce((a, b) => a + b, 0), out: [number, number][] = [];
  for (let k = 1; k <= n; k++) {
    let d = (total * k) / (n + 1), i = 0;
    while (d > seg[i]! && i < seg.length - 1) d -= seg[i++]!;
    const t = d / seg[i]!, a = pts[i]!, b = pts[i + 1]!;
    out.push([Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)]);
  }
  return out;
}
function roadNodes(road: RoadId): Node[] {
  const chs = GRADE4.chapters.filter(c => c.road === road);
  return spaced(COURSE[road], chs.length).map(([x, y], i) => ({ x, y, chapter: chs[i] }));
}
/** Smooth path through points (Catmull-Rom as cubic Béziers). */
function smooth(pts: [number, number][]): string {
  let d = `M${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]!.toFixed(1)} ${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)} ${c2[1]!.toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

const moduleFor = (c: Chapter): ChapterModule | undefined => CHAPTERS.find(m => m.grade === GRADE4.grade && m.road === c.road && m.n === c.n);
function realmSvg(sel: string): string {
  const cur = currentChapter();
  const here = GRADE4.chapters.find(c => moduleFor(c) === cur)?.id ?? 'math-1';
  let roads = '', nodes = '';
  for (const r of ROADS) {
    const ns = roadNodes(r.id);
    const path = smooth([HUB, ...ns.map(n => [n.x, n.y] as [number, number]), SPIRE]);
    const r0 = ns.length > 6 ? 21 : 26;
    roads += `<path d="${path}" stroke="#1b1530" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${path}" stroke="${r.color}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".85"/><path d="${path}" stroke="#ffffff" stroke-width="2" fill="none" stroke-dasharray="2 12" stroke-linecap="round" opacity=".55"/>`;
    for (const n of ns) {
      const c = n.chapter;
      if (!c) { nodes += `<g class="slot"><circle cx="${n.x}" cy="${n.y}" r="15" fill="#14122a" stroke="${r.color}" stroke-width="3" stroke-dasharray="4 4"/><text x="${n.x}" y="${n.y + 34}" class="sl">unit to plan</text></g>`; continue; }
      const play = !!moduleFor(c);
      const building = !play && c.status === 'building';
      nodes += `<g class="node ${play ? 'play' : 'plan'} ${c.id === sel ? 'sel' : ''}" data-ch="${c.id}" tabindex="0" role="button" aria-label="${esc(r.name)} chapter ${c.n}, ${esc(c.region)}">
        ${c.id === here ? `<circle cx="${n.x}" cy="${n.y}" r="${r0 + 12}" fill="${r.color}" opacity=".25" class="halo"/>` : ''}
        <circle cx="${n.x + 3}" cy="${n.y + 4}" r="${r0}" fill="#07061a"/>
        <circle cx="${n.x}" cy="${n.y}" r="${r0}" fill="${play ? r.color : building ? '#5a5690' : '#3a3766'}" stroke="#1b1530" stroke-width="4"${building ? ` stroke-dasharray="6 4"` : ''}/>
        <text x="${n.x}" y="${n.y + 8}" class="cn" fill="${play ? '#1b1530' : '#b9b4de'}">${c.n}</text>
        <text x="${n.x}" y="${n.y + r0 + 19}" class="rn">${esc(c.region)}</text></g>`;
    }
  }
  const req = Object.entries(GRADE4.finale.requires) as [StatId, number][];
  const h = hero();
  const reqTxt = req.map(([s, v]) => `<tspan class="${h.stats[s] >= v ? 'met' : ''}">${s} ${v}</tspan>`).join('<tspan> · </tspan>');
  return `<svg viewBox="0 0 1280 640" class="realm" role="img" aria-label="Grade ${GRADE4.grade} realm map">
    <defs><radialGradient id="sea" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#26307a"/><stop offset="1" stop-color="#11143e"/></radialGradient></defs>
    <rect width="1280" height="640" fill="url(#sea)"/>
    <path d="M120 600 C60 470 70 260 170 150 C260 50 460 30 640 30 C820 30 1020 50 1110 150 C1210 260 1220 470 1160 600 C1000 640 280 640 120 600Z" fill="#3f7f4a" stroke="#1b1530" stroke-width="6"/>
    <path d="M120 600 C60 470 70 260 170 150 C200 120 230 100 260 86 C180 200 160 420 230 600Z" fill="#2f6a3c" opacity=".7"/>
    <path d="M300 590 C380 560 520 560 640 610 C760 560 900 560 980 590" fill="none" stroke="#5aa25a" stroke-width="3" opacity=".6"/>
    ${scenery()}
    ${roads}
    ${nodes}
    <g class="spire"><path d="M${SPIRE[0]} ${SPIRE[1] - 70} L${SPIRE[0] + 34} ${SPIRE[1] + 26} L${SPIRE[0] - 34} ${SPIRE[1] + 26}Z" fill="#8a96aa" stroke="#1b1530" stroke-width="5"/>
      <path d="M${SPIRE[0]} ${SPIRE[1] - 70} L${SPIRE[0] - 8} ${SPIRE[1] + 26} L${SPIRE[0] - 34} ${SPIRE[1] + 26}Z" fill="#5a6478"/>
      <path d="M${SPIRE[0] - 4} ${SPIRE[1] - 40} L${SPIRE[0] + 6} ${SPIRE[1] - 14} L${SPIRE[0] - 2} ${SPIRE[1] + 4} L${SPIRE[0] + 8} ${SPIRE[1] + 22}" stroke="#1b1530" stroke-width="3" fill="none"/>
      <text x="${SPIRE[0]}" y="${SPIRE[1] + 52}" class="rn big">${esc(GRADE4.finale.name)}</text>
      <text x="${SPIRE[0]}" y="${SPIRE[1] + 72}" class="req">Doors need ${reqTxt}</text></g>
    <g class="hub"><rect x="${HUB[0] - 34}" y="${HUB[1] - 18}" width="68" height="34" rx="4" fill="#d98a3d" stroke="#1b1530" stroke-width="4"/><path d="M${HUB[0] - 42} ${HUB[1] - 16} L${HUB[0]} ${HUB[1] - 44} L${HUB[0] + 42} ${HUB[1] - 16}Z" fill="#c0504d" stroke="#1b1530" stroke-width="4"/>
      <text x="${HUB[0]}" y="${HUB[1] + 42}" class="rn big">${esc(GRADE4.hub)} · home</text></g>
    <g class="legend">${ROADS.map((r, i) => i < 2
      ? `<g transform="translate(36 ${i % 2 ? 620 : 596})"><rect width="22" height="10" y="-9" rx="3" fill="${r.color}" stroke="#1b1530" stroke-width="2"/><text x="30" class="lg">${esc(r.name)} · ${esc(r.subject)} (${r.stat})</text></g>`
      : `<g transform="translate(1244 ${i % 2 ? 620 : 596})"><rect width="22" height="10" x="-22" y="-9" rx="3" fill="${r.color}" stroke="#1b1530" stroke-width="2"/><text x="-30" class="lg end">${esc(r.name)} · ${esc(r.subject)} (${r.stat})</text></g>`).join('')}</g>
  </svg>`;
}

/** Hills, woods and water so the realm reads as a place, not a diagram. */
function scenery(): string {
  const tree = (x: number, y: number, r = 9): string => `<circle cx="${x}" cy="${y + 3}" r="${r}" fill="#1b1530"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2f7a3a"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 2.6}" fill="#4fae4f"/>`;
  const hill = (x: number, y: number, w: number, h: number): string => `<path d="M${x - w} ${y} Q${x} ${y - h * 2} ${x + w} ${y}Z" fill="#6a8a5a" stroke="#1b1530" stroke-width="4"/><path d="M${x - w * .2} ${y - h * .9} Q${x + w * .3} ${y - h * .8} ${x + w} ${y}" fill="none" stroke="#4a6a3e" stroke-width="3"/>`;
  const peak = (x: number, y: number, s: number): string => `<path d="M${x - s} ${y} L${x} ${y - s * 1.4} L${x + s} ${y}Z" fill="#8a86a6" stroke="#1b1530" stroke-width="4"/><path d="M${x - s * .32} ${y - s * .95} L${x} ${y - s * 1.4} L${x + s * .32} ${y - s * .95} L${x + s * .1} ${y - s * .8} L${x - s * .12} ${y - s * .9}Z" fill="#f4f1ff"/>`;
  let out = '';
  out += peak(572, 118, 30) + peak(708, 118, 34) + peak(522, 124, 20) + peak(760, 126, 22);
  out += hill(330, 330, 60, 34) + hill(950, 340, 64, 30) + hill(640, 300, 70, 26);
  out += `<path d="M560 470 C600 440 690 440 720 470 C740 500 690 520 640 520 C590 520 545 500 560 470Z" fill="#3f86d6" stroke="#1b1530" stroke-width="4"/><path d="M590 470 q20 -8 40 0" stroke="#9fd0ff" stroke-width="3" fill="none"/>`;
  for (const [x, y] of [[250, 250], [270, 270], [235, 285], [1020, 250], [1045, 275], [1000, 290], [430, 520], [455, 540], [830, 520], [855, 500], [300, 450], [985, 455], [160, 470], [1120, 470], [400, 230], [880, 230]] as const) out += tree(x, y);
  return out;
}

function chapterInfo(id: string): string {
  const c = GRADE4.chapters.find(x => x.id === id)!;
  const road = ROADS.find(r => r.id === c.road);
  const mod = moduleFor(c), open = mod && unlocked(mod), here = mod && mod === currentChapter();
  const tag = mod ? (here ? 'You are here' : open ? `<button type="button" class="qbtn" data-travel="${mod.id}">Travel here</button>` : 'Finish the chapter before it to open') : c.status === 'building' ? 'Being built' : 'Planned';
  return `<div class="r"><b>${esc(road?.name ?? '')} ${c.n} · ${esc(c.region)}: ${esc(c.title)}</b><span class="tag">${tag}</span></div>
    <div class="small">${road ? `<span style="color:${road.color}">${esc(road.name)}</span> · ` : ''}${esc(c.focus)} <span class="dim">(${esc(c.standards)}, about ${c.weeks} weeks; raises ${c.stats.join(', ')})</span></div>`;
}

function realmHtml(sel: string): string {
  return `<div class="realmwrap">${realmSvg(sel)}</div><div class="realminfo">${chapterInfo(sel)}</div>
    <p class="dim small">A draft of how a grade could fit together: each subject is its own road, so a class can be in its fractions unit and its poetry unit at the same time. Roads open independently and all meet at the Spire, whose doors need stats from every road. Dashed circles are units still to plan.</p>`;
}

/* ---------- panel ---------- */

let realmSel = 'math-1';
export function openMap(start: 'region' | 'realm' = 'region'): Promise<void> {
  let goLesson: string | null = null, goChapter: ChapterModule | null = null;
  const cur = currentChapter();
  LAYOUT = cur?.minimap ?? [];
  realmSel = GRADE4.chapters.find(c => moduleFor(c) === cur)?.id ?? realmSel;
  SPOTS = cur?.lessonSpots ?? {};
  return openPanel((el, close) => {
    el.classList.add('mappanel');
    tabs(el, [['region', cur ? `${cur.region}` : 'Region'], ['realm', `Grade ${GRADE4.grade} realm`]], start, tab => (tab === 'region' ? regionHtml() : realmHtml(realmSel)), (tab, rerender) => {
      if (tab === 'region') {
        drawRegion(el.querySelector('#mmCanvas') as HTMLCanvasElement);
        const go = (id: string): void => {
          if (!lessonDone(id)) return;
          goLesson = id; sfx('ok'); el.classList.remove('mappanel'); close();
        };
        el.querySelectorAll<HTMLButtonElement>('[data-go]').forEach(b => (b.onclick = () => go(b.dataset.go!)));
        el.querySelectorAll<HTMLButtonElement>('.mmbadge').forEach(b => (b.onclick = () => go(b.dataset.lesson!)));
      } else {
        el.querySelectorAll<SVGGElement>('[data-ch]').forEach(g => {
          const pick = (): void => { realmSel = g.dataset.ch!; sfx('blip'); rerender(); };
          g.addEventListener('click', pick);
          g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        });
        el.querySelectorAll<HTMLButtonElement>('[data-travel]').forEach(b => (b.onclick = () => { goChapter = CHAPTERS.find(m => m.id === b.dataset.travel) ?? null; sfx('ok'); el.classList.remove('mappanel'); close(); }));
      }
    }, () => { el.classList.remove('mappanel'); close(); }, 'Map');
  }).then(async () => {
    $('#panel').classList.remove('mappanel');
    if (goChapter) { await travelTo(goChapter); return; }
    if (!goLesson) return;
    const s = SPOTS[goLesson]!;
    G.mode = 'script';
    await G.hooks.goMap!(s.map, s.x, s.y, s.dir);
    G.mode = 'explore';
  });
}
