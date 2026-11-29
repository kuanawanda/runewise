# Learning results for chapter authors

Keep calling `askRiddle(question, options)`, then `recordRiddle(question, result, context, lesson)` once when the question ends. Existing four-argument callers remain supported. The recorder normalizes older result objects too.

- `ok`: solved independently on the first submission.
- `hint`: eventually solved after support, a partial answer, or a wrong submission.
- `bad`: not solved when the interaction ended.

A successful correction is a completed question. It is not independent evidence. Logs separately preserve `solved`, `firstAttemptCorrect`, `independent`, `wrongCount`, hints, worked-example use, and every submitted response. First-attempt accuracy can be true after a hint; independence cannot.

The optional fifth argument `{ solvedXP: 15 }` supplies a fixed completion reward for custom puzzles. It does not change assessment or add per-miss XP. Custom puzzles must record hints and responses and use the same recorder; do not call the learner model directly from game UI.

`record(learner, skill, outcome, { hintsUsed })` remains available to isolated subject prototypes. Three-argument callers still work. Per-skill totals now distinguish independent and assisted completions and track hints.

Existing saves/logs remain loadable. New evidence fields are additive; absent fields in old attempts mean unknown, not false. Old totals cannot be reconstructed perfectly because earlier logs omitted final completion. Reports identify older totals without fabricating a detailed breakdown.
