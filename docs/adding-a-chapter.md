# Adding a chapter

A chapter is one curriculum unit as a playable region: a few maps, four lessons (each a checkpoint), foes whose battles use the chapter's skills, a trial that raises a stat, a boss, two or three dice checks, side quests, and a report. Chapter 1 (Whisperwood, `src/game/story/chapter1.ts`) is the reference.

Everything a chapter adds goes in **its own files** and registers itself. The only shared files you touch are one line in `src/game/chapterList.ts`, plus `src/content/campaign.ts` if the chapter's description changes.

## Files for a chapter `chN`

```
curriculum/grade4/chN-<region>/01-<lesson>.md … 04-<lesson>.md   lessons (format: curriculum/README.md)
src/chapters/chN/
  index.ts      the ChapterModule: story, hooks, quests, battle hooks; registerChapter(...)
  maps.ts       its maps (MapDef), added to MAPS; terrain and props it needs
  art.ts        defineGround / defineProp / defineSprite / defineBackdrop calls (cel-shaded SVG, src/art/cel.ts)
  skills.ts     riddle builders and checks with misconception tags; defineRiddleSpec + definePractice
  battle.ts     its battle mode(s) in BATTLE_MODES, and its foes added to FOES
  *.test.ts     unit tests: every generator's answers pass their own checks, misconceptions are caught, lessons parse
scripts/bots/chN.js   a bot that plays the chapter from the #chN demo link
```

## The pieces, and where they plug in

| Need | Use | Defined in |
|---|---|---|
| Chapter story and hooks | `registerChapter({ id, maps, start, mainQuest, talk, interact, onEnter, onStep, canLeave, npcMark, backdrop, lessonSpots, minimap, complete, report, demo })` | `src/game/chapters.ts` |
| Maps | `Object.assign(MAPS, { docks: docksMap() })`; map ids must be unique across chapters | `src/content/maps.ts` (`MapDef`, `FOOTPRINT`, `WALKABLE_PROPS`) |
| New ground | `defineTerrain('w', { tiles: ['planks', 'planks2'], height: 1, color: '#a0703a' })` + `defineGround('planks', () => svgBody)` | `src/content/terrain.ts`, `src/art/world.ts` |
| New props | `defineProp('crate', () => ({ w, h, svg }))`; big props: `FOOTPRINT.warehouse = [5, 3]`; walk-through: `WALKABLE_PROPS.add('plank')` | `src/art/world.ts` |
| Props that change with the story | `PROP_STATE['myChest'] = () => flag('ch2:chest') ? 'chestOpen' : 'chest'` | `src/game/propState.ts` |
| Foe and NPC sprites, battle art | `defineSprite(key, () => svgDoc, w, h)`; battle backdrops `defineBackdrop(key, () => svgDoc)` (1280×720) | `src/art/registry.ts`, `src/art/battlers.ts` |
| NPC look on the map | add a `Look` to `LOOKS` in your art.ts (`LOOKS.captain = {...}`); textures are built for every look | `src/art/walkers.ts` |
| Foes | `Object.assign(FOES, { crab: { name, mode: 'mult', sprite: { world, battle }, atk, xp, glimmer, drop, data } })` | `src/game/battle/foes.ts` |
| Battle rules | `BATTLE_MODES.mult = { init, hpHtml, commands, act, guide, check, nextPhase }`, using the kit: `ask`, `blog`, `renderEHP`, `scene()`, `pickCards`, `markPerfect`, `battleSay` | `src/game/battle/battle.ts` (see `fractions.ts`) |
| Riddles | a `Riddle` with `blanks: [{ kind: 'whole' }]` or `'decimal'`, `check()` returning a `mistake` tag, two hints and a worked example, and an optional `visual` (HTML) | `src/learning/riddles.ts`, `src/ui/riddle.ts` |
| Lesson riddle lines | `defineRiddleSpec({ example: 'multiply 23 x 4', test: /^multiply (\d+) x (\d+)$/, parse })` and `definePractice('mult2x1', (tier, rng) => riddle)` | `src/content/lessons.ts` |
| Lessons in the game | `await playLesson('lesson-id')` (checkpoint + variant choice), and `RESUME['lesson-id'] = fn` so a defeat replays it with its story | `src/game/lessons.ts` |
| Quests | `Object.assign(QUESTS, { 'ch2-main': { id, kind: 'main', title, giver, steps, reward } })` | `src/game/quests.ts` |
| Dice checks | `skillCheck({ id, stat, dc, title, attempt })` | `src/game/checks.ts` |
| Items and abilities | `defineItem(id, { name, desc, price })`, `definePower('Array Strike', 'desc')` | `src/hero/hero.ts` |
| Skills (learner model) | listed in `SKILLS` in `src/learning/skills.ts` (already added for chapters 2–4) | |

## Rules of the road

- **Flags** start with the chapter id (`ch2:metCaptain`), so chapters never collide.
- **The world is continuous.** Give a chapter a walkable road from the chapter before it on its road.
  - Add an exit on the earlier chapter's map to your arrival tile, and an exit back.
  - Set `way` on the module (for example `'take the south fork just before Glimmerdeep Cave, in Whisperwood'`). The "Chapter complete!" line uses it.
  - `chapters.ts` keeps the road closed until your chapter is unlocked, and closed in builds that leave it out (`VITE_CHAPTERS`).
  - Draw the new road *after* a map's random scatter, so the rest of that map keeps its layout.
  - `src/content/maps.test.ts` checks that every exit lands on a free tile.
  - Example: Whisperwood (40,10)→(47,15) ↔ Brightwater Docks (0,10).
- **3/4 view:** maps are grids of terrain codes; heights come from the terrain table, and front faces and shadows are drawn automatically. Give raised areas a `face` (`earth`, `stone`, `rock`); a raised face over a terrain with `steps: true` is drawn as stairs.
- **Every riddle must be gradeable by code.** The learner model and the learning log depend on `check()` and the `mistake` tags. Name the common misconception for each skill (for example `forgotRegroup`, `placeValueShift`, `remainderTooBig`).
- **Exact hits are Perfect Strikes.** Keep the core idea: a foe's health is a number in the chapter's math, and hitting it exactly earns bonus loot.
- **Lessons are checkpoints, and defeat replays them** in a different variant. Each lesson needs at least three variants. `npm test` checks the files.
- **Tone:** warm, short lines for 9–10-year-olds; Echo the owl is the guide. Never shame a mistake.
- **Done means:** `npm run typecheck` and `npm test` pass; `npx vite build --mode game && node scripts/inline.mjs game` builds; `SCENARIO=chN node scripts/playtest.mjs` finishes the chapter with no page errors; and you looked at screenshots of each map and battle.


## Reading authoring extension

Story Road chapters use the common Markdown lesson envelope with `format: reading` and the script extensions in `curriculum/README.md`. The opening scripts are `curriculum/grade4/story-loom/01-first-thread.md` through `03-cloak-gate.md`. They appear alongside math in the curriculum review page and are the game's source of truth. `src/content/readingLessons.ts` validates and loads them; the chapter content adapter contains no authored lesson prose.

Reading's `recovery: resume` keeps the current page and solved questions after a miss or rescue. It currently supports one Variant A. The multiple-replay-variant rule above describes the Number Road's rewind behavior, not a requirement to duplicate a reading text. Both recovery paths still save completed lessons as checkpoints. New reading variants or other saving-throw types require runner support and validation before their syntax is accepted.

## Contextual battle help

Math modes can return `guide(f): { id, command, text }`. Use a stable ID for each mechanic or phase, the actual command ID to highlight, and one short actionable explanation. The shared engine shows it inside the arena until the learner succeeds or dismisses it; Check replays the current tip without spending a turn. Use `f.correction` for a brief worked correction that must survive the enemy response, and optional `f.correctionGrid` cells for an area model. Do not use pre/post-battle dialogue for instructions that are clearer beside the command.

`act` returns `false` for a canceled action or an earned safe follow-up, and `true` for an action that allows a response. Set damage and state before returning; the core handles phase completion and victory first. Test wrong answers, cancellation, replayed encounters, and phase changes as well as a clean win. Tutorial flags never count as assessment mastery.
