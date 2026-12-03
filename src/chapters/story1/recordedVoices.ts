import manifest from './voice-clips/manifest.json';
export type CharacterRole='echo'|'imp';
export interface VoiceClip {voice:string;role:string;text:string;file:string;model:string}
const audio=import.meta.glob('./voice-clips/*.mp3',{query:'?inline',import:'default',eager:true}) as Record<string,string>;
export const CHARACTER_VOICES={echo:[['af_heart','Kokoro · Heart'],['af_bella','Kokoro · Bella']],imp:[['am_puck','Kokoro · Puck'],['bm_george','Kokoro · George']]};
const key='runewise:character-voices:v1';
export function selectedCharacterVoice(role:CharacterRole):string {
 let value='';try{value=JSON.parse(localStorage.getItem(key)??'{}')[role]??'';}catch{/* defaults */}
 return CHARACTER_VOICES[role].some(v=>v[0]===value)?value:CHARACTER_VOICES[role][0]![0]!;
}
export function selectCharacterVoice(role:CharacterRole,voice:string):void{
 if(!CHARACTER_VOICES[role].some(v=>v[0]===voice))return;
 try{localStorage.setItem(key,JSON.stringify({echo:selectedCharacterVoice('echo'),imp:selectedCharacterVoice('imp'),[role]:voice}));}catch{/* read-only browser */}
}
export const CHARACTER_SAMPLES={echo:'I’m Echo! Let’s zap that Ink Imp. Read this bit of story—there’s a clue hiding in those words!',imp:'You think you can catch my tricks? Prove it!'};
export function recordedClip(text:string,role:CharacterRole):string|undefined{
 const clip=(manifest as VoiceClip[]).find(c=>c.voice===selectedCharacterVoice(role)&&c.text===text);
 return clip?audio[`./voice-clips/${clip.file.replace(/\.wav$/,'.mp3')}`]:undefined;
}
