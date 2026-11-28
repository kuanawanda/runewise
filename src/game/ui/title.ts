/** Title screen: three save slots, new game, continue, delete, and save backup/restore. */
import type { SaveFile, SlotSummary } from '../../save/schema';
import { SLOT_COUNT } from '../../save/saves';
import { $, esc } from '../../ui/markup';
import { sfx } from '../audio';
import { G, freshSave } from '../state';

export interface TitleResult { slot: number; save: SaveFile; isNew: boolean }

const ago = (iso: string): string => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};
const MAPNAME: Record<string, string> = { village: 'Emberfall', forest: 'Whisperwood', cave: 'Glimmerdeep' };

export function titleScreen(): Promise<TitleResult> {
  const el = $('#title');
  el.hidden = false;
  G.mode = 'title';
  return new Promise(resolve => {
    let slots: (SlotSummary | null)[] = [];
    let view: { kind: 'slots' } | { kind: 'new'; slot: number } | { kind: 'delete'; slot: number } | { kind: 'backup' } | { kind: 'restore' } = { kind: 'slots' };
    let note = '';
    const done = (r: TitleResult): void => { el.hidden = true; el.innerHTML = ''; sfx('open'); resolve(r); };

    const render = async (): Promise<void> => {
      slots = G.saves ? await G.saves.list() : Array(SLOT_COUNT).fill(null);
      let body = '';
      if (view.kind === 'slots') {
        body = `<div class="slots">${slots.map((s, i) => s
          ? `<div class="slot win"><div class="sname">${esc(s.name)} <span class="dim">Lv ${s.level}</span></div><div class="dim small">${MAPNAME[s.map] ?? s.map} · ${Math.max(1, Math.round(s.playTimeMs / 60000))} min played · saved ${ago(s.savedAt)}</div>
              <div class="qrow"><button type="button" class="qbtn go" data-cont="${i}">Continue</button><button type="button" class="qbtn" data-del="${i}">Delete</button></div></div>`
          : `<div class="slot win empty"><div class="sname dim">Empty slot ${i + 1}</div><div class="qrow"><button type="button" class="qbtn go" data-new="${i}">New game</button></div></div>`).join('')}</div>
          <div class="qrow center small"><button type="button" class="linkbtn" id="tBackup">Back up a save</button><button type="button" class="linkbtn" id="tRestore">Restore a save</button></div>
          ${G.persistent ? '' : '<p class="note">Saving isn’t available in this browser view, so progress lasts until you close the tab.</p>'}`;
      } else if (view.kind === 'new') {
        body = `<form class="newgame win" id="newForm"><label for="nameIn">What’s your hero’s name?</label>
          <input id="nameIn" maxlength="12" autocomplete="off" value="Juniper" spellcheck="false">
          <div class="qrow center"><button type="submit" class="bigbtn" id="startBtn">Begin the quest</button><button type="button" class="qbtn" id="tBack">Back</button></div></form>`;
      } else if (view.kind === 'delete') {
        const s = slots[view.slot]!;
        body = `<div class="newgame win"><p>Delete <b>${esc(s.name)}</b> (Lv ${s.level})? This can’t be undone.</p><div class="qrow center"><button type="button" class="qbtn danger" id="tDelYes">Yes, delete</button><button type="button" class="qbtn" id="tBack">Cancel</button></div></div>`;
      } else if (view.kind === 'backup') {
        const filled = slots.map((s, i) => (s ? i : -1)).filter(i => i >= 0);
        body = `<div class="newgame win wide"><p>Copy this code somewhere safe. Paste it into “Restore a save” on any device to bring your hero along.</p>
          <label for="bkSlot" class="small">Slot</label> <select id="bkSlot">${filled.map(i => `<option value="${i}">${i + 1}: ${esc(slots[i]!.name)}</option>`).join('')}</select>
          <textarea id="bkText" rows="5" readonly></textarea><div class="qrow center"><button type="button" class="qbtn go" id="bkCopy">Copy</button><button type="button" class="qbtn" id="tBack">Back</button></div></div>`;
      } else {
        body = `<div class="newgame win wide"><p>Paste a backup code, or choose a backup file.</p><textarea id="rsText" rows="5" placeholder="Paste the code here"></textarea>
          <input type="file" id="rsFile" accept=".json,.txt,application/json,text/plain">
          <label for="rsSlot" class="small">Into slot</label> <select id="rsSlot">${slots.map((s, i) => `<option value="${i}">${i + 1}: ${s ? `${esc(s.name)} (will be replaced)` : 'empty'}</option>`).join('')}</select>
          <div class="qrow center"><button type="button" class="qbtn go" id="rsGo">Restore</button><button type="button" class="qbtn" id="tBack">Back</button></div></div>`;
      }
      el.innerHTML = `<div class="eyebrow">Grade 4 · Chapter 1 · The First Shard</div><h1>Runewise</h1><p class="tag">Learn it. Prove it. Level up.</p>${body}${note ? `<p class="note">${note}</p>` : ''}`;
      wire();
    };

    const wire = (): void => {
      const on = (sel: string, f: (b: HTMLElement) => void): void => el.querySelectorAll<HTMLElement>(sel).forEach(b => (b.onclick = () => f(b)));
      on('[data-new]', b => { view = { kind: 'new', slot: Number(b.dataset.new) }; note = ''; void render().then(() => ($('#nameIn') as HTMLInputElement).select()); });
      on('[data-del]', b => { view = { kind: 'delete', slot: Number(b.dataset.del) }; void render(); });
      on('[data-cont]', b => void (async () => { const i = Number(b.dataset.cont); try { const s = await G.saves!.load(i); if (s) done({ slot: i, save: s, isNew: false }); } catch (e) { note = (e as Error).message; void render(); } })());
      on('#tBack', () => { view = { kind: 'slots' }; void render(); });
      on('#tBackup', () => { view = { kind: 'backup' }; void render().then(fillBackup); });
      on('#tRestore', () => { view = { kind: 'restore' }; void render(); });
      on('#tDelYes', () => void (async () => { if (view.kind === 'delete') await G.saves?.remove(view.slot); view = { kind: 'slots' }; await render(); })());
      const form = el.querySelector('#newForm') as HTMLFormElement | null;
      if (form && view.kind === 'new') {
        const slot = view.slot;
        form.onsubmit = e => { e.preventDefault(); const n = ($('#nameIn') as HTMLInputElement).value.trim().slice(0, 12) || 'Juniper'; done({ slot, save: freshSave(n, slot), isNew: true }); };
      }
      const sel = el.querySelector('#bkSlot') as HTMLSelectElement | null;
      if (sel) sel.onchange = fillBackup;
      on('#bkCopy', () => { const t = $('#bkText') as HTMLTextAreaElement; t.select(); navigator.clipboard?.writeText(t.value).then(() => { note = 'Copied!'; }, () => { note = 'Select the text and copy it.'; }).finally(() => { const n = el.querySelector('.note'); if (n) n.textContent = note; else el.insertAdjacentHTML('beforeend', `<p class="note">${note}</p>`); }); });
      const file = el.querySelector('#rsFile') as HTMLInputElement | null;
      if (file) file.onchange = () => { const f = file.files?.[0]; if (f) void f.text().then(t => (($('#rsText') as HTMLTextAreaElement).value = t)); };
      on('#rsGo', () => void (async () => {
        const text = ($('#rsText') as HTMLTextAreaElement).value.trim();
        const slot = Number(($('#rsSlot') as HTMLSelectElement).value);
        try { await G.saves!.importSlot(slot, text); note = 'Restored! Choose Continue on that slot.'; view = { kind: 'slots' }; }
        catch (e) { note = (e as Error).message; }
        await render();
      })());
    };
    const fillBackup = async (): Promise<void> => {
      const sel = el.querySelector('#bkSlot') as HTMLSelectElement | null;
      const t = el.querySelector('#bkText') as HTMLTextAreaElement | null;
      if (!sel || !t || !G.saves || sel.value === '') { if (t) t.value = 'No saves yet.'; return; }
      t.value = await G.saves.exportSlot(Number(sel.value));
    };
    void render();
  });
}
