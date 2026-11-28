/** The heads-up display: hero, HP/XP, Glimmer, Inspiration, current quest, and menu buttons. */
import { levelProgress, MAX_INSPIRATION } from '../../hero/hero';
import { $, esc } from '../../ui/markup';
import { emit } from '../input';
import { questLine } from '../quests';
import { G, hero } from '../state';

export function initHud(): void {
  const el = $('#hud');
  el.innerHTML = `<div class="hudL win"><div class="hname"></div>
      <div class="mini"><b>HP</b><div class="meter hp"><span></span></div><span class="hpn num"></span></div>
      <div class="mini"><b>XP</b><div class="meter xp"><span></span></div></div></div>
    <div class="hudQ win"><div class="purse"><span class="gl">◆</span> <span class="glv num"></span><span class="insp" title="Inspiration"></span></div><div class="qline"></div></div>
    <div class="hudR">
      <button type="button" class="hbtn" data-a="sheet">Hero <kbd>C</kbd></button>
      <button type="button" class="hbtn" data-a="journal">Journal <kbd>J</kbd></button>
      <button type="button" class="hbtn" data-a="map">Map <kbd>M</kbd></button>
      <button type="button" class="hbtn" data-a="brain">Brain <kbd>B</kbd></button>
      <button type="button" class="hbtn" data-a="mute" id="bSnd">Sound</button>
    </div>`;
  el.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => (b.onclick = () => { b.blur(); emit(b.dataset.a as 'sheet'); }));
  G.listeners.add(renderHud);
  document.addEventListener('rw:saved', () => {
    const s = el.querySelector('.qline');
    s?.classList.add('saved');
    setTimeout(() => s?.classList.remove('saved'), 900);
  });
}

export function renderHud(): void {
  const el = document.getElementById('hud');
  if (!el || el.hidden) return;
  const h = hero();
  el.querySelector('.hname')!.innerHTML = `<b>${esc(h.name)}</b> <span class="dim">Lv ${h.level}</span>${h.talentPicks ? ' <span class="pick" title="Talent ready: open your Hero sheet">★</span>' : ''}`;
  (el.querySelector('.meter.hp > span') as HTMLElement).style.width = `${(100 * h.hp) / h.maxHp}%`;
  el.querySelector('.hpn')!.textContent = `${h.hp}/${h.maxHp}`;
  (el.querySelector('.meter.xp > span') as HTMLElement).style.width = `${levelProgress(h)}%`;
  el.querySelector('.glv')!.textContent = String(h.glimmer);
  el.querySelector('.insp')!.textContent = h.inspiration ? ' ' + '✦'.repeat(h.inspiration) + '·'.repeat(MAX_INSPIRATION - h.inspiration) : '';
  const q = questLine();
  el.querySelector('.qline')!.innerHTML = q ? `<b>Quest</b> ${esc(q)}` : '';
  el.querySelector('#bSnd')!.textContent = G.muted ? 'Sound off' : 'Sound on';
}

export function toastUI(html: string, cls = ''): void {
  const box = document.getElementById('toasts');
  if (!box) return;
  const d = document.createElement('div');
  d.className = `toast ${cls}`;
  d.innerHTML = html;
  box.append(d);
  while (box.children.length > 4) box.firstElementChild?.remove();
  setTimeout(() => d.remove(), 3000);
}
