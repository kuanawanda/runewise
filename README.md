# Runewise

A fantasy RPG for grades 1–12 where learning is how you level up. Riddles are spells, stats grow from real mastery, and an adaptive "game master" tunes difficulty to each player.

**Status:** Three Story Loom adventures and Grade 4 Number Road chapters 1–4 are playable in the repo: Whisperwood (*The First Shard*), Brightwater Docks, Anvilridge Forge and Millbrook Granary. The approved public release configuration includes all four math chapters and Story Road, with walking links between the math chapters and cloud backup for configured playtesters. Each chapter has a walking map, turn-based battles, lessons that double as checkpoints (lose a battle and you retake the last lesson in a different version), dice checks, Glimmer and shops, gear and talents, quests and bounties, a zoomable map (M), saves, and a parent/teacher report. Three subject prototypes (grade 7 reading, grade 9 algebra, grade 6 social studies) live in `prototypes/levels/`. Coding agents: start with `AGENTS.md`.


Design docs: `docs/game-design.md` (progression, dice, currency, realms and roads, checkpoints), `docs/style.md` (2D cel-shaded look), `docs/adding-a-subject.md`.

**Story Road opening:** three connected solo reading adventures are now playable in the Story Loom. Choose Story Road when creating a hero, or visit it using the realm map. The first adventure teaches evidence spells, hints, combat and the Word Lantern, then returns automatically to the map. Saving throws and character choices follow in later adventures. Original published Aesop texts appear in short sections alongside the adventure. See `curriculum/grade4/story-loom/README.md` for US/England alignment, sources and design notes. Use `/?road=reading` to preselect this road, or `#story1` for a disposable preview.

**Math and reading lessons are Markdown** in `curriculum/`, read directly by the game and the curriculum review page. See `curriculum/README.md` for the common structure and reading extensions. The Story Road's three editable scripts, curriculum notes and source snapshots are in `curriculum/grade4/story-loom/`.

**Current balance and roadmap review:** `curriculum/grade4/mechanics/reading.md` describes shared HP scaling, food/rest and the proposed 15-adventure Story Road. `curriculum/grade4/mechanics/math.md` reviews all four math chapters. Open Combat & abilities in the curriculum review page for navigable cards. These notes distinguish implemented changes from future proposals.

**More docs:**
- `curriculum/grade4/SCOPE.md`: the grade 4 scope from primary sources (CCSS, NGSS, C3, state standards, England, Singapore, Australia, IB, Ontario).
- `docs/adding-a-chapter.md`: how chapters plug in.
- `docs/character-sheet.md`: the portable hero format (hero codes) for playtesting across versions.
- `docs/mods.md`: mod packs for clothing and items. `mods/sky-pirates.json` is an example.
- `docs/publishing-demo.md`: building and deploying a release. `docs/cloud-backup.md`: playtesters' saves backing themselves up to a private Drive inbox.
- `playtest/saves/`: bot saves for testing, such as the end of chapter 1.
- `concept/index.html`: five art-direction explorations for review. The curriculum review page shows every lesson and variant with playable riddles, plus the rules tables.

## Layout

```
curriculum/              lessons in Markdown (read by the game; checked by the tests)
index.html + src/game/   the game (Phaser): scenes, battles, dice checks, quests, story, UI panels
src/art/                 cel-shaded SVG art: walkers, scenery, battle sprites (rasterized at boot)
src/content/             maps, the grade 4 campaign outline, subject content (reading passage, history facts)
src/learning/            fractions, generators, answer checks with misconception tags, learner model,
                         learning-log types; subjects/ adds algebra, reading, lore. No engine code.
src/hero/                level, XP, stats, gear, talents, Glimmer, dice-check math. Pure rules.
src/save/                save format + migrations, IndexedDB/localStorage stores, 3 slots, backups, export/import
src/ui/                  HTML dialog and riddle panels shared by the game and prototypes
src/proto/               subject-level prototypes and the art contact sheet (dev tool)
```

`learning/`, `hero/`, `save/` and `content/` never import the game engine, so they run in tests, in any renderer, and later on a server.

## Commands

```
npm install
npm test                 # unit tests (Vitest)
npm run typecheck
npm run dev              # dev server: / is the game, /prototypes/levels/ the subject prototypes
npx vite build --mode game && node scripts/inline.mjs game       # one-file build: dist/game.html
npx vite build --mode levels && node scripts/inline.mjs levels   # dist/levels.html
npx vite build --mode curriculum && node scripts/inline.mjs curriculum   # review page: dist/curriculum.html
node scripts/playtest.mjs   # bot plays Chapter 1 in headless Chromium; screenshots in dist/shots/
SCENARIO=defeat node scripts/playtest.mjs   # lose to the boss on purpose: checks rewind, respawn, new lesson variant
node scripts/browser-playtest.mjs   # browser fallback: open one printed scenario URL at a time
node scripts/story-playtest.mjs     # active Story Road scenarios, including pause/reload
```

Demo shortcuts (nothing is saved): add `#forest`, `#cave` or `#report` to the game's URL. Math battle previews: `#math-fractions` (True Sight), `#math-crab` (Claw Pinch), `#math-wyrm` (partial products), and `#math-chunks` (division). These previews use disposable heroes and require the corresponding chapter in the build.

**v15 local review:** math explanations now appear as optional in-battle Echo tips, with a cyan command highlight and free Check replay. Claw Pinch opens a crab's shell; correct reveals and division chunks earn safe follow-ups; Wyrm repairs are bounded and show missing area-model cells. See `curriculum/grade4/mechanics/math.md` for the current rules. Release checks and full scenario coverage are recorded in `docs/playtest-v15.md`.
