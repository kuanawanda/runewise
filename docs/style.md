# Visual style: 2D cel-shaded

Chosen 2026-11-27: 2D characters with a clear cel-shaded look, inspired by Final Fantasy character art. The level prototypes (`src/proto/levels/art.ts`) are code sketches of these rules. Final art should be drawn by an artist to the same rules.

## Characters
- **Proportions:** 2.5–3 heads tall. Big expressive eyes. Readable silhouettes at small sizes.
- **Light:** always from the upper left.
- **Shading:** one flat base color per material plus **one** hard-edged shadow tone (a crescent on the lower-right side). No soft gradients on characters.
- **Outline:** dark ink (`#1b1530`, not pure black), about 3px at 1× scale, round joins. Interior lines thinner.
- **Highlights:** small, hard, white or near-white shapes on eyes, metal, crystals and hair. Never airbrushed.
- **Eyes:** dark base, colored iris, one or two hard highlights.

## Backgrounds
- Flat color bands for sky and ground, with big shapes split into a lit face and a shadow face (see the pyramids).
- Less saturated and thinner-lined than characters, so characters pop.
- Light sources (windows, forges, sun) get a flat translucent beam, not a glow blur.

## UI
- Menu windows: deep blue gradient, light 2px border, hard offset shadow (no blur). A nod to classic FF menus.
- Type: **Cinzel** for titles and names, **Nunito** for everything else. Nunito's digits are unambiguous, which matters for math.
- Subject colors: Logic gold, Eloquence rose, Lore jade, learning/brain crystal blue.

## Production notes
- Characters drawn at 2× in layers (Clip Studio, Procreate or Krita), exported as PNG atlases for Phaser.
- Animation: skeletal (Spine) for idles and walks, plus hand-drawn frames for a few big moments (spells, defeats).
- Commission a style sheet first: hero turnaround, one NPC, one foe and one background, and match everything else to it.
