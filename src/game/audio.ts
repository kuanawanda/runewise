/** Tiny WebAudio sound effects (square-wave blips). Sound starts after the first key or tap. */
import { G } from './state';

let ctx: AudioContext | null = null;
type Sfx = 'blip' | 'ok' | 'bad' | 'hit' | 'hurt' | 'perfect' | 'lvl' | 'open' | 'heal' | 'coin' | 'dice' | 'crit';
const NOTES: Record<Sfx, [number, number, number][]> = {
  blip: [[880, 0, 0.05]],
  ok: [[660, 0, 0.08], [990, 0.08, 0.12]],
  bad: [[220, 0, 0.12], [180, 0.1, 0.14]],
  hit: [[180, 0, 0.06], [120, 0.05, 0.08]],
  hurt: [[160, 0, 0.1], [110, 0.08, 0.14]],
  perfect: [[784, 0, 0.07], [988, 0.07, 0.07], [1319, 0.14, 0.18]],
  lvl: [[523, 0, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.09], [1047, 0.27, 0.22]],
  open: [[440, 0, 0.05], [660, 0.05, 0.07]],
  heal: [[523, 0, 0.08], [784, 0.08, 0.14]],
  coin: [[1319, 0, 0.05], [1760, 0.05, 0.09]],
  dice: [[300, 0, 0.03], [360, 0.05, 0.03], [420, 0.1, 0.03], [500, 0.15, 0.03]],
  crit: [[523, 0, 0.08], [784, 0.08, 0.08], [1047, 0.16, 0.08], [1568, 0.24, 0.3]],
};

export function sfx(kind: Sfx): void {
  if (G.muted) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    for (const [f, at, dur] of NOTES[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(0.06, t0 + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + at);
      o.stop(t0 + at + dur + 0.02);
    }
  } catch {
    /* audio unavailable */
  }
}
