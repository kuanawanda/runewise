# Runewise game design: progression that lasts a whole grade (and the next)

How stats, levels, dice, currency, gear and quests fit together so that playing feels like an RPG and the growth is real learning. Chapter 1 (`index.html`) implements everything marked ✅.

## 1. Two tracks, on purpose

| | **Level and XP** | **Stats** |
|---|---|---|
| Measures | Effort and time played | Proven mastery |
| Grows from | Every riddle (misses too: +3), battles, quests | Chapter trials (mastery checks) ✅, Grit after recovering from misses ✅ |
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

## 8. A whole grade as one campaign

- One campaign per grade, ~9 chapters, ~4 weeks each at 3 sessions a week of 15–20 minutes. The grade 4 outline is in `src/content/campaign.ts` and in the game's Journal → Grade 4 campaign. ✅
- Each chapter is a region built around a curriculum unit. Chapters interleave subjects (a history chapter still has reading).
- The year ends at a finale that mixes every chapter's skills.
- The hero carries over from grade to grade: stats, level, gear, talents. The world grows; it doesn't reset.

## 9. Spaced review: "Fading" *(designed, not built)*

The learner model tracks when each skill was last practiced. When a skill is due for review, the region that taught it visibly **dims** on the world map and "echo" foes appear there with review riddles. Relighting a region (winning a few review battles) restores it and pays Glimmer. Spacing becomes something kids can see on the map.

## 10. Playing together *(planned)*

Parties of 2–4. Every player gets riddles at **their own** tier; battle damage scales so a grade-3 player's Rune Combo and a grade-6 player's Twin Strike both matter. Gear and talents equalize further. Loot is shared, and nobody can lose progress for the group.

## 11. Guardrails

- No game over (Echo revives you), no streak-shaming, no timers on riddles.
- Session nudges at ~20 minutes, with natural stopping points (autosave on every map change).
- Parent/teacher report after each chapter ✅. In the full product it becomes a dashboard.
- AI drafts content and explains mistakes, but code grades every answer.
