// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Narrator, chooseNarrator, englishVoices } from './narration';
const voice = (name: string, lang='en-US', extra: Partial<SpeechSynthesisVoice>={}): SpeechSynthesisVoice => ({name,lang,voiceURI:name,default:false,localService:true,...extra});
afterEach(()=>vi.unstubAllGlobals());
describe('narration selection',()=>{
  it('prefers natural English narration, excludes novelty voices, and honors an explicit choice',()=>{
    const voices=[voice('Samantha'),voice('Daniel','en-GB'),voice('Microsoft Ava Online (Natural)'),voice('Whisper'),voice('French Premium','fr-FR')];
    expect(chooseNarrator(voices)?.name).toContain('Natural');
    expect(chooseNarrator(voices,'Daniel')?.name).toBe('Daniel');
    expect(englishVoices(voices).map(v=>v.name)).not.toContain('Whisper');
    expect(chooseNarrator([voice('Samantha'),voice('Daniel','en-GB')])?.name).toBe('Daniel');
  });
  it('handles unavailable or delayed voices without blocking play',()=>{
    vi.stubGlobal('speechSynthesis',undefined);vi.stubGlobal('SpeechSynthesisUtterance',undefined);
    const n=new Narrator(()=>{});expect(n.available).toBe(false);expect(n.speak(['Hello.'])).toBe(false);expect(n.error).toContain('unavailable');n.dispose();
    expect(chooseNarrator([])).toBeUndefined();
  });
  it('uses the voice language and natural pace, queues sentences, and cancels stale callbacks',()=>{
    const saved=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>saved.get(k)??null,setItem:(k:string,v:string)=>saved.set(k,v)});
    class Utterance { onend:(()=>void)|null=null;onerror:(()=>void)|null=null;voice?:SpeechSynthesisVoice;lang='';rate=1;pitch=1;constructor(public text:string){} }
    const speak=vi.fn(), remove=vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
    vi.stubGlobal('speechSynthesis',{getVoices:()=>[voice('Daniel','en-GB')],speak,cancel:vi.fn(),addEventListener:vi.fn(),removeEventListener:remove});
    const n=new Narrator(()=>{});n.speak(['One.','Two.']);
    const first=speak.mock.calls[0]![0] as Utterance;expect(first.lang).toBe('en-GB');expect(first.rate).toBe(.95);first.onend!();
    expect(speak).toHaveBeenCalledTimes(2);const late=(speak.mock.calls[1]![0] as Utterance).onend!;
    n.stop();late();expect(speak).toHaveBeenCalledTimes(2);expect(n.active).toBe(false);
    n.dispose();expect(remove).toHaveBeenCalledWith('voiceschanged',expect.any(Function));
  });
});

it('keeps character casting distinct from the reader and cancels interrupted speech',()=>{
  const speak=vi.fn();
  class Utterance {onend:(()=>void)|null=null;onerror:(()=>void)|null=null;voice?:SpeechSynthesisVoice;lang='';rate=1;pitch=1;constructor(public text:string){}}
  vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
  vi.stubGlobal('speechSynthesis',{getVoices:()=>[voice('Samantha'),voice('Daniel','en-GB')],speak,cancel:vi.fn(),addEventListener:vi.fn(),removeEventListener:vi.fn()});
  const n=new Narrator(()=>{});
  n.speak(['Hello.'],'echo');const echo=speak.mock.calls[0]![0] as Utterance;
  expect(echo.voice?.name).toBe('Samantha');const oldEnd=echo.onend!;
  n.speak(['An inky trick!'],'imp');const imp=speak.mock.calls[1]![0] as Utterance;
  expect(imp.voice?.name).toBe('Daniel');expect(imp.pitch).not.toBe(echo.pitch);
  oldEnd();expect(n.active).toBe(true);expect(speak).toHaveBeenCalledTimes(2);
  imp.onend!();expect(n.active).toBe(false);n.dispose();
});

it('plays a bundled character clip, stops it on interruption, and ignores its stale callback',async()=>{
  const clips: FakeAudio[]=[];
  class FakeAudio {onended:(()=>void)|null=null;onerror:(()=>void)|null=null;pause=vi.fn();removeAttribute=vi.fn();play=vi.fn(()=>Promise.resolve());constructor(public src:string){clips.push(this);}}
  vi.stubGlobal('Audio',FakeAudio);vi.stubGlobal('speechSynthesis',undefined);vi.stubGlobal('SpeechSynthesisUtterance',undefined);
  const n=new Narrator(()=>{});
  n.speak(['I’m Echo! Let’s zap that Ink Imp. Read this bit of story—there’s a clue hiding in those words!'],'echo');
  expect(clips).toHaveLength(1);expect(clips[0]!.src).toMatch(/^data:audio\//);
  const late=clips[0]!.onended!;n.stop();late();expect(n.active).toBe(false);expect(clips[0]!.pause).toHaveBeenCalled();n.dispose();
});

it('falls back once if recorded playback fails, without blocking the battle',async()=>{
  class FakeAudio {onended:(()=>void)|null=null;onerror:(()=>void)|null=null;pause=vi.fn();removeAttribute=vi.fn();play=vi.fn(()=>Promise.reject(new Error('blocked')));}
  vi.stubGlobal('Audio',FakeAudio);
  const speak=vi.fn();class Utterance {onend=null;onerror=null;constructor(public text:string){}}
  vi.stubGlobal('SpeechSynthesisUtterance',Utterance);vi.stubGlobal('speechSynthesis',{getVoices:()=>[],speak,cancel:vi.fn(),addEventListener:vi.fn(),removeEventListener:vi.fn()});
  const n=new Narrator(()=>{});n.speak(['You think you can catch my tricks? Prove it!'],'imp');
  await Promise.resolve();expect(speak).toHaveBeenCalledTimes(1);n.dispose();
});
