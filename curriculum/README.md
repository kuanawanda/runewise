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

A lesson is a required stop: a person you talk to (Wren) or a rune gate that blocks the path. Each lesson is also a **checkpoint**. If the player loses a battle later, the game rewinds to the last checkpoint and they take that lesson again, in a **different version**. That's why every lesson has at least three variants. Defeat rewinds Glimmer, items and map progress; it never rewinds what the player learned.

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

Every riddle comes with Echo's two hints, a worked example (a Lens of Clues), and feedback that names the mistake (for example, adding the bottom numbers). You don't write those; they come from the riddle type.

## Checks that run automatically

The tests (`npm test`, and on every push to GitHub) check each file: the header is complete, every speaker is known, every riddle makes sense (`simplify 3/4` is caught because 3/4 is already simplest), sums stay within one whole for grade 4, and each lesson has at least three variants with two riddles each. A typo shows up as a failed check with a plain-English message, not as a broken game.

## Adding a lesson

1. Copy an existing file, change the `id`, `title` and `order`, and write the variants.
2. Tell Claude where it goes in the game (which person or gate, and what it unlocks). Placing a gate on the map and wiring what it unlocks is still a code change.
