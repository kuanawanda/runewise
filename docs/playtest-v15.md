# v15 local playtest · December 3, 2026

This candidate combines the three Story Road opening adventures and shared survival changes from v14 with contextual math coaching and combat adjustments. It incorporates current main, including cloud-backup and release-notice code. The local all-chapter demo has no cloud endpoint configured. Public chapter-release settings are unchanged.

## Automated checks

- TypeScript: `tsc --noEmit` passes.
- Vitest: 389 tests in 32 files pass, including learning generators, lesson variants, saves/migrations, checkpoints, maps, gear, recovery and battle handlers.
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

## Limits

These are targeted interactive checks, not complete manual playthroughs of all four math chapters. The repository's standalone headless chapter bots were not run in this session; handler and shared-engine tests plus browser interactions cover the changed behavior. A child playtest is still needed to assess pacing and enjoyment, especially repeated clasp encounters and supply pressure across a whole chapter. Existing browser saves on the live local origin were not used for QA.

## Review entry points

The game accepts disposable previews: `#math-fractions`, `#math-crab`, `#math-wyrm`, `#math-chunks`, and `#inkimp`. They never save over real slots. Open `#mechanics-math` in the curriculum review for the implemented rules, or `#mechanics-math-shell-read-claw-pinch` for that move directly.
