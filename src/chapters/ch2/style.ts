/** Styles for chapter 2's riddle visuals and battle windows (injected once; class names start with ch2). */
export const CH2_CSS = `
.ch2vis { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); }
.ch2pv { border-collapse: separate; border-spacing: calc(var(--u) * 1) 0; font-size: 1.15em; font-variant-numeric: tabular-nums; }
.ch2pv th { font-size: .62em; color: var(--dim); font-weight: 800; padding: 0; }
.ch2pv td { min-width: 1.45em; height: 1.55em; text-align: center; background: #090a1c; border: max(1px, calc(var(--u) * .8)) solid #e8e4ff66; border-radius: calc(var(--u) * 1.5); font-weight: 900; }
.ch2pv .sep { background: none; border: 0; min-width: .2em; color: var(--dim); }
.ch2pv .hi { color: var(--gold); border-color: var(--gold); box-shadow: 0 0 calc(var(--u) * 3) #f5c45166; }
.ch2key { font-size: .68em; color: var(--faint); text-align: center; }
.ch2col { border-collapse: collapse; font-size: 1.3em; font-weight: 900; font-variant-numeric: tabular-nums; }
.ch2col td { width: 1.15em; height: 1.3em; text-align: center; padding: 0; }
.ch2col .op { color: var(--dim); width: .9em; }
.ch2col tr.head td { font-size: .46em; height: 1em; color: var(--faint); }
.ch2col tr.carry td { height: 1em; }
.ch2col tr.rule td { border-top: max(2px, calc(var(--u) * 1.2)) solid var(--edge); height: 0; }
.ch2col tr.ans td { color: var(--faint); }
.ch2col tr.wrong td { color: var(--rose); }
.ch2box { display: inline-block; width: 1.05em; height: 1.05em; border: max(1px, calc(var(--u) * .8)) dashed var(--teal); border-radius: calc(var(--u) * 1.5); font-size: .58em; line-height: 1.05em; color: var(--teal); outline: none; vertical-align: middle; caret-color: var(--teal); }
.ch2box:focus { background: #79e4ff22; }
.ch2line { width: min(100%, calc(var(--u) * 230)); color: var(--edge); }
.ch2line text { fill: var(--text); font: 800 13px var(--ui); }
.ch2line text.dim { fill: var(--dim); font-size: 11px; }
.ch2line .dot { fill: var(--gold); stroke: #1b1530; stroke-width: 2; }
.ch2line text.num { fill: var(--gold); }
.ch2num { font-weight: 900; color: var(--gold); font-variant-numeric: tabular-nums; }
.ch2words { font-style: italic; color: var(--veil); }
.ch2plates { display: flex; gap: calc(var(--u) * 1.5); justify-content: center; }
.ch2plate { font-style: normal; width: 1.6em; height: 1.6em; display: grid; place-items: center; background: linear-gradient(#7aa090, #3a5f52); border: max(1px, calc(var(--u) * .8)) solid var(--edge); border-radius: calc(var(--u) * 1.5); font-weight: 900; }
.ch2plate.off { background: #0b0d2a; color: var(--gold); border-style: dashed; }
.ch2hpbar > span { background: var(--rose); }
.ch2hpbar.veil > span { background: var(--veil); }
.rune .ch2cardv { display: block; font-size: .62em; max-width: 12em; line-height: 1.25; }
`;
if (typeof document !== 'undefined' && !document.getElementById('ch2-style')) {
  const el = document.createElement('style');
  el.id = 'ch2-style';
  el.textContent = CH2_CSS;
  document.head.append(el);
}
