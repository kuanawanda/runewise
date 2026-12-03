/** Small, optional battle coaching. Tutorial flags never represent learning mastery. */
import { markup } from '../../ui/markup';
import { flag, setFlag } from '../state';

export interface BattleGuide { id: string; command: string; text: string }
export interface GuideCell { label: string; highlight: boolean }
export const guideSeen = (id: string): boolean => flag(`battle-guide:${id}`);
export const completeGuide = (id: string): void => setFlag(`battle-guide:${id}`);

export function hideBattleGuide(): void { document.getElementById('battle-guide')?.remove(); }

export function showBattleGuide(guide: BattleGuide | undefined, options: { force?: boolean; correction?: string; grid?: GuideCell[]; dismiss?: () => void } = {}): boolean {
  hideBattleGuide();
  if (!options.correction && (!guide || guideSeen(guide.id) && !options.force)) return false;
  const el = document.createElement('aside');
  el.id = 'battle-guide'; el.className = 'ui battle-guide'; el.setAttribute('aria-label', 'Echo battle help');
  el.innerHTML = `<div class="battle-guide-head"><b>ECHO · ${options.correction ? 'TRY THIS' : 'BATTLE TIP'}</b><button type="button" aria-label="Dismiss battle tip">×</button></div><p>${markup(options.correction || guide!.text)}</p>${options.correction && options.grid ? `<div class="battle-guide-grid" aria-label="Area model; highlighted cells were missing">${options.grid.map(c=>`<span class="${c.highlight?'missing':''}">${markup(c.label)}</span>`).join('')}</div>` : ''}`;
  el.querySelector('button')!.onclick = () => { if (guide) completeGuide(guide.id); hideBattleGuide(); options.dismiss?.(); };
  (document.getElementById('stage') ?? document.body).append(el);
  return true;
}
