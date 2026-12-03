# Number Road · Combat & abilities

Read the foe’s number or defense → choose a mathematical move → solve → change its health or defense. Exact hits earn Perfect Strike rewards. Chapters change the mathematical representation while keeping a visible target and named actions.

**Design priority:** preserve the link between the skill and its physical effect. True Sight removes a disguise; Rune Combo builds the amount of damage; Chunk Cleave visibly takes a hoard apart. The cards below summarize the four playable chapters, rather than the later planned units.

## Balance & pacing review · December 3, 2026

**Implemented in v14:** Number Road shares the new partial attack scaling, paid recovery, larger food and gear-swap protection. Lesson completions and chapter trials no longer refill HP. Level-ups add only new capacity. Supply shops sell Honey Cake from level 6 and quote paid meals. Math battle menus retain Items; actual healing consumes one item and a turn, and full-health consumption is disabled. Enemy attack ranges now appear beside the target. Food-dropping enemies award a bun every third eligible win; currency and one-time chests remain.

**Preserved road identity:** math’s successful nonfinal move usually triggers an enemy attack; Story damage follows a missed parry. Adding a reading-style parry after every math question would increase the number of decisions and change this rhythm. Keep the current math loop while testing supply pressure. No enemy HP, generator tier or riddle length is scaled by hero HP. The damage range is frozen at battle entry, even if a riddle levels up the hero.

**Calculated stress check, not a timed child playtest:** at level 11 (90 natural HP), a 3–5 attack becomes 6–10, and a 5–8 boss attack becomes 10–16. Three boss responses average 39 HP before food, compared with 19.5 of a starter’s 30 HP. Greater HP still helps survival. A clean Ledger Kraken route has five commands / six riddles: three tentacles, estimate-and-judge, exact total; phase-ending and winning moves avoid counterattacks, leaving three responses. That is substantially more work than a single math lesson stop. Misses, additional partial strikes and recovery increase both time and supply cost.

**Whisperwood:** True Sight and visible fraction health are strong teaching metaphors. A successful reveal currently spends a turn without damage, so make the broken veil and newly available attack especially clear. Consider an earned first-reveal shield in a later pass. Keep Twin Strike’s related-denominator content labeled as stretch; do not use more advanced fraction arithmetic merely to challenge a high-HP hero.

**Brightwater:** retain the estimate-before-exact Ledger Kraken phase. Claw Pinch is often dominated by Shell Read, which can remove the full number in one hit. Prototype digit-specific shell locks or a reason to save the larger attack before adding more command choices. Keep the working number visible through all steps and ensure the phase goal is one concise sentence.

**Anvilridge:** partial-product plates are useful because correct components visibly matter. The Wyrm’s cross-term healing explains a real misconception, but it also lengthens the encounter. Future revision should highlight the missing cells directly and cap repeated regrowth, with a quick worked explanation after a miss. Avoid adding another long Echo speech outside the tutorial.

**Millbrook:** Chunk Cleave’s shrinking hoard and accumulating groups are strong models. Valid smaller chunks already succeed, while the largest-place route earns Perfect Cleave; preserve that distinction and make the bonus wording explicit. Watch the extra enemy turns charged to a valid slower strategy. Consider limited attacks per complete division problem rather than penalizing every legitimate chunk if playtests show attrition discourages experimentation. The Rat King’s prime weak spot is a good cumulative finish.

**Next priorities, not included as redesigns in v14:** clearer first-use highlights; a useful niche for Claw Pinch; bounded misconception penalties; math-specific pacing measurements for longer multi-step battles. The current update changes shared survival rules and their UI, without silently replacing each chapter’s learning mechanics.

## True Sight

**Playable · Whisperwood · Reveal.** Simplify a disguised health fraction. Success removes the veil and redraws the health in its true form. It does not deal damage; it makes subsequent attacks work. An attack against a veil slides off.

**Example turn:** a foe shows 6/8. Give its true name, 3/4. The disguise disappears; now choose runes to attack the remaining 3/4. Revealing is a turn, so it does not bypass the ordinary enemy response.

**Learned in:** [True names](#lesson-true-names). The battle command requires the power and an active disguise.

**To develop:** is the protected → revealed transition clear enough before the player chooses an attack? Can later enemies make deciding when to reveal interesting without making the opening tutorial harder?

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

**Example:** reveal a 3,000-HP target, then choose 2,760 when rounding to the nearest thousand. The rounded value hits for exactly 3,000.

**Lessons:** [The Harbormaster’s Ledger](#lesson-ch2-ledger) teaches Ledger Sight; [Fog on the Water](#lesson-ch2-fog) teaches rounding. Lantern Beam cannot hit through a veil.

**To develop:** retain the familiar reveal-then-attack pattern while making rounding feel different from choosing a fraction sum.

## Shell Read & Claw Pinch

**Playable · Brightwater · Exact match or partial hit.** Shell Read selects a representation of the crab’s number and writes its numeral; that value becomes damage. Claw Pinch selects one digit and strikes for its place value.

**Example:** on a shell showing 4,230, the digit 2 is worth 200. Claw Pinch can remove 200; reading the exact full number can finish the foe in one hit.

**Related lesson:** [The Harbormaster’s Ledger](#lesson-ch2-ledger). These commands are available in the crab encounter rather than separately awarded powers.

**To develop:** give the smaller hit a useful reason to exist so the exact full-number attack is not always the obvious choice.

## Pry Plates, Head Count & the Ledger Kraken

**Playable · Brightwater · Break defenses.** Pry Plates uses column addition; Head Count uses subtraction with regrouping. Correct columns remove armor plates. The Bilge Rats can regroup when the learner subtracts the smaller digit from the larger regardless of position.

**Boss sequence:** Sever Tentacle uses subtraction. In the next phase, Weigh the Claim estimates and judges a cargo claim before True Total becomes available to calculate it exactly.

**Lessons:** [The Loading Crane](#lesson-ch2-crane), [The Leaky Hold](#lesson-ch2-hold).

**To develop:** show the particular plate or tentacle affected by each mathematical step; make the estimate visibly useful before requesting an exact calculation.

## Spark Strike, Zero Strike & Break Strike

**Playable · Anvilridge · Construct a product.** Spark Strike uses “times as many”; Zero Strike uses scaling by powers of ten. Break Strike splits multiplication into partial products or a four-cell area model. Correct partial products crack an Ingot Golem’s plates.

**Enemy twist:** a Slag Mimic’s wrong grid must be corrected with Find the Flaw before strikes work. The Bellows Wyrm’s later phase can heal by the value of a skipped cross term.

**Lessons:** [Times as Tall](#lesson-ch3-times-as-tall), [Tens of Tens](#lesson-ch3-tens-of-tens), [The Ingot Grid](#lesson-ch3-ingot-grid), [The Great Anvil](#lesson-ch3-great-anvil). Break Strike is the awarded power.

**To develop:** can the battle animation teach why a missing partial product matters, instead of merely displaying an error penalty?

## Fair Share, Read the Crumbs & Chunk Cleave

**Playable · Millbrook · Divide a hoard.** Fair Share chooses a pile to divide; the quotient becomes damage. Read the Crumbs interprets what a remainder means in a story. Chunk Cleave removes groups of the divisor, then adds up the chunks to state the quotient and remainder.

**Example:** for 156 ÷ 6, the first available ten-group chunk removes 60, leaving 96. Continue removing chunks, then total 26 groups with no remainder. The current Chunk Cleave choices use hundreds, tens and ones of the divisor. Taking the largest available fitting chunk each time earns Perfect Cleave.

**Lessons:** [Fair Shares](#lesson-ch4-fair-shares), [Left Over](#lesson-ch4-left-over), [The Long Share](#lesson-ch4-long-share). The Long Share awards Chunk Cleave.

**To develop:** let the shrinking hoard and growing group count explain division. Keep efficiency bonuses distinct from whether an alternative valid method is mathematically correct.

## Line Up, Unmask & Count Strike

**Playable · Millbrook · Factor pairs.** Line Up names factor pairs. A Composite Mimic must first be unmasked with a pair that has more than one row. Count Strike counts all factor pairs for an exact hit. The Thresher Rat King’s second phase turns into swarms; a prime-sized swarm is the weak spot.

**Related lesson:** [Orchard Rows](#lesson-ch4-orchard-rows).

**To develop:** make a prime’s single factor pair visible as a battle property, and distinguish systematic pair-finding from guessing.

**Implementation references:** src/game/battle/fractions.ts; src/chapters/ch2/battle.ts; src/chapters/ch3/battle.ts; src/chapters/ch4/battle.ts. Named commands may be encounter-specific rather than permanent unlocks. Lesson links show the teaching scripts; these notes describe what the battle handlers currently do.
