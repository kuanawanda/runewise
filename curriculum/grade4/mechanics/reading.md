# Story Road · Combat & abilities

The adventure begins in Dot’s safe courtyard. Talking to Dot starts the Echo-guided Ink Imp battle. The hero faces the Imp with Echo in a separate tutorial bubble. Choose a spell first; then read a short passage and answer. Later pages unlock as their actions arrive. There is no Dot lecture or Nib introduction. It uses active spell choice: Word Spark → enemy claim → Quote Blade parry → collect clues → Thread Link. All three opening lessons now use this spell interface. The Ink Imp and Boastful Bookmark have 30 HP; the Margin Mimic has 48 HP. Lessons 2 and 3 open in battle too, without automatic Echo tutorial commentary.

**Current review:** compare the tutorial, Bookmark rescue and Mimic finale. Word Spark deals 6 damage; Thread Link deals 12 and spends 2 clues; a successful parry blocks damage and earns 1 clue (maximum 2). At starter HP, enemy hits cost 3 HP, rising to 4 in the Mimic’s Sun cover. Hits scale partly with level-derived HP; gear bonuses do not raise enemy damage. The tutorial stays at 3 HP. There is no timer. Gold sparks, woven threads and a blade deflection distinguish the moves, with reduced-motion alternatives.


**Battle completion.** A final hit saves victory immediately, plays the spell animation, and returns automatically after 2.2 seconds, including an enemy-scatter animation. There is no Finish/Continue button or recap screen. The tutorial ends here: no saving throw or written reflection. Dot’s marker clears, Promise Grove opens, and the quest points east. The later story gates retain their character choices and saving throws after combat. Older saves on the removed tutorial ending resume in the adventure without replaying the battle.

## Shared HP, supplies & recovery · v14

**Implemented across Story and Number Roads.** Enemy attacks scale at half the rate of level-derived HP, locked when the battle starts. The reference is 30 + 6 × (level − 1); neither wounds, gear nor Hearty increases it. Damage is round(base damage × (0.5 + reference HP / 60)). Enemy HP, reading difficulty and question count do not scale with hero HP. Story battle saves retain the original reference through pause, reload and mid-battle level-ups. The guided Ink Imp stays at base damage.

**Concrete comparison:** at natural HP 30 / 60 / 90 / 120, an ordinary Story hit costs 3 / 5 / 6 / 8; the Mimic’s Sun hit costs 4 / 6 / 8 / 10. Extra HP remains valuable: a 90-HP hero survives more missed parries than a 30-HP hero. The current attack is visible on the claim. Margin Guard subtracts 1 from the first miss after scaling.

**Recovery economy:** completing a lesson, trial or chapter no longer heals. Level-ups add only their new capacity (+6 HP per level), preserving existing wounds. Equipping HP gear and learning Hearty increase capacity without healing; repeated gear swaps cannot create HP. Food works in both battle systems and the Hero panel, caps at maximum HP, and cannot be consumed at full health. Healing in battle spends a turn; preparing on the map does not provoke an attack.

**Safe stops:** supply merchants and Story rest spots offer a warm meal. Cost is 1 Glimmer per 5 missing HP, rounded up, with a 2-Glimmer minimum. The exact price appears before spending. Rest is cheaper than portable food because it requires reaching safety. Honey Bun: 15 HP / 10 Glimmer. Honey Cake: 35 HP / 20 Glimmer, stocked from level 6. Existing merchant discounts apply to food, not the quoted rest price. Starter supplies and one-time chests remain. Story encounters give Glimmer instead of periodic free buns; eligible math enemies drop a bun every third food-drop victory.

**No resource lockout:** defeat still provides free emergency recovery to half maximum HP, rounded up. Story encounters retain solved progress; Number Road retains its existing checkpoint rewind and alternate lesson. Neither path requires money to retry. This is a safety net, not a claim that the economy prevents deliberate defeat farming.

**Playtest priorities:** compare a new hero and a veteran at 60–90 HP; watch bun use, trips to Moss and currency before the Mimic. Math charges health on many correct nonfinal turns, so its supply pressure differs from Story Road. Automated checks cover the transactions and timing; the prices still need Robin’s playtest.

## Proposed year structure · 15 adventures

**Proposal, not 12 newly built levels.** Keep the three playable Story Loom adventures, then build four further arcs of three. Major bosses appear at 3, 6, 9, 12 and 15. The existing scope describes seven large regions across roughly 32 weeks; these 15 adventures are a playable spine through those regions, with repeatable encounters, longer reading and writing between them. They do not replace the full curriculum.

**Arc 1 · levels 1–3 · Story Loom.** First Thread → Small Ally → Cloak Gate. Context vocabulary, explicit detail, character motives and cause/effect. The existing Margin Mimic combines Spark, Thread and parry across its Wind and Sun covers. Further cumulative cards can revisit crow/lion reasoning on fresh excerpts, rather than asking the child to memorize earlier answers.

**Arc 2 · levels 4–6 · Myths & masks.** A nonsense-poetry creature fair → a myth performed by competing characters → the Mask Collector’s theatre. Learn figurative language, stanza/form, theme and viewpoint. The boss’s three masks distort the same event differently. Spark interprets a phrase, Thread connects events to theme, and Quote Blade exposes a misleading viewpoint. Short voiced performances give poetry and drama a purpose beyond silent quizzes.

**Arc 3 · levels 7–9 · Tale-Spinner’s Workshop.** Repair a broken sequence → rescue scrambled dialogue → confront the Paper Hydra. Practice narrative organization, cause/effect, precise verbs, dialogue punctuation and revision. Each head corrupts an event, a voice or an ending. Use bounded edits in the adventure and optional short original writing in the journal. Choosing an edit does not establish independent composition skill.

**Arc 4 · levels 10–12 · Library & Witness Stones.** Follow a real procedure/diagram → compare a firsthand account with another record → investigate the Archive Chimera. Practice main idea, nonfiction structure, research notes and two-source reasoning. The Chimera builds a misleading account from individually accurate fragments. Thread now connects two visible source cards; parries test missing context and unsupported conclusions. Firsthand accounts can contain mistakes too.

**Arc 5 · levels 13–15 · Debating Square.** Resolve an NPC dispute → prepare a supported recommendation → confront the Ink Regent. Learn opinion versus evidence, relevant reasons, informative/opinion writing and revision. The finale combines literary inference, vocabulary and cross-source comparison in three short phases, saving between phases. Revisit earlier characters and choices. Its reward is an illustrated book bearing the five arc seals, with a modest choice of combat or economy benefit.

## Proposed progression · familiar spells, deeper decisions

**Word Spark stays the accessible attack:** context meaning expands to roots, figurative language and precise word choice. **Thread Link stays the powerful reasoning attack:** action → motive becomes events → theme, then source A + source B → conclusion. **Quote Blade stays the active defense:** Yes / No / The story doesn’t say, progressing to exaggeration and omitted context. **Word Lantern stays the discovery item:** purchased definitions become a permanent free glossary; the current Spark answer still uses hints rather than a purchasable answer.

**Keep the controls recognizable.** Genre-specific actions repair a sign, reorder a message or edit dialogue within a scene; they need not add permanent buttons. Arc rewards can add a book seal, cosmetic flourish or a choice such as one discounted oil refill versus a small parry benefit. Talents modify familiar actions, never determine whether a reading answer is correct. NPC relationships and their visible consequences supply progression alongside HP and treasure.

**Reading rhythm:** try 20–60 words per coherent beat, preserving a stanza or meaningful scene unit rather than cutting at a fixed count. Keep passage and question visible. Offer narration and expandable full text. Rotate fresh authored questions and source excerpts before an encounter becomes recall of revealed answers. Aim for 15–25-minute adventures; a later boss may span two sessions. These are design targets requiring playtesting.

**Evidence of learning:** adventure XP rewards persistence and supported success. Record fresh independent skill evidence separately from hinted or repeated answers. A boss win or equipped book is not a mastery stamp. Retry explanations allow progress; later transfer encounters test understanding. Longer writing, spelling/word analysis, fluent oral reading, discussion and free reading need continuing activities beyond this solo combat spine.

## Proposed all-road finale · Shattered Spire

**Use both kinds of finale.** Level 15 closes Story Road independently. Shattered Spire can later be an optional capstone after road-specific trials. Keep one coherent rescue: reconstruct a damaged expedition, plan its resources and restore the Spire. Reading interprets records; Number Road calculates resources or measurements; Wonder Road tests an explanation; Old Road compares chronology and records. Each phase uses its road’s familiar mechanics and saves progress, with restocking between phases.

**Readiness:** numeric stats or HP alone must not substitute for demonstrated skills. Use completed trials and fresh transfer evidence. Do not block the reading ending on other roads that are unfinished or not being studied. Build the capstone after each road has enough playable content to support it.

## Curriculum & original-source choices for later arcs

**US and England alignment:** CCSS Grade 4 includes evidence/inference, theme, viewpoint, nonfiction structures, source integration, narrative/informative/opinion writing, research and language choices. England uses Years 3–4 and 5–6 bands; US Grade 4 is broadly age-aligned with England Year 5, while Robin’s current Grade 3 is nearer Year 4. Start with lower-KS2 reading access while advancing toward Grade 4/upper-KS2 reasoning. England is one curriculum within the UK, not a UK-wide standard. See [official CCSS ELA standards](https://corestandards.org/wp-content/uploads/2023/09/ADA-Compliant-ELA-Standards.pdf), [England English programme](https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study/national-curriculum-in-england-english-programmes-of-study) and [England age/year table](https://www.gov.uk/national-curriculum).

**Literature candidates:** [My Father’s Dragon](https://www.gutenberg.org/ebooks/30017) for motives and sequencing; [The Æsop for Children](https://read.gov/aesop/about.html) for characters, themes and competing claims; [Edward Lear’s Nonsense Songs](https://www.gutenberg.org/ebooks/13647) for sound, figurative language and form. Inspect the exact edition and asset rights before bundling. My Father’s Dragon is identified as public domain in the USA; that does not establish worldwide rights. Modern favorites can guide tone without reproducing their text or art.

**Firsthand document candidate:** [Orville Wright’s 1903 telegram](https://www.loc.gov/item/mcc.061/) is short enough to inspect closely beside [the Library of Congress first-flight records](https://www.loc.gov/collections/wilbur-and-orville-wright-papers/articles-and-essays/collection-highlights/first-flight/). Its transmission errors make a useful later lesson in evaluating evidence, including firsthand evidence. Check item-level reproduction rights before adding scans. These are researched candidates; only the opening fables are currently bundled.

## Margin Mimic · two covers

**Playable finale · 48 HP.** Pages 1–3 bring a cold Wind cover and a Paper Gale (base damage 3); pages 4–5 switch the creature’s cover, light and attack to a golden Sun cover with a Sunflare (base damage 4). Orbiting pages distinguish it from roaming books. A correct Quote Blade cracks the cover: the next committed spell gains 3 damage, bringing Spark to 9 and Thread Link to 15. A miss uses up this opening. The rule and next spell’s damage are visible, without adding another reading panel.

**Ending:** the final hit scatters the enemy into spinning pages, its body dissolves, and a gilded book drops. Reduced motion shows a static defeated state and book. Combat exits automatically, with no acknowledgement click. The separate, unscored choice about the defeated Mimic’s future remains.

**Pacing:** a clean mixed route takes five attacks; a clean all-Spark route takes six. Both cover all five original source pages. This is a calculated estimate, awaiting Robin’s playtest.

## Sunbound Grimoire & gear

**Playable boss treasure.** Winning the Mimic battle grants and equips the Sunbound Grimoire once, including when resuming an old victory. It is a blue, gilded book visibly held by the hero in battle and on the map. It adds 4 maximum HP and +1 to Eloquence and Lore dice checks; it does not award literacy mastery or change correct answers. The previous staff remains in the pack. The reward belongs to the battle win, not to the later writing or narrative choice.

**Gear screen:** Hero → Gear shows a large character preview, six equipment slots, an illustrated inventory grid and item details. Selecting an unequipped item compares its HP/check bonuses with the current slot; Equip swaps it. The Items tab shows illustrated consumables and use controls. These are original assets and UI, drawing on the readability of a traditional RPG inventory.

## Story Road talents

**Playable level-up choices.** Story Road offers three explicit picks, costing one existing level-up talent point each. Lantern Keeper makes the first new definition in each battle free. Margin Guard reduces the first missed parry’s damage by 1. Threadkeeper returns 1 clue after the first failed Thread Link. Each allowance survives pause/reload and is separate for each encounter. The Number Road keeps its existing talent pool.

**Design:** these reward exploration, resilience and use of the heavier spell without supplying quiz answers or letting good luck determine correctness. They are alternatives rather than prerequisites; no build is required to finish the path.

## Moss’s traveling bookshop

**Playable merchant.** The courtyard stall now sells Honey Buns, Lantern Oil, an Explorer’s Cap, a Riddle Book and a Starweave Robe. Moss has the same stock south of the Mimic’s stone terrace, so the player can prepare without backtracking. Oil costs 2 Glimmer and adds 3 Lantern charges. The Sunbound Grimoire is a boss reward, not for sale. Paid meals restore missing HP with the price shown before purchase. Honey Buns restore 15 HP for 10 Glimmer; Honey Cakes unlock at level 6 and restore 35 HP for 20 Glimmer. The emergency definition charge remains available.

## Quote Blade

**Playable in all three lessons · Active parry.** After an attack, the Imp makes a short claim. Choose Yes, No, or The story doesn’t say. For Yes or No, tap the specific glowing words that settle it, then Block with these words. “The story doesn’t say” needs no invented citation.

**Effect:** a correct parry blocks the ink attack and adds 1 clue, up to 2. A wrong verdict or wrong evidence takes the displayed enemy damage: base 3 HP (4 in the Mimic’s Sun cover), partly scaled by level-derived HP outside the tutorial. After either parry result the next turn opens automatically in 1.4 seconds. A missed-parry explanation stays visible until the player chooses their next spell. Opening items or settings pauses this transition; questions have no time limit. The turquoise blade cuts across the incoming purple ink. Truthful claims can also test whether Robin is reading carefully.

**Example:** “The pitcher had no water.” The original passage says it had a little water: No, with the phrase “a little water” as proof. “The Crow has rescued five lions” gets “The story doesn’t say”; being absent does not make it false.

**Lessons:** [The First Thread](#lesson-story-first-thread), [Small Ally](#lesson-story-small-ally), [The Cloak Gate](#lesson-story-cloak-gate). Each enemy mixes true, false and unstated claims; the player cannot win simply by always choosing No.

**To develop:** does classifying and citing stay brisk? Are the three categories clear without adult guidance? We should test this before introducing two-truths-and-a-lie attacks.

## Thread Link

**Playable in all three lessons · Heavy attack.** Choose this spell when you have 2 clues. Select an inference or cause-and-effect explanation, then select supporting evidence. Both parts must be correct. Committing the spell spends 2 clues even if it misses; changing your mind before answering spends none.

**Effect:** 12 damage. Two luminous strands weave together and strike the Imp. A miss fizzles without directly hurting Robin; he still gets a chance to parry the enemy’s normal attack.

**Lesson:** [The First Thread](#lesson-story-first-thread). Example: connect the rising water with why the Crow can drink, then tap the phrase explaining that the water rose within reach. The Bookmark links character traits to actions; the Mimic links causes to results.

**To develop:** do two successful parries make the heavy attack feel earned? The cap is 2 clues for this pilot; we can adjust it after seeing whether Robin saves or spends them.

## Word Spark

**Playable in all three lessons · Small attack.** Choose Word Spark, infer a word’s meaning from the visible passage, and cast. It costs no clues and deals 6 damage. The player can keep choosing it even when Thread Link is ready.

**Effect:** a gold projectile and starburst on a hit; a fizzle on a miss. Enemy HP does not change on a miss, and no immediate damage is dealt to Robin.

**Lesson:** [The First Thread](#lesson-story-first-thread) uses spell, narrow, pebbles and rose. Questions cycle if the fight runs long; repeated cards are recorded as familiar practice and cannot grant repeated completion XP.

**To develop:** is there enough meaningful choice between a free small hit and the two-part heavy hit? Do not treat winning this small authored encounter as proof of vocabulary mastery.

## Word Lantern

**Playable in all three lessons · Item and shop.** Start with 3 charges. A non-challenge definition costs 1 charge and stays permanently in the word journal. Buy 3 charges for 2 earned Glimmer. If empty and unable to afford a refill, Echo supplies a free emergency charge.

**In-battle tutorial:** the first reading step highlights Word Lantern beside the source. Opening it makes eligible words gold and clickable inside the source passage, with a short Echo tip about the 1-charge price. Every roaming excerpt includes a non-quiz Lantern word. If there are no new words, the panel explains that learned meanings are free and Word Spark words use Hint. A successful reveal points back to the battle. Bought definitions and solved Spark words gain a violet highlight and dotted underline: hover, keyboard focus or tap shows the meaning for free. Escape closes the definition without pausing the battle. Lantern mode temporarily replaces evidence phrase buttons with word targets; closing it restores the same evidence selection, without nested buttons. The full collection and refill shop remain in Menu.

**Word Spark exception:** target definitions stay locked until the player solves the word’s challenge. Contextual hints remain free; solved target definitions become free journal entries. Read-aloud remains available.

**Persistence:** charges, purchases, learned definitions and battle progress survive normal saves. The standalone preview is deliberately unsaved. The same Lantern rules apply in all three lessons.

**To develop:** observe whether Robin remembers and reuses words. Tune prices after there are more useful things to buy; do not make comprehension depend entirely on money.

## Turn flow & recovery

**Playable in all three lessons.** Choose a spell → answer (plus evidence for Thread Link) → see its effect → face the enemy claim → parry → next turn. Defeating the Imp ends the fight without a final enemy hit. A successful attack never depends on a dice roll.

**Recovery:** at zero HP Echo restores half health, rounded up. Damage already dealt, clues, purchased definitions and the current phase remain saved. Pausing between an answer and its evidence preserves the first choice; reopening a resolved turn does not deal damage or award XP again.

**Sequential reading in lessons 2 and 3:** an attack and its counterattack share one source page. After the parry, the next attack opens the next page. A missed attack at a story gate gives an explanation and requires a correct retry before advancing. A missed parry takes HP but advances to the next turn automatically. Ordinary roaming encounters let either kind of miss continue. All pages are reachable before the enemy can be defeated. Choosing a heavy spell or pausing never skips the ending. A slower all-Spark route gets an alternate vocabulary challenge on the last page. Combat cards are a bank: a single playthrough does not use every card.

**To develop:** keep defense on the same short passage whenever possible; check whether the extra parry step makes the encounter too long.

## Echo’s guided tutorial & narration

**Playable in all three lessons.** Normal entry starts in a safe courtyard; talking to Dot starts the tutorial battle. Direct preview anchors open the selected battle. The player’s customized hero is the combatant. Echo has a dismissible, cyan-accented “TUTORIAL” overlay on the battle stage. The next control gets a slowly pulsing cyan outline; there are no arrows. Reduced-motion preferences keep the outline static. After selecting an answer, emphasis moves to the cast button. All answer choices are highlighted equally before selection. The initial spell choice still comes before the first passage. Settings and the full word collection stay in Menu; Word Lantern is also beside the passage. Tutorial help can be disabled independently of hint availability. Tips fade as each move is practiced. The next screen says Read this first; Choose a meaning reveals the question beneath it. The source stays open throughout answering, attack feedback and enemy turns. The full-window layout always keeps characters on the top stage and the passage, questions and actions below. The source uses softer blue-green contrast; the question and options use a brighter cream panel. Source text still has readable contrast.

**Evidence interaction:** the entire source sentence remains intact, with at least two separately clickable exact phrases. The empty-pitcher parry offers “dry weather”, “a thirsty Crow” and “a little water”. Its goal is “Which words show there WAS water?” Choosing an unrelated phrase fails the parry. Proof choices, their key and the child-facing goal are authored in the lesson Markdown and validated against the source; nothing is generated into the original text.

**One guide:** Echo replaces Nib in the opening arena, recovery, emergency lantern refill and post-battle moment. Nib’s courtyard prop is removed. Nib has an active rescue role after the Bookmark duel. He does not provide a second set of battle instructions.

**Character voices:** Echo and the Ink Imp have independent speech roles. Echo prefers Samantha/Aria/Jenny/Victoria; the Imp prefers Daniel/Guy/David, with a different pitch and pace. Character dialogue plays on action transitions; replay buttons belong to the visible speaker. Character voices can be switched off in Bag & settings. No answer waits on audio. Speech is canceled when another speaker starts or the battle closes; audio callbacks do not rebuild the arena or restart animations.

**Reading narrator:** Listen reads only the source passage. Narrator & pace lives in Bag & settings and affects only that narrator, with explicit light dropdown backgrounds and dark text. The reading narrator’s language matches its voice and its pace is adjustable. Voice choices depend on installed English voices; fallback casting separates Echo and the Imp where two voices exist, and otherwise uses distinct delivery. The opening replay button works even when browser autoplay is blocked.

**Current limit:** this is device/browser speech synthesis, with distinct character delivery, not human voice acting or bundled studio recordings. Echo now uses normal pitch; this does not replace the voice model. The final hit uses victory dialogue immediately and does not announce another Imp turn. The victory line is not repeated when the victory button is pressed. No voice purchases, font shop or paid speech service is included. Narrator availability varies by device; existing read-aloud controls remain free.

**To develop:** judge the narrator by listening on Robin’s device. A fixed recorded narrator would make quality consistent across devices; purchasable character voices and fonts can come later.

## Saving throws & NPC choices

**Playable · Narrative consequences.** Roll a d20 plus Grit bonuses against 10. A success earns 3 Glimmer; either outcome continues. Luck never changes whether a reading answer is correct. Each lesson’s roll is saved so reopening it does not reroll.

**Character agency:** after the Bookmark battle, Robin chooses whether Nib slips through a gap or climbs onto his shoulder to reach the last knot. The saving throw supports that rescue; Nib’s later reply matches the choice. After the Mimic battle, Robin offers it a library job or a place on the next adventure. These are unscored authored branches, not extra combat rules. The rescue and choice screens retain characters above the action panel.

**Used in:** [The First Thread](#lesson-story-first-thread), [Small Ally, Strong Evidence](#lesson-story-small-ally), [The Cloak Gate](#lesson-story-cloak-gate).

**To develop:** should Nib’s chosen role grant a visible assist during battle? Keep the adventure independently playable and let failed rolls change the scene without blocking the main path.

## Reading rhythm & encounter identity

**Playable · Shared encounter structure.** The Ink Imp has 4 Word Spark cards, 2 Thread Link cards and 4 enemy claims. The Boastful Bookmark has 13 cards and the Margin Mimic has 16; each page offers a Spark, a Thread Link and a parry, with one extra final-page Spark for slower routes. Readings appear in short pages, with the relevant passage available during the challenge. Source prose stays intact; word help and source details expand on demand.

**Player goal:** select evidence or an answer, cast, see the foe lose HP. Correct questions stay solved after a pause or rescue. Personal reflections are saved and unscored.

**Enemy identities:** the Bookmark boasts and confuses who did what, surrounded by a loosening net. The Mimic swaps actors, actions and results; its stage changes from wind to sunshine with the source. Their challenge content and visual motifs differ; the core damage, clue and parry rules stay familiar.

**Implementation references:** src/chapters/story1/activeBattle.ts, spellFx.ts, duel.css and lantern.ts. Narrative choices, saving throws, reflection and the journal are in reader.ts; its legacy question renderer remains for compatibility but the three current lesson scripts use active battles. Lesson scripts live in curriculum/grade4/story-loom/. These notes describe the current local build; they are not a promise that every planned mechanic already exists.


## Voice upgrade candidates · researched December 1, 2026

Recommendation: audition pre-generated character clips, then bundle the approved lines with the demo. This keeps the authored dialogue exact and avoids depending on an installed voice or a live request during play. This is a design recommendation; no cloud voice model has been connected or charged for in this build.

- **ElevenLabs Eleven v4:** the vendor identifies game/animation character voiceovers and emotional dialogue as target uses, with Text to Dialogue support. This is the strongest candidate to audition for warm, playful Echo delivery and a contrasting mischievous Imp. [Official model documentation](https://elevenlabs.io/docs/overview/models).
- **OpenAI GPT-Realtime-2.1 mini:** a current alternative to evaluate if we want live, responsive character speech later. OpenAI lists it as the replacement for its deprecated TTS models; do not start a fresh integration based solely on the older GPT-4o mini TTS examples. [Model](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini), [deprecations](https://developers.openai.com/api/docs/deprecations).

Audition the same three short lines with each candidate, on Robin’s device. Judge clarity, warmth, character distinction, and whether the performance distracts from the reading. For Echo, direct a natural conversational delivery with light humor, normal pace and no exaggerated sing-song teacher voice. For the Imp, use playful smugness with clear consonants. The product should identify the upgraded voices as AI-generated. Fixed tutorial lines do not require a realtime conversation model.


## Pacing comparison with the Number Road

**Code and curriculum review, December 1, 2026; timing estimates, not observed child data.** The first three Whisperwood lessons each have 3 riddle/practice prompts and 5–6 dialogue beats in Variant A. Fog on the Water has 4 prompts and 6 dialogue beats. Across the 16 authored Number Road lessons, most have 3 prompts (range 2–4). These are lesson stops; a full math chapter also includes walking, fights and optional activities. A math prompt can itself contain several input steps.

**Math rhythm to preserve:** short setup → try a skill → brief feedback → use it again → a visible reward or newly opened path. Brightwater’s Fogwisp also ties its visible state directly to the required skill: reveal a veil if present, round a candidate number, then strike. Reading follows the same action/feedback rhythm while retaining its own spells.

**Bookmark target: 6–9 minutes.** 188 source words in four chunks of 54, 42, 47 and 45 words, excluding the closing moral. A clean route takes 4 attacks with Thread Link, or 5 using only Spark; 3–4 parries. Counting separate evidence selections, that is 10–12 reading decisions. Then one rescue choice, one Grit roll, one short Nib reply and an optional reflection.

**Mimic target: 7–11 minutes.** 209 source words in five chunks of 35, 36, 52, 38 and 48 words, excluding the moral. A clean route takes 5 attacks with Thread Link, or 6 using only Spark; 4–5 parries, about 14 reading decisions including evidence. Then one character choice, one Grit roll, optional reflection and a short closing line.

**Estimate assumptions:** roughly 1.5–2.5 minutes for the initial source reading, several minutes for rereading and decisions, and 1–2 minutes for the ending. Audio, mistakes, Lantern use and written reflection can add time. No timers or forced reading delays are used. New encounters present passage and question together, without the tutorial’s extra “Choose a meaning” acknowledgement. Hints, narration and pause/resume remain available.

**Playtest uncertainty:** the second and third readings are about twice the length of the tutorial, and the total decision count exceeds a math lesson stop. Watch for fatigue around the third counterattack, confusion between learned-word underlines and evidence buttons, and whether the extra proof step feels rewarding. If a lesson regularly exceeds 12–15 minutes or Robin disengages, first reduce repeated counterattacks or add a clear midpoint resting place; do not shrink the text or conceal the passage to speed him up. Winning records practice, not mastery of every card in the bank.
