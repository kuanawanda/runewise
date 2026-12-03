# v15 release playtest · December 3, 2026

This candidate combines the three Story Road opening adventures and shared survival changes from v14 with contextual math coaching and combat adjustments. It incorporates current main, including cloud-backup and release-notice code. The local all-chapter demo has no cloud endpoint configured. The approved public release enables math chapters 1–4 and Story Road. Signposted walking links now connect Brightwater → Anvilridge → Millbrook, with completion locks and return routes.

## Automated checks

- TypeScript: `tsc --noEmit` passes.
- Vitest: 390 tests in 32 files pass, including learning generators, lesson variants, saves/migrations, checkpoints, maps, gear, recovery and battle handlers.
- Game and curriculum production builds pass; both inline successfully as standalone HTML files.
- `git diff --check` passes.
- New regressions cover nonzero crab clasps, locked Shell Read, wrong/correct/canceled pinches, one-value victory, safe reveals, valid smaller division chunks, final quotient/remainder, bounded Wyrm repairs, equal-valued cross terms, tutorial dismissal/replay, corrections after enemy responses, and overlay cleanup.

## Interactive checks

Performed on a separate localhost origin with synthetic heroes, before promoting the local demo:

- Tally Crab: wrong pinch retains clasp and explains the place value after damage; correct pinch reduces HP, opens Shell Read and gives an immediate follow-up; exact Shell Read returns automatically to the map with no further damage or recap click.
- True Sight: veil disappears, next command becomes clear and hero HP stays unchanged. Dismiss and Check replay work without spending a turn.
- Chunk Cleave: a smaller fitting chunk reduces the hoard, updates the accumulated groups and leaves hero HP unchanged.
- Bellows Wyrm: phase-one win transitions to scales; omitting cross terms leaves HP capped and shows the missing area-model cells after the enemy response.
- Layout: checked narrow preview and full-window sizing. Narrow tips scroll within their own panel and leave commands and player HP accessible. Full-window tips fit above the commands.
- Story Road smoke check: Ink Imp tutorial, Word Spark and original passage render and respond.
- Normal new game, saved slot after refresh, and Continue verified on the separate test origin.
- Curriculum review: Number Road cards and direct Claw Pinch mechanic link verified.
- No browser console errors observed during these checks.

## Complete browser scenarios

Run one scenario at a time with `node scripts/browser-playtest.mjs` after building and inlining the game. The runner prints the local URLs and writes synthetic logs under `dist/browser-checks/`. The existing math chapter bots run unchanged in the supported browser; the shared helper now fails on stalls, and the Story Road scenario replaces the obsolete stance/Finish-button test.

| Scenario | Result | Observed completion |
| --- | --- | --- |
| Whisperwood | PASS | 4 lessons, 35 recorded riddles, 6 wins, boss, Lumen finale, report and saved slot |
| Brightwater | PASS | 4 lessons, 44 riddles, 10 wins, Claw Pinch/Shell Read, customs trial, both Kraken phases, lighthouse finale |
| Anvilridge | PASS | 4 lessons, 34 riddles, 10 wins, side quests, proof trial, both Wyrm phases, forge finale |
| Millbrook | PASS | 4 lessons, 41 riddles, 12 wins, Chunk Cleave, sieve, trial, Rat King and finale |
| Story Road | PASS | All 3 adventures, all 3 roaming enemy types, inline Lantern, missed parry, healing, required gate correction, automatic victories, both Mimic covers, unique equipped book, fast travel and journal |
| Defeat recovery | PASS | Forced 1-HP defeat, checkpoint rewind, half-HP recovery, different lesson variant, boss retry and finale |
| Travel and persistence | PASS | Chapter 1→2 and new 2→3/3→4 walking locks; new roads open and return correctly; reload in math 2–4 and Story Road; hero-code import and full backup restore |

Story Road paused during the Bookmark’s attack and resumed after a page reload with the same card, phase and hero HP. Its completed save also retained the journal note, chapter completion and equipped boss book. No game runtime errors were reported during the successful scenarios. Startup/render timing and SVG click issues in the new test driver were corrected and the affected scenarios rerun.

The walking links were added after the math combat scenarios; their map/arrival regression and full travel integration were run on the rebuilt candidate. Combat code was unchanged by that addition. TypeScript, both production builds, inline packaging, and diff checks pass. The final unit run used `npm test -- --maxWorkers=2`: all 390 pass. One animation test had timed out during a concurrent browser run; the complete isolated rerun passed.

## Scope of the checks

These are complete automated chapter scenarios, not child pacing studies. Bots use authored/test-hook answers and place a synthetic hero near interactions; they exercise actual lessons, battle commands, quest completion, map exits and save UI, rather than walking every tile. Math chapters 2–4 start from disposable chapter fixtures; cross-chapter persistence is a separate integration scenario. Normal Story Road uses a real synthetic save on an isolated localhost origin.

The standalone Chromium process could not start under this session’s macOS sandbox, so the same in-page bots ran in the supported browser. No production or real-player saves were used. A child playtest remains useful for reading load, enjoyment and supply pressure when mistakes are common.

## Review entry points

The game accepts disposable previews: `#math-fractions`, `#math-crab`, `#math-wyrm`, `#math-chunks`, and `#inkimp`. They never save over real slots. Open `#mechanics-math` in the curriculum review for the implemented rules, or `#mechanics-math-shell-read-claw-pinch` for that move directly.
