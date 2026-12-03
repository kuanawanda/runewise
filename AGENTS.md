# Notes for coding agents

Runewise is a family project by Aaron and Sue: an educational RPG where learning is how you level up. Start with `README.md`, `docs/game-design.md`, `docs/adding-a-chapter.md` and `docs/style.md`. Lessons live in `curriculum/`; see `curriculum/README.md`.

## Where things stand (2026-12-03)

- **In the repo:** grade 4 Number Road chapters 1–4 (Whisperwood, Brightwater Docks, Anvilridge Forge, Millbrook Granary) and the three opening Story Road adventures.
- **Approved public release configuration:** all four math chapters plus Story Road (`VITE_CHAPTERS=ch1,ch2,ch3,ch4,story1`), with cloud backup on, explicitly approved December 3. Check the deployment manifest for the exact published revision.
- **Walking between chapters:** Whisperwood connects to Brightwater; the uphill road north of the docks connects to Anvilridge; the southeast iron bridge connects Anvilridge to Millbrook. Each forward link uses the normal chapter-completion lock. Keep the realm map as an alternative (see "The world is continuous" in `docs/adding-a-chapter.md`).
- **Deploying** happens from Aaron's machine through Globus (`docs/publishing-demo.md`). Agents don't deploy. Release files are named after their commit. Two of them were built from commits that were later reworded, and their game sources are identical to the reworded commits:
  - `runewise-f86b2700f386-…` = `a676317`
  - `runewise-97b3755c3a6c-…` = `d3a4016`

## Commands

```sh
npm ci
npm run typecheck && npm test                                        # vitest
npx vite build --mode game && node scripts/inline.mjs game           # → dist/game.html
node scripts/playtest.mjs                                            # bot plays chapter 1; SCENARIO=ch2|ch3|ch4|cave|defeat
VITE_CHAPTERS=ch1,ch2 node scripts/progression-check.mjs             # real save: walk/travel between chapters, reload, hero code
node scripts/save-check.mjs dist/game.html playtest/saves/ch1-complete.json ch2 math-2
node scripts/browser-playtest.mjs                                  # supported-browser fallback; one scenario at a time
```

- **The headless checks are slow.** They use software rendering. Run them one at a time. A timeout while the machine is busy usually isn't a bug, so rerun the check alone before digging in.
- **In `page.evaluate`, never await `world().goMap(...)`.** It resolves only after the new map's enter scene, and that scene waits for input. Start it with `void`, wait for the map id to change, then click through the dialog.

## Rules

- **The repo is public.**
  - Never commit real players' data: saves, hero codes, learning logs, names or usernames.
  - Never commit keys.
  - Use neutral example names (Robin, Juniper).
  - `tools/cloud-sync/Keys.js` and `.clasp.json` are gitignored on purpose.
- **Cloud backup** (`docs/cloud-backup.md`) keeps three privacy properties; don't loosen any of them without Aaron:
  - the inbox is write-only;
  - it uses the `drive.file` scope;
  - it stores only key hashes.
- **Teaching rules:**
  - Every riddle must be gradeable by code, with misconception tags.
  - Each lesson needs at least 3 variants (the tests check this).
  - Write warm, short lines for 9–10-year-olds. Never shame a mistake.
- **Maps:** draw new roads and features *after* a map's random scatter, so the rest of the map keeps its layout. `src/content/maps.test.ts` checks that every exit lands on a free tile.

## Decisions that belong to Aaron and Sue

Ask before you build on any of these:
- **Twin Strike:** should Whisperwood's unlike-denominator lesson (a grade 5 standard; it now uses related denominators only) be optional or stay on the main path?
- **Art direction:** which of the five concept directions in `concept/index.html`?
- **Teacher review:** a teacher still needs to review `curriculum/grade4/SCOPE.md` and the lessons before more chapters are released. This includes the social-studies dates and the reading answer keys.
- **Draft PR #18:** the shops and wardrobe work.
