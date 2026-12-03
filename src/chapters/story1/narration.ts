import { CHARACTER_VOICES, CHARACTER_SAMPLES, recordedClip, selectCharacterVoice, selectedCharacterVoice, type CharacterRole } from './recordedVoices';
import { esc } from '../../ui/markup';
export type VoiceRole = 'narrator' | 'echo' | 'imp';

const PREF = 'runewise:narration:v1';
interface Preference { voice: string; rate: number }
function preference(): Preference {
  try {
    const p = JSON.parse(localStorage.getItem(PREF) ?? '{}') as Partial<Preference>;
    return { voice: typeof p.voice === 'string' ? p.voice : '', rate: typeof p.rate === 'number' && p.rate >= .75 && p.rate <= 1.2 ? p.rate : .95 };
  } catch { return { voice: '', rate: .95 }; }
}
function savePreference(p: Preference): void { try { localStorage.setItem(PREF, JSON.stringify(p)); } catch { /* Read-aloud also works without storage. */ } }
export function englishVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const novelty = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Junior|Organ|Ralph|Trinoids|Whisper|Zarvox|Wobble|Superstar)$/i;
  return voices.filter(v => /^en([-_]|$)/i.test(v.lang) && !novelty.test(v.name));
}
export function chooseNarrator(voices: SpeechSynthesisVoice[], preferred = ''): SpeechSynthesisVoice | undefined {
  const english = englishVoices(voices);
  const saved = english.find(v => v.voiceURI === preferred);
  if (saved) return saved;
  const rank = (v: SpeechSynthesisVoice): number =>
    (/natural|neural|premium|enhanced/i.test(v.name) ? 1000 : 0) +
    (/Google (US English|UK English)/i.test(v.name) ? 400 : 0) +
    (/Siri/i.test(v.name) ? 300 : 0) +
    (/Daniel/i.test(v.name) ? 100 : /Samantha/i.test(v.name) ? 80 : /Karen|Moira/i.test(v.name) ? 60 : 0) + (v.default ? 10 : 0);
  return [...english].sort((a,b) => rank(b)-rank(a))[0];
}
/** Character fallback stays independent of the reader's narrator preference. */
export function characterVoice(voices: SpeechSynthesisVoice[], role: VoiceRole): SpeechSynthesisVoice | undefined {
  const english = voices.filter(v=>/^en([-_]|$)/i.test(v.lang));
  if(role==='echo') return english.find(v=>/Samantha|Aria|Jenny|Victoria/i.test(v.name)) ?? englishVoices(voices)[0];
  if(role==='imp') return english.find(v=>/Daniel|Guy|David/i.test(v.name)) ?? english.filter(v=>v!==characterVoice(voices,'echo'))[0] ?? english[0];
  return chooseNarrator(voices,preference().voice);
}
/** One owner for page and guide speech. Stale callbacks cannot restart a canceled page. */
export class Narrator {
  private token = 0;
  private utterance?: SpeechSynthesisUtterance;
  private clip?: HTMLAudioElement;
  private changed: () => void;
  private voicesChanged = (): void => this.changed();
  active = false;
  role: VoiceRole = 'narrator';
  error = '';
  constructor(changed: () => void) {
    this.changed = changed;
    if (this.available) speechSynthesis.addEventListener('voiceschanged', this.voicesChanged);
  }
  get available(): boolean { return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'; }
  voices(): SpeechSynthesisVoice[] { return this.available ? englishVoices(speechSynthesis.getVoices()) : []; }
  stop(notify = true): void {
    this.token++; this.active = false;
    if(this.clip){this.clip.onended=null;this.clip.onerror=null;this.clip.pause();this.clip.removeAttribute('src');this.clip=undefined;}
    if (this.utterance) { this.utterance.onend = null; this.utterance.onerror = null; this.utterance = undefined; }
    if (this.available) speechSynthesis.cancel();
    if (notify) this.changed();
  }
  speak(sentences: string[], role: VoiceRole = 'narrator'): boolean {
    this.stop(false); this.role=role; this.error = '';
    const token=this.token, prefs=preference();
    const voice = role==='narrator' ? chooseNarrator(this.voices(),prefs.voice) : characterVoice(this.available?speechSynthesis.getVoices():[],role);
    let index=0;
    const failed=():void=>{if(token!==this.token)return;this.active=false;this.error='Tap the voice button to try again.';this.changed();};
    const next=():void=>{
      if(token!==this.token)return;
      const text=sentences[index++];
      if(!text){this.active=false;this.utterance=undefined;this.changed();return;}
      const synthesize=():void=>{
        if(token!==this.token)return;
        if(!this.available){this.error='Read-aloud is unavailable in this browser.';this.active=false;this.changed();return;}
        const u=new SpeechSynthesisUtterance(text);this.utterance=u;
        if(voice)u.voice=voice;
        u.lang=voice?.lang??'en-US';u.rate=role==='narrator'?prefs.rate:role==='echo'?.98:1.03;u.pitch=role==='imp'?1.22:role==='echo'?1:1;
        u.onend=next;u.onerror=failed;speechSynthesis.speak(u);
      };
      const url=role==='narrator'?undefined:recordedClip(text,role);
      if(url && typeof Audio!=='undefined'){
        const clip=new Audio(url);this.clip=clip;
        let fellBack=false;
        const fallback=():void=>{if(token!==this.token||fellBack)return;fellBack=true;clip.onended=null;clip.onerror=null;clip.pause();this.clip=undefined;synthesize();};
        clip.onended=()=>{if(token!==this.token)return;this.clip=undefined;next();};clip.onerror=fallback;
        void clip.play().catch(fallback);
      }else synthesize();
    };
    this.active=true;next();this.changed();return this.active;
  }
  dispose(): void { this.stop(false); if (this.available) speechSynthesis.removeEventListener('voiceschanged', this.voicesChanged); }
  controls(): string {
    const voices = this.voices(), prefs = preference(), chosen = chooseNarrator(voices,prefs.voice);
    return `<details class="sr-narration"><summary>Narrator & pace</summary><label>Voice<select id="sr-narrator-voice" data-narrator-voice ${voices.length ? '' : 'disabled'}>${voices.length ? voices.map(v=>`<option value="${esc(v.voiceURI)}" ${chosen?.voiceURI===v.voiceURI?'selected':''}>${esc(v.name)} · ${esc(v.lang)}</option>`).join('') : '<option>Browser voice</option>'}</select></label><label>Pace<select id="sr-narrator-rate" data-narrator-rate>${[[.8,'Slower'],[.95,'Storyteller'],[1.1,'Quicker']].map(([n,label])=>`<option value="${n}" ${prefs.rate===n?'selected':''}>${label}</option>`).join('')}</select></label><button id="sr-narrator-sample" data-narrator-sample ${this.available?'':'disabled'}>Try this voice</button>${this.error?`<p role="status">${esc(this.error)}</p>`:''}</details><details class="sr-character-voices"><summary>Character voices · AI generated</summary>${(['echo','imp'] as const).map(role=>`<label>${role==='echo'?'Echo':'Enemies'}<select data-character-voice="${role}">${CHARACTER_VOICES[role].map(([id,label])=>`<option value="${id}" ${selectedCharacterVoice(role)===id?'selected':''}>${label}</option>`).join('')}</select></label><button data-character-sample="${role}">Hear ${role==='echo'?'Echo':'the enemy'}</button>`).join('')}<p>Recorded locally with Kokoro. No subscription or live voice connection.</p></details>`;
  }
  bind(root: HTMLElement): void {
    root.querySelectorAll<HTMLSelectElement>('[data-character-voice]').forEach(select=>select.onchange=()=>{this.stop(false);selectCharacterVoice(select.dataset.characterVoice as CharacterRole,select.value);});
    root.querySelectorAll<HTMLButtonElement>('[data-character-sample]').forEach(button=>button.onclick=()=>{
      const role=button.dataset.characterSample as CharacterRole;this.speak([CHARACTER_SAMPLES[role]],role);
      const panel=root.querySelector<HTMLDetailsElement>('.sr-character-voices');if(panel)panel.open=true;
    });
    const select = root.querySelector<HTMLSelectElement>('[data-narrator-voice]');
    if (select) select.onchange = () => { this.stop(false);savePreference({...preference(),voice:select.value});this.changed();root.querySelector<HTMLDetailsElement>('.sr-narration')!.open=true;root.querySelector<HTMLElement>('[data-narrator-voice]')?.focus(); };
    const rate = root.querySelector<HTMLSelectElement>('[data-narrator-rate]');
    if (rate) rate.onchange = () => { this.stop(false);savePreference({...preference(),rate:Number(rate.value)});this.changed();root.querySelector<HTMLDetailsElement>('.sr-narration')!.open=true;root.querySelector<HTMLElement>('[data-narrator-rate]')?.focus(); };
    const sample = root.querySelector<HTMLButtonElement>('[data-narrator-sample]');
    if (sample) sample.onclick = () => { this.speak(['Every good adventure begins with a clue. Let’s find one together.']);root.querySelector<HTMLDetailsElement>('.sr-narration')!.open=true;root.querySelector<HTMLElement>('[data-narrator-sample]')?.focus(); };
  }
}
