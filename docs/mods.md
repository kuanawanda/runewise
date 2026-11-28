# Mod packs: clothing and items

A mod pack is a JSON file that adds things for the hero to wear or hold: hats, outfits, capes, things in hand (staffs, wands, tools, toys), and trinkets (charms, boots). No code needed.

- **Built in:** put the file in `mods/` in the repo. It's bundled into the next build. `mods/sky-pirates.json` is a full example.
- **In the browser:** title screen → **Mods** → paste the JSON → **Add pack**. It's kept in that browser.
- Mod items appear in the Hero sheet (C) → **Gear**, ready to wear. They also travel on character sheets.

## Format

```json
{
  "format": "runewise-mod",
  "version": 1,
  "id": "sky-pirates",
  "name": "Sky Pirates",
  "author": "you",
  "description": "What's in the pack.",
  "gear": [
    {
      "id": "striped-coat",
      "name": "Cloud-Striped Coat",
      "slot": "body",
      "desc": "Windproof, with deep pockets. +1 Grit checks.",
      "price": 40,
      "checks": { "Grit": 1 },
      "look": { "style": "coat", "colors": ["#3a6ad0", "#264a9a"], "bottom": ["#2a2238", "#151020"], "trim": "#f1e2c0", "pattern": "stripes" }
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `id` | Pack id: lowercase letters, digits, dashes. Item ids become `<pack>.<item>` so packs never clash. |
| `slot` | `head`, `body`, `hand`, `cape`, `charm` or `boots` |
| `checks` | Bonus to dice checks per stat (`Logic`, `Eloquence`, `Insight`, `Lore`, `Artifice`, `Grit`). **Capped at +1.** |
| `hp` | Extra max HP, **capped at 5** |
| `look.colors` | Two colors: main and shadow (cel shading) |
| `look.style` | How the game draws it. Hats: `wizard`, `cap`, `hood`, `crown`, `flowers`, `bandana`, `beret`. Outfits: `tunic`, `robe`, `coat`, `dress`, `vest` (plus `bottom`, `trim`, `pattern`: `stars`, `stripes`, `dots`). Held: `staff`, `wand`, `sword`, `slingshot`, `lantern`, `book`, `net`, `shield` (plus `gem`). Capes need only `colors`. |
| `look.svg` | Optional custom art, drawn on top: `down`, `up`, `right` in the 64×96 map-sprite box (head centered near 32,28; hand near 47,66 facing down), and `battle` in the 200×260 battle box (head near 104,80; hand near 146,160). Left-facing is the right view mirrored. When you give custom SVG, `style` is still required as the fallback look. |

**Rules.** Gear is the equalizer, never a shortcut: nothing in a mod can make riddles easier, and bonuses are capped. Custom SVG may only use plain shapes (`g`, `path`, `circle`, `ellipse`, `rect`, `polygon`, `polyline`, `line`) with fill/stroke/transform attributes: no scripts, links, images, text, styles or `url(...)`. A pack that breaks a rule is refused with a list of what to fix.

Code: `src/content/mods.ts` (loading and checks, tested in `mods.test.ts`), `src/hero/appearance.ts` (looks, the SVG sanitizer), `src/art/walkers.ts` and `src/art/battlers.ts` (drawing).
