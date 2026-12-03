# Curriculum

The lessons in Runewise are written here, in plain Markdown, so teachers and parents can read and change them without touching code. The game reads these files directly: edit a file, and the next build plays your version.

```
curriculum/
  grade4/
    ch1-whisperwood/
      01-true-names.md     Wren's lesson: simplifying fractions (unlocks True Sight)
      02-rune-combo.md     The Gate of Sums: adding, same denominator
      03-twin-strike.md    The Shrine's secret: adding, different denominators
      04-one-whole.md      The Gate of Wholes: parts that make one whole
```

The easiest way to review is the **curriculum review page**, which shows every lesson and every version with playable riddles, plus the game rules (XP, dice, rewards). To suggest a change, comment on that page, edit a file here on GitHub, or tell Claude.

## What a lesson is in the game

On the Number Road, a lesson is a required stop: a person you talk to (Wren) or a rune gate that blocks the path. Each lesson is also a **checkpoint**. If the player loses a battle later, the game rewinds to the last checkpoint and they take that lesson again, in a **different version**. That's why every lesson has at least three variants. Defeat rewinds Glimmer, items and map progress; it never rewinds what the player learned.

## The format

```markdown
---
id: true-names
title: True names
chapter: 1
order: 1
skill: simplify
standard: 4.NF.A.1
teaches: True Sight
place: Wren, outside the bakery in Emberfall Village
gate: The road to Whisperwood stays closed until this lesson is done.
checkpoint: yes
---

# True names: equivalent fractions and simplest form

**Goal.** Notes for reviewers go here. Players never see them.

## Variant A · The honey recipe

- **Wren:** {name}! It says [6/8] cup of honey. My cups only come in *fourths*!
- **Riddle (simplify 6/8):** The recipe says [6/8] cup. What is its true name?
- **Wren:** [3/4]! Same honey, bigger slices.
- **Practice (simplify):** Last one, and this one is up to you.

## Variant B · The berry tart
...
```

**The header** (between the `---` lines) says what the lesson is. `id`, `title`, `chapter`, `order` and `skill` are required.

| Key | Meaning |
|---|---|
| `skill` | `simplify`, `addLike` (same denominators) or `addUnlike` (different denominators) |
| `standard` | Curriculum standard(s), shown to reviewers |
| `teaches` | The ability the lesson unlocks, if any |
| `place`, `gate` | Where it happens and what it blocks, for reviewers |
| `checkpoint` | `yes` (default) or `no` |

**Script lines** each start with `- **Speaker:**`.

| Line | What happens |
|---|---|
| `- **Wren:** text` | A line of dialog. Speakers: Narrator, Echo, Wren, Elder Hollis, Tamsin, Fennick, Shrine Warden, Gloomshard |
| `- **Riddle (simplify 6/8):** prompt` | A fixed riddle: give the simplest form of 6/8 |
| `- **Riddle (add 2/6 + 3/6):** prompt` | A fixed addition riddle. Different denominators (`add 1/3 + 1/6`) become a guided re-slicing riddle |
| `- **Practice (addLike):** prompt` | A riddle the game makes up at the player's current level, so it's new every time |

**In any text:** `[3/4]` shows a stacked fraction, `*word*` is highlighted, and `{name}` is the player's name.

Math riddles come with Echo’s three free support steps (including the worked example) and feedback that names the mistake. These come from the riddle type. Reading questions author their own source-specific hints and feedback, as described below.

## Checks that run automatically

For Number Road lessons, the tests (`npm test`, and on every push to GitHub) check each file: the header is complete, every speaker is known, every riddle makes sense (`simplify 3/4` is caught because 3/4 is already simplest), sums stay within one whole for grade 4, and each lesson has at least three variants with two riddles each. A typo shows up as a failed check with a plain-English message, not as a broken game.

## Adding a lesson

1. Copy an existing file, change the `id`, `title` and `order`, and write the variants.
2. Tell Claude where it goes in the game (which person or gate, and what it unlocks). Placing a gate on the map and wiring what it unlocks is still a code change.

## Reading lessons: the same authoring structure, extended

The Story Road uses the same flat front matter, `#` lesson title, **Goal.**, **Watch for.**, **In the game.** reviewer notes, `## Variant A · Name` heading, and `- **Speaker:** text` script lines. Its files are under `grade4/story-loom/`:

- [01-first-thread.md](grade4/story-loom/01-first-thread.md)
- [02-small-ally.md](grade4/story-loom/02-small-ally.md)
- [03-cloak-gate.md](grade4/story-loom/03-cloak-gate.md)

**These Markdown files are the playable source of truth.** The game and the curriculum review page load them directly. `src/chapters/story1/content.ts` is a compatibility adapter, not another copy of their prose. Rebuild after an edit. The earlier standalone HTML lesson reviews were snapshots; use the Markdown or the shared curriculum review page now.

Reading adds `format: reading`, `road: reading`, `recovery: resume`, `subtitle`, `foe`, `reward`, `text` (stable source ID), `sourceTitle`, `source` (HTTPS URL), `edition`, and `rights`. The common `skill` field is the primary skill; individual reading questions may use `citeEvidence`, `inference`, or `wordContext`. `standard` can list multiple standards. `teaches`, `place`, and `gate` follow the same review conventions as math.

The current reading encounters resume their saved scene after help or defeat. They use **one Variant A**. Number Road lessons retain their existing replay variants; this format migration does not add three new versions of each reading adventure or change recovery rules. Additional reading variants require implementing how those variants are selected and saved, not just copying a heading.

### Published text

Before the variant, put a `## Reading` section with consecutively numbered `### Page 1`, `### Page 2`, etc. Each source sentence occupies one `> ` blockquote line. Keep its original wording and punctuation; do not wrap a sentence onto a second source line. Page and sentence references are **one-based**. Follow the pages with `### Closing moral` (blockquote) and `### Word help` (`- **word:** definition`).

The independent snapshots under `sources/` allow tests to catch accidental changes to the published prose. If deliberately replacing a source, update its snapshot, URL/edition/rights metadata and manifest as part of the same reviewed change.

### Reading script extensions

| Script line | Meaning |
|---|---|
| `- **Dot:** text` | Dialogue. Reading speakers: Dot, Nib, Echo, Narrator, You. |
| `- **Read (page 2):** purpose` | Unlock and display that source page. |
| `- **Model (page 1 sentence 1):** explanation` | Echo models a selection; highlight that sentence. |
| `- **Riddle (evidence crow-obstacle page 2):** prompt` | Select a source sentence as evidence. |
| `- **Riddle (inference crow-result page 3):** prompt` | Choose an inference from authored options. |
| `- **Riddle (wordContext mouse-timid page 1):** prompt` | Use context to explain a word. |
| `- **Choice (story:nib-role):** prompt` | An unscored character choice with two replies. |
| `- **Save (Grit 10):** title` | Existing Grit saving throw against 10; both outcomes continue. |
| `- **Reflect:** prompt` | An optional, unscored written or spoken reflection. |

Keep each script step on one line. Its details use **two-space-indented** bullets:

```markdown
- **Riddle (evidence crow-obstacle page 2):** Which sentence explains why the Crow cannot reach the water?
  - **Answer:** 1
  - **Feedback 2:** This tells us how badly he needs water. Find the sentence about the pitcher itself.
  - **Mistake 2:** relatedNotEvidence
  - **Hint 1:** Look for a detail about the jug.
  - **Hint 2:** One sentence tells you its height and the shape of its opening.
  - **Hint 3:** Choose the sentence beginning “But the pitcher was high”. Its height and narrow neck stop the Crow reaching the water.
  - **Success:** Quote Blade! The problem is reaching the water. One false claim cracks.
```

For an evidence question, `Answer` selects the numbered sentence on its source page. Other questions supply `Option 1`, `Option 2`, etc.; `Answer` selects an option. Every incorrect option needs numbered `Feedback` and `Mistake` fields. All questions need three numbered `Hint` fields and `Success`. A vocabulary question also needs `Word` matching a glossary entry. Question IDs are stable save/log keys: preserve them for wording corrections.

A `Choice` needs `Option 1`, `Reply 1`, `Option 2`, `Reply 2`. Its ID is a stable save key. A later speaker line can have a detail such as `When (story:nib-role 2)` containing the alternate line for option 2; the parent speaker line is the default. A `Save` needs a `Scene` detail. A `Reflect` can have `Starter 1`, `Starter 2`, etc.

The reading parser rejects unknown labels/fields, duplicate fields, invalid page/sentence references, unanswered options, missing feedback/hints, questions before their source page, and unsupported recovery/variant settings. The automated tests also check exact source wording and the working reading UI. Math retains its existing parser and riddle generators; both parsers share the same front-matter reader.

### Review and build

Run `npm run typecheck` and `npm test`. Build the shared review with `npx vite build --mode curriculum` followed by `node scripts/inline.mjs curriculum`. Its **Reading** section includes every scene, the source passages, playable questions, answer keys, hints, choice replies, and Markdown downloads. Build the game as usual; it consumes the same files.

## Combat mechanics review

The curriculum review has a **Combat & abilities** tab and links from each road and lesson. Its editable notes are [Story Road](grade4/mechanics/reading.md), [Number Road](grade4/mechanics/math.md), [Wonder Road](grade4/mechanics/science.md), and [Old Road](grade4/mechanics/history.md). Use a level-one road heading, introductory paragraphs, and level-two headings for ability cards. Paragraphs support bold text and internal review links. Keep current behavior separate from **To develop** proposals; update these notes when battle mechanics change.

### Active reading combat pilot

A reading script may include `- **Battle:** introduction` after every source page has been read. Its `## Combat cards` section uses the existing Riddle syntax with `Move: spark`, `Move: thread`, or `Move: parry` detail fields. Thread cards require `Proof: N` (a one-based sentence on the question’s page). Parry cards use Yes / No / The story doesn’t say as their three options, with Proof required for the first two answers. The older Supported / Contradicted / Not stated labels remain readable for backward compatibility. `Clue 1`, `Clue 2`, etc. contain exact, unique, non-overlapping source phrases; `Clue answer` is the one-based phrase key and `Clue prompt` is the specific child-facing goal. The correct phrase must occur in the Proof sentence. Spark cards use wordContext and a Word matching the glossary. All cards keep the usual answer, feedback, mistake tags and three hints. The same Markdown supplies the game and review; combat cards are a bank, not sequential script steps.

`Guided battle` starts immediately and reveals the reading pages inside combat, so it replaces pre-battle Read steps. A `## Battle guide` section provides Echo’s short contextual prompts, using the phase keys read, choose, spark, claim, parry, ready, thread, thread-proof, hit, miss, blocked, hurt and victory. Keep each prompt to one immediate action. The review displays this guidance alongside the combat cards.


### Sequential Story Road encounters

Optional reading front matter `battleHP`, `battleFlow: pages`, `attackLabel`, and `battleTheme: grove|sunwind` configures the later active encounters. Supply a Spark, Thread Link and parry for every source page. Player attack and enemy reply share a page; the following round advances one page even after a miss. HP validation prevents a clean heavy-attack route ending before the last page. A second final-page Spark avoids an immediate repeat on all-Spark routes. Guide keys also include `lantern-intro`, `lantern`, and `lantern-known`. Lessons 2–3 now use Guided battle instead of legacy Strike/Guard questions.

### Reading encounter excerpts

`story-loom/encounters/` uses the same reading Markdown schema but loads as a separate finite practice bank. `excerpt: yes` allows the closing moral to be omitted for a continuous source excerpt. Each page still requires Spark, Thread Link and parry cards; proof phrases must occur exactly once in the source. Optional map battles use 12 HP and five cards per excerpt. Main story gates require correction before moving forward. See the Story Road mechanics notes for repeat scoring, items, audio and pacing.
