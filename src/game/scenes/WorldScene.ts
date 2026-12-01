/**
 * The walking map: a ground tilemap, y-sorted props and characters, Echo
 * following one step behind, wandering foes, NPCs with quest markers, and the
 * camera. Story logic lives elsewhere and is reached through G.hooks.
 */
import * as Phaser from 'phaser';
import { FOOTPRINT, MAPS, WALKABLE_PROPS, type Dir, type MapDef, type PropDef } from '../../content/maps';
import { propState } from '../propState';
import type { GroundKey } from '../../art/world';
import { FACES, STEP, faceKey, type FaceKind } from '../../art/depth';
import { terrainOf } from '../../content/terrain';
import { INK } from '../../art/cel';
import type { PropKind } from '../../art/world';
import { FOES, foeTextures } from '../battle/foes';
import { clearHeld, currentDir, onAction, type Action } from '../input';
import { G, flag, toast, world } from '../state';
import { getArt } from '../portraits';
import { heroWalkKey } from '../heroArt';
import { SHADOW_LENGTH, SHADOW_SHEAR, T, walkerKey } from '../textures';
import { activeInkAvatar } from '../../art/inkDaylight';
import { inkGroundOverlay } from '../../art/inkGround';
import { inkWalkFrame, INK_STEP_MS, INK_RIG_ORIGIN_Y, inkNpcSize, type InkFrame } from '../../art/inkMotion';

const MOVE_MS = 170;
const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

interface Walker { spr: Phaser.GameObjects.Sprite; x: number; y: number; dir: Dir; moving: boolean; step: number }
interface FoeObj { id: string; key: string; spr: Phaser.GameObjects.Image; bob: Phaser.GameObjects.Image | null; x: number; y: number; hx: number; hy: number; moving: boolean; cool: number; alive: boolean }

export interface WorldData { map: string; x: number; y: number; dir: Dir }

const feetY = (y: number): number => y * T + 58;
const cx = (x: number): number => x * T + 32;

export class WorldScene extends Phaser.Scene {
  def!: MapDef;
  player!: Walker;
  owl!: Phaser.GameObjects.Image;
  owlPos = { x: 0, y: 0 };
  npcs = new Map<string, Walker>();
  marks = new Map<string, Phaser.GameObjects.Image>();
  foes: FoeObj[] = [];
  props: { def: PropDef; img: Phaser.GameObjects.Image }[] = [];
  extra: Phaser.GameObjects.GameObject[] = [];
  solidProps: boolean[][] = [];
  layer!: Phaser.Tilemaps.TilemapLayer;
  waterTiles: [number, number][] = [];
  waterFrame = 0;
  boss: { spr: Phaser.GameObjects.Image; minis: Phaser.GameObjects.Image[] } | null = null;
  tint: Phaser.GameObjects.Rectangle | null = null;
  unsub: (() => void) | null = null;
  enteredAt = 0;
  /** No surprise encounters until this time (after running away). */
  graceUntil = 0;
  shade: Phaser.GameObjects.Image | null = null;
  fxTime = 0;
  fxFrames = 0;
  fxChecked = false;
  inkTravelTiles = 0;

  constructor() { super('world'); }

  init(data: WorldData): void {
    this.inkTravelTiles = 0;
    this.def = MAPS[data.map] ?? MAPS.village!;
    this.player = { spr: null as unknown as Phaser.GameObjects.Sprite, x: data.x, y: data.y, dir: data.dir, moving: false, step: 0 };
  }

  create(): void {
    const art = getArt();
    const m = this.def;
    this.npcs.clear(); this.marks.clear(); this.foes = []; this.props = []; this.extra = []; this.boss = null; this.waterTiles = [];
    if (!this.textures.exists('tiles')) {
      for (const [k, c] of Object.entries(art.canvases)) if (!this.textures.exists(k)) this.textures.addCanvas(k, c);
      this.textures.addCanvas('tiles', art.tileset);
    }

    // ground
    const data: number[][] = m.ground.map((row, y) => row.map((ch, x) => {
      const opts = terrainOf(ch).tiles as GroundKey[];
      const key = opts[(x * 7 + y * 13) % opts.length]!;
      if (ch === '~') this.waterTiles.push([x, y]);
      return art.tileIndex[key] ?? 0;
    }));
    const tm = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const ts = tm.addTilesetImage('tiles', 'tiles', T, T, 0, 0)!;
    this.layer = tm.createLayer(0, ts, 0, 0) as Phaser.Tilemaps.TilemapLayer;
    this.layer.setDepth(-10);
    if (activeInkAvatar()) {
      const key = `ink-ground-${m.id}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, inkGroundOverlay(m.ground, art.canvases['prop-grass-tuft']!));
      this.add.image(0,0,key).setOrigin(0).setDepth(-9.5);
    }
    this.bakeDepth();

    // props
    this.solidProps = Array.from({ length: m.h }, () => Array<boolean>(m.w).fill(false));
    for (const p of m.props) this.addProp(p);
    this.shade = this.add.image(0, 0, this.shadeTexture().key).setOrigin(0).setDepth(-8).setAlpha(0.3);
    this.refreshProps();

    // characters
    this.player.spr = this.add.sprite(cx(this.player.x), feetY(this.player.y), this.heroTex(this.player.dir, 0)).setOrigin(0.5, activeInkAvatar() ? INK_RIG_ORIGIN_Y : 1);
    this.faceSprite(this.player, this.player.dir, 0);
    const [dx, dy] = DV[this.player.dir];
    this.owlPos = { x: this.player.x - dx, y: this.player.y - dy };
    this.owl = this.add.image(cx(this.owlPos.x), feetY(this.owlPos.y) - 30, 'owl-0').setOrigin(0.5, 1);
    for (const n of m.npcs) {
      const w: Walker = { spr: this.add.sprite(cx(n.x), feetY(n.y), walkerKey(n.look, 'down', 0)).setOrigin(0.5, 1), x: n.x, y: n.y, dir: n.dir, moving: false, step: 0 };
      w.spr.setData('look', n.look);
      this.faceSprite(w, n.dir, 0);
      this.npcs.set(n.id, w);
      const mk = this.add.image(cx(n.x), feetY(n.y) - (activeInkAvatar() ? inkNpcSize(n.look).height + 10 : 104), 'mark').setOrigin(0.5, 1).setVisible(false);
      this.tweens.add({ targets: mk, y: mk.y - 6, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.marks.set(n.id, mk);
    }
    for (const f of m.foes) this.addFoe(f.id, f.key, f.x, f.y);
    if (m.boss && !flag(m.boss.flag)) this.addBoss();

    // atmosphere
    if (m.dark) this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(9000);
    this.applyFx();
    if (m.id === 'village') { this.tint = this.add.rectangle(0, 0, 1280, 720, 0x1c1c5a, activeInkAvatar() ? 0.09 : 0.2).setOrigin(0).setScrollFactor(0).setDepth(8999); this.tint.setVisible(!flag('restored')); }

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, m.w * T, m.h * T);
    cam.startFollow(this.player.spr, true, 0.18, 0.18, 0, 40);
    cam.setRoundPixels(true);
    cam.fadeIn(260, 8, 6, 22);

    this.time.addEvent({ delay: 560, loop: true, callback: () => this.animateWater() });
    this.unsub?.();
    this.unsub = onAction(a => this.onAction(a));
    this.events.once('shutdown', () => { this.unsub?.(); this.unsub = null; });
    this.enteredAt = this.time.now;
    this.refreshMarks();
    G.hooks.refreshWorld = () => this.refresh();
    G.hooks.goMap = (map, x, y, dir) => this.goMap(map, x, y, dir);
    this.game.events.emit('world-ready', this);
  }

  /* ---------- building ---------- */
  heroTex(dir: Dir, f: InkFrame): string { return heroWalkKey(dir === 'left' ? 'right' : dir, f); }

  addProp(p: PropDef): void {
    const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
    const big = !!FOOTPRINT[p.kind];
    let img: Phaser.GameObjects.Image;
    if (p.kind === 'bridge' || p.kind === 'bridgeBroken') img = this.add.image(p.x * T, p.y * T, `prop-${p.kind}`).setOrigin(0, 0).setDepth(-5);
    else if (big) img = this.add.image(p.x * T, (p.y + h) * T + 6, `prop-${p.kind}`).setOrigin(0, 1);
    else img = this.add.image(cx(p.x), (p.y + 1) * T - 2, `prop-${p.kind}`).setOrigin(0.5, 1);
    if (img.depth === 0) img.setDepth(img.y - 8);
    if (p.kind === 'pedestal') {
      const top = this.add.image(cx(p.x), (p.y + 1) * T - 34, 'prop-lumenCracked').setOrigin(0.5, 1).setDepth(img.y - 6).setData('lift', 32);
      this.extra.push(top);
      img.setData('crystal', top);
    }
    if (p.kind === 'caveMouth') {
      const seal = this.add.rectangle(cx(p.x), (p.y + 1) * T - 30, 44, 60, 0xa98ae0, 0.45).setDepth(img.y - 7);
      this.tweens.add({ targets: seal, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
      img.setData('seal', seal);
    }
    this.props.push({ def: p, img });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.solidProps[p.y + j]) this.solidProps[p.y + j]![p.x + i] = !WALKABLE_PROPS.has(p.kind);
  }

  /** Re-applies story state to props: chests opened, bridge fixed, crystals restored... */
  refreshProps(): void {
    for (const { def: p, img } of this.props) {
      const kind = this.propKind(p);
      if (kind === null) { img.setVisible(false); this.setSolid(p, false); continue; }
      if (img.texture.key !== `prop-${kind}`) img.setTexture(`prop-${kind}`);
      img.setVisible(true);
      this.setSolid(p, !WALKABLE_PROPS.has(kind));
      const crystal = img.getData('crystal') as Phaser.GameObjects.Image | undefined;
      if (crystal) {
        const whole = p.id === 'lumen' ? flag('restored') : flag('heart');
        crystal.setTexture(whole ? 'prop-lumen' : 'prop-lumenCracked');
        crystal.setVisible(p.id === 'lumen' || flag('boss'));
      }
      const seal = img.getData('seal') as Phaser.GameObjects.Rectangle | undefined;
      if (seal) seal.setVisible(!flag('lesson:twin-strike'));
    }
    if (this.tint) this.tint.setVisible(!flag('restored'));
    this.drawShadows();
  }

  /** What a prop should look like now, or null if it's gone. */
  propKind(p: PropDef): PropKind | null { return propState(p); }

  setSolid(p: PropDef, v: boolean): void {
    const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.solidProps[p.y + j]) this.solidProps[p.y + j]![p.x + i] = v;
  }

  addFoe(id: string, key: string, x: number, y: number): void {
    const def = FOES[key]!;
    const spr = this.add.image(cx(x), feetY(y) - 4, foeTextures(def).world).setOrigin(0.5, 1);
    const f: FoeObj = { id, key, spr, bob: null, x, y, hx: x, hy: y, moving: false, cool: 600 + Math.random() * 900, alive: true };
    this.tweens.add({ targets: spr, scaleY: 0.92, scaleX: 1.05, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.foes.push(f);
  }

  addBoss(): void {
    const b = this.def.boss!;
    const spr = this.add.image(cx(b.x), feetY(b.y) + 10, b.sprite).setOrigin(0.5, 1).setScale(b.scale ?? 1);
    spr.setDepth(spr.y);
    const minis = b.minis ? [0, 1, 2].map(() => this.add.image(0, 0, b.minis!).setDepth(spr.y + 1)) : [];
    this.boss = { spr, minis };
    this.tweens.add({ targets: spr, y: spr.y - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /**
   * 3/4 view: bakes the ground's height steps into one image per map. Where the
   * ground drops toward the viewer, the higher ground's front face is drawn on
   * the lower tile (a grass lip, a bank down to water, a cave wall's rock face);
   * side steps get an ink line, plus a soft shadow when the high side is west.
   */
  bakeDepth(): void {
    const m = this.def, key = `decor-${m.id}`;
    if (!this.textures.exists(key)) {
      const art = getArt();
      const tex = this.textures.createCanvas(key, m.w * T, m.h * T)!;
      const g = tex.getContext();
      const at = (x: number, y: number): string | undefined => m.ground[y]?.[x];
      const ht = (c: string | undefined): number => (c === undefined ? 0 : terrainOf(c).height);
      const faceOnto = (x: number, y: number): number => { const a = at(x, y - 1), b = at(x, y); return a !== undefined && b !== undefined && ht(a) > ht(b) ? (ht(a) - ht(b)) * STEP : 0; };
      const pick = (kind: FaceKind, h: number, water: boolean): HTMLCanvasElement | undefined => {
        const opts = FACES.filter(([k, , w]) => k === kind && w === water).sort((p, q) => Math.abs(p[1] - h) - Math.abs(q[1] - h));
        return opts[0] ? art.canvases[faceKey(kind, opts[0][1], water)] : undefined;
      };
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const here = at(x, y)!, hh = ht(here);
        // west/east steps
        const r = at(x + 1, y);
        if (r !== undefined && ht(r) !== hh) {
          const big = Math.abs(ht(r) - hh) > 1;
          if (hh > ht(r)) { const gr = g.createLinearGradient((x + 1) * T, 0, (x + 1) * T + 12, 0); gr.addColorStop(0, 'rgba(26,18,56,0.28)'); gr.addColorStop(1, 'rgba(26,18,56,0)'); g.fillStyle = gr; g.fillRect((x + 1) * T, y * T, 12, T); }
          g.fillStyle = big ? 'rgba(27,21,48,0.85)' : 'rgba(27,21,48,0.45)';
          g.fillRect((x + 1) * T - 1, y * T, 2, T);
        }
        // faces down onto this tile from the tile above
        const fh = faceOnto(x, y);
        if (fh) {
          const above = at(x, y - 1)!;
          const kind = terrainOf(above).face ?? 'earth';
          const face = pick(kind === 'stone' && terrainOf(here).steps ? 'stairs' : kind, fh, terrainOf(here).height < 0);
          if (face) g.drawImage(face, x * T, y * T, T, face.height);
          const fhPx = face?.height ?? fh;
          g.fillStyle = INK;
          if (!faceOnto(x - 1, y)) g.fillRect(x * T - 1, y * T, 2, fhPx);
          if (!faceOnto(x + 1, y)) g.fillRect((x + 1) * T - 1, y * T, 2, fhPx);
        } else if (y > 0 && ht(at(x, y - 1)) < hh) {
          // the far edge of higher ground: a light rim (and an ink line where it meets water)
          if (at(x, y - 1) === '~') { g.fillStyle = 'rgba(27,21,48,0.85)'; g.fillRect(x * T, y * T - 1, T, 3); }
          g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x * T, y * T + 2, T, 2);
        }
      }
      tex.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0).setDepth(-9);
  }

  /** One canvas per map holding every prop's cast shadow, drawn solid and faded once so overlaps don't darken. */
  shadeTexture(): Phaser.Textures.CanvasTexture {
    const key = `shade-${this.def.id}`;
    return (this.textures.exists(key) ? this.textures.get(key) : this.textures.createCanvas(key, this.def.w * T, this.def.h * T)) as Phaser.Textures.CanvasTexture;
  }
  drawShadows(): void {
    const tex = this.shadeTexture(), g = tex.getContext(), art = getArt();
    g.clearRect(0, 0, tex.width, tex.height);
    const cast = (img: Phaser.GameObjects.Image): void => {
      if (!img.visible) return;
      const sh = art.canvases[`shadow-${img.texture.key.replace(/^prop-/, '')}`];
      // something standing on top of another prop (the crystal on its pedestal) casts from that height
      const lift = (img.getData('lift') as number | undefined) ?? 0;
      if (sh) g.drawImage(sh, img.x - img.displayOriginX + lift * SHADOW_SHEAR, img.y - img.displayOriginY + lift * (1 + SHADOW_LENGTH));
    };
    for (const { img } of this.props) cast(img);
    for (const e of this.extra) if (e instanceof Phaser.GameObjects.Image) cast(e);
    tex.refresh();
  }

  /** Camera finish: a light vignette that frames the scene like a diorama. F toggles it. */
  applyFx(): void {
    const f = this.cameras.main.filters.external;
    f.clear();
    if (!G.fx) return;
    // (Phaser's tilt-shift filter washed the colors out and costs 100 samples a pixel, so it's not used.)
    if (!this.def.dark) f.addVignette(0.5, 0.5, 0.95, activeInkAvatar() ? 0.12 : 0.22);
  }

  waterTilesFromMap(): [number, number][] {
    const out: [number, number][] = [];
    this.def.ground.forEach((row, y) => row.forEach((ch, x) => { if (ch === '~') out.push([x, y]); }));
    return out;
  }
  animateWater(): void {
    this.waterFrame ^= 1;
    const idx = getArt().tileIndex[this.waterFrame ? 'water2' : 'water'];
    for (const [x, y] of this.waterTiles) this.layer.putTileAt(idx, x, y);
  }

  /* ---------- queries ---------- */
  npcAt(x: number, y: number): string | null { for (const [id, n] of this.npcs) if (n.x === x && n.y === y) return id; return null; }
  foeAt(x: number, y: number): FoeObj | null { return this.foes.find(f => f.alive && f.x === x && f.y === y) ?? null; }
  propAt(x: number, y: number): PropDef | null {
    for (const { def: p } of this.props) {
      const [w, h] = FOOTPRINT[p.kind] ?? [1, 1];
      if (x >= p.x && x < p.x + w && y >= p.y && y < p.y + h && this.propKind(p) !== null) return p;
    }
    return null;
  }
  walkable(x: number, y: number): boolean {
    const m = this.def;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
    const p = this.propAt(x, y);
    if (p && WALKABLE_PROPS.has(this.propKind(p)!)) return true;
    if (terrainOf(m.ground[y]![x]).solid) return false;
    if (this.solidProps[y]![x]) return false;
    if (this.npcAt(x, y)) return false;
    if (this.boss && m.boss && Math.abs(x - m.boss.x) <= 1 && Math.abs(y - m.boss.y) <= 1) return false;
    return true;
  }

  /* ---------- input + movement ---------- */
  onAction(a: Action): void {
    if (a === 'fx') { G.fx = !G.fx; try { localStorage.setItem('rw-fx', G.fx ? '1' : '0'); } catch { /* storage may be blocked */ } this.applyFx(); return; }
    if (G.mode !== 'explore' || this.player.moving) return;
    if (a === 'ok') this.interact();
  }

  interact(): void {
    const [dx, dy] = DV[this.player.dir];
    const tx = this.player.x + dx, ty = this.player.y + dy;
    const npc = this.npcAt(tx, ty);
    if (npc) {
      const n = this.npcs.get(npc)!;
      this.faceSprite(n, OPP[this.player.dir], 0);
      void this.run(() => G.hooks.talk!(npc));
      return;
    }
    const p = this.propAt(tx, ty);
    if (p?.id) void this.run(() => G.hooks.interact!(p.id!, tx, ty));
  }

  /** Runs a story script with exploration paused. */
  async run(fn: () => Promise<void>): Promise<void> {
    if (G.mode !== 'explore') return;
    G.mode = 'script';
    clearHeld();
    try { await fn(); } finally { if (G.mode === 'script') G.mode = 'explore'; this.refresh(); }
  }

  faceSprite(w: Walker, dir: Dir, f: InkFrame): void {
    w.dir = dir;
    const look = w.spr.getData('look') as string | undefined;
    const key = look ? walkerKey(look, dir === 'left' ? 'right' : dir, f > 2 ? 0 : f as 0 | 1 | 2) : this.heroTex(dir, f);
    w.spr.setTexture(key);
    w.spr.setFlipX(dir === 'left');
  }

  tryMove(d: Dir): void {
    const p = this.player;
    const ink = !!activeInkAvatar();
    if (!ink) this.faceSprite(p, d, 0);
    const [dx, dy] = DV[d];
    const tx = p.x + dx, ty = p.y + dy;
    const foe = this.foeAt(tx, ty);
    if (foe) { this.faceSprite(p, d, 0); void this.encounter(foe); return; }
    if (!this.walkable(tx, ty)) {
      this.faceSprite(p, d, 0);
      // walking into a closed lesson gate opens its lesson, so nobody gets stuck not knowing to press Space
      const gate = this.propAt(tx, ty);
      if (gate?.id && this.propKind(gate) === 'runegate') void this.run(() => G.hooks.interact!(gate.id!, tx, ty));
      return;
    }
    const ox = this.owlPos.x, oy = this.owlPos.y;
    this.owlPos = { x: p.x, y: p.y };
    p.x = tx; p.y = ty; p.moving = true; p.step ^= 1;
    const travelStart = this.inkTravelTiles, duration = ink ? INK_STEP_MS : MOVE_MS;
    this.faceSprite(p, d, ink ? inkWalkFrame(travelStart) : p.step ? 1 : 2);
    this.tweens.add({ targets: p.spr, x: cx(tx), y: feetY(ty), duration,
      onUpdate: (tween: Phaser.Tweens.Tween) => { if (ink) this.faceSprite(p, d, inkWalkFrame(travelStart + tween.progress)); },
      onComplete: () => {
        p.moving = false;
        if (ink) this.inkTravelTiles = travelStart + 1;
        if (!ink || !currentDir() || G.mode !== 'explore') this.faceSprite(p, d, 0);
        void this.onStep();
      } });
    this.tweens.add({ targets: this.owl, x: cx(this.owlPos.x), y: feetY(this.owlPos.y) - 30, duration: duration + 30 });
    void ox; void oy;
  }

  async onStep(): Promise<void> {
    const p = this.player;
    world().x = p.x; world().y = p.y; world().dir = p.dir;
    const ex = this.def.exits.find(e => e.x === p.x && e.y === p.y);
    if (ex) { await this.run(async () => { if (await G.hooks.canLeave!(ex.to)) { await this.goMap(ex.to, ex.tx, ex.ty, ex.dir); } else this.stepBack(); }); return; }
    const near = this.time.now > this.graceUntil ? this.foes.find(f => f.alive && Math.abs(f.x - p.x) + Math.abs(f.y - p.y) <= 1) : undefined;
    if (near) { void this.encounter(near); return; }
    if (G.mode === 'explore') await G.hooks.onStep?.(this.def.id, p.x, p.y);
  }

  stepBack(): void {
    const p = this.player, [dx, dy] = DV[p.dir];
    p.x -= dx; p.y -= dy;
    p.spr.setPosition(cx(p.x), feetY(p.y));
    world().x = p.x; world().y = p.y;
  }

  place(x: number, y: number, dir: Dir): void {
    const p = this.player;
    p.x = x; p.y = y;
    p.spr.setPosition(cx(x), feetY(y));
    this.faceSprite(p, dir, 0);
    const [dx, dy] = DV[dir];
    this.owlPos = { x: x - dx, y: y - dy };
    this.owl.setPosition(cx(this.owlPos.x), feetY(this.owlPos.y) - 30);
    world().x = x; world().y = y; world().dir = dir;
  }

  goMap(map: string, x: number, y: number, dir: Dir): Promise<void> {
    return new Promise(resolve => {
      clearHeld();
      Object.assign(world(), { map, x, y, dir });
      this.cameras.main.fadeOut(240, 8, 6, 22);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.game.events.once('world-ready', async () => { await G.hooks.onEnter?.(map); resolve(); });
        this.scene.restart({ map, x, y, dir });
      });
    });
  }

  moveNpc(id: string, x: number, y: number, dir: Dir): void {
    const n = this.npcs.get(id);
    if (!n) return;
    n.x = x; n.y = y;
    n.spr.setPosition(cx(x), feetY(y));
    this.faceSprite(n, dir, 0);
    this.marks.get(id)?.setPosition(cx(x), feetY(y) - (activeInkAvatar() ? inkNpcSize(n.spr.getData('look') as string).height + 10 : 104));
  }

  async encounter(f: FoeObj): Promise<void> {
    if (G.mode !== 'explore' || !f.alive) return;
    G.mode = 'battle';
    clearHeld();
    this.player.moving = false;
    const won = await G.hooks.encounter!(f.key, f.id);
    if (won) { f.alive = false; this.tweens.add({ targets: f.spr, alpha: 0, scale: 1.6, duration: 300, onComplete: () => f.spr.setVisible(false) }); }
    else { f.cool = 2500; this.graceUntil = this.time.now + 2000; }
    if (G.mode === 'battle' || G.mode === 'script') G.mode = 'explore';
    this.refresh();
  }

  refresh(): void {
    this.refreshProps();
    this.refreshMarks();
    if (this.boss && this.def.boss && flag(this.def.boss.flag)) { this.boss.spr.destroy(); this.boss.minis.forEach(m => m.destroy()); this.boss = null; }
    this.faceSprite(this.player, this.player.dir, 0);
  }

  refreshMarks(): void { for (const [id, mk] of this.marks) mk.setVisible(!!G.hooks.npcMark?.(id)); }

  updateFoe(f: FoeObj, dt: number): void {
    if (!f.alive || f.moving) return;
    f.cool -= dt;
    if (f.cool > 0) return;
    f.cool = 700 + Math.random() * 1100;
    const dirs: Dir[] = ['up', 'down', 'left', 'right'];
    const [dx, dy] = DV[dirs[Math.floor(Math.random() * 4)]!];
    const tx = f.x + dx, ty = f.y + dy;
    if (Math.abs(tx - f.hx) > 2 || Math.abs(ty - f.hy) > 2 || !this.walkable(tx, ty) || this.foeAt(tx, ty) || (tx === this.player.x && ty === this.player.y)) return;
    f.x = tx; f.y = ty; f.moving = true;
    this.tweens.add({ targets: f.spr, x: cx(tx), y: feetY(ty) - 4, duration: 320, onComplete: () => {
      f.moving = false;
      if (G.mode === 'explore' && this.time.now - this.enteredAt > 900 && this.time.now > this.graceUntil && Math.abs(f.x - this.player.x) + Math.abs(f.y - this.player.y) <= 1) void this.encounter(f);
    } });
  }

  /** If effects drag the frame rate down for a few seconds, turn them off (F turns them back on). */
  watchFps(dt: number): void {
    if (!G.fx || this.fxChecked || (window as unknown as Record<string, unknown>).__RW_TEST__) return;
    this.fxTime += dt;
    if (this.fxTime < 2000) return;
    this.fxFrames++;
    if (this.fxTime < 6000) return;
    this.fxChecked = true;
    const fps = (this.fxFrames * 1000) / (this.fxTime - 2000);
    if (fps < 30) { G.fx = false; this.applyFx(); toast('Effects off so the game runs smoothly. Press F to turn them back on.'); }
  }

  update(time: number, dt: number): void {
    this.watchFps(dt);
    const p = this.player;
    if (activeInkAvatar() && !p.moving && (G.mode !== 'explore' || !currentDir())) this.faceSprite(p, p.dir, 0);
    if (G.mode === 'explore' && !p.moving) { const d = currentDir(); if (d) this.tryMove(d); }
    if (G.mode === 'explore') for (const f of this.foes) this.updateFoe(f, dt);
    // depth sort by feet
    p.spr.setDepth(p.spr.y);
    this.owl.setDepth(Math.max(this.owl.y + 30, p.spr.y - 1) + 0.5);
    this.owl.y += Math.sin(time / 240) * 0.25;
    this.owl.setTexture(Math.floor(time / 260) % 2 ? 'owl-1' : 'owl-0');
    this.owl.setFlipX(this.owl.x > p.spr.x);
    for (const n of this.npcs.values()) n.spr.setDepth(n.spr.y);
    for (const [id, mk] of this.marks) mk.setDepth(this.npcs.get(id)!.spr.y + 200);
    for (const f of this.foes) f.spr.setDepth(f.spr.y);
    if (this.boss) {
      const b = this.boss.spr;
      this.boss.minis.forEach((mi, i) => { const a = time / 700 + i * 2.094; mi.setPosition(b.x + Math.cos(a) * 70, b.y - 90 + Math.sin(a) * 22).setDepth(Math.sin(a) > 0 ? b.depth + 1 : b.depth - 1); });
    }
  }
}
