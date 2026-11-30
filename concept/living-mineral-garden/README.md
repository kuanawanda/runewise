# The Living Mineral Garden

**Grade 7–8 direction candidate.** Following Aaron’s review, retain these richer concepts for the middle-school worlds. The new [grade-4 fieldbook pass](../grade4-fieldbook/README.md) explores simpler watercolor, paper-theatre and cel-animation alternatives for the younger worlds.

An independent visual direction for Runewise: a world of grown ceramic, mineral light and botanical machinery. Understanding restores relationships between broken pieces. The landscape visibly becomes more coherent as the player learns.

These AI-generated concept boards explore an alternative to the current pixel characters. They are art direction references, not usable sprite sheets or a replacement for the running game's assets. Prompts are included for provenance and iteration. An artist should resolve anatomy, turnaround consistency, silhouettes and animation before production.

## Character language

![Character concepts](01-character-concepts.png)

Juniper is a small, practical explorer in an apricot jacket and a celadon leaf cape. Keep the round satchel, oversized sleeves and distinctive asymmetrical cape readable at game scale. Echo is a ceramic owl with leaf-like wings and a mineral glow: curious and expressive, not a floating help icon. Wren's warmth comes through rounded shapes and tactile baker's clothing.

Fragmented creatures are disordered inhabitants. Their pieces should fit together visibly after restoration. Avoid coding intelligence, worth or moral goodness through bodily differences; the change represents the world's magical damage healing.

## Environment language

![Environment concepts](02-environment-concepts.png)

Build Whisperwood from three material families: warm clay for safe gathering places, blue-green glazed stone for old learning structures, and amber mineral light for interactions. Moss, fern fronds and branching roots tie the village and ruins together. Fraction relationships appear in garden gates, terraces and water channels, while labels and symbolic maths remain crisp UI overlays.

Use a quieter, lower-contrast ground plane behind characters. Reserve the strongest warm/cool contrast for navigation goals and manipulable pieces. An environment should remain legible in greyscale; color supports, rather than carries, the mathematical distinction.

## Restoration encounter

![Restoration encounter](03-restoration-encounter.png)

A proposed encounter language: examine a fractured creature, manipulate explicit mathematical pieces, then restore its form. This board is a mood and composition sketch, not a specification for answer correctness or interface layout. Never use decorative generated glyphs as mathematical content.

## Production pilot

Before adopting this style across chapters, build one small vertical slice: Juniper and Echo in a 20-second village-to-gate scene, one shardling encounter, and one restored gate.

- Produce clean front, side and rear character turnarounds with one consistent proportion system.
- Test silhouettes at the actual smallest supported screen size before detailing faces or materials.
- Animate Juniper idle, walk, interact, hurt and celebrate; Echo idle, hint and celebrate; shardling fractured idle, reaction and restoration.
- Keep animation state separate from learning state. A correct assisted answer deserves a full success response; independence belongs in the learning report.
- Use transparent PNG atlases and Phaser's existing scene/input framework for the pilot. Layered parallax and limited lighting can carry the depth without committing the engine to 3D.
- Preserve clear fraction diagrams and accessible HTML controls over the painterly world. Do not bake UI text or answer diagrams into environment textures.
- Offer reduced-motion restoration effects; use shape, labels and texture as well as color. Avoid flashes as the main success signal.

Acceptance gate: the same character is recognizable from every direction, the gate is clearly interactive, maths remains readable at mobile scale, touch targets stay generous, and the slice runs within the existing frame and memory budget on a representative low-end device. Measure performance before choosing atlas sizes or escalating visual effects.

This package adds no runtime imports or build dependencies. Adoption can be reviewed independently of the save and learning PRs and the in-progress chapter branches.
