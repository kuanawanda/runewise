import { describe, expect, it } from 'vitest';
import pirates from '../../mods/sky-pirates.json';
import { GEAR } from '../hero/hero';
import { sanitizeModSvg } from '../hero/appearance';
import { applyModPack, validateModPack } from './mods';

describe('mod packs', () => {
  it('the sample pack is valid and registers namespaced gear', () => {
    const r = validateModPack(pirates);
    expect('pack' in r).toBe(true);
    if (!('pack' in r)) return;
    const ids = applyModPack(r.pack);
    expect(ids).toEqual(['sky-pirates.tricorn', 'sky-pirates.striped-coat', 'sky-pirates.spyglass']);
    expect(GEAR['sky-pirates.tricorn']?.look?.svg?.down).toContain('<path');
  });

  it('caps bonuses: gear never becomes a shortcut', () => {
    const r = validateModPack({ format: 'runewise-mod', version: 1, id: 'op', name: 'OP', gear: [{ id: 'cape', name: 'Cape', slot: 'cape', checks: { Logic: 9 }, hp: 99, look: { colors: ['#ffffff', '#000000'] } }] });
    expect('pack' in r && r.pack.gear[0]).toMatchObject({ checks: { Logic: 1 }, hp: 5 });
  });

  it('explains mistakes in plain words', () => {
    const r = validateModPack({ format: 'runewise-mod', version: 1, id: 'Bad Id', name: '', gear: [{ id: 'x1', name: 'X', slot: 'feet' }, { id: 'h1', name: 'H', slot: 'head', look: { style: 'tophat', colors: ['red', 'blue'] } }] });
    expect('errors' in r && r.errors.join(' | ')).toMatch(/"id" must be.*"name" is missing.*"slot" must be one of.*look.colors/);
  });

  it('only lets plain shapes through in custom SVG', () => {
    expect(sanitizeModSvg('<circle cx="1" cy="2" r="3" fill="#fff"/>')).toEqual({ svg: '<circle cx="1" cy="2" r="3" fill="#fff"/>' });
    expect(sanitizeModSvg('<script>alert(1)</script>')).toHaveProperty('error');
    expect(sanitizeModSvg('<path d="M0 0" onclick="x()"/>')).toHaveProperty('error');
    expect(sanitizeModSvg('<image href="http://evil"/>')).toHaveProperty('error');
    expect(sanitizeModSvg('<rect fill="url(#x)" width="1" height="1"/>')).toHaveProperty('error');
    expect(sanitizeModSvg('hello <rect width="1" height="1"/>')).toHaveProperty('error');
  });
});
