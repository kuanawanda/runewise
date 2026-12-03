# Current demo: shared HP balance and supplies (v14)

Enemy attacks now partly scale with level-derived HP while preserving the value of extra health and gear. The tutorial remains at base damage. Lessons, trials and chapters no longer refill HP; a level-up adds only its new capacity. Honey Buns heal 15 HP for 10 Glimmer, and level-6 supply shops add Honey Cakes (35 HP / 20 Glimmer). Rest spots and supply shops quote a paid meal before restoring missing HP. Defeat retains free half-health recovery, so running out of money cannot block the adventure.

See [shared survival rules and the proposed 15-adventure Story Road](../mechanics/reading.md) and [the review of all four math chapters](../mechanics/math.md). The roadmap is a proposal, not additional implemented lessons. Existing normal saves and the pre-boss fixture remain supported. `#mimic-veteran` starts a disposable level-11, 90-HP boss preview for comparison with `#mimic`.

**Validation before demo promotion:** 349 tests across 26 files, TypeScript, both production builds, and browser checks of veteran damage, actual food healing, paid recovery, Number Road battle UI and review navigation passed. No console errors were observed on those checked pages. The prior v13 artifact was retained; QA used a separate origin and disposable heroes.

Inline Lantern definitions, automatic battle endings, Mimic covers, the Sunbound Grimoire, gear UI and Story talents remain as described below. These changes require a paced Robin playtest to tune prices and encounter pressure.

# Previous v13 demo: inline Lantern, Mimic covers, and gear

Word Lantern now highlights gold words directly in the passage. Learned words turn violet and reveal definitions on hover, focus or tap. Parry feedback automatically returns to spell choice whether correct or missed; the missed-answer explanation remains visible until the next spell. Enemies scatter into animated pages when defeated, then the battle closes automatically.

The final Mimic has 48 HP and changes from Wind to Sun cover across the source pages. Correct parries crack its cover for +3 damage on the next spell; Sun attacks cost 4 HP rather than 3. Its defeat drops and equips the Sunbound Grimoire (+4 maximum HP, +1 Eloquence/Lore checks). Hero → Gear has a character preview, slots, inventory grid and comparisons. Moss sells supplies just south of the boss. Story Road level-up choices now include Lantern Keeper, Margin Guard and Threadkeeper.

See [combat, boss, gear and talent notes](../mechanics/reading.md) and [the final lesson](03-cloak-gate.md). Existing saves and the pre-boss playtest save remain compatible. These changes await a paced Robin playtest; the calculated boss routes use five or six attacks.

# Previous v12 demo: direct battle endings and Lantern choices

The final spell saves victory, plays its animation, then closes the battle automatically after 1.4 seconds. There are no Finish or recap buttons. The first lesson ends with this battle, without the old saving throw or reflection. Dot’s quest marker clears and the quest directs the player east into Promise Grove. Older saves left in the tutorial ending also recover this progress without duplicate rewards.

Word Lantern opens directly to named Reveal buttons for the current passage. Every roaming excerpt has a non-quiz glossary word available to buy. Learned definitions stay free; unsolved Word Spark words still use free hints. When no new words remain, the item explains why. Holding a movement key against a locked exit no longer repeatedly triggers its warning.

See [combat and abilities](../mechanics/reading.md) and [the tutorial script](01-first-thread.md) for current behavior. Lessons 2 and 3 keep their character choices and saving throws. Earlier sections below record historical versions.

# Previous v9 demo: all three active encounters

The next two Story Road levels now use the tutorial’s top-characters/bottom-reading-and-actions interface, persistent passage, Word Lantern, learned-word popovers, spell animations and optional cyan tutorial cues. The Bookmark and Mimic begin with one short Echo reminder, then rely on the familiar controls and free Ask Echo hints. There is no pre-battle reading lecture.

- **Small Ally, Strong Evidence:** The Lion & the Mouse, four original source pages, a 30-HP Boastful Bookmark, then Nib’s rescue choice and Grit roll. The enemy confuses characters and boasts beyond the evidence. Target 6–9 minutes.
- **The Cloak Gate:** The North Wind & the Sun, five original source pages, a 36-HP Margin Mimic, then a choice about its future and restoration of the Lumen thread. The enemy swaps causes, actors and results; the scene moves from wind to sunshine. Target 7–11 minutes.

These are estimated timings, not a timed Robin playtest. See [pacing and mechanics](../mechanics/reading.md) for the Number Road comparison, source word counts, decision counts and open playtest questions. The original prose and morals remain identical to the checked-in Library of Congress source snapshots. Game dialogue, questions and glossary entries are authored separately.

Preview anchors are `#inkimp`, `#bookmark` and `#mimic`. They are disposable previews. The later-level shortcuts pre-complete earlier gates in demo memory, land at the correct scene, and use normal completion rewards so you can continue east; `#story1` runs the chapter from its normal opening. Normal play unlocks the three scenes west-to-east and saves choices, charges, combat and rewards. Old completed-lesson flags stay intact; unfinished legacy versions of lessons 2–3 start the revised script, while existing word definitions and savings remain available. The new battle itself resumes normally after pause.

Validation: 288 tests pass, covering both attack routes, chronological source coverage, counterattack/source continuity, source fidelity, phrase keys, misses, resume and post-battle choice/save persistence. Browser voices remain the fallback while ElevenLabs candidates are being explored. Older sections below record historical deliveries.

# Previous v8 demo: stable layout and learned words

Characters always occupy the top stage; passage, questions and actions stay below. Echo’s arrows are replaced by a gently pulsing cyan outline on the next control, with a static reduced-motion alternative. The passage stays open throughout attacks and parries.

Echo introduces Word Lantern beside the first passage. Its compact battle panel lists only words from the current page; the full collection and refill shop remain in Menu. A definition costs one charge once. Learned words, including solved Word Spark targets, get a subtle cyan underline and show their meaning on hover, keyboard focus or tap for free. Evidence phrases remain single click targets; definitions do not nest inside clue buttons. Opening and closing the item preserves the pending question and answer selection.

Validation: 279 automated tests pass, including the Lantern tutorial, charge conservation, word popovers, intact source wording and return to the same battle phase. Browser checks cover the revised layout and item flow. Browser speech remains the current voice fallback. Earlier sections below are historical versions.

# Previous v7 demo: persistent reading and stage overlays

The desktop battle fills the window. Large hero and Imp artwork remain on a stage beside the task panel. After choosing the first spell, the passage remains open at the top through answering, hits and enemy claims. Its softer blue-green background gives the brighter question and answers priority without making the source faint.

Echo appears over the battle stage in a dismissible tutorial overlay. A curved arrow points at the relevant spell, source or answer area. Menu can turn tutorial help off; free hints remain available. The last hit triggers victory speech once, with no promise of another Imp turn.

Voice research and upgrade candidates are in [mechanics/reading.md](../mechanics/reading.md). This build still uses local/browser voices; it does not claim a new cloud voice integration. 278 automated tests pass, including passage continuity, optional guidance, and final-hit dialogue. Earlier sections below record historical versions.

# Previous v6 demo: focused tutorial battle

The Story Road opens in a battle in normal play and the disposable `#inkimp` preview. Robin’s own hero artwork faces the Imp. Echo is a separate guide with a gold-bordered TUTORIAL bubble and pointer. First choose Word Spark, then read the short source passage, then choose and cast. The arena shrinks during questions. Bag, glossary and narrator controls stay in Menu → Bag & settings.

Parry choices are Yes / No / The story doesn’t say. Proof goals name exactly what to look for, and the original passage contains multiple glowing phrase buttons. Selecting the only sentence is no longer an answer. Source wording is unchanged; phrase choices and keys are authored and validated in the lesson Markdown.

Echo and the Imp use separate live synthetic voices and delivery, independent of the reading narrator. Replay and character-voice controls are available; dropdown contrast is explicit. Device voice availability still limits the sound. No voice or font shop is included.

275 automated tests pass, including staged reading, meaningful phrase selection, wrong-proof damage, character voice routing/cancellation and the existing persistence/economy checks. Browser review covers opening, Spark, parry, Thread Link, narrator controls and responsive layout. Earlier delivery notes below are historical; lessons 2 and 3 still retain their earlier interface and rules.

# Previous v5 demo: learn inside the battle

Lesson 1 opens directly in the Ink Imp arena. Echo gives one short, contextual instruction; each passage unlocks when needed. The Dot/Nib introduction and all pre-battle reading acknowledgments have been removed. Echo replaces Nib as the opening battle guide and recovery helper; the courtyard no longer has a static Nib prop. Later lessons remain the previous version.

Narration uses a shared controller with explicit English voice selection, natural/enhanced voice preference, Daniel/Samantha fallbacks, sentence-level playback and adjustable pace. Listen reads the book; Hear Echo reads instructions. The narrator is still device speech synthesis, so availability and sound vary by device. There is no paid voice or font shop in this demo.

The revised tutorial uses a new lesson-step progress key. Existing combat state, purchases and completed-lesson flags remain intact; old partial introductory dialogue is skipped. Source text remains unchanged. Validation: 268 automated tests pass. Browser checks covered the immediate battle opening, voice selection and playback controls, a successful evidence parry, progressive page unlocking, and the 390-pixel layout. Older validation sections below are historical.

# Story Road opening: review status

**Active-combat pilot:** lesson 1 now lets the player choose Word Spark (6 damage) or Thread Link (12 damage, 2 clues), and parry enemy claims with Quote Blade. Lessons 2 and 3 retain the previous encounter rules for comparison. Start the disposable game preview at `#inkimp` to enter lesson 1 directly. It does not save.

The pilot includes distinct vector attack/parry animations, reduced-motion support, a Word Lantern (3 starting charges; 3 more cost 2 Glimmer), permanent purchased definitions, free hints, and a free charge when empty and unable to buy a refill. Target vocabulary is revealed only after its Word Spark challenge is solved.

Normal saves preserve combat phase, selected first-stage answer, clue count, enemy damage, help history and the word journal. An in-progress first lesson from the previous prototype starts its revised tutorial at the beginning; old completed-lesson flags and rewards remain intact. No old progress keys are deleted.

**Pilot validation:** 264 automated tests pass, including combat phases, clue costs, parries, rescue, definition purchases and save normalization. A browser playthrough completed the revised first lesson, exercised Spark/Thread/parry/ink-hit animations and a Word Lantern definition, and checked a 390-pixel layout without horizontal overflow. Normal save persistence is covered by integration tests; the manual browser run used the unsaved preview. Reduced-motion styles are included, but a physical-device and child playtest remain outstanding.

See [combat review notes](../mechanics/reading.md) for current rules and open design questions. The reference below describes the initial three-lesson delivery; its fixed 10-damage / Strike-Guard rules now apply only to lessons 2 and 3. Historical playtest results below predate this pilot.

# The Story Loom: opening adventure

Three playable lessons for an independent single player, entering Grade 4 work from roughly Grade 3 reading. This is an opening slice of **Threads of a Tale**, not the complete five-week unit or a validated reading-level assessment.

## Design brief

The player's stated interests include humorous creatures, comics, poetry and adventure: *Growing Home*, *The New Kid on the Block*, *My Father's Dragon*, Pokémon, Calvin and Hobbes, and Peanuts. The new game dialogue uses playful literal-mindedness, a small companion with outsized ambition, friendship and a clear rescue quest. It does not reproduce those works or their characters. Their texts are not bundled.

The Shattered Lumen has tangled the Story Loom. Dot, its practical keeper, needs help restoring three scenes. Nib, a pocket dragon, joins the adventure. Echo teaches the reading controls. The Margin Mimic twists claims about the stories. Evidence breaks its claims; character choices change dialogue and the ending. Original published fables remain intact in the book panel, separate from fictional game events.

The stable loop is **read a meaningful section → notice a detail → use it in an encounter → see the scene change**. Quote Blade, Thread Link, Word Spark, the same journal and the same companions recur. Later units should retain this vocabulary and control scheme while expanding genres and text complexity.

## Lesson sequence

| Lesson | Source | Reading and reasoning | Gameplay |
|---|---|---|---|
| 1. The First Thread | The Crow & the Pitcher | Find a stated obstacle, distinguish action from result, explain the solution | Guided tutorial, modeled evidence, three combat questions, character greeting, saving throw, reflection |
| 2. Small Ally, Strong Evidence | The Lion & the Mouse | Context vocabulary, infer an expectation, support a description with a character's action | Same spells with less modeling, encourage Nib, rescue scene, saving throw, reflection |
| 3. The Cloak Gate | The North Wind & the Sun | Connect action and reaction, explain an idiom, infer why a character acts | Combine the familiar spells, challenge the Mimic, recover the first thread, choose its future |

Estimated first-play target: 10–20 minutes per lesson including walking, reading and optional reflection. This is a design estimate, not a measured completion time. Fast automated playthroughs do not validate pacing. There are nine scored questions across the three lessons; completion is practice evidence, not proof of mastery.

## US and England alignment

The opening targets Common Core **RL.4.1** (details and inferences), **RL.4.3** (characters/events through details) and **L.4.4a** (context). It offers brief practice toward **W.4.9a** through an optional evidence-based journal response. A brief response does not fulfill an extended-writing standard. Sources: [Grade 4 literature](https://www.thecorestandards.org/ELA-Literacy/RL/4/), [language](https://www.thecorestandards.org/ELA-Literacy/L/4/), [writing](https://www.thecorestandards.org/ELA-Literacy/W/4/).

For the UK comparison, this pilot uses **England**, whose curriculum is distinct from Scotland, Wales and Northern Ireland. Its Years 3–4 reading programme asks learners to infer feelings and motives from actions, justify them with evidence, explain vocabulary in context and check understanding. Years 5–6 deepen similar practices through more complex writing. The framework also values reading for pleasure, discussion, poems and whole books. We use the lower-stage expectations as an entry bridge and the upper-stage expectations as a direction of travel, not a one-to-one conversion from US grade numbers. [Department for Education English programme](https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study/national-curriculum-in-england-english-programmes-of-study).

The repository's larger ELA outline needs continued work on oral fluency, decoding/morphology, speaking/listening and sustained writing. Grade 4 foundational standards still include word analysis and oral fluency. Listening to browser narration is support, not a measure of the child's decoding or oral fluency. [Grade 4 foundational skills](https://www.thecorestandards.org/ELA-Literacy/RF/4/), [speaking and listening](https://www.thecorestandards.org/ELA-Literacy/SL/4/).

## Reading load and support

Published reading is split at sentence/meaning boundaries into 3, 4 and 5 pages, respectively. Pages are at most 70 words. The starting design target was roughly 30–60 words, with a slightly longer coherent section allowed. This is a UI hypothesis to test, not a prescribed research threshold. No timers, forced reading delays, speed bonuses, or reward for merely turning pages.

Some pages advance the story without a question. Every required question depends on source details. The player can revisit unlocked pages at any time. Complete texts are also available in the journal. Short texts make the tutorial manageable; later lessons must build sustained reading rather than permanently fragment every story into tiny tasks.

Echo offers three free hints, ending with an explicit explanation and the correct answer. Word help defines unfamiliar language without rewriting the text. Read-aloud uses the browser's available speech engine; voice availability varies by device. It is optional, and no microphone or speech recognition is used. The main path needs no adult grading, discussion partner or parental intervention.

The IES Grades 4–9 intervention guide supports vocabulary/world knowledge, questions, gist routines and comprehension monitoring. These recommendations inform our scaffolds; evidence for reading interventions does not establish efficacy for this RPG. [IES practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/29).

## Combat, choice and recovery

Each foe begins with 30 HP: each correct spell breaks one false claim and deals 10 damage. Enemy HP is derived from saved question completions, so pausing cannot restore the foe or award a second hit for an already solved question. Both sides have visible HP bars, each foe has distinct artwork, and hits, blocks and recovery have visual feedback. Reduced-motion preferences suppress the combat animations. A single goal banner sits above the reading, while the action panel shows only the current step: choose a move, select evidence/an answer, then cast. Word help and source metadata are expandable; the source wording stays intact. Strike earns one bonus Glimmer for success without a prior miss; Guard blocks the first counterattack on that question. Hints remain free in both stances. A wrong answer gives specific feedback and usually costs 3 HP. At zero HP, Nib restores half health and supplies stronger guidance; the current page and completed questions remain available. There is no lesson rewind inside these encounters.

Saving throws reuse the realm's d20, Grit bonuses, natural 1/20 rules and displayed success probability. A failed roll changes the narration; a friend helps and the main path continues. Rolls persist across reloads. Neither rolls nor character choices are used to judge literacy.

Checkpoint labels appear on the realm's region map; completed lessons unlock fast travel. Progress saves between beats and after questions, choices and journal edits. A completed Story Road checkpoint also has a registered recovery handler if the hero later loses a battle on another road. Ordinary save slots persist; the `#story1` preview deliberately does not.

## Honest learning records

The existing learning log receives the question ID, source URL, full option/sentence texts, selections, misconception tags, hint use and outcome. Misses and help survive pauses. A resumed supported question cannot be relabeled independent, and a solved question cannot grant XP twice through reload. Reading aloud or consulting the glossary for a target vocabulary item marks the subsequent answer as supported. This conservative flag does not distinguish assisted decoding from assisted comprehension; a future report could separate them.

The nine questions are authored practice items. Difficulty does not yet generate new reading material from the learner's tier. Familiarity, answer elimination and repeat attempts limit conclusions about transfer. This opening grants abilities, XP and Glimmer, but **does not raise Eloquence for practice completion**. Personal journal writing is preserved as text and is explicitly unscored; speaking a reflection to oneself is also allowed. No AI scores it.

## Source policy

All three fables use the Library of Congress text of the 1919 *Aesop for Children*. They are published retellings in the Aesop tradition, not surviving original manuscripts by Aesop or firsthand historical testimony. The Library identifies the underlying 1919 work as public domain in the United States. No modern animation, audio or transformed illustration is copied. [Edition and rights description](https://read.gov/aesop/about.html).

The `sources/` folder contains extracted prose and morals plus a URL/date/hash manifest. A test compares the complete in-game text against these snapshots after whitespace normalization. Original spelling and vocabulary are preserved; only page boundaries differ. The edition's closing moral is available after the ending, separately from questions, and inside the full-text journal.

This coherent first arc is deliberately narrow in genre and cultural range. The later Story Road needs poetry, contemporary writing where permission allows, longer narratives, nonfiction and firsthand sources from a broader range of voices. Do not equate “available online” with permission to bundle a modern text.

## Authoring and running

The playable scripts use the repository's Markdown authoring structure:

- [01-first-thread.md](01-first-thread.md)
- [02-small-ally.md](02-small-ally.md)
- [03-cloak-gate.md](03-cloak-gate.md)

Each includes the standard metadata and **Goal / Watch for / In the game** reviewer notes, followed by its source pages and Variant A script. Source prose, dialogue, conditional replies, questions, answer keys, feedback, three-step hints, choices and reflection prompts are authored there. Editing these files changes the next game build and the shared curriculum review page. The syntax extensions are documented in [the curriculum format guide](../../README.md).

Reading and math share the front-matter parser. Reading-specific steps are validated by `src/content/readingLessons.ts`, and the specialized reader still handles evidence selection and resume recovery. `src/chapters/story1/content.ts` only exposes the parsed content to existing callers. These reading adventures retain one Variant A with `recovery: resume`; the math requirement for multiple replay variants does not apply to this recovery mode. No alternate reading variants have been added.

Start a normal game and choose **Story Road · The First Lumen Thread**, or use `/?road=reading` to preselect it. Existing heroes can travel to the Story Loom from the realm map (M). `#story1` starts a disposable preview. For a dedicated HTML build, set `VITE_START_ROAD=reading` when building, then run `node scripts/inline.mjs game`.

Validation commands: `npm run typecheck`, `npm test`, `npx vite build --mode game`, and `node scripts/story-playtest.mjs` against a running dev server. The browser script covers three lessons, walking/exits, pause/reload, hints, guard, rescue, both saving-throw outcomes, journal persistence, fast travel and mobile overflow. It requires a host that permits launching Chromium.

### Validation of this delivery

The validation commands below check both math and reading; the current test results are recorded with each delivery. The initial playable version passed its unit tests, TypeScript checks and dedicated game build. Source-contract tests confirm that the complete readings and morals match the saved Library of Congress prose after whitespace normalization.

A manual browser playthrough completed all three lessons through the real controls: normal hero creation, map travel, all nine reading questions, character choices, saving throws, reflections, rewards and completed-lesson fast travel. Pausing and reloading preserved the current question and its hint history. The journal displayed all three saved reflections. A narrow viewport showed no horizontal overflow in the reader. A regression check confirmed that Enter opens the first tutorial line without also skipping it. No browser console errors appeared during the completed playthrough.

The standalone Playwright script is provided for repeatable checks, but was **not executed successfully in this environment** because launching its Chromium process was blocked by the host sandbox. Guard, zero-HP rescue, failed-roll persistence, support tracking, duplicate-reward prevention and safe journal rendering were covered by unit tests. Browser voice output, screen-reader navigation, physical touch devices and child usability have not been validated. The estimated session lengths still need a real playtest.

## Next playtest observations

Watch whether the player voluntarily rereads; whether dialogue crowds out source reading; whether hints feel usable; whether the transition from selecting a sentence to making an inference is clear; and whether he wants another adventure with these characters. A parent need not supervise ordinary play. A later adult review of the design and source/question fit is still appropriate before treating this as a complete curriculum.
