/**
 * Lessons are written in Markdown under curriculum/ so teachers and parents can
 * read and edit them on GitHub. This module parses them into scripts the game
 * plays. The format is described in curriculum/README.md; the unit tests check
 * every file, so a typo fails CI instead of breaking the game.
 *
 *   ---
 *   id: true-names            (front matter: one "key: value" per line)
 *   skill: simplify
 *   ---
 *   # Heading
 *   Notes for reviewers (not shown in the game).
 *   ## Variant A · The honey recipe
 *   - **Wren:** A line of dialog. [3/4] is a fraction, *word* is highlighted, {name} is the hero.
 *   - **Riddle (simplify 6/8):** The prompt for a fixed riddle.
 *   - **Riddle (add 1/3 + 1/6):** Same or different denominators both work.
 *   - **Practice (simplify):** A riddle generated at the player's level.
 */
import { F, gcd, isSimplest, type Frac } from '../learning/fraction';
import { genSimplify, likeDen, twinPair } from '../learning/generators';
import type { Rng } from '../learning/rng';
import { addLikeRiddle, addUnlikeRiddle, simplifyRiddle, type Riddle } from '../learning/riddles';
import { SKILL_IDS, type SkillId, type Tier } from '../learning/skills';

/** Lessons parsed so far (see all() below); registering a format, generator or speaker clears it. */
let parsed: Record<string, Lesson> | null = null;

/** A fixed riddle written in a lesson, e.g. "simplify 6/8". `data` is whatever the spec parsed. */
export interface RiddleSpec { kind: string; data: Record<string, unknown>; make(): Riddle }

/**
 * Riddle formats lessons can use. Chapters add theirs with defineRiddleSpec,
 * e.g. /^multiply (\d+) x (\d+)$/ → a multiplication riddle. `parse` returns
 * the spec or an error message in plain words.
 */
export interface SpecFormat { example: string; test: RegExp; parse(m: RegExpMatchArray, src: string): RiddleSpec | string }
const FORMATS: SpecFormat[] = [];
export const defineRiddleSpec = (f: SpecFormat): void => { FORMATS.push(f); parsed = null; };
export const riddleFormats = (): string[] => FORMATS.map(f => f.example);

/** Practice riddles: one generator per skill, at the player's tier. Chapters add theirs with definePractice. */
const PRACTICE: Record<string, (tier: Tier, rng: Rng) => Riddle> = {};
export const definePractice = (skill: SkillId, gen: (tier: Tier, rng: Rng) => Riddle): void => { PRACTICE[skill] = gen; parsed = null; };

export type LessonStep =
  | { type: 'say'; who: string | null; text: string }
  | { type: 'riddle'; spec: RiddleSpec; prompt: string; source: string }
  | { type: 'practice'; skill: SkillId; prompt: string };

export interface LessonVariant { key: string; name: string; steps: LessonStep[] }

export interface Lesson {
  id: string;
  title: string;
  heading: string;
  chapter: number;
  order: number;
  skill: SkillId;
  standard: string;
  teaches: string;
  place: string;
  gate: string;
  checkpoint: boolean;
  /** Reviewer notes (Markdown) between the heading and the first variant. */
  notes: string;
  variants: LessonVariant[];
  file: string;
  /** Problems found while parsing; the tests fail on any. */
  errors: string[];
}

/** Display names in the Markdown → speaker ids in the game (null = narration). */
export const SPEAKERS: Record<string, string | null> = {
  Narrator: null, Echo: 'echo', Wren: 'wren', 'Elder Hollis': 'hollis', Hollis: 'hollis', Tamsin: 'tamsin',
  Fennick: 'fennick', 'Shrine Warden': 'warden', Warden: 'warden', Gloomshard: 'gloom', You: 'hero',
};
/** Chapters add the people in their lessons: defineSpeakers({ 'Harbormaster Marisol': 'ch2-harbor' }). */
export function defineSpeakers(names: Record<string, string | null>): void { Object.assign(SPEAKERS, names); parsed = null; }

const frac = (s: string): Frac | null => {
  const m = s.trim().match(/^(\d+)\/(\d+)$/);
  return m && Number(m[2]) > 0 ? F(Number(m[1]), Number(m[2])) : null;
};
const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);

export function parseSpec(src: string): RiddleSpec | string {
  const t = src.trim().replace(/\s+/g, ' ');
  for (const f of FORMATS) { const m = t.match(f.test); if (m) return f.parse(m, src); }
  return `don't know the riddle "${src}" (try ${FORMATS.map(f => `"${f.example}"`).join(', ')})`;
}

/** The riddle a spec describes, with the lesson's own title and prompt. */
export function buildRiddle(spec: RiddleSpec, title: string, prompt: string): Riddle {
  const base = spec.make();
  return { ...base, title, prompt: prompt || base.prompt };
}

/* ---- chapter 1's fraction formats ---- */
defineRiddleSpec({
  example: 'simplify 6/8', test: /^simplify (\d+\/\d+)$/,
  parse(m, src) {
    const given = frac(m[1]!);
    if (!given) return `bad fraction in "${src}"`;
    if (isSimplest(given)) return `${m[1]} is already in simplest form, so there's nothing to simplify`;
    return { kind: 'simplify', data: { given }, make: () => simplifyRiddle(given) };
  },
});
defineRiddleSpec({
  example: 'add 1/3 + 1/6', test: /^add (\d+\/\d+) \+ (\d+\/\d+)( over \d+)?( open)?$/,
  parse(m, src) {
    const a = frac(m[1]!), b = frac(m[2]!);
    if (!a || !b) return `bad fraction in "${src}"`;
    const D = m[3] ? Number(m[3].replace(' over ', '')) : a.d === b.d ? a.d : lcm(a.d, b.d);
    if (D % a.d || D % b.d) return `${D} is not a common denominator of ${a.d} and ${b.d}`;
    const open = !!m[4];
    return { kind: 'add', data: { a, b, D, open }, make: () => (a.d === b.d ? addLikeRiddle(a, b) : addUnlikeRiddle(a, b, D, !open)) };
  },
});

/** A "Practice" riddle: made fresh at the player's tier, so it's different every time. */
export function practiceFor(skill: SkillId, tier: Tier, rng: Rng): Riddle {
  const gen = PRACTICE[skill];
  if (!gen) throw new Error(`no practice generator for skill "${skill}" (definePractice)`);
  return gen(tier, rng);
}
definePractice('simplify', (tier, rng) => simplifyRiddle(genSimplify(tier, rng).given));
definePractice('addLike', (tier, rng) => {
  const D = likeDen(tier, rng), a = rng.int(1, D - 2), b = rng.int(1, D - 1 - a);
  return addLikeRiddle(F(a, D), F(b, D));
});
definePractice('addUnlike', (tier, rng) => {
  const D = rng.pick(tier === 1 ? [4, 6, 8] : [6, 8, 12]);
  const p = twinPair(D, rng.int(Math.ceil(D / 2), D), 1, rng); // related denominators only (grade 4 stretch)
  return addUnlikeRiddle(p.a, p.b, D, tier < 3);
});
export const hasPractice = (skill: string): boolean => !!PRACTICE[skill];

export function parseLesson(md: string, file = ''): Lesson {
  const errors: string[] = [];
  const text = md.replace(/\r\n/g, '\n');
  const fm: Record<string, string> = {};
  let body = text;
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fmMatch) {
    for (const line of fmMatch[1]!.split('\n')) {
      const kv = line.match(/^([A-Za-z]+):\s*(.*)$/);
      if (kv) fm[kv[1]!] = kv[2]!.trim();
    }
    body = text.slice(fmMatch[0].length);
  } else errors.push('missing front matter (the block between --- lines at the top)');

  for (const k of ['id', 'title', 'chapter', 'order', 'skill']) if (!fm[k]) errors.push(`front matter is missing "${k}"`);
  const skill = (fm.skill ?? 'simplify') as SkillId;
  if (fm.skill && !SKILL_IDS.includes(skill)) errors.push(`unknown skill "${fm.skill}" (use one of ${SKILL_IDS.join(', ')})`);

  const lines = body.split('\n');
  const heading = (lines.find(l => /^# /.test(l)) ?? '').replace(/^# /, '').trim();
  const firstVariant = lines.findIndex(l => /^## /.test(l));
  const notes = lines.slice(0, firstVariant < 0 ? lines.length : firstVariant).filter(l => !/^# /.test(l)).join('\n').trim();

  const variants: LessonVariant[] = [];
  let cur: LessonVariant | null = null;
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    const where = `line ${i + 1 + (fmMatch ? fmMatch[0].split('\n').length - 1 : 0)}`;
    const vh = line.match(/^## Variant\s+([A-Za-z0-9]+)\s*(?:[·:—-]\s*)?(.*)$/);
    if (vh) { cur = { key: vh[1]!, name: vh[2]!.trim() || `Variant ${vh[1]}`, steps: [] }; variants.push(cur); return; }
    if (/^## /.test(line)) { errors.push(`${where}: section headings must look like "## Variant A · Name"`); cur = null; return; }
    if (!/^- /.test(line)) return;
    if (!cur) { errors.push(`${where}: a script line appears before the first "## Variant"`); return; }
    const m = line.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
    if (!m) { errors.push(`${where}: script lines look like "- **Wren:** text" or "- **Riddle (simplify 6/8):** prompt"`); return; }
    const label = m[1]!.trim(), said = m[2]!.trim();
    const rid = label.match(/^Riddle\s*\((.+)\)$/i);
    const pr = label.match(/^Practice\s*\((.+)\)$/i);
    const v = cur as LessonVariant;
    if (rid) {
      const spec = parseSpec(rid[1]!);
      if (typeof spec === 'string') errors.push(`${where}: ${spec}`);
      else v.steps.push({ type: 'riddle', spec, prompt: said, source: rid[1]!.trim() });
    } else if (pr) {
      const sk = pr[1]!.trim() as SkillId;
      if (!SKILL_IDS.includes(sk)) errors.push(`${where}: unknown practice skill "${sk}"`);
      else if (!hasPractice(sk)) errors.push(`${where}: no practice riddles exist yet for "${sk}"`);
      else v.steps.push({ type: 'practice', skill: sk, prompt: said });
    } else if (label in SPEAKERS) {
      if (!said) errors.push(`${where}: ${label} has nothing to say`);
      v.steps.push({ type: 'say', who: SPEAKERS[label]!, text: said });
    } else errors.push(`${where}: unknown speaker "${label}" (known: ${Object.keys(SPEAKERS).join(', ')})`);
  });
  if (variants.length < 2) errors.push('a lesson needs at least two variants, so a retry is never word-for-word the same');
  for (const v of variants) if (!v.steps.some(s => s.type !== 'say')) errors.push(`Variant ${v.key} has no riddles`);
  const keys = variants.map(v => v.key);
  if (new Set(keys).size !== keys.length) errors.push('two variants share a letter');

  return {
    id: fm.id ?? file, title: fm.title ?? heading, heading, chapter: Number(fm.chapter ?? 0), order: Number(fm.order ?? 0), skill,
    standard: fm.standard ?? '', teaches: fm.teaches ?? '', place: fm.place ?? '', gate: fm.gate ?? '',
    checkpoint: !/^(no|false)$/i.test(fm.checkpoint ?? 'yes'), notes, variants, file, errors,
  };
}

const RAW = import.meta.glob('../../curriculum/*/ch*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/**
 * Lessons are parsed on first use, not when this module loads, so the riddle
 * formats, practice generators and speakers that chapters register at load
 * time (defineRiddleSpec, definePractice, SPEAKERS) are known by then.
 */
const all = (): Record<string, Lesson> => (parsed ??= Object.fromEntries(
  Object.entries(RAW)
    .filter(([path]) => !/README\.md$/i.test(path))
    .map(([path, md]) => parseLesson(md, path.replace(/^(\.\.\/)+/, '')))
    .sort((a, b) => a.chapter - b.chapter || a.order - b.order)
    .map(l => [l.id, l]),
));

/** Every lesson in curriculum/, by id, in chapter and order. */
export const LESSONS: Record<string, Lesson> = new Proxy({} as Record<string, Lesson>, {
  get: (_t, k) => (typeof k === 'string' ? all()[k] : undefined),
  has: (_t, k) => typeof k === 'string' && k in all(),
  ownKeys: () => Reflect.ownKeys(all()),
  getOwnPropertyDescriptor: (_t, k) => (typeof k === 'string' && k in all() ? { value: all()[k], enumerable: true, configurable: true } : undefined),
});
export const lessonList = (): Lesson[] => Object.values(all());
