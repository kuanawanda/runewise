# Number Road · Combat & abilities

Read the foe’s number or defense → choose a mathematical move → solve → change its health or defense. Exact hits earn Perfect Strike rewards. Chapters change the mathematical representation while keeping a visible target and named actions.

**Design priority:** preserve the link between the skill and its physical effect. True Sight removes a disguise; Rune Combo builds the amount of damage; Chunk Cleave visibly takes a hoard apart. The cards below summarize the four playable chapters, rather than the later planned units.

## Balance & pacing review · December 3, 2026

**Implemented in v14:** Number Road shares the new partial attack scaling, paid recovery, larger food and gear-swap protection. Lesson completions and chapter trials no longer refill HP. Level-ups add only new capacity. Supply shops sell Honey Cake from level 6 and quote paid meals. Math battle menus retain Items; actual healing consumes one item and a turn, and full-health consumption is disabled. Enemy attack ranges now appear beside the target. Food-dropping enemies award a bun every third eligible win; currency and one-time chests remain.

**Preserved road identity:** math’s successful nonfinal move usually triggers an enemy attack; Story damage follows a missed parry. Adding a reading-style parry after every math question would increase the number of decisions and change this rhythm. Keep the current math loop while testing supply pressure. No enemy HP, generator tier or riddle length is scaled by hero HP. The damage range is frozen at battle entry, even if a riddle levels up the hero.

**Calculated stress check, not a timed child playtest:** at level 11 (90 natural HP), a 3–5 attack becomes 6–10, and a 5–8 boss attack becomes 10–16. Three boss responses average 39 HP before food, compared with 19.5 of a starter’s 30 HP. Greater HP still helps survival. A clean Ledger Kraken route has five commands / six riddles: three tentacles, estimate-and-judge, exact total; phase-ending and winning moves avoid counterattacks, leaving three responses. That is substantially more work than a single math lesson stop. Misses, additional partial strikes and recovery increase both time and supply cost.

**Implemented in v15:** the following math-specific changes are playable, in addition to v14's survival balance. The existing lessons, power unlocks and curriculum order remain intact.

- **Whisperwood:** a correct True Sight earns a safe opening: the veil breaks and the player can attack immediately. A failed reveal still allows the foe to strike. Twin Strike retains related denominators and its stretch label.
- **Brightwater:** Tally Crabs begin with a clasp on one nonzero digit. Claw Pinch must strike that digit's place value to open the shell; this staggers the crab, allowing an immediate follow-up. Shell Read then targets the remaining number. Ledger Sight also earns a safe opening.
- **Anvilridge:** Find the Flaw earns a safe opening. Missing cross terms show a compact four-cell area model with the missing cells highlighted. Wyrm repairs cannot exceed starting phase HP and have a total budget of 25% of that HP, rounded up. Only actual HP restored appears in the animation.
- **Millbrook:** every correct Chunk Cleave step keeps the foe busy, including a valid smaller chunk. Mistakes and food still cost a response. Choosing the largest fitting chunk each time earns an efficiency bonus; it is not the only correct method. The final quotient and remainder still must be correct.

**Still to measure with a child:** time spent per multi-step encounter, whether the shell clasp feels like a satisfying setup, and supply use across a full chapter. Automated checks verify rules and flows; they cannot establish engagement or comfortable reading speed.

## Echo's battle tips

**Playable · all four math chapters.** Mechanical explanations now appear inside the battle, beside the visible enemy and commands. A short optional Echo panel highlights the relevant command in cyan. The player can act immediately; there is no extra Continue step. Tips change with the enemy's state or boss phase.

A tip stops appearing automatically after a successful action or explicit dismissal. Canceling an action or running away does not silently consume it. **Check** brings back the current tip without spending a turn. Corrections after a mistake remain available after the enemy's response, rather than being overwritten by the damage message. Teaching flags are separate from mastery records.

NPC lessons and brief boss dialogue remain. The removed interruptions were battle-mechanic lectures before and after encounters.

## True Sight

**Playable · Whisperwood · Reveal.** Simplify a disguised health fraction. Success removes the veil and redraws the health in its true form. It does not deal damage; it makes subsequent attacks work. An attack against a veil slides off.

**Example turn:** a foe shows 6/8. Give its true name, 3/4. The disguise disappears; now choose runes to attack the remaining 3/4. A correct reveal staggers the foe, so the next attack is available immediately without an enemy response. A wrong answer still costs a response.

**Learned in:** [True names](#lesson-true-names). The battle command requires the power and an active disguise.

**To review:** is the broken veil and safe follow-up clear enough? Keep the opening simple before introducing later enemies with more complex defenses.

## Rune Combo & Perfect Strike

**Playable · Whisperwood · Build damage.** Pick two same-denominator runes, then add them. Their sum is the damage. An exact match to remaining health is a Perfect Strike; an oversized hit still wins but misses that bonus.

**Example turn:** against 3/4 HP, choose 1/4 + 2/4 and solve 3/4. The foe falls with an exact hit. Choosing a smaller sum leaves some health for another turn.

**Learned in:** [The Gate of Sums](#lesson-rune-combo). Rune Combo is offered by the battle menu; unlike True Sight, the command itself does not check for a learned power. Perfect Strike is an outcome, not a separate attack button.

**To develop:** how often should the hand permit several useful moves? Keep exactness rewarding while allowing a safe, understandable partial hit.

## Twin Strike

**Playable · Whisperwood · Partner attack.** Choose one rune from the hero and one from Echo, rewrite them with a common denominator when needed, then add. Their sum deals damage; an exact hit earns the usual bonus.

**Example:** 1/2 + 1/4 becomes 2/4 + 1/4 = 3/4. The main-path generator uses related denominators. Echo is an NPC partner in this solo adventure.

**Learned in:** [The Shrine’s secret](#lesson-twin-strike). Requires the Twin Strike power and a compatible denominator. The lesson marks this as stretch content and leaves its main-path placement open for review.

**To develop:** should the second rune introduce a real choice about helping Echo, or mainly provide a visual model for equivalent fractions?

## Ledger Sight & Lantern Beam

**Playable · Brightwater · Reveal, then round.** Ledger Sight converts a veiled Fogwisp’s number from words to numerals. Lantern Beam picks a fog number and rounds it to the requested place; that rounded value is the damage. Match the foe’s health for a Perfect Strike.

**Example:** correctly reveal a 3,000-HP target without taking a counterattack, then choose 2,760 when rounding to the nearest thousand. The rounded value hits for exactly 3,000.

**Lessons:** [The Harbormaster’s Ledger](#lesson-ch2-ledger) teaches Ledger Sight; [Fog on the Water](#lesson-ch2-fog) teaches rounding. Lantern Beam cannot hit through a veil.

**To develop:** retain the familiar reveal-then-attack pattern while making rounding feel different from choosing a fraction sum.

## Shell Read & Claw Pinch

**Playable · Brightwater · Open, then finish.** A new Tally Crab has a clasp over a highlighted nonzero digit. Shell Read is locked. Claw Pinch asks for that digit's place value, deals exactly that damage, opens the clasp and staggers the crab. The next command is immediately available. If the pinch already removes all HP, the battle ends normally.

**Example:** a shell shows 4,230 with a clasp on the hundreds digit, 2. Answer 200 to pinch it off. The crab now has 4,030 HP and cannot counterattack that opening. Shell Read can finish the remaining 4,030 with an exact hit; Claw Pinch remains available for other digits after opening.

A wrong pinch keeps the clasp closed and the crab attacks. A short correction relates the digit, its place and its value. Canceling changes nothing. Once the shell is open, ordinary nonfinal attacks allow enemy responses.

**Related lesson:** [The Harbormaster's Ledger](#lesson-ch2-ledger). These commands are available in the crab encounter rather than separately awarded powers.

**To review:** does the highlighted clasp communicate the first target? Is the change from 4,230 to 4,030 clear enough to make the finishing choice meaningful?

## Pry Plates, Head Count & the Ledger Kraken

**Playable · Brightwater · Break defenses.** Pry Plates uses column addition; Head Count uses subtraction with regrouping. Correct columns remove armor plates. The Bilge Rats can regroup when the learner subtracts the smaller digit from the larger regardless of position.

**Boss sequence:** Sever Tentacle uses subtraction. In the next phase, Weigh the Claim estimates and judges a cargo claim before True Total becomes available to calculate it exactly.

**Lessons:** [The Loading Crane](#lesson-ch2-crane), [The Leaky Hold](#lesson-ch2-hold).

**To develop:** show the particular plate or tentacle affected by each mathematical step; make the estimate visibly useful before requesting an exact calculation.

## Spark Strike, Zero Strike & Break Strike

**Playable · Anvilridge · Construct a product.** Spark Strike uses “times as many”; Zero Strike uses scaling by powers of ten. Break Strike splits multiplication into partial products or a four-cell area model. Correct partial products crack an Ingot Golem’s plates.

**Enemy twist:** a Slag Mimic’s wrong grid must be corrected with Find the Flaw before strikes work. Correct Find the Flaw earns an immediate follow-up. The Bellows Wyrm’s later phase can repair damage after skipped cross terms, within a fixed 25% phase budget and never above its original phase HP. A small area model highlights the missing cells and shows their products; the repair notice reports the actual HP restored.

**Lessons:** [Times as Tall](#lesson-ch3-times-as-tall), [Tens of Tens](#lesson-ch3-tens-of-tens), [The Ingot Grid](#lesson-ch3-ingot-grid), [The Great Anvil](#lesson-ch3-great-anvil). Break Strike is the awarded power.

**To review:** does the highlighted area model explain why all four products are needed without turning a miss into a long interruption?

## Fair Share, Read the Crumbs & Chunk Cleave

**Playable · Millbrook · Divide a hoard.** Fair Share chooses a pile to divide; the quotient becomes damage. Read the Crumbs interprets what a remainder means in a story. Chunk Cleave removes groups of the divisor, then adds up the chunks to state the quotient and remainder.

**Example:** for 156 ÷ 6, the first available ten-group chunk removes 60, leaving 96. Continue removing chunks, then total 26 groups with no remainder. The current Chunk Cleave choices use hundreds, tens and ones of the divisor. Every correct chunk is safe from a counterattack. Taking the largest available fitting chunk each time earns Perfect Cleave; smaller valid chunks still succeed without an attrition penalty.

**Lessons:** [Fair Shares](#lesson-ch4-fair-shares), [Left Over](#lesson-ch4-left-over), [The Long Share](#lesson-ch4-long-share). The Long Share awards Chunk Cleave.

**To develop:** let the shrinking hoard and growing group count explain division. Keep efficiency bonuses distinct from whether an alternative valid method is mathematically correct.

## Line Up, Unmask & Count Strike

**Playable · Millbrook · Factor pairs.** Line Up names factor pairs. A Composite Mimic must first be unmasked with a pair that has more than one row. Count Strike counts all factor pairs for an exact hit. The Thresher Rat King’s second phase turns into swarms; a prime-sized swarm is the weak spot.

**Related lesson:** [Orchard Rows](#lesson-ch4-orchard-rows).

**To develop:** make a prime’s single factor pair visible as a battle property, and distinguish systematic pair-finding from guessing.

**Implementation references:** src/game/battle/fractions.ts; src/chapters/ch2/battle.ts; src/chapters/ch3/battle.ts; src/chapters/ch4/battle.ts. Named commands may be encounter-specific rather than permanent unlocks. Lesson links show the teaching scripts; these notes describe what the battle handlers currently do.
