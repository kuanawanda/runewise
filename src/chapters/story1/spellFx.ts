import { esc } from '../../ui/markup';
/** Native vector effects: scales with the arena, no image downloads or timing gates. */
export type SpellEffect = 'spark' | 'thread' | 'parry' | 'ink' | 'fizzle' | 'rescue' | 'victory' | 'heal';
export function spellFx(effect: SpellEffect | '', attack = 'Enemy attack', damage?: number): string {
  if (!effect) return '';
  const incoming = /sunflare/i.test(attack) ? '<path d="M810 120 Q500 50 190 120" fill="none" stroke="#ffc75c" stroke-width="20" stroke-linecap="round"/><path d="M810 120 Q500 50 190 120" fill="none" stroke="#fff4bc" stroke-width="5"/><path d="m190 79 10 28 31 13-31 10-10 31-10-31-31-10 31-13Z" fill="#ffe8a0"/>' : /paper|page/i.test(attack) ? '<path d="M810 120 Q500 180 190 120" fill="none" stroke="#f8e4af" stroke-width="8"/><path d="m170 90 60 10-15 45-60-10Z" fill="#fff1cd" stroke="#b48eb8" stroke-width="4"/><path d="m175 105 40 8 m-44 4 40 8" stroke="#8c679e" stroke-width="3"/>' : '<path d="M810 120 Q500 180 190 120" fill="none" stroke="#ad79e1" stroke-width="18" stroke-linecap="round"/><circle cx="190" cy="120" r="23" fill="#bea0ef"/>';
  return `<div class="duel-fx fx-${effect}" aria-hidden="true"><svg viewBox="0 0 1000 240" preserveAspectRatio="none">
    <defs><linearGradient id="duel-gold"><stop stop-color="#fff8cb"/><stop offset="1" stop-color="#ffb43f"/></linearGradient><linearGradient id="duel-thread"><stop stop-color="#89ffee"/><stop offset="1" stop-color="#e3a2ff"/></linearGradient></defs>
    <g class="fx-projectile"><path d="M190 138 Q380 30 790 125" fill="none" stroke="url(#duel-gold)" stroke-width="9" stroke-linecap="round"/><path d="M190 138 Q380 30 790 125" fill="none" stroke="#fff9df" stroke-width="2"/><circle cx="790" cy="125" r="17" fill="#ffe294"/><path d="m790 95 7 22 23 8-23 7-7 23-8-23-22-7 22-8Z" fill="#fff9df"/></g>
    <g class="fx-weave"><path d="M180 85 C390 240 570 -45 810 130 M180 175 C390 -20 570 280 810 130" fill="none" stroke="url(#duel-thread)" stroke-width="8" stroke-linecap="round"/><path d="M180 85 C390 240 570 -45 810 130 M180 175 C390 -20 570 280 810 130" fill="none" stroke="#fff" stroke-width="2"/><circle cx="810" cy="130" r="36" fill="none" stroke="#ceabff" stroke-width="4"/></g>
    <g class="fx-ink">${incoming}</g>
    <g class="fx-blade"><path d="m280 190 80-150-35 164Z" fill="#e6fffb" stroke="#8fffe0" stroke-width="5"/><path d="M265 170 340 210" stroke="#e9cd88" stroke-width="12" stroke-linecap="round"/><path d="M315 30 Q440 110 300 220" fill="none" stroke="#a5ffe6" stroke-width="10"/></g>
    <g class="fx-burst">${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<path d="M${810+Math.cos(a)*25} ${125+Math.sin(a)*25} l${Math.cos(a)*42} ${Math.sin(a)*42}" stroke="${i%2?'#e6b5ff':'#fff0b2'}" stroke-width="5" stroke-linecap="round"/>`;}).join('')}</g>
    <g class="fx-shield"><ellipse cx="190" cy="125" rx="65" ry="85" fill="#85ffdf22" stroke="#a9ffe9" stroke-width="5"/><path d="m165 125 20 20 35-45" fill="none" stroke="#e5fff7" stroke-width="7"/></g>
  </svg><span class="fx-caption">${esc({spark:`WORD SPARK · −${damage??6}`,thread:`THREAD LINK · −${damage??12}`,parry:'QUOTE BLADE · PARRIED',ink:`${attack.toUpperCase()} · −${damage??3}`,fizzle:'SPELL FIZZLED',rescue:'ECHO’S RESCUE',victory:'SCENE RESTORED',heal:'HP RESTORED'}[effect])}</span></div>`;
}

/** The final hit scatters the ink creature; a boss leaves a tangible book. */
export function defeatFx(boss: boolean): string {
  return `<div class="duel-defeat" aria-hidden="true"><div class="defeat-ring"></div>${Array.from({length:16},(_,i)=>{
    const a=i*Math.PI/8;
    return `<i class="defeat-page" style="--dx:${Math.round(Math.cos(a)*160)}px;--dy:${Math.round(Math.sin(a)*120)}px;--spin:${i%2?340:-280}deg;--delay:${.65+(i%4)*.04}s"></i>`;
  }).join('')}${boss?'<div class="duel-loot-book"><svg viewBox="0 0 90 100"><path d="M17 13 69 5 78 84 25 95 13 83Z" fill="#183769" stroke="#ffdb72" stroke-width="3"/><path d="M25 95 22 83 76 73" fill="#fff1cf" stroke="#c8a252" stroke-width="3"/><path d="m43 25 7 14 15 2-11 11 3 15-14-7-14 8 3-16-11-10 15-3Z" fill="#ffdb72"/><path d="m17 13 8 70" stroke="#ffdb72" stroke-width="4"/></svg></div>':''}</div>`;
}
