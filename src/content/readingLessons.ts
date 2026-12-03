/** Reading extension to curriculum/README.md. The game and curriculum review
 * both consume these Markdown files; no lesson prose is duplicated in code. */
import { lessonMarkdown } from './lessonMarkdown';
import type { Beat, Question, ReadingLesson, StoryText } from './readingTypes';

const SKILLS = ['citeEvidence', 'inference', 'wordContext'];
const SPEAKERS = ['Dot', 'Nib', 'Echo', 'Narrator', 'You'];
interface Line { label: string; text: string; line: number; fields: Line[] }

export function parseReadingLesson(md: string, file = ''): { lesson: ReadingLesson; errors: string[] } {
  const { fm, lines, offset, heading, notes, errors } = lessonMarkdown(md);
  const fail = (line: number, message: string): void => { errors.push(`line ${line}: ${message}`); };
  const integer = (value: string | undefined, label: string, line = 1): number => {
    if (!value || !/^[1-9]\d*$/.test(value)) { fail(line, `${label} must be a positive whole number`); return 1; }
    return Number(value);
  };
  const required = ['format', 'road', 'standard', 'place', 'gate', 'checkpoint', 'recovery', 'subtitle', 'foe', 'reward', 'text', 'sourceTitle', 'source', 'edition', 'rights'];
  for (const key of required) if (!fm[key]) errors.push(`front matter is missing "${key}"`);
  const allowedMeta = new Set(['excerpt', 'battleHP', 'battleFlow', 'attackLabel', 'battleTheme', 'id', 'title', 'chapter', 'order', 'skill', 'teaches', ...required]);
  for (const key of Object.keys(fm)) if (!allowedMeta.has(key)) errors.push(`unknown front matter "${key}"`);
  if (fm.format !== 'reading' || fm.road !== 'reading') errors.push('reading lessons require format: reading and road: reading');
  if (fm.recovery !== 'resume') errors.push('reading lessons currently require recovery: resume');
  if (fm.checkpoint !== 'yes') errors.push('reading lessons currently require checkpoint: yes');
  if (!SKILLS.includes(fm.skill ?? '')) errors.push(`unknown reading skill "${fm.skill}"`);
  if (!/^https:\/\/[^\s]+$/.test(fm.source ?? '')) errors.push('source must be an HTTPS URL');
  if (!heading) errors.push('missing # lesson heading');
  for (const label of ['Goal', 'Watch for', 'In the game']) if (!notes.includes(`**${label}.**`)) errors.push(`missing reviewer note **${label}.**`);
  const text: StoryText = { id: fm.text ?? '', title: fm.sourceTitle ?? '', url: fm.source ?? '', pages: [], moral: '', glossary: {} };
  const guide: Record<string, string> = {};
  const guideKeys = new Set(['lantern-known', 'lantern-intro', 'lantern', 'read', 'choose', 'spark', 'claim', 'parry', 'ready', 'thread', 'thread-proof', 'hit', 'miss', 'blocked', 'hurt', 'victory']);
  const variants: { key: string; name: string; rows: Line[] }[] = [];
  let section = '', page = -1, cur: typeof variants[number] | undefined, row: Line | undefined;
  const labelLine = (raw: string, line: number): Line | undefined => {
    const m = raw.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
    if (!m) { fail(line, 'use - **Label:** text'); return; }
    return { label: m[1]!, text: m[2]!, line, fields: [] };
  };
  lines.forEach((raw, i) => {
    const n = i + 1 + offset, line = raw.trimEnd();
    if (!line.trim()) return;
    const variant = line.match(/^## Variant\s+([A-Za-z0-9]+)\s*(?:[·:—-]\s*)?(.*)$/);
    if (variant) { cur = { key: variant[1]!, name: variant[2]!.trim(), rows: [] }; variants.push(cur); section = 'script'; row = undefined; return; }
    if (line === '## Battle guide') { section = 'guide'; cur = undefined; return; }
    if (line === '## Combat cards') { cur = { key: 'combat', name: 'Combat cards', rows: [] }; variants.push(cur); section = 'script'; row = undefined; return; }
    if (line === '## Reading') { section = 'reading'; cur = undefined; return; }
    if (/^## /.test(line)) { fail(n, 'expected ## Reading or ## Variant A · Name'); section = 'invalid'; return; }
    const ph = line.match(/^### Page (\d+)$/);
    if (ph && !cur) {
      if (Number(ph[1]) !== text.pages.length + 1) fail(n, 'reading pages must be numbered consecutively from 1');
      text.pages.push({ sentences: [] }); page = text.pages.length - 1; section = 'page'; return;
    }
    if (line === '### Closing moral' && !cur) { section = 'moral'; return; }
    if (line === '### Word help' && !cur) { section = 'glossary'; return; }
    if (section === 'page' || section === 'moral') {
      if (!line.startsWith('> ')) { fail(n, 'source sentences must start with > and stay on one line each'); return; }
      if (section === 'page') text.pages[page]!.sentences.push(line.slice(2));
      else text.moral += (text.moral ? ' ' : '') + line.slice(2);
      return;
    }
    if (section === 'guide') {
      const entry = labelLine(line, n);
      if (entry) { if (!guideKeys.has(entry.label) || !entry.text || guide[entry.label]) fail(n, 'guide needs a unique known phase and text'); else guide[entry.label] = entry.text; }
      return;
    }
    if (section === 'glossary') {
      const term = labelLine(line, n);
      if (term) {
        if (term.label in text.glossary) fail(n, `duplicate word help for "${term.label}"`);
        if (!term.text) fail(n, 'word help cannot be empty');
        text.glossary[term.label] = term.text;
      }
      return;
    }
    if (section === 'script' && cur) {
      if (line.startsWith('  - ')) {
        const f = labelLine(line.slice(2), n);
        if (!row) fail(n, 'detail line has no parent script step');
        else if (f) row.fields.push(f);
      } else {
        row = labelLine(line, n);
        if (row) cur.rows.push(row);
      }
    } else if (section) fail(n, 'unexpected text outside a reading page or script step');
  });
  if (!text.pages.length || text.pages.some(p => !p.sentences.length)) errors.push('reading needs nonempty source pages');
  if (!text.moral && fm.excerpt!=='yes') errors.push('missing closing moral');
  if (variants.filter(v => v.key !== 'combat').length !== 1 || variants[0]?.key !== 'A') errors.push('recovery: resume currently uses exactly one Variant A; alternate replay variants are not implemented');

  const parsed = variants.map(v => {
    const beats: Beat[] = [], read = new Set<number>(v.key === 'combat' ? text.pages.map((_, i) => i) : []), ids = new Set<string>(), choices = new Set<string>();
    for (const r of v.rows) {
      const fields = new Map<string, Line>();
      for (const f of r.fields) {
        if (fields.has(f.label)) fail(f.line, `duplicate detail "${f.label}"`);
        fields.set(f.label, f);
      }
      const get = (key: string, required = true): string => {
        const f = fields.get(key); fields.delete(key);
        if (required && !f?.text) fail(r.line, `"${r.label}" needs ${key}`);
        return f?.text ?? '';
      };
      const getPage = (value: string): number => {
        const p = integer(value, 'page', r.line) - 1;
        if (!text.pages[p]) fail(r.line, `page ${p + 1} does not exist`);
        return p;
      };
      if (!r.text) fail(r.line, 'script step needs text');
      const readLine = r.label.match(/^Read \(page (\d+)\)$/);
      const model = r.label.match(/^Model \(page (\d+) sentence (\d+)\)$/);
      const ql = r.label.match(/^Riddle \((evidence|inference|wordContext) ([a-z0-9-]+) page (\d+)\)$/);
      const choice = r.label.match(/^Choice \(([a-z0-9:-]+)\)$/);
      if (SPEAKERS.includes(r.label)) {
        const beat: Extract<Beat, { type: 'say' }> = { type: 'say', who: r.label, text: r.text };
        for (const [key, f] of fields) {
          const when = key.match(/^When \(([a-z0-9:-]+) ([12])\)$/);
          if (when) {
            if (beat.when) fail(f.line, 'only one conditional reply is supported per line');
            if (!choices.has(when[1]!)) fail(f.line, 'conditional reply must refer to an earlier choice');
            if (!f.text) fail(f.line, 'conditional reply needs text');
            beat.when = { flag: when[1]!, value: Number(when[2]) - 1, text: f.text }; fields.delete(key);
          }
        }
        beats.push(beat);
      } else if (readLine) {
        const p = getPage(readLine[1]!); read.add(p); beats.push({ type: 'read', page: p, purpose: r.text });
      } else if (model) {
        const p = getPage(model[1]!), sentence = integer(model[2], 'sentence', r.line) - 1;
        if (!read.has(p)) fail(r.line, 'read the page before modeling it');
        if (!text.pages[p]?.sentences[sentence]) fail(r.line, 'model sentence does not exist');
        beats.push({ type: 'model', page: p, sentence, text: r.text });
      } else if (ql) {
        const evidence = ql[1] === 'evidence', p = getPage(ql[3]!), id = ql[2]!;
        if (ids.has(id)) fail(r.line, `duplicate question id "${id}"`); ids.add(id);
        if (!read.has(p)) fail(r.line, 'read the source page before asking its question');
        const options: string[] = [];
        if (!evidence) for (let n = 1; fields.has(`Option ${n}`); n++) options.push(get(`Option ${n}`));
        const count = evidence ? text.pages[p]?.sentences.length ?? 0 : options.length;
        if (count < 2) fail(r.line, 'a question needs at least two answer options/sentences');
        const key = integer(get('Answer'), 'Answer', r.line) - 1;
        if (key >= count) fail(r.line, 'Answer is outside the available options/sentences');
        const targetWord = get('Word', false);
        if (ql[1] === 'wordContext' && (!targetWord || !text.glossary[targetWord])) fail(r.line, 'wordContext needs Word matching an entry in Word help');
        const q: Question = { id, skill: evidence ? 'citeEvidence' : ql[1] as Question['skill'], page: p, key, prompt: r.text,
          feedback: Array.from({ length: count }, (_, j) => get(`Feedback ${j + 1}`, j !== key)),
          tags: Array.from({ length: count }, (_, j) => get(`Mistake ${j + 1}`, j !== key)),
          hints: [get('Hint 1'), get('Hint 2'), get('Hint 3')], success: get('Success') };
        const move = get('Move', false);
        if (move) {
          if (!['spark', 'thread', 'parry'].includes(move)) fail(r.line, 'Move must be spark, thread or parry');
          else q.move = move as Question['move'];
        }
        const proof = get('Proof', false);
        if (proof) { q.proof = integer(proof, 'Proof', r.line) - 1; if (!text.pages[p]?.sentences[q.proof]) fail(r.line, 'Proof sentence does not exist'); }
        const clues: string[] = [];
        for (let n = 1; fields.has(`Clue ${n}`); n++) clues.push(get(`Clue ${n}`));
        if (clues.length) {
          q.proofPrompt = get('Clue prompt');
          q.proofChoices = clues; q.proofKey = integer(get('Clue answer'), 'Clue answer', r.line) - 1;
          const pageText = text.pages[p]?.sentences.join(' ') ?? '';
          if (q.proof === undefined || clues.length < 2 || q.proofKey >= clues.length) fail(r.line, 'clues need Proof, two or more choices and a valid Clue answer');
          for (const clue of clues) if (!pageText.includes(clue) || pageText.indexOf(clue) !== pageText.lastIndexOf(clue)) fail(r.line, 'each clue must occur exactly once in its source page');
          if (clues.some((a,i)=>clues.some((b,j)=>i!==j && pageText.indexOf(a)<pageText.indexOf(b)+b.length && pageText.indexOf(b)<pageText.indexOf(a)+a.length))) fail(r.line, 'clue phrases must not overlap');
          if (!text.pages[p]?.sentences[q.proof ?? -1]?.includes(clues[q.proofKey] ?? '\0')) fail(r.line, 'correct clue must belong to the Proof sentence');
        }
        if (v.key === 'combat' && !move) fail(r.line, 'combat cards need Move');
        if (q.move === 'thread' && q.proof === undefined) fail(r.line, 'Thread Link needs Proof');
        if (q.move === 'spark' && q.skill !== 'wordContext') fail(r.line, 'Word Spark needs wordContext');
        if (q.move === 'parry' && (!['Yes|No|The story doesn’t say', 'Supported|Contradicted|Not stated'].includes(options.join('|')) || (key !== 2 && q.proof === undefined))) fail(r.line, 'parry needs Yes/No/The story doesn’t say and Proof unless the story doesn’t say');
        if (evidence) q.evidence = true; else q.options = options;
        if (targetWord) q.targetWord = targetWord;
        beats.push({ type: 'question', question: q });
      } else if (r.label === 'Battle' || r.label === 'Guided battle') {
        const guided = r.label === 'Guided battle';
        if (guided) text.pages.forEach((_, i) => read.add(i));
        else if (read.size !== text.pages.length) fail(r.line, 'read every source page before battle');
        beats.push({ type: 'battle', text: r.text, ...(guided ? { guided } : {}) });
      } else if (choice) {
        const flag = choice[1]!;
        if (choices.has(flag)) fail(r.line, `duplicate choice id "${flag}"`); choices.add(flag);
        beats.push({ type: 'choice', flag, prompt: r.text, options: [get('Option 1'), get('Option 2')], replies: [get('Reply 1'), get('Reply 2')] });
      } else if (r.label === 'Save (Grit 10)') beats.push({ type: 'save', title: r.text, text: get('Scene') });
      else if (r.label === 'Reflect') {
        const starters: string[] = [];
        for (let n = 1; fields.has(`Starter ${n}`); n++) starters.push(get(`Starter ${n}`));
        beats.push({ type: 'reflect', prompt: r.text, starters });
      } else fail(r.line, `unknown reading script label "${r.label}"`);
      for (const f of fields.values()) fail(f.line, `unexpected detail "${f.label}" for ${r.label}`);
    }
    if (!ids.size && !beats.some(b => b.type === 'battle')) errors.push(`Variant ${v.key} has no riddles`);
    if (read.size !== text.pages.length) errors.push(`Variant ${v.key} must read every source page`);
    return { key: v.key, name: v.name, beats };
  });
  const combat = parsed.find(v => v.key === 'combat')?.beats.filter((b): b is Extract<Beat, { type: 'question' }> => b.type === 'question').map(b => b.question);
  const main = parsed.filter(v => v.key !== 'combat');
  if (main.some(v => v.beats.some(b => b.type === 'battle')) && (!combat || ['spark', 'thread', 'parry'].some(move => !combat.some(q => q.move === move)))) errors.push('battle needs spark, thread and parry combat cards');
  if (combat && new Set(combat.map(q => q.id)).size !== combat.length) errors.push('duplicate combat question id');
  let encounter: ReadingLesson['encounter'];
  if (['battleHP','battleFlow','attackLabel','battleTheme'].some(key=>fm[key])) {
    const hp=integer(fm.battleHP,'battleHP');
    if (fm.battleFlow!=='pages' || !fm.attackLabel || !['grove','sunwind'].includes(fm.battleTheme??'')) errors.push('staged battles need battleFlow: pages, attackLabel and a known battleTheme');
    // With zero starting clues, no path may defeat the foe before every source page.
    const earlierAttacks=text.pages.length-1;
    const maxEarlyDamage=earlierAttacks*6+Math.max(0,Math.floor((earlierAttacks-1)/2))*6;
    if (hp<=maxEarlyDamage || hp%6!==0) errors.push('battleHP must be a multiple of 6 and keep every source page reachable before victory');
    for(let page=0;page<text.pages.length;page++) for(const move of ['spark','thread','parry']) {
      if (!combat?.some(q=>q.page===page&&q.move===move)) errors.push(`staged battle page ${page+1} needs ${move}`);
    }
    encounter={hp,flow:'pages',attackLabel:fm.attackLabel??'',theme:fm.battleTheme as 'grove'|'sunwind'};
  }
  const lesson: ReadingLesson = {
    id: fm.id ?? '', title: fm.title ?? '', chapter: integer(fm.chapter, 'chapter'), order: integer(fm.order, 'order'),
    skill: fm.skill as Question['skill'], standard: fm.standard ?? '', teaches: fm.teaches ?? '', place: fm.place ?? '', gate: fm.gate ?? '',
    checkpoint: true, format: 'reading', road: 'reading', recovery: 'resume', heading, notes, file,
    subtitle: fm.subtitle ?? '', foe: fm.foe ?? '', reward: fm.reward ?? '', edition: fm.edition ?? '', rights: fm.rights ?? '',
    text, ...(encounter?{encounter}:{}), variants: main, beats: main[0]?.beats ?? [], ...(combat ? { combat } : {}), ...(Object.keys(guide).length ? { guide } : {}),
  };
  return { lesson, errors };
}

const RAW = import.meta.glob('../../curriculum/*/story-*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export function loadReadingLessons(raw: Record<string, string>): ReadingLesson[] {
  const parsed = Object.entries(raw).filter(([file]) => !/README\.md$/i.test(file)).map(([file, md]) => ({ file, ...parseReadingLesson(md, file.replace(/^(\.\.\/)+/, '')) }));
  const errors = parsed.flatMap(p => p.errors.map(e => `${p.file}: ${e}`));
  for (const field of ['id', 'order'] as const) {
    const values = parsed.map(p => field === 'order' ? `${p.lesson.chapter}:${p.lesson.order}` : p.lesson.id);
    if (new Set(values).size !== values.length) errors.push(`reading lessons have duplicate ${field} values`);
  }
  if (errors.length) throw new Error(`Reading curriculum errors:\n${errors.join('\n')}`);
  return parsed.map(p => p.lesson).sort((a, b) => a.chapter - b.chapter || a.order - b.order);
}
const lessons = loadReadingLessons(RAW);
export const readingLessonList = (): ReadingLesson[] => lessons;
