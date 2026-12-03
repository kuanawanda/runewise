/** Title screen: three save slots, new game, continue, delete, and save backup/restore. */
import type { SaveFile, SlotSummary } from '../../save/schema';
import { SLOT_COUNT } from '../../save/saves';
import { $, esc } from '../../ui/markup';
import { sfx } from '../audio';
import { G, freshSave } from '../state';
import { DEFAULT_LOOK, HAIR_COLORS, HAIR_STYLES, SKIN_TONES, type BaseLook, type HairStyle } from '../../hero/appearance';
import { appearanceOf, newHero } from '../../hero/hero';
import { heroLook, walkerSvg } from '../../art/walkers';
import { rasterize } from '../textures';
import { saveFromCode } from '../heroSheetIO';
import { addMod, loaded, removeMod } from '../../content/mods';
import { CHAPTERS } from '../chapters';
import { cloudLine } from '../cloud';
import { commitOf, newerRelease, releaseOf } from '../update';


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
    let view: { kind: 'slots' } | { kind: 'new'; slot: number } | { kind: 'delete'; slot: number } | { kind: 'backup' } | { kind: 'restore' } | { kind: 'import' } | { kind: 'mods' } = { kind: 'slots' };
    let look: BaseLook = { ...DEFAULT_LOOK }, heroName = 'Juniper';
    let startRoad = new URLSearchParams(location.search).get('road') === 'reading' || import.meta.env.VITE_START_ROAD === 'reading' ? 'reading' : 'math';
    let note = '';
    let newer: string | null = null;
    const version = commitOf(releaseOf(location.pathname));
    const done = (r: TitleResult): void => { el.hidden = true; el.innerHTML = ''; sfx('open'); resolve(r); };

    const render = async (): Promise<void> => {
      slots = G.saves ? await G.saves.list() : Array(SLOT_COUNT).fill(null);
      let body = '';
      if (view.kind === 'slots') {
        body = `<div class="slots">${slots.map((s, i) => s
          ? `<div class="slot win"><div class="sname">${esc(s.name)} <span class="dim">Lv ${s.level}</span></div><div class="dim small">${MAPNAME[s.map] ?? s.map} · ${Math.max(1, Math.round(s.playTimeMs / 60000))} min played · saved ${ago(s.savedAt)}</div>
              <div class="qrow"><button type="button" class="qbtn go" data-cont="${i}">Continue</button><button type="button" class="qbtn" data-del="${i}">Delete</button></div></div>`
          : `<div class="slot win empty"><div class="sname dim">Empty slot ${i + 1}</div><div class="qrow"><button type="button" class="qbtn go" data-new="${i}">New game</button></div></div>`).join('')}</div>
          <div class="qrow center small"><button type="button" class="linkbtn" id="tImport">Bring a hero (character sheet)</button><button type="button" class="linkbtn" id="tMods">Mods</button><button type="button" class="linkbtn" id="tBackup">Back up a save</button><button type="button" class="linkbtn" id="tRestore">Restore a save</button></div>
          ${newer ? `<p class="note update">This isn’t the current version of Runewise. <a href="./${newer}">Load the current one</a> (your saves come along).</p>` : ''}
          ${G.persistent ? cloudLine() : '<p class="note">Saving isn’t available in this browser view, so progress lasts until you close the tab.</p>'}
          ${version ? `<p class="note dim small">Version ${version}</p>` : ''}`;
      } else if (view.kind === 'new') {
        const sw = (kind: string, list: readonly (readonly string[])[], cur: string): string => list.map((c, i) => `<button type="button" class="swatch ${c[0] === cur ? 'on' : ''}" data-tl="${kind}:${i}" style="background:${c[0]}" aria-label="${kind} ${i + 1}"></button>`).join('');
        body = `<form class="newgame win wide" id="newForm"><label for="nameIn">What’s your hero’s name?</label>
          <input id="nameIn" maxlength="12" autocomplete="off" value="${esc(heroName)}" spellcheck="false">
          <div class="lookpick"><div class="preview" id="tPrev"></div><div class="gearlist">
            <div class="chips">${HAIR_STYLES.map(st => `<button type="button" class="qbtn ${look.hairStyle === st ? 'on' : ''}" data-tl="style:${st}">${st}</button>`).join('')}</div>
            <div class="small dim">Hair</div><div class="swatches">${sw('hair', HAIR_COLORS, look.hair[0])}</div>
            <div class="small dim">Skin</div><div class="swatches">${sw('skin', SKIN_TONES, look.skin[0])}</div>
            <div class="small dim">You can change your look and clothes any time in the Hero sheet.</div></div></div>
          ${CHAPTERS.some(c => c.id === 'story1') ? `<label for="startRoad" class="small">Choose your first adventure</label><select id="startRoad"><option value="math" ${startRoad === 'math' ? 'selected' : ''}>Number Road · The First Shard</option><option value="reading" ${startRoad === 'reading' ? 'selected' : ''}>Story Road · The First Lumen Thread</option></select>` : ''}
          <div class="qrow center"><button type="submit" class="bigbtn" id="startBtn">Begin the quest</button><button type="button" class="qbtn" id="tBack">Back</button></div></form>`;
      } else if (view.kind === 'delete') {
        const s = slots[view.slot]!;
        body = `<div class="newgame win"><p>Delete <b>${esc(s.name)}</b> (Lv ${s.level})? This can’t be undone.</p><div class="qrow center"><button type="button" class="qbtn danger" id="tDelYes">Yes, delete</button><button type="button" class="qbtn" id="tBack">Cancel</button></div></div>`;
      } else if (view.kind === 'backup') {
        const filled = slots.map((s, i) => (s ? i : -1)).filter(i => i >= 0);
        body = `<div class="newgame win wide"><p>Copy this code somewhere safe. Paste it into “Restore a save” on any device to bring your hero along.</p>
          <label for="bkSlot" class="small">Slot</label> <select id="bkSlot">${filled.map(i => `<option value="${i}">${i + 1}: ${esc(slots[i]!.name)}</option>`).join('')}</select>
          <textarea id="bkText" rows="5" readonly></textarea><div class="qrow center"><button type="button" class="qbtn go" id="bkCopy">Copy</button><button type="button" class="qbtn" id="tBack">Back</button></div></div>`;
      } else if (view.kind === 'mods') {
        body = `<div class="newgame win wide"><p><b>Mod packs</b> add clothing and items. Mod items show up in your Hero sheet under Gear. How to make one: docs/mods.md in the Runewise repo.</p>
          ${loaded.length ? loaded.map(l => `<div class="srow"><span><b>${esc(l.pack.name)}</b> <span class="dim small">${l.pack.gear.length} item${l.pack.gear.length === 1 ? '' : 's'}${l.pack.author ? ` · ${esc(l.pack.author)}` : ''}${l.builtIn ? ' · built in' : ''}</span></span>${l.builtIn ? '' : `<button type="button" class="qbtn" data-rmmod="${esc(l.pack.id)}">Remove</button>`}</div>`).join('') : '<p class="dim">No mod packs loaded.</p>'}
          <textarea id="imText" rows="5" placeholder='Paste a mod pack here: { "format": "runewise-mod", ... }'></textarea>
          <div class="qrow center"><button type="button" class="qbtn go" id="modAdd">Add pack</button><button type="button" class="qbtn" id="tBack">Back</button></div></div>`;
      } else if (view.kind === 'import') {
        body = `<div class="newgame win wide"><p><b>Bring a hero.</b> Paste a hero code from the Character sheet tab (it starts with RWH1-), or choose a character sheet file. Your hero arrives in Emberfall with their stats, level, gear, look, what they’ve learned and the chapters they’ve finished.</p>
          <textarea id="imText" rows="5" placeholder="RWH1-…"></textarea>
          <input type="file" id="imFile" accept=".json,.txt,application/json,text/plain">
          <label for="imSlot" class="small">Into slot</label> <select id="imSlot">${slots.map((s, i) => `<option value="${i}" ${!s ? 'selected' : ''}>${i + 1}: ${s ? `${esc(s.name)} (will be replaced)` : 'empty'}</option>`).join('')}</select>
          <div class="qrow center"><button type="button" class="qbtn go" id="imGo">Bring them in</button><button type="button" class="qbtn" id="tBack">Back</button></div></div>`;
      } else {
        body = `<div class="newgame win wide"><p>Paste a backup code, or choose a backup file.</p><textarea id="rsText" rows="5" placeholder="Paste the code here"></textarea>
          <input type="file" id="rsFile" accept=".json,.txt,application/json,text/plain">
          <label for="rsSlot" class="small">Into slot</label> <select id="rsSlot">${slots.map((s, i) => `<option value="${i}">${i + 1}: ${s ? `${esc(s.name)} (will be replaced)` : 'empty'}</option>`).join('')}</select>
          <div class="qrow center"><button type="button" class="qbtn go" id="rsGo">Restore</button><button type="button" class="qbtn" id="tBack">Back</button></div></div>`;
      }
      el.innerHTML = `<div class="eyebrow">Grade 4 · The Shattered Lumen</div><h1>Runewise</h1><p class="tag">Learn it. Prove it. Level up.</p>${body}${note ? `<p class="note">${note}</p>` : ''}`;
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
      on('#tImport', () => { view = { kind: 'import' }; note = ''; void render(); });
      on('#tMods', () => { view = { kind: 'mods' }; note = ''; void render(); });
      on('[data-rmmod]', b => { removeMod(b.dataset.rmmod!); note = 'Removed. Its items disappear after you reload.'; void render(); });
      on('#modAdd', () => { const r = addMod((el.querySelector('#imText') as HTMLTextAreaElement).value); note = 'errors' in r ? r.errors.map(esc).join('<br>') : `Added “${esc(r.pack.name)}”. Its items are in your Hero sheet under Gear.`; void render(); });
      on('[data-tl]', b => {
        const [k, v] = b.dataset.tl!.split(':') as [string, string];
        heroName = (el.querySelector('#nameIn') as HTMLInputElement | null)?.value ?? heroName;
        if (k === 'style') look.hairStyle = v as HairStyle; else if (k === 'hair') look.hair = HAIR_COLORS[Number(v)]!; else look.skin = SKIN_TONES[Number(v)]!;
        sfx('blip'); void render();
      });
      const prev = el.querySelector('#tPrev') as HTMLElement | null;
      if (prev) {
        const h = newHero('x'); h.look = look;
        const L = heroLook(appearanceOf(h));
        void Promise.all((['down', 'right', 'up'] as const).map(d => rasterize(walkerSvg(L, d, 0), 128, 192))).then(cs => { prev.replaceChildren(...cs); });
      }
      const imFile = el.querySelector('#imFile') as HTMLInputElement | null;
      if (imFile) imFile.onchange = () => { const f = imFile.files?.[0]; if (f) void f.text().then(t => ((el.querySelector('#imText') as HTMLTextAreaElement).value = t)); };
      on('#imGo', () => void (async () => {
        const text = (el.querySelector('#imText') as HTMLTextAreaElement).value;
        const slot = Number((el.querySelector('#imSlot') as HTMLSelectElement).value);
        try {
          const r = saveFromCode(text, slot);
          if (G.saves && G.persistent) await G.saves.save(slot, r.save);
          done({ slot, save: r.save, isNew: r.isNew });
        } catch (e) { note = (e as Error).message; await render(); }
      })());
      on('#tDelYes', () => void (async () => { if (view.kind === 'delete') await G.saves?.remove(view.slot); view = { kind: 'slots' }; await render(); })());
      const form = el.querySelector('#newForm') as HTMLFormElement | null;
      const roadPicker = el.querySelector<HTMLSelectElement>('#startRoad');
      if (roadPicker) roadPicker.onchange = () => { startRoad = roadPicker.value; };
      if (form && view.kind === 'new') {
        const slot = view.slot;
        form.onsubmit = e => {
          e.preventDefault(); const n = ($('#nameIn') as HTMLInputElement).value.trim().slice(0, 12) || 'Juniper';
          const sv = freshSave(n, slot); sv.hero.look = { ...look };
          const first = startRoad === 'reading' ? CHAPTERS.find(c => c.id === 'story1') : undefined;
          if (first) Object.assign(sv.world, first.start);
          done({ slot, save: sv, isNew: true });
        };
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
    void newerRelease().then(u => { if (u && !el.hidden) { newer = u; if (view.kind === 'slots') void render(); } });
  });
}
