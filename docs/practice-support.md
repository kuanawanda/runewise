# Practice support and rewards

Every question offers the full three-step Echo hint ladder, including the worked example, for free. Existing chapter callers can keep passing `lenses`, `useLens`, and `freeHints`; these legacy options no longer charge for access to instruction. `usedLens` remains false for new questions, preserving the old log field for historical records.

A Lens of Clues now adds one Inspiration from battle Items, costs no turn, and cannot be consumed at the Inspiration cap. Existing inventories retain their items. Owl’s Patience gives one automatic free retry per battle (across all phases), before consuming any Phoenix Feather. A corrected answer is still recorded as supported completion. While a Feather decision is open, answer submission and hints wait for that decision.

Effort XP is capped at one per completed question interaction, regardless of the number of wrong submissions. Supported success still earns completion XP and recovery credit. This is not a cap on replaying different encounters; broader replay-economy balancing remains future work.

The legacy save field `mastery` now represents a **practice estimate**, not a validated mastery assessment. Independent successes raise it; misses lower it; supported completions leave it unchanged. Reports retain old estimates because historical logs cannot reliably distinguish all earlier assisted answers. Three independent successes still advance the difficulty tier. The Shrine trial allows support and grants adventure progression, so it is described as a practice trial rather than proof of mastery.

Independent transfer assessments, configurable lesson rewind, and an optional non-combat learning path remain design work under issue #4. These require chapter-author coordination and are not silently added to the paused chapter branches.
