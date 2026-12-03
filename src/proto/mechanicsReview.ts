/** Review notes are authored in Markdown alongside the curriculum. */
import { esc } from '../ui/markup';
const files = import.meta.glob('../../curriculum/grade4/mechanics/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const mechanicRoads = [
  { id: 'reading', name: 'Story Road', status: 'Playable opening' },
  { id: 'math', name: 'Number Road', status: '4 playable chapters' },
  { id: 'science', name: 'Wonder Road', status: 'Planned' },
  { id: 'history', name: 'Old Road', status: 'Planned' },
];
const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Deliberately small format: paragraphs, bold text, review links and cited sources.
const inline = (s: string): string => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((#[a-z0-9-]+)\)/g, '<a href="$2">$1</a>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
const paragraphs = (s: string): string => s.trim().split(/\n\s*\n/).filter(Boolean).map(p => `<p${p.startsWith('**To develop') ? ' class="mechanic-decision"' : ''}>${inline(p.replace(/\n/g, ' '))}</p>`).join('');
export function mechanicsHtml(): string {
  return `<h2>Combat & abilities</h2><p class="muted">Choose a road, then a move. Open its card to review the action, effect, lesson and design decisions. Use the move’s direct link when discussing changes in chat.</p>
    <nav class="mechanic-roads" aria-label="Choose combat road">${mechanicRoads.map(r => `<a href="#mechanics-${r.id}" data-mechanic-tab="${r.id}"><b>${r.name}</b><small>${r.status}</small></a>`).join('')}</nav>
    ${mechanicRoads.map(r => {
      const md = files[`../../curriculum/grade4/mechanics/${r.id}.md`]!;
      const [intro, ...cards] = md.replace(/^# .*\n/, '').split(/^## /m);
      return `<div data-mechanic-road="${r.id}" hidden><div class="callout">${paragraphs(intro!)}</div><p class="small"><a href="data:text/markdown;charset=utf-8,${encodeURIComponent(md)}" download="${r.id}-mechanics.md">Download ${r.name} mechanics notes</a> · Editable source: <code>curriculum/grade4/mechanics/${r.id}.md</code></p>
        ${cards.map(card => {
          const [title, ...body] = card.split('\n');
          const id = `mechanics-${r.id}-${slug(title!)}`;
          return `<details class="mechanic-card" id="${id}"><summary><span>${esc(title!)}</span><small>Action · effect · lesson · design</small></summary><div class="mechanic-body">${paragraphs(body.join('\n'))}<a class="small" href="#${id}">Direct link to this mechanic ↗</a></div></details>`;
        }).join('')}</div>`;
    }).join('')}`;
}
export function showMechanicRoute(hash: string): HTMLElement | null {
  const road = mechanicRoads.find(r => hash === `mechanics-${r.id}` || hash.startsWith(`mechanics-${r.id}-`))?.id ?? 'reading';
  document.querySelectorAll<HTMLElement>('[data-mechanic-road]').forEach(el => { el.hidden = el.dataset.mechanicRoad !== road; });
  document.querySelectorAll<HTMLElement>('[data-mechanic-tab]').forEach(el => {
    if (el.dataset.mechanicTab === road) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  const card = document.getElementById(hash);
  if (card instanceof HTMLDetailsElement && card.classList.contains('mechanic-card')) { card.open = true; return card; }
  return null;
}
