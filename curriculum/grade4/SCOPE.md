# Grade 4 scope: Number, Story, Wonder and Old Roads

Researched 2026-11-28 from official curriculum documents only (section 1; access log in Appendix A). This is a draft for a teacher to review. It recommends changes; it does not change `src/content/campaign.ts`.

**How codes are written**

- **CCSS math:** the cluster-letter form printed in the official ADA-compliant PDF (for example `4.NF.B.3`). For the lettered sub-items under a standard, the letter is appended (`4.NF.B.3c`).
- **CCSS ELA:** the document's own rule, for example `RI.4.3` and `W.4.1a`.
- **England:** the statutory programme of study has no codes, so items are cited as "Eng Y4" plus the strand. Codes like `4F–3` are DfE *ready-to-progress* (RTP) criteria from the non-statutory 2020 guidance.
- **Singapore:** level, sub-strand and the syllabus's own item number, for example "SG P4 Whole Numbers 3.1".
- **California:** "CA 4.2.5" means standard 4.2, item 5, as numbered in the document.
- **Texas:** the 19 TAC form, for example §113.15(c)(3)(A).
- **IB PYP:** no codes; cited by strand and phase.
- **Misconceptions:** the misconception lists are common error patterns from teaching practice, not text from the standards (except where a document is named). A teacher should confirm them. The proposed tag names follow the camelCase style of `Mistake` in `src/learning/riddles.ts`.

---

## Key findings

1. **CCSS grade 4 adds and subtracts fractions with like denominators only.** A footnote to `4.NF.C.5` says that adding and subtracting with unlike denominators in general is not required in grade 4. Unlike denominators come in `5.NF.A.1`. Whisperwood's boss phase 1 needs Twin Strike (unlike denominators), so **the chapter 1 main quest gates on a grade-5 CCSS skill**. Other systems differ:
   - Singapore P4 includes unlike denominators up to 12.
   - England Y5, Australia Y5 and IB phase 3 use "related" denominators, where one denominator is a multiple of the other.
2. **The simplify generator goes past the CCSS fraction set.** `genSimplify` (with `MAX_VEILED_DEN = 40`) produces given fractions with denominators such as 9, 15, 16, 18, 20, 24, 25, 30 and 40. CCSS limits grade 4 fractions to denominators 2, 3, 4, 5, 6, 8, 10, 12 and 100 (4.NF footnote).
3. **The draft Brightwater Docks (multi-digit × and ÷ in 5 weeks) is really two units.** Multiplication and division together are CCSS grade 4 critical area 1. Place value, rounding and the add/subtract algorithm (`4.NBT.A.1–3`, `4.NBT.B.4`) have no home in the draft.
4. **The draft Number Road leaves out these CCSS grade 4 standards:**
   - `4.OA.A.1–2` multiplicative comparison
   - `4.OA.B.4` factors, multiples and primes
   - `4.OA.C.5` patterns
   - `4.NF.A.2` comparing fractions
   - `4.NF.B.3c` mixed numbers
   - `4.NF.B.4` fraction × whole number
   - `4.MD.A.1–3` conversions, area and perimeter
   - `4.MD.B.4` line plots
   - `4.G.A.3` symmetry
5. **Other systems cover the same big topics at about this age but disagree on number range and on fractions:**
   - Singapore P4 is ahead on fractions and decimals (unlike denominators, decimals to 3 places) but only counts to 100,000.
   - Ontario Grade 4 is behind: numbers to 10,000, decimal tenths only.
   - Australia Year 4 has no remainders in division and no area formula.
   - England spreads the CCSS grade 4 content across Y4 and Y5.
6. **Texas social studies is changing.** The newly adopted TEKS §113.5 (adopted 2026) moves grade 4 from Texas history to the Middle Ages and early modern period, from the 2030–31 school year. Build the Old Road's mechanics on state-neutral C3 skills and put state content in swappable packs.

---

## 1. Sources

### 1.1 US: Common Core State Standards for Mathematics, Grade 4

- **Name:** Common Core State Standards for Mathematics (CCSS), Grade 4.
- **URL:** https://corestandards.org/mathematics-standards/ links to the official PDFs: https://corestandards.org/wp-content/uploads/2023/09/ADA-Compliant-Math-Standards.pdf (used for codes) and https://corestandards.org/wp-content/uploads/2023/09/Math_Standards1.pdf.
- **Version:** CCSS Mathematics, 2010. The ADA-compliant PDF file is dated 2017.
- **Access:** www.thecorestandards.org returned a JavaScript bot-check page (HTTP 511), so I used the PDFs on corestandards.org.
- **Critical areas** (from the grade 4 introduction):
  1. multi-digit multiplication, and division with multi-digit dividends;
  2. fraction equivalence, adding and subtracting with like denominators, and multiplying a fraction by a whole number;
  3. classifying 2D shapes by their properties (parallel and perpendicular sides, angle measures, symmetry).
- **Limits:** whole numbers up to 1,000,000 (4.NBT footnote). Fractions with denominators 2, 3, 4, 5, 6, 8, 10, 12 and 100 only (4.NF footnote).
- **Order:** the introduction says the order of topics in the standards does not set a teaching order.

**Grade 4 topics**

- **Operations and Algebraic Thinking**
  - `4.OA.A.1`: read a multiplication equation as a comparison ("35 is 5 times as many as 7").
  - `4.OA.A.2`: solve multiplicative-comparison word problems and tell them apart from additive comparison.
  - `4.OA.A.3`: solve multistep whole-number word problems, including interpreting remainders. Use a letter for the unknown and check with estimation, including rounding.
  - `4.OA.B.4`: find all factor pairs for 1–100; multiples; prime or composite for 1–100.
  - `4.OA.C.5`: generate a number or shape pattern from a rule and spot features the rule doesn't state.
- **Number and Operations in Base Ten**
  - `4.NBT.A.1`: a digit is worth ten times what it would be worth one place to the right.
  - `4.NBT.A.2`: read and write numerals, number names and expanded form; compare with >, = and <.
  - `4.NBT.A.3`: round to any place.
  - `4.NBT.B.4`: add and subtract fluently with the standard algorithm.
  - `4.NBT.B.5`: up to 4-digit × 1-digit, and 2-digit × 2-digit, using place-value strategies, arrays and area models. Note that fluency with the *standard algorithm* for multiplication is `5.NBT.B.5`, in grade 5.
  - `4.NBT.B.6`: whole-number quotients and remainders, up to a 4-digit dividend and a 1-digit divisor.
- **Number and Operations: Fractions**
  - `4.NF.A.1`: equivalence, a/b = (n×a)/(n×b).
  - `4.NF.A.2`: compare fractions with different numerators and denominators (using common denominators or numerators, or the benchmark 1/2). Comparisons only hold when the fractions refer to the same whole.
  - `4.NF.B.3a–d`: a fraction as a sum of unit fractions; adding and subtracting as joining and separating; decomposing in more than one way; mixed numbers with like denominators; word problems.
  - `4.NF.B.4a–c`: a/b as a × (1/b); multiplying a fraction by a whole number; word problems.
  - `4.NF.C.5`: rewrite tenths as hundredths and add, for example 3/10 + 4/100.
  - `4.NF.C.6`: decimal notation for tenths and hundredths.
  - `4.NF.C.7`: compare decimals to hundredths (only valid for the same whole).
- **Measurement and Data**
  - `4.MD.A.1`: relative sizes of units (km, m, cm; kg, g; lb, oz; l, ml; hr, min, sec); express a larger unit in a smaller one; two-column conversion tables.
  - `4.MD.A.2`: word problems with distance, time, liquid volume, mass and money, including simple fractions or decimals.
  - `4.MD.A.3`: area and perimeter formulas for rectangles, including finding an unknown side.
  - `4.MD.B.4`: line plots of measurements in 1/2, 1/4 and 1/8.
  - `4.MD.C.5a–b`: angle concepts; a one-degree angle is 1/360 of a turn.
  - `4.MD.C.6`: measure and sketch angles with a protractor.
  - `4.MD.C.7`: angle measures add; find unknown angles.
- **Geometry**
  - `4.G.A.1`: points, lines, segments, rays, right, acute and obtuse angles, parallel and perpendicular lines.
  - `4.G.A.2`: classify 2D figures by parallel or perpendicular lines and by angles; right triangles.
  - `4.G.A.3`: lines of symmetry.

**Other grades cited below** (each opened in the same PDF):

- `2.MD.C.8`: money word problems.
- `3.OA.C.7`: fluent within 100; by the end of grade 3, know all one-digit products from memory.
- `3.OA.D.9`: arithmetic patterns.
- `3.NBT.A.1`: round to 10 or 100.
- `3.NBT.A.2`: add and subtract within 1000.
- `3.NF.A.3`: equivalence in special cases.
- `3.MD.B.3`: scaled bar graphs.
- `3.MD.C.7`: area.
- `3.MD.D.8`: perimeter.
- `5.OA.B.3`: two patterns from two rules.
- `5.NBT.A.3`: decimals to thousandths.
- `5.NBT.B.5`: standard multiplication algorithm.
- `5.NBT.B.6`: 2-digit divisors.
- `5.NBT.B.7`: decimal operations.
- `5.NF.A.1`: unlike denominators.
- `5.MD.A.1`: conversions among units.

### 1.2 US: CCSS English Language Arts, Grade 4

- **URL:** https://corestandards.org/english-language-arts-standards/ links to https://corestandards.org/wp-content/uploads/2023/09/ADA-Compliant-ELA-Standards.pdf
- **Version:** CCSS ELA & Literacy, 2010. The PDF file is dated 2012, modified 2017.
- **Reading: Literature**
  - `RL.4.1`: refer to details when explaining the text and drawing inferences.
  - `RL.4.2`: theme; summarize.
  - `RL.4.3`: describe a character, setting or event in depth using details.
  - `RL.4.4`: word meanings, including allusions to mythology (Herculean).
  - `RL.4.5`: differences between poems, drama and prose; verse, rhythm and meter; casts and stage directions.
  - `RL.4.6`: compare points of view, first versus third person.
  - `RL.4.7`: connect a text to a visual or oral presentation of it.
  - `RL.4.9`: compare similar themes and patterns of events (such as the quest) in stories, myths and traditional literature from different cultures.
  - `RL.4.10`: text-complexity band.
- **Reading: Informational Text**
  - `RI.4.1`: details and inferences.
  - `RI.4.2`: main idea and key details; summarize.
  - `RI.4.3`: explain events, procedures or ideas in historical, scientific or technical texts.
  - `RI.4.4`: academic and domain-specific words.
  - `RI.4.5`: text structure (chronology, comparison, cause and effect, problem and solution).
  - `RI.4.6`: firsthand versus secondhand accounts.
  - `RI.4.7`: charts, graphs, diagrams and time lines.
  - `RI.4.8`: how an author uses reasons and evidence.
  - `RI.4.9`: integrate two texts on the same topic.
  - `RI.4.10`: text-complexity band.
- **Writing**
  - `W.4.1a–d`: opinion pieces.
  - `W.4.2a–e`: informative and explanatory texts.
  - `W.4.3a–e`: narratives (dialogue, transitions, sensory detail, conclusion).
  - `W.4.4`: clear, organized writing.
  - `W.4.5`: plan, revise and edit.
  - `W.4.6`: technology; keyboard at least one page in a sitting.
  - `W.4.7`: short research projects.
  - `W.4.8`: take notes, categorize, list sources.
  - `W.4.9a–b`: draw evidence from literary and informational texts.
  - `W.4.10`: write routinely.
- **Language** (only where used below)
  - `L.4.1f`: fragments and run-ons.
  - `L.4.1g`: frequently confused words.
  - `L.4.2b`: commas and quotation marks for speech.
  - `L.4.3a`: precise words.
  - `L.4.4a`: context clues.
  - `L.4.4b`: Greek and Latin affixes and roots.
  - `L.4.5a`: similes and metaphors.
  - `L.4.5b`: idioms, adages and proverbs.
  - `L.4.5c`: antonyms and synonyms.
  - `L.4.6`: domain words.

### 1.3 US: Next Generation Science Standards, Grade 4

- **URLs:** https://www.nextgenscience.org/ and two official PDFs from the same site:
  - Disciplinary Core Idea (DCI) arrangement: https://www.nextgenscience.org/sites/default/files/NGSS%20DCI%20Combined%2011.6.13.pdf (November 2013)
  - Topic arrangement: https://www.nextgenscience.org/sites/default/files/AllTopic.pdf (September 2017, ©2013 Achieve)
- **Version:** NGSS, 2013.
- **4.Energy**
  - `4-PS3-1`: an object's speed relates to its energy.
  - `4-PS3-2`: energy moves from place to place by sound, light, heat and electric currents.
  - `4-PS3-3`: energy changes when objects collide.
  - `4-PS3-4`: design, test and refine a device that converts energy from one form to another.
  - `4-ESS3-1`: energy and fuels come from natural resources, and using them affects the environment.
- **4.Waves: Waves and Information**
  - `4-PS4-1`: model waves (amplitude, wavelength); waves can make objects move.
  - `4-PS4-3`: compare solutions that use patterns to transfer information. The examples include drums, a grid of 1s and 0s, and Morse code.
- **4.Structure, Function, and Information Processing**
  - `4-LS1-1`: plants' and animals' internal and external structures support survival, growth, behavior and reproduction.
  - `4-LS1-2`: senses, then brain, then response.
  - `4-PS4-2`: we see objects because light reflects from them into the eye.
- **4.Earth's Systems: Processes that Shape the Earth**
  - `4-ESS1-1`: rock layers and fossils as evidence that a landscape changed.
  - `4-ESS2-1`: weathering and erosion by water, ice, wind and vegetation.
  - `4-ESS2-2`: patterns of Earth's features on maps.
  - `4-ESS3-2`: solutions that reduce the effects of earthquakes, floods, tsunamis and volcanoes on people.
- **Engineering, grades 3–5:** `3-5-ETS1-1` define a problem; `3-5-ETS1-2` compare solutions; `3-5-ETS1-3` fair tests.

### 1.4 US social studies (set by each state)

**C3 Framework**

- **URL:** https://www.socialstudies.org/standards/c3 returned HTTP 403. I used the official PDF from the same site: https://www.socialstudies.org/sites/default/files/c3/c3-framework-for-social-studies-rev0617.pdf
- **Version:** College, Career, and Civic Life (C3) Framework, 2013; file revised June 2017. It uses grade bands; these are the grade 3–5 indicators.
- **Inquiry**
  - `D1.1.3-5`–`D1.5.3-5`: compelling and supporting questions; which sources will help.
- **Civics**
  - `D2.Civ.1.3-5`: powers of officials at different levels and branches.
  - `D2.Civ.2.3-5`: democracy needs responsible participation.
  - `D2.Civ.3.3-5`: origins and purposes of rules, laws and key constitutional provisions.
  - `D2.Civ.5.3-5`: systems of government, including state constitutions.
  - `D2.Civ.12.3-5`: how rules change society, and how people change rules.
- **Economics**
  - `D2.Eco.1.3-5`: benefits and costs of choices.
  - `D2.Eco.3.3-5`: kinds of resources.
  - `D2.Eco.4.3-5`: specialization and trade.
  - `D2.Eco.5.3-5`: money makes exchange easier.
- **Geography**
  - `D2.Geo.1.3-5`: construct maps.
  - `D2.Geo.2.3-5`: use maps and images to relate places to their environments.
  - `D2.Geo.3.3-5`: maps at different scales.
  - `D2.Geo.4.3-5`: how culture shapes the way people adapt to and modify their environments.
  - `D2.Geo.7.3-5`: movement of people, goods and ideas.
  - `D2.Geo.8.3-5`: settlement and natural resources.
- **History**
  - `D2.His.1.3-5`: chronological sequence.
  - `D2.His.2.3-5`: life then versus now.
  - `D2.His.3.3-5`: questions about people who shaped change.
  - `D2.His.4.3-5`: why perspectives differed.
  - `D2.His.9.3-5`: kinds of historical sources.
  - `D2.His.10.3-5`: compare sources.
  - `D2.His.11.3-5`: infer a source's audience and purpose.
  - `D2.His.13.3-5`: judge a source's usefulness from its maker, date and purpose.
  - `D2.His.14.3-5`: causes and effects.
  - `D2.His.16.3-5`: a claim backed by evidence.
- **Evidence**
  - `D3.1.3-5`: gather from multiple sources.
  - `D3.2.3-5`: fact versus opinion to judge credibility.
  - `D3.3.3-5`–`D3.4.3-5`: evidence for claims.
- **Communicating**
  - `D4.1.3-5`: arguments.
  - `D4.2.3-5`: explanations.
  - `D4.6.3-5`–`D4.8.3-5`: problems, and deciding as a group.

**California History–Social Science Content Standards, Grade 4: "California: A Changing State"**

- **URL:** https://www.cde.ca.gov/be/st/ss/documents/histsocscistnd.pdf. The HTML page `hstgrade4.asp` returned 404.
- **Version:** adopted by the State Board of Education on 9 October 1998; the PDF is marked "Created May 18, 2000".
- **Content standards**
  - `4.1`: physical and human geography. Latitude and longitude; poles, equator, prime meridian, tropics and hemispheres; regions; the Pacific, rivers, valleys and passes; maps of how communities vary (4.1.1–4.1.5).
  - `4.2`: pre-Columbian societies through the Spanish mission and Mexican rancho periods (4.2.1–4.2.8).
  - `4.3`: the Bear Flag Republic, the Mexican-American War, the Gold Rush and statehood (4.3.1–4.3.5).
  - `4.4`: becoming an agricultural and industrial power. The Pony Express and transcontinental railroad (including Chinese workers), immigration, the Great Depression, Dust Bowl and WWII, industries, the water system, education, and the arts (4.4.1–4.4.9).
  - `4.5`: local, state and federal government; the U.S. and California constitutions (4.5.1–4.5.5).
- **K–5 analysis skills**
  - Chronological and Spatial Thinking 1–5
  - Research, Evidence, and Point of View 1–3
  - Historical Interpretation 1–4

**Texas Essential Knowledge and Skills (TEKS), Social Studies, Grade 4**

- **Currently in effect:** 19 TAC §113.15 "Social Studies, Grade 4, Adopted 2022", in classrooms from 2024–25. URL: https://tea.texas.gov/laws-and-rules/sboe-rules-tac/sboe-tac-currently-effect/ch113a.pdf (the "August 2024 Update" PDF). The subject is Texas history in a North American context.
  - **History**
    - (c)(1): American Indian groups.
    - (c)(2): exploration, missions and empresarios.
    - (c)(3): the Texas Revolution, the Republic of Texas and annexation.
    - (c)(4): the late 19th century (Civil War and Reconstruction, cattle, railroads, Red River War).
    - (c)(5): the 20th century (Depression, Dust Bowl, WWII, oil and gas, Spindletop).
  - **Geography**
    - (c)(6): regions of Texas.
    - (c)(7): settlement.
    - (c)(8): adapting to and modifying the environment.
  - **Economics**
    - (c)(9): early economies.
    - (c)(10): free enterprise.
    - (c)(11): work and economic activity.
  - **Government**
    - (c)(12): American Indian, Spanish colonial and Mexican governments.
    - (c)(13): the Texas Declaration of Independence, the Texas Constitution and three branches; the U.S. founding documents.
  - **Citizenship:** (c)(14)–(16).
  - **Culture:** (c)(17).
  - **Science, technology and society:** (c)(18).
  - **Skills**
    - (c)(19): primary and secondary sources, central claim.
    - (c)(20): maps.
    - (c)(21): communication.
    - (c)(22): decision-making.
- **Adopted, not yet in effect:** "Text of Adopted New 19 TAC Chapter 113", https://tea.texas.gov/laws-and-rules/sboe-rules-tac/sboe-adopted/26-10-113-changes.pdf. Its §113.5 "Social Studies, Grade 4, Adopted 2026" starts in 2030–31. It covers the Middle Ages and early modern period in Africa, Asia, Europe and the Americas; people of the Americas and Texas; the Renaissance; and Columbus and the start of exploration.

### 1.5 England: National Curriculum, mathematics, Year 4 (age 8–9) and Year 5

- **URL:** https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study
- **Version:** statutory guidance, page updated 28 September 2021. The statutory content has no codes.
- **RTP codes** come from the DfE's non-statutory *Mathematics guidance: key stages 1 and 2* (June 2020). Page: https://www.gov.uk/government/publications/teaching-mathematics-in-primary-schools. PDF: https://assets.publishing.service.gov.uk/media/6140b7008fa8f503ba3dc8d1/Maths_guidance_KS_1_and_2.pdf. The page's separate Year 4 PDF link returned 404; the combined PDF loaded.

**Year 4 (statutory)**

- **Place value**
  - Count in multiples of 6, 7, 9, 25 and 1,000; count backwards through 0 into negative numbers.
  - Place value of 4-digit numbers; order beyond 1,000; round to the nearest 10, 100 or 1,000.
  - Roman numerals to 100.
- **Addition and subtraction:** columnar methods up to 4 digits; estimate and check with inverse operations.
- **Multiplication and division**
  - Tables to 12 × 12; mental methods (×0, ×1, three factors).
  - Factor pairs and commutativity.
  - 2- and 3-digit × 1-digit in a formal written layout; distributive law; scaling.
- **Fractions and decimals**
  - Families of equivalent fractions.
  - Count in hundredths.
  - Fractions of quantities.
  - Add and subtract with the same denominator. The non-statutory notes go beyond one whole and include simplifying via factors.
  - Decimal equivalents of tenths, hundredths, 1/4, 1/2 and 3/4; ÷10 and ÷100.
  - Round 1 decimal place to the whole; compare to 2 decimal places; money and measure problems.
- **Measurement**
  - Convert units (km to m, hours to minutes).
  - Perimeter of rectilinear figures; area by counting squares.
  - Money in £ and p; analogue and digital, 12- and 24-hour clocks.
- **Geometry**
  - Classify triangles and quadrilaterals.
  - Acute and obtuse angles; compare angles up to two right angles.
  - Lines of symmetry; first-quadrant coordinates; translations.
- **Statistics:** bar charts and time graphs; sum and difference problems.

**Year 5 (statutory; items where CCSS grade 4 overlaps)**

- **Whole numbers:** read, write, order and compare to at least 1,000,000; round to 10, 100, 1,000, 10,000 and 100,000; columnar add and subtract beyond 4 digits.
- **Multiplication and division**
  - Factors, multiples, common factors; prime numbers, prime factors and composite numbers; primes to 100; recall primes to 19.
  - Up to 4-digit × 1- or 2-digit, including long multiplication.
  - Up to 4-digit ÷ 1-digit by short division, interpreting remainders.
- **Fractions and decimals**
  - Compare fractions whose denominators are all multiples of the same number.
  - Mixed and improper fractions.
  - Add and subtract with the same denominator and with denominators that are multiples of the same number.
  - Multiply proper fractions and mixed numbers by whole numbers.
  - Thousandths and percent.
- **Measurement:** metric conversions; area of rectangles in cm² and m².
- **Geometry:** angles in degrees, measured and drawn; 360° at a point and 180° on a line.
- **Statistics:** line graphs and timetables.

**RTP criteria (non-statutory)**

- **Year 4**
  - `4NPV–1`: 10 hundreds make 1 thousand.
  - `4NPV–2`: place value in 4-digit numbers.
  - `4NPV–3`: 4-digit numbers on the number line, rounding to the nearest 1,000 or 100.
  - `4NPV–4`: scales split 1,000 into 2, 4, 5 or 10 parts.
  - `4NF–1`: facts to 12 × 12.
  - `4NF–2`: 2-digit ÷ 1-digit with remainders, interpreted in context.
  - `4NF–3`: scale known facts by 100.
  - `4MD–1`: ×10, ×100, ÷10, ÷100.
  - `4MD–2`: manipulate multiplication and division equations; commutativity.
  - `4MD–3`: the distributive property.
  - `4F–1`: mixed numbers on the number line.
  - `4F–2`: mixed numbers ↔ improper fractions.
  - `4F–3`: add and subtract improper and mixed fractions with the same denominator.
  - `4G–1`: polygons from coordinates; translation.
  - `4G–2`: regular polygons.
  - `4G–3`: line symmetry.
- **Year 3 and Year 5 criteria cited below**
  - `3F–4`: add and subtract with the same denominator, within 1.
  - `5MD–2`: factors and multiples.
  - `5MD–3`: written multiplication, up to 4-digit × 1-digit.
  - `5MD–4`: written division, up to 4-digit ÷ 1-digit, with remainders.
  - `5F–2`: equivalent fractions.
  - `5NPV–1` to `5NPV–3`: tenths and hundredths; place value to 2 decimal places; rounding.
  - `5G–1`: measure angles in degrees.

### 1.6 Singapore: MOE Primary Mathematics Syllabus, Primary 4

- **URL:** https://www.moe.gov.sg/api/media/92bff26d-b2b4-4535-b868-b8415c744b91/2021-Primary-Mathematics-Syllabus-P1-to-P6-Updated-October-2025.pdf
- **Version:** 2021 syllabus, starting with the 2021 Primary One cohort; updated October 2025. The P4 content is on pages 37–40.
- **Whole Numbers**
  - 1.1–1.6: numbers to 100,000; place value; reading and writing; compare and order; patterns in sequences; round to the nearest 10, 100 or 1000; the ≈ sign.
  - 2.1–2.5: factors and multiples; is a 1-digit number a factor of a number within 100; common factors; multiples of a 1-digit number; common multiples.
  - 3.1: multiplication algorithm, up to 4 digits × 1 digit and up to 3 digits × 2 digits.
  - 3.2: division algorithm, up to 4 digits ÷ 1 digit.
- **Fractions**
  - 1.1: mixed numbers and improper fractions.
  - 2.1: fraction of a set.
  - 3.1: add and subtract fractions with denominators up to 12 and no more than two different denominators.
- **Decimals**
  - 1.1–1.5: up to 3 decimal places; compare and order; decimals ↔ fractions; round to the whole number or to 1 or 2 places.
  - 2.1: add and subtract up to 2 places.
  - 3.1–3.3: multiply and divide by a 1-digit whole number; whole ÷ whole with a decimal quotient; round answers.
- **Area and Volume**
  - 1.1–1.3: find one side of a rectangle or square from its area or perimeter; composite figures made of rectangles.
- **Geometry**
  - 1.1–1.3: name angles (∠ABC), measure and draw angles in degrees.
  - 2.1–2.2: properties of rectangles and squares.
  - 3.1–3.3: line symmetry.
  - 4.1–4.4: nets.
- **Statistics**
  - 1.1–1.2: tables, line graphs, pie charts.
- **P3 items cited below**
  - Whole Numbers 2.1: algorithms up to 4 digits.
  - Whole Numbers 3.3: division with remainder.
  - Fractions 1.1–1.4: equivalent fractions, simplest form, comparing unlike fractions.
  - Fractions 2.1: add related fractions within one whole.
  - Money 1.1: money in decimal notation.
  - Measurement 1.3: converting compound units.
  - Area and Volume 1.3–1.4: perimeter and area of rectangles and squares.
  - Geometry 2: perpendicular and parallel lines.
- **P5 items cited below**
  - Whole Numbers 1.1: numbers to 10 million.
  - Fractions, Four Operations 2.2: fraction × whole number.
- I found no prime-number item in the P3–P5 pages.

### 1.7 Australia: Australian Curriculum v9.0 Mathematics, Year 4

- **URL:** v9.australiancurriculum.edu.au redirects to https://www.australiancurriculum.edu.au/f-10-curriculum/learning-areas/mathematics/year-4. That page loads its content with JavaScript, and my fetcher couldn't read it. I used the official download https://www.australiancurriculum.edu.au/content/dam/en/curriculum/ac-version-9/downloads/mathematics/mathematics-curriculum-content-f-6-v9.docx
- **Version:** v9.0, © ACARA 2022; file modified July 2023.
- **Number**
  - `AC9M4N01`: place value extends to tenths and hundredths.
  - `AC9M4N02`: odd and even numbers.
  - `AC9M4N03`: equivalent fractions with related denominators; fractions ↔ decimal notation.
  - `AC9M4N04`: count by fractions, including mixed numerals, on number lines.
  - `AC9M4N05`: multiply and divide by multiples and powers of 10.
  - `AC9M4N06`: strategies for adding, subtracting, multiplying, and dividing *where there is no remainder*.
  - `AC9M4N07`: estimation and rounding, including financial transactions.
  - `AC9M4N08`: modelling, including financial contexts.
  - `AC9M4N09`: algorithms that generate sets of numbers; patterns.
- **Algebra**
  - `AC9M4A01`: unknowns in addition and subtraction equations.
  - `AC9M4A02`: facts to 10 × 10.
- **Measurement**
  - `AC9M4M01`: scaled instruments.
  - `AC9M4M02`: ways of measuring and approximating perimeter and area.
  - `AC9M4M03`: duration and time conversions.
  - `AC9M4M04`: estimate and compare angles (acute, obtuse, straight, reflex, revolution).
- **Space**
  - `AC9M4SP01`–`AC9M4SP03`: composite shapes, grid references, line and rotational symmetry.
- **Statistics:** `AC9M4ST01`–`AC9M4ST03`.
- **Probability:** `AC9M4P01`–`AC9M4P02`.
- **Other years cited below**
  - `AC9M3N01`: numbers beyond 10,000.
  - `AC9M3N02`: combine fractions with the same denominator to make a whole.
  - `AC9M3N03`: 2- and 3-digit addition and subtraction.
  - `AC9M5N02`: factors, multiples, divisibility.
  - `AC9M5N03`: compare fractions with related denominators.
  - `AC9M5N05`: add and subtract with the same or related denominators.
  - `AC9M5N06`: multiply by 1- or 2-digit numbers.
  - `AC9M5N07`: division with remainders.
  - `AC9M5M04`: measure angles with a protractor.
  - `AC9M6N02`: prime and composite numbers.
  - `AC9M6N05`: add and subtract fractions using equivalence.
  - `AC9M6N07`: fraction of a quantity.
  - `AC9M6M01`: metric conversions.
  - `AC9M6M02`: area formula for a rectangle.

### 1.8 IB Primary Years Programme: Mathematics scope and sequence

- **Access:** I could not find a copy on ibo.org; a domain-restricted search returned only brochures and research reports. The copy I read is the IB's own PDF ("Primary Years Programme Mathematics scope and sequence", Published February 2009, © International Baccalaureate Organization 2009), hosted by a school: https://www.aischool.net/wp-content/uploads/2022/08/PYP_math_scope_and_sequence.pdf. **Treat it as an unverified copy.** A search snippet mentioned a December 2018 update, which I could not open. An IB school can check the current version.
- **Structure:** five strands (data handling, measurement, shape and space, pattern and function, number), each in four developmental phases. The document says the phases are not always linear or tied to age. It has no grade mapping and no codes.
- **Phase 3** (the closest content match, my judgement):
  - **Number:** model numbers to thousands or beyond; equivalent fractions; decimal fractions to hundredths or beyond; multiplication and division, with the words factor, multiple, product, quotient, prime and composite; automatic recall of facts; add and subtract fractions with *related* denominators (halves, quarters, eighths); add and subtract decimals. A note says remainders can cause difficulty.
  - **Pattern and function:** find rules for patterns, using words, symbols and tables; inverse operations.
  - **Measurement:** perimeter, area, volume; angle as a measure of rotation.
  - **Shape and space:** polygons; reflective and rotational symmetry.
  - **Data handling:** graphs and scales; mode; probability.
- **Other phases:** like denominators are phase 2; multiplying and dividing fractions is phase 4.

### 1.9 Ontario: Grade 4 Mathematics

- **URL:** https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics/grades/g4-math/strands and the strand pages (`.../strand-b/b1` through `.../strand-f/f1`). The site is a JavaScript app: a plain fetch returned only an empty page frame, so I read it by rendering it in a browser.
- **Version:** "Mathematics (2020)".
- **B. Number**
  - `B1.1`–`B1.3`: whole numbers to 10,000; compare; round to the nearest 10, 100 or 1,000.
  - `B1.4`–`B1.6`: fractions from halves to tenths; fair-share comparisons; count by fractions.
  - `B1.7`–`B1.9`: decimal tenths; round decimals; fractions ↔ tenths.
  - `B2.1`: properties of operations.
  - `B2.2`: facts to 10 × 10.
  - `B2.3`: mental ×10, ×100, ×1000; ÷10; add and subtract tenths.
  - `B2.4`: add and subtract to 10,000 and with tenths, including algorithms.
  - `B2.5`: 2- or 3-digit × 1-digit, and ×10, ×100, ×1000.
  - `B2.6`: 2- or 3-digit ÷ 1-digit, with the remainder as a fraction when appropriate.
  - `B2.7`: repeated addition of a unit fraction as unit fraction × whole number.
  - `B2.8`: whole-number rates.
- **C. Algebra**
  - `C1.1`–`C1.4`: repeating and growing patterns, rules, tables of values.
  - `C2.1`–`C2.3`: variables; equations to 50; inequalities to 20.
  - `C3.1`–`C3.2`: coding (sequential, concurrent, repeating, nested events).
  - C4: mathematical modelling, an overall expectation with no specific expectations.
- **D. Data**
  - `D1.1`–`D1.5`: qualitative and quantitative data; frequency tables; stem-and-leaf plots; multiple-bar graphs; infographics; mean, median and mode. My extraction cut off after D1.5, so D1 may have more items.
  - `D2.1`–`D2.2`: probability language; predictions.
- **E. Spatial Sense**
  - `E1.1`: properties of rectangles, including parallel and perpendicular sides and lines of symmetry.
  - `E1.2`: first-quadrant coordinates.
  - `E1.3`: translations and reflections.
  - `E2.1`–`E2.2`: g and kg; L and mL; metric prefixes.
  - `E2.3`: elapsed time.
  - `E2.4`: classify angles as right, straight, acute or obtuse.
  - `E2.5`–`E2.6`: area of a rectangle by arrays and by formula.
- **F. Financial Literacy**
  - `F1.1`–`F1.5`: payment methods; whole-dollar transactions and change; spending and saving.

---

## 2. Math topics compared across sources

How to read it:

- "**Later**", "**Earlier**", "**Beyond**" and "**Less**" mark where a source disagrees with CCSS grade 4.
- US grade 4 is about age 9–10. England Y4 is age 8–9, so England Y5 is the closest age match.
- IB phases are not tied to age.

| Topic | CCSS Grade 4 | England Y4 | England Y5 | Singapore P4 | Australia v9 Y4 | Ontario G4 (2020) | IB PYP phase 3 |
|---|---|---|---|---|---|---|---|
| **Place value and rounding to 1,000,000** | Yes: to 1,000,000, round to any place (`4.NBT.A.1–3`) | **Less**: 4-digit numbers; round to 10/100/1,000 (`4NPV–2`, `4NPV–3`) | To 1,000,000; round to 100,000 | **Less**: to 100,000; round to 10/100/1000 (Whole Numbers 1.1–1.6). 10 million in P5 | No range stated for Y4 (Y3 `AC9M3N01`: beyond 10,000); rounding for estimates (`AC9M4N07`) | **Less**: to 10,000; round to 10/100/1,000 (`B1.1–B1.3`) | Thousands or beyond |
| **Multi-digit add and subtract** | Fluent with the standard algorithm (`4.NBT.B.4`) | Columnar, up to 4 digits | Columnar, beyond 4 digits | **Earlier**: algorithms up to 4 digits in P3 (Whole Numbers 2.1) | Efficient strategies, no algorithm required (`AC9M4N06`) | To 10,000, including algorithms (`B2.4`) | Strategies |
| **Multiplication: 4-digit × 1-digit, 2-digit × 2-digit** | Both, with place-value strategies and area models (`4.NBT.B.5`). Standard algorithm is `5.NBT.B.5` | **Less**: 2- and 3-digit × 1-digit; distributive law (`4MD–3`) | Up to 4-digit × 1- or 2-digit, long multiplication (`5MD–3`) | **Beyond**: up to 4×1 and 3×2 digits (Whole Numbers 3.1) | Facts to 10×10 (`AC9M4A02`), × powers of 10 (`AC9M4N05`). 2-digit multipliers **Later** (`AC9M5N06`) | **Less**: 2- and 3-digit × 1-digit; ×10/100/1000 (`B2.5`) | Model; mental and written strategies |
| **Division with remainders** | Up to 4-digit ÷ 1-digit (`4.NBT.B.6`); interpret remainders (`4.OA.A.3`) | **Less**: 2-digit ÷ 1-digit with remainders (`4NF–2`) | 4-digit ÷ 1-digit, interpret remainders (`5MD–4`) | 4÷1-digit algorithm (Whole Numbers 3.2); remainders **Earlier**, P3 (Whole Numbers 3.3) | **Later**: Y4 division is "no remainder" (`AC9M4N06`); remainders in Y5 (`AC9M5N07`) | 2- and 3-digit ÷ 1-digit, remainder as a fraction (`B2.6`) | Model division; a note on remainder difficulty |
| **Factors, multiples, primes** | Factor pairs to 100, prime/composite (`4.OA.B.4`) | Factor pairs in mental calculation | Primes to 100 (`5MD–2`) | Factors, multiples, common factors and multiples (Whole Numbers 2.1–2.5); no primes found in P3–P5 | **Later**: odd/even only (`AC9M4N02`); factors Y5 (`AC9M5N02`); primes Y6 (`AC9M6N02`) | Not in G4 expectations | Vocabulary: factor, multiple, prime, composite |
| **Patterns** | Rule-based number and shape patterns (`4.OA.C.5`) | Count in multiples of 6, 7, 9, 25, 1,000 | Sequences (non-statutory notes only) | Patterns in number sequences (Whole Numbers 1.4) | Algorithms and patterns (`AC9M4N09`) | Repeating and growing patterns, tables (`C1.1–C1.4`) | Rules in words, symbols, tables |
| **Equivalent fractions** | `4.NF.A.1` (compare: `4.NF.A.2`) | Families of equivalent fractions; simplifying (notes) | Including tenths and hundredths (`5F–2`) | **Earlier**: P3, including simplest form (Fractions 1.1–1.4) | Related denominators (`AC9M4N03`) | Partial: fractions ↔ tenths (`B1.9`); fair-share comparisons (`B1.5`) | Model, read and write equivalents |
| **Add/subtract fractions, like denominators** | `4.NF.B.3a–d`, including mixed numbers. Unlike is `5.NF.A.1` | Same denominator, beyond one whole (`4F–3`) | Plus "multiples of the same number" denominators | **Beyond**: unlike denominators ≤12, two at most (Fractions 3.1) | **Later**: not explicit (Y3 `AC9M3N02` makes a whole); Y5 related (`AC9M5N05`) | Only as repeated addition of a unit fraction (`B2.7`) | Related denominators (like denominators are phase 2) |
| **Fraction × whole number** | `4.NF.B.4a–c` | Fractions of quantities only | Proper fractions and mixed numbers × whole numbers | **Later**: P5 (Fractions, Four Operations 2.2); P4 has fraction of a set | **Later**: fraction of a quantity, Y6 (`AC9M6N07`) | Unit fraction × whole number (`B2.7`) | **Later**: phase 4 |
| **Decimals (tenths, hundredths) and money** | `4.NF.C.5–7`; money problems (`4.MD.A.2`) | Tenths and hundredths; compare to 2 places; £ and p | To 3 places; percent (`5NPV–1` to `5NPV–3`) | **Beyond**: to 3 places; add, subtract, × and ÷ by 1 digit (Decimals 1–3); money in P3 | Tenths and hundredths (`AC9M4N01`, `AC9M4N03`); financial contexts | **Less**: tenths only (`B1.7–B1.9`); whole-dollar money (`F1.2`) | To hundredths or beyond; add and subtract |
| **Conversions, area, perimeter** | Larger → smaller units, metric and customary (`4.MD.A.1–2`); formulas for rectangles (`4.MD.A.3`) | Convert units; perimeter; area **by counting squares** | Area of rectangles in cm² and m² | Conversions **Earlier**, P3; P4 finds a missing side and composite figures (Area and Perimeter 1.1–1.3) | **Later**: area and perimeter informally (`AC9M4M02`); formula Y6 (`AC9M6M02`) | g/kg, L/mL (`E2.1–E2.2`); area formula (`E2.5–E2.6`) | Perimeter, area, volume |
| **Angles and lines** | Degrees and protractor (`4.MD.C.5–7`); lines, classify, symmetry (`4.G.A.1–3`) | Acute and obtuse, compare; symmetry (`4G–3`); degrees **Later** | Degrees, protractor, 360° and 180° (`5G–1`) | Measure and draw in degrees; line symmetry (Geometry 1–3) | Angle names (`AC9M4M04`); protractor **Later** (`AC9M5M04`) | Classify angles (`E2.4`); rectangle properties and symmetry (`E1.1`); no degrees | Angle as rotation; symmetry |
| **Data** | Line plots in 1/2, 1/4, 1/8 (`4.MD.B.4`) | Bar charts, time graphs | Line graphs, timetables | Tables, line graphs, pie charts | Graphs (`AC9M4ST01–03`); chance (`AC9M4P01–02`) | Stem-and-leaf, multiple-bar graphs, mean/median/mode, probability (`D1`, `D2`) | Graphs, mode, probability |
| *Topics others teach at this age that CCSS G4 doesn't* | | Negative numbers, Roman numerals, coordinates, 24-hour time | | Nets | Probability, grid references, algorithms | Coding (`C3.1–C3.2`), equations (`C2`), financial literacy (`F1`), probability | Probability |

**What this means for the game:** the CCSS limits (whole numbers ≤ 1,000,000; denominators 2–12 and 100) work as default generator caps. A per-curriculum setting could narrow them (Ontario: 10,000 and tenths) or widen them (Singapore P4: unlike denominators, 3 decimal places).

---

## 3. Recommended Number Road for grade 4

### 3.1 The road at a glance (36 weeks)

| # | Region | Chapter title | Topics | CCSS | Weeks | Status |
|---|---|---|---|---|---|---|
| 1 | **Whisperwood** | The First Shard | Equivalent fractions, simplest form, adding like fractions, one whole | `4.NF.A.1`, `4.NF.B.3a`, `4.NF.B.3b`, `4.NF.B.3d` | 4 | Built (changes recommended) |
| 2 | **Brightwater Docks** | The Counting House | Place value to 1,000,000; compare; round; add and subtract; estimate to check | `4.NBT.A.1–3`, `4.NBT.B.4`, `4.OA.A.3` | 4 | Next |
| 3 | **Anvilridge Forge** | The Smith's Arrays | "Times as many"; ×10, ×100, ×1000; 4-digit × 1-digit; 2-digit × 2-digit | `4.OA.A.1`, `4.OA.A.2`, `4.NBT.B.5` (+ `4.NBT.A.1`, `4.OA.A.3`) | 5 | Next |
| 4 | **Millbrook Granary** | The Fair Share | Division with remainders, interpreting remainders, factors, multiples, primes | `4.NBT.B.6`, `4.OA.A.3`, `4.OA.B.4` | 5 | Next |
| 5 | **Honeyfen Meadows** | The Beekeeper's Ledger | Comparing fractions, subtracting, mixed numbers, fraction × whole number, line plots | `4.NF.A.2`, `4.NF.B.3a`, `4.NF.B.3c`, `4.NF.B.3d`, `4.NF.B.4a–c`, `4.MD.B.4` | 5 | Planned |
| 6 | **Lantern Festival** | A Fair Trade | Tenths and hundredths, decimal notation, comparing decimals, money | `4.NF.C.5–7`, `4.MD.A.2` | 4 | Planned (exists in draft) |
| 7 | **Waystone Crossing** | The Surveyor's Chain | Unit conversions, area and perimeter, rule patterns and tables | `4.MD.A.1–3`, `4.OA.C.5` | 4 | Planned |
| 8 | **Clockwork Workshop** | The Gearwright's Puzzle | Angles and degrees, lines, classifying shapes, symmetry | `4.MD.C.5–7`, `4.G.A.1–3` | 5 | Planned (exists in draft) |

**Coverage:** every CCSS grade 4 math standard lands in at least one chapter. The draft `campaign.ts` links Lantern Festival to opinion writing (`W.4.1`). I recommend moving that to the Story Road (section 4.1) and keeping cross-road links as side quests (game-design §8: "mixing happens in the world, not in the order").

### 3.2 Where Whisperwood fits, and whether to reorder

**Recommendation: keep Whisperwood first. Don't swap it with Brightwater Docks. Change what follows it.**

**Why it can stay first**

- Its prerequisites are all grade 3. `3.NF.A.3` covers equivalence in special cases. `3.OA.C.7` says students know all one-digit products from memory by the end of grade 3.
- So Whisperwood depends on no other grade 4 chapter, as long as the simplify riddles stay inside multiplication facts. The generator already divides only by 2–5.
- CCSS says its listing order does not set a teaching order.
- Whisperwood is built, and it is the game's tutorial.
- Fractions are CCSS critical area 2 and come back in chapter 5. That gives fractions a natural spaced return, which fits the planned "Fading" review (§9).

**The case for moving it to 3rd or 4th** (what a textbook might do)

- Simplest form ("true names") is a common-factor skill, and factors (`4.OA.B.4`) arrive in chapter 4.
- England's Y4 non-statutory notes link simplifying to factors and multiples.
- The DfE lists "simplify fractions" as a later use of `5MD–2` (factors and multiples).
- Keeping the simplify riddles within known facts covers most of this.
- If a pilot class starts the year with place value, offering chapter 2 in parallel with chapter 1 would need a code change. This is listed as an open question.

**Reorder chapters 2–4.** The draft is Whisperwood, then Brightwater Docks (multiplication and division), then Clockwork Workshop, then Lantern Festival. I recommend Whisperwood → **Brightwater Docks as place value and add/subtract** → **Anvilridge Forge (multiplication)** → **Millbrook Granary (division and factors)**. Reasons:

- Multi-digit multiplication rests on ×10 and ×100: `4.NBT.A.1`; Ontario `B2.3`; England RTP `4MD–1` and `4NF–3`. Those belong right after place value.
- `4.NBT.B.5` and `4.NBT.B.6` are each a large standard. Together they are CCSS critical area 1, too much for one 5-week region.
- Division by partial quotients reuses multiplication by tens and hundreds, so it goes after multiplication.
- Factors and multiples (`4.OA.B.4`) set up common denominators for comparing fractions in chapter 5. They also explain chapter 1's "true names" after the fact.
- Clockwork Workshop (angles) moves to the end. `4.MD.C.5a` defines a degree as 1/360 of a turn, so it builds on fractions. Lantern Festival (decimals) follows the second fractions chapter directly, because `4.NF.C.5–7` are fraction standards.

**Changes to Whisperwood itself** (for alignment; the story can stay)

1. **Don't gate the main quest on Twin Strike.** Boss phase 1 currently needs unlike denominators, which CCSS puts in grade 5 (`5.NF.A.1`). Two options:
   - (a) Make phase 1 like denominators (for example, "split the strike" with decomposition, `4.NF.B.3b`).
   - (b) Allow only *related* denominators, where one divides the other. That is generator tier 1 ("nested" pairs). It matches England Y5, Australia Y5 (`AC9M5N05`) and IB phase 3. Singapore P4 (Fractions 3.1) goes further.
2. **Keep Twin Strike as an optional secret lesson**, labelled "stretch: `5.NF.A.1`", with its non-nested tiers (such as 1/4 + 1/6) only there.
3. **Fix the Gate of Wholes mismatch.** It is tagged `4.NF.B.3a`, `4.NF.B.3b` but uses the `addUnlike` skill. Either retag it as a stretch lesson, or switch it to like-denominator and decomposition riddles.
4. **Cap the simplify generator to the CCSS set.** Given denominators currently reach 40 (`MAX_VEILED_DEN`); the CCSS set is 2–12 and 100. For example, tier 3 could be q ∈ {2, 3, 4, 6} with k chosen so that q×k ≤ 12.
5. **Optional:** on the main path, replace lesson 3 with a grade 4 skill: decomposition (`4.NF.B.3b`, for example 3/8 = 1/8 + 2/8) or subtracting like fractions (`4.NF.B.3a`, `4.NF.B.3d`).

### 3.3 Chapters 1–4 in detail (the next build)

#### Chapter 1: Whisperwood, "The First Shard" (built). 4 weeks

- **CCSS:** `4.NF.A.1`, `4.NF.B.3a`, `4.NF.B.3b`, `4.NF.B.3d`. Stretch: `5.NF.A.1`. Prerequisites: `3.NF.A.3`, `3.OA.C.7`.
- **International**
  - England: Y4 "families of common equivalent fractions" and "add and subtract fractions with the same denominator"; RTP `3F–4`, `4F–3`.
  - Singapore: P3 Fractions 1.1–1.2, 2.1; P4 Fractions 3.1 for unlike denominators.
  - Australia: `AC9M4N03`.
  - Ontario: `B1.9` (partial), `B2.7`.
  - IB: phase 3 Number.

**Core skills** (the skill ids that exist in `src/learning/skills.ts`, plus one new one)

| Skill | What the game generates and grades | Mistakes to tag |
|---|---|---|
| `simplify` (exists) | Name the simplest form of a fraction (divide top and bottom by a common factor) | `changedOnePart` (exists); `notSimplest` (exists); dividing top and bottom by different numbers (`differentAmount`); thinking 3/4 is smaller than 6/8 because the numbers are smaller |
| `addLike` (exists) | a/d + b/d, sums up to one whole | `addedDenominators` (exists); `miscounted` (exists) |
| `decompose` (new, proposed) | Write a fraction as a sum of like fractions in two different ways (`4.NF.B.3b`) | Repeating the same split; unit fractions that don't sum to the target (`wrongTotal`); changing the denominator (`changedDenominator`) |
| `addUnlike` (exists, stretch) | Re-slice, then add. Main path: nested pairs only | `addedDenominators`; `resliceFirst` and `resliceSecond` (exist); `addAfterReslice` (exists) |

**Lessons** (as built, with recommended changes)

1. **True names** (Wren): `simplify`, `4.NF.A.1`. Keep.
2. **The Gate of Sums**: `addLike`, `4.NF.B.3a`, `4.NF.B.3d`. Keep.
3. **The Shrine's secret**: currently `addUnlike`. Make it optional. On the main path, use a new **"Splitting runes"** lesson (`decompose`, `4.NF.B.3b`).
4. **The Gate of Wholes**: keep the idea. Switch its riddles to like denominators and decomposition so they match `4.NF.B.3a` and `4.NF.B.3b`.

**Foes** (existing)

- **Shardling:** Rune Combo, `addLike`.
- **Veiled Shardling:** True Sight first, then `addLike`.
- **Twinkle Shardling** and **Veiled Twinkler:** Twin Strike. Move them to the optional area behind the secret lesson.
- **Shrine Warden:** the trial.
- **Gloomshard:** the boss. Phase 1 becomes like-denominator or decomposition, so the player deals exact damage by splitting a strike (for example 3/8 as 1/8 + 2/8). Phase 2 keeps the True Sight disguise.

**Dice checks** (existing; no change needed): Glowcap, haggle, Speaking Stone, Old Bridge, Thorny Thicket, Rune Lock.

#### Chapter 2: Brightwater Docks, "The Counting House". 4 weeks

- **Topics:** place value to 1,000,000; numerals, words and expanded form; comparing; rounding to any place; column addition and subtraction with regrouping; estimating to check.
- **CCSS:** `4.NBT.A.1`, `4.NBT.A.2`, `4.NBT.A.3`, `4.NBT.B.4`, `4.OA.A.3` (the estimation part). Builds on `3.NBT.A.1–2`.
- **International**
  - England: Y4 place value of 4-digit numbers, rounding to 10/100/1,000, columnar add and subtract up to 4 digits (RTP `4NPV–1` to `4NPV–4`); Y5 to 1,000,000 and rounding to 100,000.
  - Singapore: P4 Whole Numbers 1.1–1.6 (to 100,000); P3 Whole Numbers 2.1.
  - Australia: `AC9M4N06`, `AC9M4N07`.
  - Ontario: `B1.1–B1.3`, `B2.4` (to 10,000).
  - IB: phase 3 Number.

**Core skills**

| Skill (proposed id) | Generate and grade | Tiers | Mistakes to tag (proposed) |
|---|---|---|---|
| `placeValue` | Value of a digit; a digit is ten times the same digit one place right (for example 700 ÷ 70 = 10); numeral ↔ words ↔ expanded form | 1: 4-digit · 2: 5–6 digits with inner zeros · 3: up to 1,000,000, word form and ×10 questions | `faceValue` (says "6" for 6,000); `zeroDropped` ("four thousand twenty" written 420 or 40,020); `shiftedPlace` (off by ×10) |
| `roundWhole` (compare folded in) | Round to a named place; pick >, = or < | 1: 4-digit to 10/100/1,000 · 2: 5–6 digits to any place · 3: rippling cases (296,500 → 297,000; 999,600 → 1,000,000) | `wrongDeciderDigit` (checks the wrong digit); `truncated` (always rounds down); `notZeroed` (leaves lower digits or changes higher ones); `chainRounding` (4,450 → 4,500 → 5,000); `firstDigitOnly` (compares leading digits of different-length numbers); `symbolReversed` |
| `addMulti` | Column addition with regrouping, with carry boxes shown at tier 1 | 1: 4-digit, one regroup · 2: 5–6 digits, several · 3: three addends, or sums near 1,000,000 | `noCarry`; `carryWrongColumn`; `misaligned` |
| `subMulti` | Column subtraction with regrouping, then check with a rounded estimate | 1: one regroup · 2: several · 3: across zeros (40,003 − 1,567) | `smallerFromLarger` (takes the smaller digit from the larger in each column); `zeroBorrow` (stops at a zero, or writes 0 − n as n); `forgotDecrement`; `unreasonable` (exact answer far from the estimate) |

**Lessons** (one skill each)

1. **The Harbormaster's Ledger** (the harbormaster at the dock gate): `placeValue`, `4.NBT.A.1–2`. She reads cargo counts aloud, and the player writes them down. Teaches **Ledger Sight**, which reveals foes whose numbers are written in words or expanded form (the counterpart to True Sight).
2. **Fog on the Water** (the lighthouse keeper): `roundWhole`, `4.NBT.A.2–3`. Ships show up in the fog only when you round their tonnage to the place the keeper names.
3. **The Loading Crane** (a rune gate on the crane): `addMulti`, `4.NBT.B.4`. Add manifests to see if the crane can lift a load.
4. **The Leaky Hold** (the ship's carpenter): `subMulti` with an estimate check, `4.NBT.B.4` and `4.OA.A.3`. Subtract across zeros, and check with rounding. This is the checkpoint before the boss.

**Foes**

- **Tally Crabs** (`placeValue`): "The crab's shell says 6**4**3,215. What is the 4 worth?" Or "Write 300,000 + 40,000 + 7 as one number."
- **Fogwisps** (`roundWhole`): they can only be hit once you round their number to the named place. *Veiled Fogwisps* show the number in words, so Ledger Sight comes first.
- **Barnacle Brutes** (`addMulti`): armour is two numbers, and each column the player gets right strips a plate.
- **Bilge Rats** (`subMulti`): come in swarms whose numbers have many zeros (for example 50,004 − 2,378).

**Trial: the Customs House** (raises Logic). Three seals:

1. write a numeral from words or expanded form;
2. round the same number to two different places;
3. add or subtract, then choose which rounded estimate shows the answer makes sense.

**Boss: the Ledger Kraken** (two phases)

- **Phase 1:** each tentacle carries a subtraction across zeros.
- **Phase 2:** the Kraken "lies" about cargo totals. The player first rounds to judge whether its claimed sum is reasonable, then computes the exact sum (`4.OA.A.3`).
- Missing with `smallerFromLarger` lets a tentacle regrow, and Echo names the mistake.

**Dice checks and side quests**

- **Logic check, "The Harbormaster's Safe":** the code is "4 hundred-thousands, 0 ten-thousands, 7 thousands…". Success pays Glimmer.
- **Side quest, "Balance the Books":** three worked column problems each hide one mistake. Find and fix them. This is error analysis that reuses the mistake tags.
- **Lore check, "Old Ship Names" (optional enrichment):** read Roman-numeral hull numbers I–C. This is England Y4 statutory content, not CCSS.

#### Chapter 3: Anvilridge Forge, "The Smith's Arrays". 5 weeks

- **Topics:** multiplicative comparison ("times as many" versus "more than"); ×10, ×100, ×1000 and multiples of ten; up to 4-digit × 1-digit; 2-digit × 2-digit with the area model and partial products; estimating products.
- **CCSS:** `4.OA.A.1`, `4.OA.A.2`, `4.NBT.A.1`, `4.NBT.B.5`, `4.OA.A.3`. The standard algorithm is grade 5 (`5.NBT.B.5`), so it is a tier-3 option here, not a requirement.
- **International**
  - England: Y4 2- and 3-digit × 1-digit in a formal layout, distributive law, scaling (RTP `4NF–3`, `4MD–1`, `4MD–2`, `4MD–3`); Y5 4-digit × 1- or 2-digit (RTP `5MD–3`).
  - Singapore: P4 Whole Numbers 3.1 (up to 3-digit × 2-digit).
  - Australia: `AC9M4A02`, `AC9M4N05`, `AC9M4N06`; Y5 `AC9M5N06`.
  - Ontario: `B2.2`, `B2.3`, `B2.5`, `B2.8`.
  - IB: phase 3 Number.

**Core skills**

| Skill (proposed id) | Generate and grade | Tiers | Mistakes to tag (proposed) |
|---|---|---|---|
| `compareTimes` | Word problems: "n times as many" (find the product or the unknown factor), mixed with additive "n more than" distractors (`4.OA.A.2`) | 1: find the product · 2: find the missing factor · 3: sort additive from multiplicative in a set | `additiveComparison` (adds 3 instead of times 3); `comparisonReversed` |
| `scaleTen` | ×10, ×100, ×1000; multiples of ten × one digit; multiples × multiples | 1: 7 × 100 · 2: 40 × 7, 300 × 6 · 3: 30 × 40, 500 × 60 | `zeroCount` (30 × 40 = 120 or 12,000); `hiddenZero` (500 × 60 = 3,000, missing the zero in 5 × 6 = 30) |
| `mult1Digit` | Up to 4-digit × 1-digit: area model, then partial products, then a compact method | 1: 2-digit, area model drawn · 2: 3-digit, partial products · 3: 4-digit, compact | `placeValueLost` (300 × 4 treated as 3 × 4); `carryBeforeMultiply` (adds the carried digit, then multiplies); `noCarry` |
| `mult2x2` | 2-digit × 2-digit with a 2×2 area model (four partial products), plus an estimate | 1: grid given, fill four cells · 2: player splits the factors · 3: partial products without the grid | `missingCrossTerms` (23 × 45 = 20 × 40 + 3 × 5); `noPlaceholder` (second partial product not shifted); `partialSumError` |

**Lessons**

1. **Times as Tall** (Brannoc, the giant smith): `compareTimes`, `4.OA.A.1–2`. "My hammer weighs 6 times as much as yours." Teaches the difference between "times as many" and "more than".
2. **Tens of Tens** (a rune gate on the ore lift): `scaleTen`, `4.NBT.A.1` and groundwork for `4.NBT.B.5`. Each ×10 shifts every digit one place to the left.
3. **The Ingot Grid** (Brannoc's apprentice): `mult1Digit`, `4.NBT.B.5`. Cast an ingot grid: 3 × 247 = 3 × 200 + 3 × 40 + 3 × 7. Teaches **Break Strike** (split a number, hit with each part).
4. **The Great Anvil** (a rune gate on the anvil hall): `mult2x2`, `4.NBT.B.5`. The four-cell grid. This is the checkpoint before the boss.

**Foes**

- **Cinder Imps** (`compareTimes`): "The imp has 4 sparks. The Ember Imp has 3 times as many. How many?" Some imps use "3 more than" as a trap.
- **Zero Gremlins** (`scaleTen`): their health is a product with zeros, such as 70 × 300.
- **Ingot Golems** (`mult1Digit`): each correct partial product breaks one armour plate, and the total finishes the golem.
- **Slag Mimics** (`mult2x2`, the veiled variant): they show a worked area model with one wrong cell. The player finds and fixes it, which tags `missingCrossTerms` directly.

**Trial: the Anvil of Proof.** Three seals:

1. a "times as many" word problem;
2. a 4-digit × 1-digit product;
3. a 2-digit × 2-digit product, then choose the reasonable estimate.

**Boss: the Bellows Wyrm** (two phases)

- **Phase 1:** fire breaths it can only aim with powers of ten (`scaleTen`).
- **Phase 2:** armoured scales that need the 2×2 grid.
- When the player misses a cross term, the Wyrm regains health worth exactly that missing partial product, and the game shows why.

**Dice checks and side quests**

- **Artifice check, "Mend the Great Bellows":** success opens a shortcut and gives Glimmer.
- **Side quest, "The Rivet Order":** 24 shields need 36 rivets each, and rivets come in boxes of 100. How many boxes? This is a multistep problem (`4.OA.A.3`) that previews division.
- **Side quest, "Tile the Forge Floor":** a 14 × 23 floor. The area model doubles as area, a preview of `4.MD.A.3` in chapter 7.

#### Chapter 4: Millbrook Granary, "The Fair Share". 5 weeks

- **Topics:** dividing with up to a 4-digit dividend by a 1-digit divisor (with multiplication facts, place value and partial quotients); remainders and what they mean in context; factor pairs, multiples, prime and composite numbers.
- **CCSS:** `4.NBT.B.6`, `4.OA.A.3`, `4.OA.B.4`. Optional application: an unknown rectangle side from `4.MD.A.3`.
- **International**
  - England: Y4 RTP `4NF–2` (2-digit ÷ 1-digit with remainders) and factor pairs; Y5 short division up to 4 digits with remainders, factors, multiples, primes (RTP `5MD–2`, `5MD–4`).
  - Singapore: P3 Whole Numbers 3.3; P4 Whole Numbers 3.2, 2.1–2.5.
  - Australia: `AC9M4N02`; remainders in Y5 (`AC9M5N07`); factors in Y5 (`AC9M5N02`); primes in Y6 (`AC9M6N02`).
  - Ontario: `B2.6` (remainder as a fraction).
  - IB: phase 3 Number (vocabulary for factor, multiple, prime and composite).

**Core skills**

| Skill (proposed id) | Generate and grade | Tiers | Mistakes to tag (proposed) |
|---|---|---|---|
| `divideFacts` | 2- and 3-digit ÷ 1-digit with quotient and remainder | 1: 2-digit, exact · 2: 2-digit with remainder · 3: 3-digit using multiples of 10 (156 ÷ 6) | `remainderTooBig` (remainder ≥ divisor); `remainderAsDecimal` (17 ÷ 5 written as 3.2); `divisorDividendSwap` |
| `interpretRemainder` | A context plus a computed quotient and remainder; the player picks what the context needs: round up, drop, or share as a fraction | 1: two choices · 2: three choices, including a fraction (Ontario `B2.6`) · 3: multistep (`4.OA.A.3`) | `ignoredRemainder`; `wrongRemainderUse` (rounds down when the context needs up) |
| `divideMulti` | Up to 4-digit ÷ 1-digit by partial quotients ("take away chunks of 100s, 10s, 1s of the divisor") | 1: 3-digit, chunk menu given · 2: 4-digit, player picks chunks · 3: quotients with an inner zero (3,624 ÷ 6 = 604) | `droppedZeroQuotient` (3,624 ÷ 6 = 64); `chunkSubtractError`; `placeValueLost` |
| `factorPairs` (primes folded in) | List all factor pairs of n ≤ 100; is a one-digit d a factor of n; prime or composite | 1: n ≤ 36 · 2: n ≤ 100 · 3: "Is 7 a factor of 91?", prime or composite | `missedPair` (misses 4 × 9 for 36); `factorMultipleSwap`; `oneIsPrime`; `oddMeansPrime` (calls 9, 15, 21 or 51 prime); `twoNotPrime` |

**Lessons**

1. **Fair Shares** (the miller, Old Tamm): `divideFacts`, `4.NBT.B.6`. Share sacks of grain among carts, with leftovers.
2. **What's Left Over?** (the miller's twins): `interpretRemainder`, `4.OA.A.3`. "31 travellers, 4 to a boat: how many boats?" versus "31 apples, 4 to a bag: how many full bags?"
3. **The Long Share** (a rune gate on the granary door): `divideMulti`, `4.NBT.B.6`. Teaches **Chunk Cleave** (remove big multiples first).
4. **Rows in the Orchard** (the orchard keeper): `factorPairs`, `4.OA.B.4`. Plant n trees in equal rows; every way to do it is a factor pair. A number that only makes one row (1 × n) is prime. This is the checkpoint before the boss.

**Foes**

- **Sack Sprites** (`divideFacts`): "47 seeds into 6 sacks: how many in each, and how many left?"
- **Crumb Mice** (`interpretRemainder`): the quotient is already worked out. The player chooses the answer the context needs.
- **Granary Golems** (`divideMulti`): chunks of 100s, 10s and 1s of the divisor chip off their health.
- **Prime Wisps** (`factorPairs`): only a correct factor pair hurts them. *Composite Mimics* (the veiled variant) pretend to be prime, and naming one of their factor pairs unmasks them.

**Trial: the Miller's Scales.** Three seals:

1. a division with a remainder;
2. the same numbers in a context where the remainder has to be interpreted;
3. all factor pairs of a number up to 100.

**Boss: the Thresher Rat King** (two phases)

- **Phase 1:** 4-digit ÷ 1-digit divisions.
- **Phase 2:** the King splits into swarms. Each swarm must be lined up in equal rows, so the player names factor pairs. A prime-sized swarm can only make one row and becomes the weak spot, which reinforces what a prime is.

**Dice checks and side quests**

- **Side quest, "The Old Miller's Sieve":** cross out multiples on a 1–100 board to find the primes. This is the Sieve of Eratosthenes, enrichment for `4.OA.B.4`, and rewards Inspiration.
- **Insight check, "Which crates pack evenly?":** decide whether a number is a multiple of 2, 5 or 10 (`4.OA.B.4`).
- **Eloquence check, "Share the last pie":** persuade the twins to split the leftover pie as a fraction (Ontario `B2.6`). It bridges to the fractions in chapter 5.

### 3.4 Chapters 5–8: core skills and mistakes

#### Chapter 5: Honeyfen Meadows, "The Beekeeper's Ledger". 5 weeks

- **CCSS:** `4.NF.A.2`, `4.NF.B.3a`, `4.NF.B.3c`, `4.NF.B.3d`, `4.NF.B.4a–c`, `4.MD.B.4`. The line-plot standard's own example is measuring an insect collection, which fits a meadow.
- **International**
  - England: Y4 like denominators beyond one whole (RTP `4F–1` to `4F–3`); Y5 comparing, mixed numbers, fraction × whole number.
  - Singapore: P3 Fractions 1.3; P4 Fractions 1.1, 2.1; P5 Fractions, Four Operations 2.2.
  - Australia: `AC9M4N04`; Y5 `AC9M5N03`, `AC9M5N05`.
  - Ontario: `B1.5`, `B1.6`, `B2.7`.
  - IB: phase 3.

**Core skills**

- **`compareFractions`**: common denominator, common numerator, or the 1/2 benchmark.
  - Mistakes: `biggerDenominatorBigger`; `numeratorsOnly` (compares tops across different denominators); `differentWholes` (CCSS notes comparisons need the same whole).
- **`subtractLike`**
  - Mistakes: `subtractedDenominators` (5/8 − 2/8 = 3/0).
- **`mixedNumbers`**: convert, add and subtract with like denominators.
  - Mistakes: `improperConversion` (2 3/4 = 5/4); `noRegroupWhole` (3 1/4 − 1 3/4 done top-only).
- **`fractionTimesWhole`**: n × a/b = (n × a)/b.
  - Mistakes: `multipliedDenominator` (3 × 2/5 = 6/15).
- **`linePlot`**: read and build a plot in 1/2, 1/4 and 1/8; find a sum or difference.
  - Mistakes: `axisMisread`; `countedXsWrong`.

#### Chapter 6: Lantern Festival, "A Fair Trade". 4 weeks

- **CCSS:** `4.NF.C.5`, `4.NF.C.6`, `4.NF.C.7`, `4.MD.A.2`. Money: `2.MD.C.8` is the prerequisite.
- **International**
  - England: Y4 decimals and £/p; Y5 RTP `5NPV–1` to `5NPV–3`.
  - Singapore: P4 Decimals 1.1–3.3; P3 Money 1.1.
  - Australia: `AC9M4N01`, `AC9M4N03`, `AC9M4N07`.
  - Ontario: `B1.7–B1.9` (tenths only), `F1.2`.
  - IB: phase 3.

**Core skills**

- **`tenthsToHundredths`**: 3/10 = 30/100; add 3/10 + 4/100.
  - Mistakes: `addedAcross` (7/110 or 7/100).
- **`fractionToDecimal`**: 62/100 = 0.62; 6/100 = 0.06.
  - Mistakes: `missingPlaceholder` (6/100 = 0.6).
- **`compareDecimals`**
  - Mistakes: `longerIsLarger` (0.25 > 0.3); `shorterIsLarger`; `differentWholes`.
- **`decimalNumberLine`**: place 0.62 on a line (the `4.NF.C.6` example).
- **`moneyProblems`**: totals and change.
  - Mistakes: `centsAsTenths` ($3.5 read as "3 dollars 5 cents").

#### Chapter 7: Waystone Crossing, "The Surveyor's Chain". 4 weeks

- **CCSS:** `4.MD.A.1`, `4.MD.A.2`, `4.MD.A.3`, `4.OA.C.5`. The conversion tables in `4.MD.A.1`, such as (1, 12), (2, 24), are rule patterns. Builds on `3.MD.C.7` and `3.MD.D.8`.
- **International**
  - England: Y4 measurement; Y5 area of rectangles.
  - Singapore: P3 Measurement 1.3; P4 Area and Perimeter 1.1–1.3.
  - Australia: `AC9M4M01–M03`, `AC9M4N09`; Y6 `AC9M6M01`, `AC9M6M02`.
  - Ontario: `E2.1–E2.3`, `E2.5`, `E2.6`, `C1.1–C1.4`.
  - IB: phase 3.

**Core skills**

- **`convertUnits`**: larger to smaller units with a table (km/m/cm, kg/g, l/ml, hr/min/sec, ft/in, lb/oz).
  - Mistakes: `conversionDirection` (divides instead of multiplying); `wrongFactor` (100 m in a km).
- **`rectArea`** and **`rectPerimeter`**
  - Mistakes: `areaPerimeterSwap`; `twoSidesOnly` (perimeter = l + w).
- **`unknownSide`**: find the width from the area and length (the `4.MD.A.3` example).
  - Mistakes: `usedPerimeterRule`.
- **`ruleTable`**: continue a pattern from a rule and spot a feature the rule doesn't state (`4.OA.C.5`, for example odd and even alternating).
  - Mistakes: `ruleOnPosition` (applies the rule to the term number instead of the previous term).
- **`elapsedTime`**
  - Mistakes: `base100Time` (1:50 + 20 min = 1:70).

#### Chapter 8: Clockwork Workshop, "The Gearwright's Puzzle". 5 weeks

- **CCSS:** `4.MD.C.5a`, `4.MD.C.5b`, `4.MD.C.6`, `4.MD.C.7`, `4.G.A.1`, `4.G.A.2`, `4.G.A.3`.
- **International**
  - England: Y4 geometry (RTP `4G–2`, `4G–3`); Y5 degrees (`5G–1`).
  - Singapore: P4 Geometry 1.1–3.3.
  - Australia: `AC9M4M04`, `AC9M4SP03`; Y5 `AC9M5M04`.
  - Ontario: `E1.1`, `E2.4`.
  - IB: phase 3.
- **Coding link:** the draft's "sequences and loops" cross-link (Artifice) has support in Ontario `C3.1–C3.2` and Australia `AC9M4N09`. CCSS has no coding standard.

**Core skills**

- **`classifyAngle`**: acute, right, obtuse or straight.
  - Mistakes: `rayLengthMatters` (thinks longer rays make a bigger angle).
- **`measureAngle`**: a protractor on screen.
  - Mistakes: `wrongScale` (reads 120° for 60°); `offBaseline`.
- **`angleAddition`**: unknown angle (90° − 35°; parts add to the whole).
  - Mistakes: `addedInsteadOfSubtracted`.
- **`linesAndShapes`**: parallel and perpendicular; classify by parallel sides and right angles; right triangles.
  - Mistakes: `parallelPerpendicularSwap`; `squareNotRectangle`.
- **`lineOfSymmetry`**
  - Mistakes: `diagonalOfRectangle` (calls a rectangle's diagonal a line of symmetry).

---

## 4. Story, Wonder and Old Roads (shorter lists)

Each road is 6–8 units spread across the school year. The draft `campaign.ts` has one Story chapter, two Wonder chapters and one Old Road chapter; these lists fill the year.

### 4.1 Story Road (Eloquence): CCSS ELA Grade 4

| # | Region idea | Unit | Standards | Weeks | Gradable skills for the game |
|---|---|---|---|---|---|
| 1 | The Story Loom (draft) | Threads of a Tale: character, setting, events; details and inference | `RL.4.1`, `RL.4.3`, `W.4.9a`, `L.4.4a` | 5 | Cite the sentence that proves it (`citeEvidence` exists); inference (`inference` exists); trait from actions |
| 2 | The Hall of Myths | Morals and Monsters: theme, summary, quest patterns across cultures, mythological words | `RL.4.2`, `RL.4.4`, `RL.4.9`, `L.4.4b`, `L.4.5b` | 5 | Pick the theme from details; Greek and Latin roots; idioms and proverbs |
| 3 | The Masked Theatre | Who Tells the Tale: point of view; poems, plays and prose; text versus performance; similes and metaphors | `RL.4.5`, `RL.4.6`, `RL.4.7`, `L.4.5a` | 4 | First or third person; name the structure (verse, stage direction); simile or metaphor |
| 4 | The Tale-Spinner's Workshop | Writing a narrative: dialogue, transitions, sensory detail, endings; editing | `W.4.3a–e`, `W.4.4`, `W.4.5`, `L.4.1f`, `L.4.2b` | 4 | Fix fragments and run-ons; punctuate dialogue; order events; choose a transition |
| 5 | The Great Library | How Things Work: main idea, explaining procedures, text structure, diagrams; informative writing | `RI.4.2`, `RI.4.3`, `RI.4.4`, `RI.4.5`, `RI.4.7`, `W.4.2a–e` | 5 | Main idea and key detail; name the text structure; read a diagram. Pair the texts with Wonder Road topics |
| 6 | The Witness Stones | Two Tellings: firsthand versus secondhand accounts; combining two texts; short research | `RI.4.6`, `RI.4.9`, `W.4.7`, `W.4.8` | 4 | Firsthand or secondhand; what one account has that the other lacks. Pair with Old Road sources |
| 7 | The Debating Square (opinion writing moved here from the Lantern Festival draft) | The Council of Owls: reasons and evidence; opinion writing | `RI.4.8`, `W.4.1a–d`, `W.4.9b`, `L.4.3a` | 5 | Match each reason to its evidence; link words ("for instance", "in addition"); pick the stronger reason |

**Note:** the game can grade the sub-skills above. Extended writing (`W.4.1–3`) needs a human reader (open question 6).

### 4.2 Wonder Road (Insight): NGSS Grade 4

| # | Region idea | Unit | Standards (NGSS topic) | Weeks | Gradable skills |
|---|---|---|---|---|---|
| 1 | Weathered Cliffs (draft) | What the Water Carved: weathering, erosion, rock layers and fossils | `4-ESS2-1`, `4-ESS1-1` (Earth's Systems) | 5 | Predict which slope or cover erodes faster; read a rock-layer column (marine fossils above plant fossils) |
| 2 | The Shaking Peaks | Maps of Fire and Stone: map patterns of mountains, volcanoes and earthquakes; designing against hazards | `4-ESS2-2`, `4-ESS3-2`, `3-5-ETS1-1`, `3-5-ETS1-2` | 4 | Find a pattern on a map; compare designs against criteria and constraints |
| 3 | Boulder Run | Speed and Spark: speed and energy; collisions | `4-PS3-1`, `4-PS3-3` (Energy) | 4 | Rank objects by energy from speed; predict a collision's outcome |
| 4 | The Lightning Mill | Energy on the Move: transfer by sound, light, heat and electric current; build a device that converts energy | `4-PS3-2`, `4-PS3-4`, `3-5-ETS1-3` (Energy) | 5 | Trace the energy path; complete a circuit; set up a fair test |
| 5 | The Ember Wells | Fuel for the Realm: renewable and non-renewable resources and their effects | `4-ESS3-1` (Energy) | 3 | Sort resources; match a resource to an environmental effect |
| 6 | Echo Caverns (draft) | Songs in the Dark: waves (amplitude, wavelength); sending messages with patterns | `4-PS4-1`, `4-PS4-3` (Waves) | 4 | Pick the wave with the larger amplitude or longer wavelength; decode Morse or a 1s-and-0s picture grid (the standard's own examples) |
| 7 | The Beastwarden's Grove | Eyes, Thorns and Hearts: structures and functions; senses, brain, response; how we see | `4-LS1-1`, `4-LS1-2`, `4-PS4-2` (Structure, Function, and Information Processing) | 5 | Match a structure to its function; order sense → brain → response; draw the light path from lamp to object to eye |

**Topic grouping:** NGSS groups `4-PS4-2` (light and the eye) with structure and function, not with waves. The draft's Echo Caverns cites `4-PS3` and `4-PS4` together. I suggest Echo Caverns keep `4-PS4-1` and `4-PS4-3` and hand `4-PS4-2` to unit 7.

### 4.3 Old Road (Lore): state-set, with C3 as the common base

Build the battle mechanics on C3 skills that work in any state: sourcing, chronology, maps, cause and effect, claim and evidence. Put the content in a **state pack**. One option is a fictional history of Emberfall as the default pack, with California and Texas packs built from their own standards.

| # | Region idea | Unit | C3 (grades 3–5) | California grade 4 | Texas grade 4 (§113.15, current) | Weeks |
|---|---|---|---|---|---|---|
| 1 | The Cartographer's Tower | Lines on the World: latitude and longitude, hemispheres, map elements, regions | `D2.Geo.1.3-5`, `D2.Geo.2.3-5`, `D2.Geo.3.3-5` | 4.1.1–4.1.5; Chronological and Spatial Thinking 4 | (c)(6)(A)–(B), (c)(20)(A)–(B) | 4 |
| 2 | The Old Capital (draft) | Voices in the Archive: primary and secondary sources; who made a source, when and why; fact versus opinion. Comes early because every later unit's battles use it | `D2.His.9.3-5`, `D2.His.10.3-5`, `D2.His.11.3-5`, `D2.His.13.3-5`, `D3.1.3-5`, `D3.2.3-5` | Research, Evidence, and Point of View 1–3 | (c)(19)(A), (B), (F) | 4 |
| 3 | The Elder Grove | People of the Land: first peoples, how they adapted to and changed their environment, economies, government | `D2.Geo.4.3-5`, `D2.Geo.8.3-5`, `D2.His.2.3-5` | 4.2.1 | (c)(1)(A)–(D), (c)(9)(A), (c)(12)(A) | 5 |
| 4 | The Mission Coast | Sails and Missions: exploration and colonization; differing perspectives | `D2.His.4.3-5`, `D2.His.14.3-5`, `D2.Geo.7.3-5` | 4.2.2–4.2.8 | (c)(2)(A)–(E), (c)(12)(B) | 4 |
| 5 | The Road to Statehood | Revolution to statehood: time lines, causes and effects, claims | `D2.His.1.3-5`, `D2.His.14.3-5`, `D2.His.16.3-5` | 4.3.1–4.3.5 | (c)(3)(A)–(E), (c)(13)(A) | 5 |
| 6 | Railhead Junction | Builders of the Realm: railroads, immigration, industry, resources, trade and money | `D2.Eco.1.3-5`, `D2.Eco.3.3-5`, `D2.Eco.4.3-5`, `D2.Eco.5.3-5`, `D2.Geo.8.3-5` | 4.4.1–4.4.9 | (c)(4)(A)–(D), (c)(5)(A)–(B), (c)(10)(A)–(C), (c)(11)(A)–(D), (c)(18)(A)–(B) | 5 |
| 7 | The Council Hall | Who Makes the Rules: constitutions, three branches, local, state and federal levels, taking part | `D2.Civ.1.3-5`, `D2.Civ.3.3-5`, `D2.Civ.5.3-5`, `D2.Civ.12.3-5`, `D4.8.3-5` | 4.5.1–4.5.5 | (c)(13)(B)–(C), (c)(14)(A)–(D), (c)(15)(A)–(F), (c)(16)(A)–(B) | 4 |

**Gradable skills for every unit:** primary or secondary source; who made it, and when; put events in order on a time line; cause → effect matching; read a map grid or legend; pick the claim the evidence supports.

**Texas from 2030–31:** grade 4 becomes the Middle Ages and early modern period (§113.5). Units 1, 2 and 5's skills carry over, but the content packs for units 3–7 would need replacing. This is another reason to keep content in swappable packs.

---

## 5. Open questions for a teacher

1. **Starting point.** Does your class start grade 4 with place value or with fractions? Is Whisperwood-first acceptable, assuming students know their facts (`3.OA.C.7`), or should the Number Road open on chapter 2 with chapter 1 in parallel?
2. **Twin Strike.** Unlike denominators are CCSS grade 5. Keep it as an optional secret, limit it to related denominators, or drop it from the boss?
3. **Methods.** For multiplication and division, should the tiers go area model → partial products → standard algorithm, with the algorithm optional because CCSS grade 4 asks for place-value strategies and fluency is `5.NBT.B.5`? Which representations does your curriculum program use, so the scaffolds match?
4. **Number caps.** Use CCSS limits by default (≤ 1,000,000; denominators 2–12 and 100)? Should international or Ontario players get a narrower setting?
5. **Units.** CCSS `4.MD.A.1` mixes metric and US customary units. The other systems are metric. Include both by default?
6. **Writing.** How should extended writing (`W.4.1–3`) be assessed? The game can grade sub-skills (dialogue punctuation, transitions, reason–evidence matching). Who reads full pieces: the teacher, a parent, or nobody in v1?
7. **Social studies.** Which state pack for the pilot (California, Texas, or a neutral fictional history)? Who should review content on Indigenous peoples and missions (Old Road units 3–4) for accuracy and sensitivity?
8. **Mistake tags.** Are the proposed misconception tags in section 3 the ones you see most? What's missing?
9. **Line plots** (`4.MD.B.4`): with fractions in chapter 5 (as proposed), or with measurement in chapter 7?
10. **Pacing.** Is 36 weeks per road (4–5 weeks per chapter) realistic, given testing weeks and review time?

---

## Appendix A. Access log

| Source | Opened | Notes |
|---|---|---|
| CCSS Math and ELA | Yes, PDFs on corestandards.org | www.thecorestandards.org pages returned a JavaScript bot-check (HTTP 511) |
| NGSS | Yes, DCI and topic-arrangement PDFs on nextgenscience.org | |
| C3 Framework | Yes, PDF on socialstudies.org | The socialstudies.org C3 web page returned HTTP 403 |
| California HSS | Yes, PDF on cde.ca.gov | `hstgrade4.asp` returned 404 |
| Texas TEKS | Yes, TEA PDFs (current §113.15; adopted 2026 §113.5) | |
| England NC and DfE guidance | Yes, gov.uk page and combined KS1–2 guidance PDF | The guidance page's separate Year 4 PDF link returned 404 |
| Singapore MOE | Yes, Oct 2025 syllabus PDF on moe.gov.sg | |
| Australian Curriculum v9 | Yes, the official F–6 content .docx | The Year 4 web page renders by JavaScript and didn't load in my fetcher |
| IB PYP | Partly | Not found on ibo.org. Read an IB-published PDF (Feb 2009) hosted by a school; treat as unverified |
| Ontario | Yes, by rendering the DCP pages in a browser | A plain fetch returned only an empty page frame. The D1 list may continue past D1.5 (extraction cut off) |
