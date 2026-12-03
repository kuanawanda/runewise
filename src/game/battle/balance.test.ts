// @vitest-environment happy-dom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { G, freshSave, hero } from '../state';
import { refreshMaxHp } from '../../hero/hero';
import { battle, BATTLE_MODES, ref } from './battle';
import { FOES } from './foes';
import { guideSeen } from './guidance';
import { menu } from '../ui/menu';

vi.mock('../audio', () => ({ sfx: vi.fn() }));
vi.mock('../lessons', () => ({ onDefeat: vi.fn() }));
vi.mock('../ui/menu', () => ({ menu: vi.fn() }));
vi.mock('../ui/panels', () => ({ offerTalents: vi.fn() }));
vi.mock('../portraits', () => ({ owlCanvas: vi.fn() }));
vi.mock('../scenes/BattleScene', () => ({ BattleScene: class {} }));
vi.mock('../talk', () => ({ say: vi.fn(), endTalk: vi.fn() }));

const scene = { wait: vi.fn().mockResolvedValue(undefined), foeAttack: vi.fn().mockResolvedValue(undefined), pop: vi.fn() };
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks();
  G.save = freshSave('Robin', 0); G.demo = true; G.saves = null; G.hooks = {};
  hero().level = 11; refreshMaxHp(hero()); hero().hp = 90;
  document.body.innerHTML = ['ehp','pstat','blog','cmd','hand','hud'].map(id=>`<div id="${id}"></div>`).join('');
  let ready: (s: unknown)=>void;
  ref.game = { events: {once: (_:string, cb:typeof ready)=>{ready=cb;}}, scene: {
    getScene: ()=>({cameras:{main:{flash:vi.fn(),shake:vi.fn()}}}), pause:vi.fn(),
    run:()=>ready(scene), stop:vi.fn(), resume:vi.fn(),
  }} as unknown as NonNullable<typeof ref.game>;
  FOES['balance-test'] = {name:'Test foe',mode:'balance-test',atk:[3,3],xp:0,glimmer:[0,0],drop:'bun'};
  BATTLE_MODES['balance-test'] = {init:()=>{}, hpHtml:()=>'<b>Test foe</b>', commands:()=>[{id:'hit',label:'Hit'}],act:vi.fn()};
  vi.mocked(menu).mockResolvedValue(0);
});
afterEach(()=>{vi.useRealTimers();delete FOES['balance-test'];delete BATTLE_MODES['balance-test'];ref.game=null;});

describe('shared math battle survival rules',()=>{
  it('locks scaled damage at entry even if level changes; correct nonfinal turns still draw an attack',async()=>{
    let turns=0;
    BATTLE_MODES['balance-test']!.act=async f=>{
      turns++;
      expect(f.def.atk).toEqual([6,6]);
      expect(document.querySelector('#ehp')!.textContent).toContain('6–6 HP');
      if(turns===1){hero().level=16;refreshMaxHp(hero());}
      if(turns===3)f.done=true;
      return true;
    };
    const won=battle('balance-test','forest');await vi.advanceTimersByTimeAsync(240);
    expect(await won).toBe(true);expect(hero().hp).toBe(78);
    expect(scene.foeAttack).toHaveBeenCalledTimes(2);
    expect(FOES['balance-test']!.atk).toEqual([3,3]);
  });
  it('uses one large food and one turn, then leaves the final hit free of a counterattack',async()=>{
    hero().hp=40;hero().items['honey-cake']=2;
    vi.mocked(menu).mockResolvedValueOnce(1).mockResolvedValueOnce(1).mockResolvedValue(0);
    BATTLE_MODES['balance-test']!.act=async f=>{f.done=true;return true;};
    const won=battle('balance-test','forest');await vi.advanceTimersByTimeAsync(240);await won;
    expect(hero().hp).toBe(69);expect(hero().items['honey-cake']).toBe(1);
    expect(scene.foeAttack).toHaveBeenCalledTimes(1);expect(scene.pop).toHaveBeenCalledWith('+35 HP',expect.any(String),330,300);
  });
  it('drops a bun only on every third eligible victory',async()=>{
    const before=hero().items.bun;
    BATTLE_MODES['balance-test']!.act=async f=>{f.done=true;return true;};
    for(let n=1;n<=3;n++){
      const won=battle('balance-test','forest');await vi.advanceTimersByTimeAsync(240);await won;
      expect(hero().items.bun).toBe(before+Math.floor(n/3));
    }
  });
  it('a successful opening costs no HP, retires its tip, and Check replays it without spending a turn',async()=>{
    const mode=BATTLE_MODES['balance-test']!;
    mode.guide=()=>({id:'opening',command:'hit',text:'Open the shell.'});
    let turns=0,menus=0;
    mode.act=async f=>{f.guideSolved=true;if(++turns===2)f.done=true;return turns===2;};
    vi.mocked(menu).mockImplementation(async (_el,items)=>{
      menus++;
      if(menus===1)expect(document.querySelector('#battle-guide')).not.toBeNull();
      if(menus===2){
        expect(document.querySelector('#battle-guide')).toBeNull();
        expect(guideSeen('opening')).toBe(true);
        return items.findIndex(item=>item.label==='Check');
      }
      if(menus===3)expect(document.querySelector('#battle-guide')!.textContent).toContain('Open the shell.');
      return 0;
    });
    const won=battle('balance-test','forest');await vi.advanceTimersByTimeAsync(240);
    expect(await won).toBe(true);expect(hero().hp).toBe(90);
    expect(scene.foeAttack).not.toHaveBeenCalled();expect(menus).toBe(3);
    expect(document.querySelector('#battle-guide')).toBeNull();
  });
  it('keeps a correction available after a miss and enemy attack, then clears it on success',async()=>{
    const mode=BATTLE_MODES['balance-test']!;
    mode.guide=()=>({id:'repair',command:'hit',text:'Try the strike.'});
    let turns=0,menus=0;
    mode.act=async f=>{
      if(++turns===1)f.correction='Include both cross terms.';
      else {f.guideSolved=true;f.done=true;}
      return true;
    };
    vi.mocked(menu).mockImplementation(async()=>{
      if(++menus===2){
        expect(document.querySelector('#battle-guide')!.textContent).toContain('Include both cross terms.');
        expect(guideSeen('repair')).toBe(false);
      }
      return 0;
    });
    const won=battle('balance-test','forest');await vi.advanceTimersByTimeAsync(240);await won;
    expect(scene.foeAttack).toHaveBeenCalledTimes(1);expect(guideSeen('repair')).toBe(true);
    expect(document.querySelector('#battle-guide')).toBeNull();
  });
  it('running away removes the overlay without marking the lesson practiced',async()=>{
    BATTLE_MODES['balance-test']!.guide=()=>({id:'run-tip',command:'hit',text:'Try a strike.'});
    vi.mocked(menu).mockImplementation(async (_el,items)=>items.findIndex(item=>item.label==='Run'));
    const won=battle('balance-test','forest');await vi.advanceTimersByTimeAsync(240);
    expect(await won).toBe(false);expect(guideSeen('run-tip')).toBe(false);
    expect(document.querySelector('#battle-guide')).toBeNull();expect(scene.foeAttack).not.toHaveBeenCalled();
  });
});
