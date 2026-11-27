# Adding a subject

Every subject plugs into the same engine. The learner model, XP and levels, hero stats, saves and the learning log don't change. A subject supplies four things:

| Piece | Where | What it is |
|---|---|---|
| **Skills** | `src/learning/skills.ts` | Named skills, each tied to one hero stat, with three tiers described in plain words. |
| **Item format + checker** | `src/learning/subjects/<subject>.ts` | The shape of a question and a pure function that grades an answer and returns a **misconception tag** when it's wrong. Unit-tested. |
| **Content** | `src/content/<subject>/` | Generated in code, or authored data with a validator test so a typo can't ship. |
| **Mechanic** | game/UI code | How the item becomes play. It calls one `record()` with the outcome, hints, mistakes and responses. |

## The three prototypes (`prototypes/levels/`)

| | Grade 7 reading | Grade 9 algebra | Grade 6 social studies |
|---|---|---|---|
| Stat | Eloquence | Logic | Lore |
| Skills | cite evidence, inference, word in context, central idea | solving linear equations | timelines (BCE), primary/secondary sources, geography, cause and effect |
| Items come from | authored passage + question bank | generated in code | curated fact bank |
| Checked by | answer key; every wrong option carries a tag | exact symbolic moves; written steps compared to right and common-wrong results | orderings, sortings and matchings vs. key, with pattern detection (BCE backwards, "ancient means primary") |
| Tiers change | one vs. two pieces of evidence; literal → inferential | game applies moves → you write steps → parentheses first | number of events, closeness of dates, map labels, tricky sources |

## Where AI fits (later)

- **Drafting content.** An LLM drafts passages, questions and fact cards at a target level. A person reviews every item before kids see it. The validator tests run on everything.
- **Explaining mistakes.** A tutor NPC reads the step log, not just the final answer, and explains the player's own mistake in words.
- **Open answers.** "Explain in your own words" gets scored against a rubric and shown to a parent or teacher as a suggestion, never as the grade.
- **Never** the grader of record for anything code can check.

## Content review before kids use it

- `src/content/lore/river-valleys.ts`: dates and source cards need a teacher's check against the target schools' textbook.
- `src/content/reading/gull-point.ts`: original passage. Have a 7th-grade ELA teacher confirm the reading level and the answer keys.
