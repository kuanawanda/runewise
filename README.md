# Runewise

A fantasy RPG for grades 1–12 where learning is how you level up. Riddles are spells, stats grow from real mastery, and an adaptive "game master" tunes difficulty to each player.

Status: foundation. The learning engine and save system are ported from the browser demo and tested. The renderer and visual style are still being decided.

## Layout

```
src/learning/  fractions, problem generators, answer checks with misconception tags,
               learner model (mastery + tiers), learning-log types. No engine code.
src/hero/      level, XP, stats, items, powers. Pure rules.
src/save/      save format, version migrations, IndexedDB/localStorage/memory stores,
               3 slots with backups, learning log, export/import.
src/ui/        HTML panels drawn over the game: dialog, riddle panel, text markup.
src/content/   maps and (soon) quests and dialogue as data.
src/game/      renderer-specific code (placeholder art for now).
```

`learning/`, `hero/`, `save/` and `content/` must never import the game engine, so they can run in tests, in any renderer, and later on a server.

## Commands

```
npm install
npm test          # unit tests (Vitest)
npm run typecheck
npm run dev       # local dev server (once the game scene lands)
```
