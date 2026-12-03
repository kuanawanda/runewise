// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { G, freshSave, hero, learner } from '../state';
import { F } from '../../learning/fraction';
import { makeRng } from '../../learning/rng';
import type { Riddle } from '../../learning/riddles';
import type { RiddleResult } from '../../ui/riddle';
import type { BattleMode, Foe } from './battle';
import { FOES } from './foes';
import { mult2Card } from '../../chapters/ch3/skills';

const kit=vi.hoisted(()=>({modes:{} as Record<string,BattleMode>,ask:vi.fn(),pick:vi.fn(),say:vi.fn(),perfect:vi.fn(),scene:{lunge:vi.fn(),foeHit:vi.fn(),foeVanish:vi.fn(),foeReform:vi.fn(),wait:vi.fn(),pop:vi.fn(),burst:vi.fn(),setFoe:vi.fn()}}));
vi.mock('./battle',()=>({BATTLE_MODES:kit.modes,ask:kit.ask,pickCards:kit.pick,battleSay:kit.say,markPerfect:kit.perfect,blog:vi.fn(),renderEHP:vi.fn(),scene:()=>kit.scene}));
vi.mock('../audio',()=>({sfx:vi.fn()}));
import './fractions';
import '../../chapters/ch2/battle';
import '../../chapters/ch3/battle';
import '../../chapters/ch4/battle';
const result=(solved:boolean,entries= [[F(0,1)]]):RiddleResult=>({solved,outcome:solved?'ok':'bad',tidy:false,wrong:solved?0:1,hintsUsed:0,usedLens:false,entries,mistakes:[],ms:100});
const foe=(key:string):Foe=>{const f:Foe={key,def:FOES[key]!,phase:1,done:false,perfect:false,s:{}};kit.modes[f.def.mode]!.init(f);return f;};
const mode=(f:Foe)=>kit.modes[f.def.mode]!;
beforeEach(()=>{
  vi.clearAllMocks(); G.save=freshSave('Robin',0);G.demo=true;G.saves=null;G.hooks={};G.rng=makeRng(24);
  hero().powers.push('True Sight','Ledger Sight','Break Strike','Chunk Cleave');
  document.body.innerHTML='<div id="ehp"><div class="fbar"></div></div>';
  kit.ask.mockResolvedValue(result(true));kit.pick.mockResolvedValue(null);
});

describe('Tally Crab shell clasp',()=>{
  it('always selects a nonzero digit across tiers and seeds',()=>{
    for(const tier of [1,2,3] as const)for(let seed=1;seed<80;seed++){
      learner().skills.placeValue.tier=tier;G.rng=makeRng(seed);const f=foe('ch2crab');
      expect(Math.floor(Number(f.s.hp)/10**Number(f.s.clasp))%10).toBeGreaterThan(0);
      expect(mode(f).commands(f).find(c=>c.id==='read')!.disabled).toBe(true);
    }
  });
  it('guards Shell Read even if its disabled handler is invoked',async()=>{
    const f=foe('ch2crab'),before=f.s.hp;
    expect(await mode(f).act(f,'read')).toBe(false);expect(f.s.hp).toBe(before);expect(kit.ask).not.toHaveBeenCalled();
  });
  it('opens and staggers only after correctly finding the clasp’s value, then reads remaining HP',async()=>{
    const f=foe('ch2crab');Object.assign(f.s,{hp:4230,max:4230,clasp:2,closed:true});
    kit.ask.mockResolvedValueOnce(result(false));
    expect(await mode(f).act(f,'pinch')).toBe(true);expect(f.s.hp).toBe(4230);expect(f.s.closed).toBe(true);
    expect(await mode(f).act(f,'pinch')).toBe(false);expect(f.s.hp).toBe(4030);expect(f.s.closed).toBe(false);
    expect(mode(f).guide!(f).command).toBe('read');expect(mode(f).commands(f)[0]!.disabled).toBe(false);
    kit.pick.mockImplementationOnce((rows)=>[rows[0].items.find((n:number)=>n===4030)]);
    expect(await mode(f).act(f,'read')).toBe(true);expect(f.done).toBe(true);expect(f.s.hp).toBe(0);expect(kit.perfect).toHaveBeenCalled();
  });
  it('allows a one-value pinch to win and cancelling an open-shell pinch leaves state alone',async()=>{
    const f=foe('ch2crab');Object.assign(f.s,{hp:3000,max:3000,clasp:3,closed:true});
    expect(await mode(f).act(f,'pinch')).toBe(false);expect(f.done).toBe(true);expect(kit.scene.pop).not.toHaveBeenCalledWith('SHELL OPEN!',expect.anything());
    const g=foe('ch2crab');g.s.closed=false;const before=JSON.stringify(g.s);
    expect(await mode(g).act(g,'pinch')).toBe(false);expect(JSON.stringify(g.s)).toBe(before);
  });
});

describe('safe reveals and division strategies',()=>{
  it.each([['e2','sight','veil'],['ch2wispV','sight','veil'],['ch3-mimic','flaw','flaw']])('%s gives a safe opening after a correct reveal',async(key,cmd,field)=>{
    const f=foe(key);kit.ask.mockResolvedValueOnce(result(false));expect(await mode(f).act(f,cmd)).toBe(true);expect(f.s[field]).toBeTruthy();
    expect(await mode(f).act(f,cmd)).toBe(false);expect(f.s[field]).toBeFalsy();
  });
  it.each([false,true])('accepts a fitting chunk without retaliation; efficient=%s',async(best)=>{
    const f=foe('ch4golem');Object.assign(f.s,{N:156,d:6,hp:156,steps:[],greedy:true});
    kit.pick.mockImplementationOnce(rows=>[rows[0].items.find((c:{best:boolean})=>c.best===best)]);
    expect(await mode(f).act(f,'cleave')).toBe(false);expect(Number(f.s.hp)).toBeLessThan(156);expect(f.s.greedy).toBe(best);
    expect((f.s.steps as unknown[]).length).toBe(1);
  });
  it('leaves a cancelled chunk unchanged, charges a missed step, and validates the final remainder',async()=>{
    const f=foe('ch4golem');Object.assign(f.s,{N:157,d:6,hp:157,steps:[],greedy:true});const before=JSON.stringify(f.s);
    expect(await mode(f).act(f,'cleave')).toBe(false);expect(JSON.stringify(f.s)).toBe(before);
    kit.pick.mockResolvedValue([{m:20,best:true}]);kit.ask.mockResolvedValueOnce(result(false));
    expect(await mode(f).act(f,'cleave')).toBe(true);expect(JSON.stringify(f.s)).toBe(before);
    Object.assign(f.s,{hp:1,steps:[{m:20,v:120,left:37},{m:6,v:36,left:1}]});
    kit.ask.mockImplementationOnce(async(q:Riddle)=>result(q.check([F(26,1),F(0,1)]).ok));
    expect(await mode(f).act(f,'total')).toBe(true);expect(f.done).toBe(false);
    kit.ask.mockImplementationOnce(async(q:Riddle)=>result(q.check([F(26,1),F(1,1)]).ok));
    await mode(f).act(f,'total');expect(f.done).toBe(true);
  });
});

describe('bounded Bellows Wyrm armor',()=>{
  const prepare=()=>{const f=foe('ch3-wyrm');f.phase=2;const base=mult2Card(23,45);Object.assign(f.s,{skill:'mult2x2',base,hp:1035,max:1035,flaw:null,plates:0,platesMax:0,regrowthLeft:259});
    kit.pick.mockResolvedValue([base]);kit.ask.mockResolvedValue(result(false,[[800,0,0,15,815].map(n=>F(n,1))]));return f;};
  it('cannot grow above phase HP, and explains the missing cells without a +0 effect or speech gate',async()=>{
    const f=prepare();expect(await mode(f).act(f,'strike')).toBe(true);
    expect(f.s.hp).toBe(1035);expect(f.s.max).toBe(1035);expect(f.s.regrowthLeft).toBe(259);
    expect(f.correction).toContain('20 × 5 = 100');expect(f.correction).toContain('3 × 40 = 120');expect(f.correction).toContain('no HP grew back');
    expect(kit.scene.pop).not.toHaveBeenCalled();expect(kit.say).not.toHaveBeenCalled();
  });
  it('uses a finite repair budget and reports only the actual healing',async()=>{
    const f=prepare();f.s.hp=1000;await mode(f).act(f,'strike');expect(f.s.hp).toBe(1035);expect(f.s.regrowthLeft).toBe(224);expect(kit.scene.pop).toHaveBeenLastCalledWith('+35',expect.any(String));
    f.s.hp=700;await mode(f).act(f,'strike');expect(f.s.hp).toBe(920);expect(f.s.regrowthLeft).toBe(4);
    f.s.hp=700;await mode(f).act(f,'strike');expect(f.s.hp).toBe(704);expect(f.s.regrowthLeft).toBe(0);
    await mode(f).act(f,'strike');expect(f.s.hp).toBe(704);expect(f.correction).toContain('used up');
  });
  it('starts the grid phase with its own capacity and quarter-capacity repair budget',async()=>{
    const f=foe('ch3-wyrm');await mode(f).nextPhase!(f);expect(f.s.hp).toBe(f.s.max);expect(f.s.regrowthLeft).toBe(Math.ceil(Number(f.s.max)/4));
  });
  it.each([1,3] as const)('identifies a single missing cross term when both have the same value; tier %s',async(tier)=>{
    const f=prepare(),base=mult2Card(37,37);learner().skills.mult2x2.tier=tier;
    Object.assign(f.s,{base,hp:1000,max:1369,regrowthLeft:343});kit.pick.mockResolvedValue([base]);
    kit.ask.mockResolvedValue(result(false,[[900,210,0,49,1159].map(n=>F(n,1))]));
    await mode(f).act(f,'strike');expect(f.s.hp).toBe(1210);
    expect(f.correctionGrid!.map(c=>c.highlight)).toEqual([false,false,true,false]);
    expect(f.correction).toContain('7 × 30 = 210');expect(f.correction).not.toContain('30 × 7 = 210');
  });
});

it('every guide highlights an available command in each reachable phase',async()=>{
  for(const key of ['e1','e2','e3','warden','ch2crab','ch2wisp','ch2wispV','ch2brute','ch2rat','ch2kraken','ch2sealer','ch3-imp','ch3-gremlin','ch3-golem','ch3-mimic','ch3-proof','ch3-wyrm','ch4sprite','ch4mouse','ch4golem','ch4wisp','ch4mimic','ch4scales','ch4king']){
    const f=foe(key);expect(mode(f).commands(f).some(c=>c.id===mode(f).guide!(f).command)).toBe(true);
    if(mode(f).nextPhase){f.phase=2;await mode(f).nextPhase!(f);expect(mode(f).commands(f).some(c=>c.id===mode(f).guide!(f).command)).toBe(true);}
  }
});
