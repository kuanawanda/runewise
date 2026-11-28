# Character sheets

A character sheet is a portable copy of a hero. It lets a playtester (Casper, say) keep the same hero across devices, across saves and across **future versions** of Runewise: stats, level, XP, Glimmer, items, gear, look, talents, abilities, what they've learned (the learner model) and which chapters they've finished.

It deliberately leaves out the world (map position, opened chests, quest steps in progress). Worlds change between versions; heroes shouldn't.

## In the game

- **Get it:** Hero sheet (C) → **Character sheet** tab → **Copy code**. The code starts with `RWH1-`.
- **Use it:** Title screen → **Bring a hero (character sheet)** → paste the code (or choose a `.json` sheet file) → pick a slot. The hero arrives in Emberfall. Finished chapters come back finished (their world looks restored and the next chapter is open). If Chapter 1 isn't finished, the opening plays.

The full save backup (title screen → Back up a save) is different: it copies everything, including the world, and only promises to load in the same or a newer version of the same game.

## Format

The code is `RWH<version>-<base64url of the JSON>-<6-character checksum>`. The checksum catches a code that was cut off or mistyped. The JSON (also accepted directly, as a `.json` file):

```json
{
  "format": "runewise-hero",
  "version": 1,
  "exportedAt": "2026-11-28T12:00:00.000Z",
  "writtenBy": "Runewise web build 2026-11",
  "hero": {
    "name": "Casper", "level": 5, "xp": 400, "maxHp": 54,
    "stats": { "Logic": 3, "Eloquence": 1, "Insight": 1, "Lore": 1, "Artifice": 1, "Grit": 2 },
    "powers": ["Rune Combo", "True Sight", "Twin Strike"],
    "items": { "bun": 3, "lens": 2, "feather": 1, "dust": 0, "glowcap": 0 },
    "glimmer": 120, "inspiration": 1, "perfectsTowardInspiration": 1,
    "gear": { "head": "hat-wizard", "body": "outfit-robe", "hand": "wand-star", "cape": "cape-tide", "charm": "pebble", "boots": null },
    "owned": ["outfit-tunic", "staff-crystal", "cape-ember", "cape-tide", "hat-wizard", "outfit-robe", "wand-star", "pebble"],
    "talents": ["lucky", "patience"], "talentPicks": 0,
    "look": { "skin": ["#c98d62", "#a06a44"], "hair": ["#2a2238", "#151020"], "eye": "#36b7a8", "hairStyle": "curly" }
  },
  "learning": {
    "skills": { "simplify": { "tier": 3, "mastery": 0.8, "attempts": 12, "correct": 11, "hintsUsed": 2 } },
    "recoveries": 3
  },
  "progress": {
    "chapters": ["ch1"],
    "lessons": ["true-names", "rune-combo", "twin-strike", "one-whole"],
    "playMinutes": 45,
    "counters": { "riddles": 30, "firstTry": 22, "wins": 6 }
  }
}
```

## Rules that keep sheets loading in future versions

- **Never change what a field means.** Add fields; don't repurpose them. A breaking change bumps `version` and adds a step to `CARD_MIGRATIONS` in `src/save/heroCard.ts` that upgrades the old shape.
- **Unknown things are kept, not dropped.** Gear, items, abilities and skills this version doesn't know (from a mod, or written by a newer game) stay on the sheet and are simply ignored where they can't be used. They work again in a version that knows them.
- **Everything is checked on the way in.** Stats are clamped (1–30), counts can't go negative, tiers are 1–3, and a sheet from a *newer* version is refused with a clear message rather than misread.
- **Chapters are by id** (`ch1`, `ch2`...). Each chapter says which world flags mean "finished" (`doneFlags` in its module), so a returning hero sees a restored world.

Code: `src/save/heroCard.ts` (format, pure, tested in `heroCard.test.ts`), `src/game/heroSheetIO.ts` (game side).
