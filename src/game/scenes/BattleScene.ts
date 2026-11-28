/**
 * Battle visuals: a cel-shaded backdrop, the hero and Echo on the left, the foe
 * on the right, and the hits, flashes and sparkles. The turn logic lives in
 * battle/battle.ts and drives this scene; menus and riddles are HTML on top.
 */
import * as Phaser from 'phaser';
import { heroBattleKey } from '../heroArt';

export interface BattleData { bg: string; foeTex: string; foeScale?: number }

export const HERO_AT = { x: 330, y: 650 }, OWL_AT = { x: 190, y: 360 }, FOE_AT = { x: 930, y: 640 };

export class BattleScene extends Phaser.Scene {
  heroImg!: Phaser.GameObjects.Image;
  owlImg!: Phaser.GameObjects.Image;
  foeImg!: Phaser.GameObjects.Image;
  data_!: BattleData;
  constructor() { super('battle'); }

  init(d: BattleData): void { this.data_ = d; }

  create(): void {
    const d = this.data_;
    this.add.image(0, 0, d.bg).setOrigin(0);
    this.add.ellipse(HERO_AT.x, HERO_AT.y - 6, 220, 40, 0x07061a, 0.3);
    this.add.ellipse(FOE_AT.x, FOE_AT.y - 6, 240, 44, 0x07061a, 0.3);
    this.heroImg = this.add.image(HERO_AT.x, HERO_AT.y, heroBattleKey()).setOrigin(0.5, 1);
    this.owlImg = this.add.image(OWL_AT.x, OWL_AT.y, 'owlB').setOrigin(0.5, 0.5);
    this.foeImg = this.add.image(FOE_AT.x, FOE_AT.y, d.foeTex).setOrigin(0.5, 1).setScale(d.foeScale ?? 1);
    this.tweens.add({ targets: this.owlImg, y: OWL_AT.y - 10, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: this.foeImg, scaleY: (d.foeScale ?? 1) * 0.96, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.cameras.main.fadeIn(220, 255, 255, 255);
    this.game.events.emit('battle-ready', this);
  }

  /** Tween wrapped in a promise, with a timer fallback so scripts never hang. */
  tw(cfg: Phaser.Types.Tweens.TweenBuilderConfig & { duration: number }): Promise<void> {
    return new Promise(res => {
      let done = false;
      const fin = (): void => { if (!done) { done = true; res(); } };
      this.tweens.add({ ...cfg, onComplete: fin });
      setTimeout(fin, cfg.duration * ((cfg.yoyo ? 2 : 1) * ((cfg.repeat as number | undefined ?? 0) + 1)) + 200);
    });
  }
  wait(ms: number): Promise<void> { return new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 150) : ms)); }

  async lunge(hit: boolean, twin = false): Promise<void> {
    const far = hit ? 300 : 90;
    await Promise.all([
      this.tw({ targets: this.heroImg, x: HERO_AT.x + far, duration: 200, ease: 'Quad.easeIn' }),
      twin ? this.tw({ targets: this.owlImg, x: OWL_AT.x + far + 40, duration: 220, ease: 'Quad.easeIn' }) : Promise.resolve(),
    ]);
    if (!hit) this.burst(HERO_AT.x + far + 60, HERO_AT.y - 150, [0x8d89ad, 0x5d5a78], 10);
    await Promise.all([
      this.tw({ targets: this.heroImg, x: HERO_AT.x, duration: 240, ease: 'Quad.easeOut' }),
      twin ? this.tw({ targets: this.owlImg, x: OWL_AT.x, duration: 260 }) : Promise.resolve(),
    ]);
  }

  async foeHit(perfect: boolean): Promise<void> {
    this.flash(this.foeImg);
    this.cameras.main.shake(perfect ? 320 : 160, perfect ? 0.012 : 0.006);
    this.burst(FOE_AT.x, FOE_AT.y - 140, perfect ? [0xffffff, 0xf5c451, 0xfff4c8] : [0xffffff, 0xf5c451, 0x57d9c9], perfect ? 36 : 18);
    await this.tw({ targets: this.foeImg, x: FOE_AT.x + 24, duration: 70, yoyo: true });
  }

  async foeAttack(): Promise<void> {
    await this.tw({ targets: this.foeImg, x: FOE_AT.x - 160, duration: 200, ease: 'Quad.easeIn' });
    this.flash(this.heroImg, 0xff8f8f);
    this.cameras.main.shake(180, 0.008);
    await this.tw({ targets: this.foeImg, x: FOE_AT.x, duration: 240 });
  }

  flash(img: Phaser.GameObjects.Image, color = 0xffffff): void {
    img.setTint(color).setTintMode(Phaser.TintModes.FILL);
    setTimeout(() => { if (img.active) img.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); }, 140);
  }

  pop(text: string, color: string, x = FOE_AT.x, y = FOE_AT.y - 300): void {
    const t = this.add.text(x, y, text, { fontFamily: 'Nunito, sans-serif', fontSize: '44px', fontStyle: '900', color, stroke: '#1b1530', strokeThickness: 8 }).setOrigin(0.5);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1200, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  burst(x: number, y: number, colors: number[], n = 16): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 220;
      const d = this.add.image(x, y, 'dot').setTint(colors[i % colors.length]!).setScale(0.6 + Math.random() * 0.9);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * s, y: y + Math.sin(a) * s + 60, alpha: 0, duration: 600 + Math.random() * 500, ease: 'Quad.easeOut', onComplete: () => d.destroy() });
    }
  }

  setFoe(tex: string, scale?: number): void { this.foeImg.setTexture(tex); if (scale) this.foeImg.setScale(scale); }

  async foeVanish(): Promise<void> {
    this.burst(FOE_AT.x, FOE_AT.y - 140, [0xffffff, 0x57d9c9, 0xc8fff6, 0x9a5ad8], 40);
    await this.tw({ targets: this.foeImg, alpha: 0, scale: this.foeImg.scale * 1.3, duration: 500 });
  }

  async foeReform(tex: string, scale: number): Promise<void> {
    this.foeImg.setTexture(tex).setScale(scale * 0.6).setAlpha(0);
    this.burst(FOE_AT.x, FOE_AT.y - 140, [0x9a5ad8, 0xe8c8ff], 30);
    this.cameras.main.shake(300, 0.01);
    await this.tw({ targets: this.foeImg, alpha: 1, scale, duration: 500, ease: 'Back.easeOut' });
  }
}
