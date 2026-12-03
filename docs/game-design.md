# Runewise game design: progression that lasts a whole grade (and the next)

How stats, levels, dice, currency, gear and quests fit together so that playing feels like an RPG and the growth is real learning. Chapter 1 (`index.html`) implements everything marked ✅.

## 1. Two tracks, on purpose

| | **Level and XP** | **Stats** |
|---|---|---|
| Measures | Effort and time played | Proven mastery |
| Grows from | Solving riddles (10 first try, 6 with help; a miss earns just 1, so guessing doesn't pay) ✅, battles, quests | Chapter trials (mastery checks) ✅, Grit after recovering from misses ✅ |
| Gives | More HP, a **talent** pick every level ✅ | Bigger dice bonuses ✅, new abilities ✅, access to harder regions |
| Can be "ground out"? | Yes, and that's fine | No. Only learning moves them |

This keeps the RPG fun (always leveling) and the report honest: a parent who sees Logic 6 knows it was earned by passing trials.

## 2. Stats, ranks and modifiers

Six stats: **Logic** (math), **Eloquence** (reading and writing), **Insight** (science), **Lore** (history and social studies), **Artifice** (coding and engineering), **Grit** (keeping going after a miss).

- **Modifier** (added to dice checks) = stat ÷ 2, rounded down. So stat 1 → +0, 2–3 → +1, 4–5 → +2 … 20 → +10. ✅
- **Ranks**: Novice (1), Apprentice (2–3), Adept (4–5), Expert (6–8), Master (9–12), Sage (13+). ✅
- **Pace**: each chapter trial raises one or two stats by 1. About 9 chapters a year means roughly +2 to +4 per subject per grade, so a K-12 player ends with stats in the high teens to 20s.
- A child who starts late (say, in grade 6) gets a short placement quest that sets starting stats from a diagnostic. *(planned)*

## 3. Abilities

- **Battle abilities** come from lessons and trials and are always tied to a skill: Rune Combo (adding like fractions), True Sight (simplifying), Twin Strike (unlike denominators). ✅ Each subject adds its own (e.g. *Quote Blade* for citing evidence, *Balance* for equations; see the level prototypes).
- **Field abilities** are the six stat verbs used in dice checks: Unlock (Logic), Persuade (Eloquence), Identify (Insight), Recall (Lore), Tinker (Artifice), Endure (Grit). ✅

## 4. Dice checks (D&D-style) ✅

**d20 + stat modifier + gear/talent bonuses ≥ Difficulty Class.** DC ladder: easy 8, medium 12, hard 15, epic 18.

Learning tilts the odds:
- **Focus**: solve a riddle from the current chapter first. Right on the first try = **advantage** (roll two d20, keep the higher). Right with help = +2.
- **Inspiration ✦**: spend one for advantage. Earned from Perfect Strikes (every second one), bounties and secrets. Hold up to 3.
- A **natural 20** always succeeds and adds a bonus prize. A natural 1 just fails, with no extra penalty.

Rules that keep dice kid-friendly:
- Dice **never** gate the main quest, only shortcuts, secrets, discounts and loot.
- Failure is gentle: a small cost (a few HP, a missed discount) and **retry after your next battle win**.
- The odds are shown honestly before every roll ("about 45%"), which is a stealth probability lesson.

Chapter 1 checks: fix the old bridge (Artifice), push through the thorns (Grit), recall the standing stone's legend (Lore), tell Glowcaps from Sneezecaps (Insight), crack the rune lock (Logic), haggle with Fennick (Eloquence).

## 5. Currency: Glimmer ◆ ✅

| Sources | Sinks |
|---|---|
| Battles (more for Perfect Strikes), chests, side quests, bounties, natural 20s, chapter completion | Consumables (Honey Buns, Lenses, Phoenix Feathers), charms and boots, **cosmetics** (cape colors) |

- **No real money. No loot boxes.** Glimmer cannot be bought, and every price is visible.
- Cosmetics are the long-term sink that keeps Glimmer meaningful without selling power.
- Later chapters raise prices modestly, and haggling or talents give discounts.

## 6. Gear and talents ✅

- **Gear** (charm, boots, cape) adds to dice checks and comfort (max HP), never to riddle difficulty. This is the **equalizer**: in co-op, a younger player's gear makes them a full contributor while their riddles stay at their own level.
- **Talents**: pick one of three at each level up. Examples: Lucky Star (+1 to all checks), Owl's Patience (3 hints instead of 2), Glimmer Sense (+50% battle Glimmer), Keen Eye (Inspiration from every Perfect Strike), Bargainer (−20% prices), Hearty (+8 HP).

## 7. Quests

| Kind | Purpose | Chapter 1 examples |
|---|---|---|
| **Main quest** ✅ | The chapter's story spine; covers the core standards in order | The Shattered Lumen (8 steps) |
| **Chapter trial** ✅ | Mastery check; the only way stats rise | Shrine of Thirds (3 seals), Gloomshard |
| **Side quests** ✅ | Enrichment, secrets, stories; optional | Tamsin's pie riddle, Moon Buns, Fennick's Shard Dust, The Old Bridge, The Speaking Stone |
| **Bounties** ✅ | Short practice goals for rewards; the place for spaced review | Shardling Sweep, Sharp Eye, Steady Mind |

## 8. A whole grade as one realm

**Recommendation: one realm per grade, one road per subject, one continuous world, and a map you can zoom out to.**

- **Realms = grades.** Grade 4 is one realm with a home town (Emberfall). The hero carries over to the next realm: stats, level, gear, talents. The world grows; it doesn't reset.
- **Roads = subjects, running side by side.** Each subject (math, reading and writing, science, social studies) is a road out of the home town, with its chapters in curriculum order. Roads open independently, so the game can follow each subject's own pacing: a class can be in its fractions unit and its poetry unit at the same time, and a kid who is ahead in math isn't held up by reading. A single ladder that alternates subjects would force an order that won't match any real class's calendar. Fully separate worlds per subject would feel like a menu of worksheets and lose the cross-subject stats.
- **Mixing happens in the world, not in the order.** Side quests, bounties, dice checks and review foes pull from every road (a Lore check on the math road, a reading clue in a science cave), and spaced review (§9) sends players back along old roads.
- **The finale dungeon needs every road.** All roads end at the realm's dungeon (the Shattered Spire). Its doors need stats from each road (draft: Logic 6, Eloquence 4, Insight 4, Lore 3, Grit 3). Stats only come from mastery, so the dungeon is a cumulative exam players actually want to reach. Gear can't open those doors.
- **Continuous world, SNES-style overview.** You walk a continuous world inside each region (what Chapter 1 is now). **M** opens the map ✅ with two zoom levels: the region, drawn from the real map data, with lesson checkpoints you can fast-travel to; and the realm, a node map of roads and chapters (planned chapters greyed out, units still to plan shown as dashed slots). This keeps exploration and still gives the at-a-glance progress of a Mario-style world map.
- Data: `src/content/campaign.ts` (`ROADS`, each chapter's `road`, `finale`). The grade 4 draft maps the existing 9 chapters onto roads. It's lopsided on purpose (4 math, 1 reading, 2 science, 1 history) so the gaps are visible: reading and history need more units to run all year.

## 8b. Lessons, checkpoints and defeat ✅

- **Lessons are required stops**: a person (Wren) or a rune gate across the path. Each one teaches a skill with a short script, two or three fixed riddles and one practice riddle made at the player's level. Chapter 1 has four: True names (Wren), the Gate of Sums, the Shrine's secret, the Gate of Wholes.
- **Every lesson is a checkpoint**, snapshotted when the lesson begins. Finishing it saves progress without restoring HP. Paid meals and portable food provide recovery; level-ups add only their new HP capacity.
- **Losing a battle rewinds to the last checkpoint.** A short screen ("Echo carries you to safety") explains it; emergency recovery restores half maximum HP for free; the hero wakes up in front of the lesson and takes it again in a **different variant** (never the one just played), then carries on.
- **Defeat rewinds the adventure, never the learning.** Rewound: Glimmer, items, XP and level, chests, quests and map progress since the checkpoint. Kept: the learner model, the learning log, the hero's stats, which variants were seen, and the learning tallies for reports (riddles, first tries, hints, Perfect Strikes, lessons, defeats).
- **Lessons are written in Markdown** under `curriculum/` (format in `curriculum/README.md`), with at least three variants each. Tests check every file. The curriculum review page (`npx vite build --mode curriculum`) shows every lesson and variant with playable riddles, plus the rules tables, generated from the same files the game uses.

## 9. Spaced review: "Fading" *(designed, not built)*

The learner model tracks when each skill was last practiced. When a skill is due for review, the region that taught it visibly **dims** on the realm map (M) and "echo" foes appear there with review riddles. Relighting a region (winning a few review battles) restores it and pays Glimmer. Spacing becomes something kids can see on the map.

## 10. Playing together *(planned)*

Parties of 2–4. Every player gets riddles at **their own** tier; battle damage scales so a grade-3 player's Rune Combo and a grade-6 player's Twin Strike both matter. Gear and talents equalize further. Loot is shared, and nobody can lose progress for the group.

## 11. Guardrails

- No game over: defeat sends you back to the last lesson (§8b), which costs progress, not learning. No streak-shaming, no timers on riddles.
- Session nudges at ~20 minutes, with natural stopping points (autosave on every map change).
- Parent/teacher report after each chapter ✅. In the full product it becomes a dashboard.
- AI drafts content and explains mistakes, but code grades every answer.
