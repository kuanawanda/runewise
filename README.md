# Runewise

A fantasy RPG for grades 1–12 where learning is how you level up. Riddles are spells, stats grow from real mastery, and an adaptive "game master" tunes difficulty to each player.

Status: foundation. The learning engine and save system are ported from the browser demo and tested. Visual style: 2D cel-shaded (see `docs/style.md`); renderer: Phaser. Three subject prototypes (grade 7 reading, grade 9 algebra, grade 6 social studies) live in `prototypes/levels/`; see `docs/adding-a-subject.md`.

## Layout

```
src/learning/  fractions, problem generators, answer checks with misconception tags,
               learner model (mastery + tiers), learning-log types. No engine code.
src/learning/subjects/  algebra, reading, lore (social studies) item formats + checkers.
src/hero/      level, XP, stats, items, powers. Pure rules.
src/save/      save format, version migrations, IndexedDB/localStorage/memory stores,
               3 slots with backups, learning log, export/import.
src/ui/        HTML panels drawn over the game: dialog, riddle panel, text markup.
src/content/   maps and (soon) quests and dialogue as data.
src/game/      renderer-specific code (placeholder art for now).
src/proto/levels/  the three subject prototypes (HTML/SVG, cel-shaded art sketches).
```

`learning/`, `hero/`, `save/` and `content/` must never import the game engine, so they can run in tests, in any renderer, and later on a server.

## Commands

```
npm install
npm test          # unit tests (Vitest)
npm run typecheck
npm run dev       # dev server; open /prototypes/levels/
npx vite build && node scripts/inline.mjs   # one-file build: dist/runewise-levels.html
CHROME=/path/to/headless-chrome ./scripts/playtest.sh   # automated playthrough of all three levels
```
