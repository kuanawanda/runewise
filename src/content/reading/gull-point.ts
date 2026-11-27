/**
 * Original passage written for Runewise (not from any published text).
 * Target: grade 7. Each item lists its key and the tempting wrong answers.
 */
import type { Passage, ReadingItem } from '../../learning/subjects/reading';

export const GULL_POINT: Passage = {
  id: 'gull-point',
  title: 'The Lamp at Gull Point',
  paragraphs: [
    [
      { id: 's1', text: 'Every evening at dusk, Mara climbed the ninety-two steps of the Gull Point lighthouse with a can of oil and a rag.' },
      { id: 's2', text: 'Her grandfather had tended the lamp for forty years, but his knees could no longer manage the climb.' },
      { id: 's3', text: 'Mara told her friends she didn’t mind the job, but secretly she counted every single step.' },
    ],
    [
      { id: 's4', text: 'On the night of the storm, the wind howled so loudly that the windows rattled in their frames.' },
      { id: 's5', text: 'Mara was reluctant to leave the warm kitchen; she lingered by the stove, buttoning and unbuttoning her coat.' },
      { id: 's6', text: 'Then she saw a faint light bobbing far out on the black water: a fishing boat, much too close to the rocks.' },
    ],
    [
      { id: 's7', text: 'She took the stairs two at a time.' },
      { id: 's8', text: 'At the top, her hands shook as she trimmed the wick, and the first match blew out.' },
      { id: 's9', text: 'The second match caught.' },
      { id: 's10', text: 'The great lens began to turn, and a beam swept across the waves.' },
      { id: 's11', text: 'Slowly, the little boat swung away from the rocks and toward the harbor.' },
    ],
    [
      { id: 's12', text: 'The next morning, a fisherman knocked on the door with a basket of fresh mackerel.' },
      { id: 's13', text: '“Thank you for the light last night,” he said to Mara’s grandfather.' },
      { id: 's14', text: 'Her grandfather shook his head and nodded toward Mara. “Don’t thank me,” he said. “Thank the keeper.”' },
      { id: 's15', text: 'That evening, Mara climbed the ninety-two steps without counting a single one.' },
    ],
  ],
};

export const GULL_POINT_ITEMS: ReadingItem[] = [
  {
    type: 'evidence', id: 'gp-ev1', skill: 'citeEvidence', tier: 1,
    prompt: 'The Mimic says: “Mara loved her lighthouse job from the very first day!” Pick the sentence that proves the Mimic wrong.',
    key: ['s3'], need: 1, hintParagraph: 0, hintShortlist: ['s1', 's2', 's3'],
    traps: {
      s1: { mistake: 'relatedNotEvidence', msg: 'That shows what Mara does, not how she feels about it. Look for her feelings.' },
      s15: { mistake: 'relatedNotEvidence', msg: 'That’s how she feels at the *end*. The Mimic is talking about the first day.' },
    },
  },
  {
    type: 'choice', id: 'gp-inf1', skill: 'inference', tier: 1,
    prompt: 'Why does Mara button and unbutton her coat?',
    options: [
      { text: 'She is nervous about going out into the storm.', correct: true, msg: 'Yes. Her hands can’t decide, because *she* can’t decide.' },
      { text: 'Her coat’s buttons are broken.', mistake: 'unsupported', msg: 'The story never says the buttons are broken. What is she feeling?' },
      { text: 'She is cold, even inside the kitchen.', mistake: 'contradicted', msg: 'The text calls it a *warm* kitchen. Try again.' },
      { text: 'She is getting ready to visit her friends.', mistake: 'unsupported', msg: 'Her friends aren’t in this part of the story. What is she about to do?' },
    ],
    hints: ['Actions can show feelings. Picture someone doing that over and over.', 'Look at what Mara is about to do, and what the weather is like.'],
    partB: {
      type: 'evidence', id: 'gp-inf1b', skill: 'citeEvidence', tier: 2,
      prompt: 'Part B: Which sentence best supports your answer?',
      key: ['s5'], need: 1, hintParagraph: 1, hintShortlist: ['s4', 's5', 's6'],
      traps: { s4: { mistake: 'relatedNotEvidence', msg: 'That shows the storm is scary, but not how *Mara* reacts to it.' } },
    },
  },
  {
    type: 'choice', id: 'gp-word1', skill: 'wordContext', tier: 1,
    prompt: 'In paragraph 2, Mara is “reluctant to leave the warm kitchen.” What does *reluctant* mean?',
    options: [
      { text: 'unwilling; hesitant', correct: true, msg: 'Right. She lingers instead of going. That’s the clue.' },
      { text: 'excited; eager', mistake: 'opposite', msg: 'That’s close to the opposite. Does she rush out, or does she linger?' },
      { text: 'unable', mistake: 'nearMiss', msg: 'Close, but she *can* go; she just doesn’t want to yet.' },
      { text: 'careful', mistake: 'nearMiss', msg: 'Hmm. Is she being careful, or putting something off?' },
    ],
    hints: ['Read the rest of the sentence after the semicolon: what does Mara do instead of leaving?', '“Lingered” means stayed longer than needed. What would make someone do that?'],
  },
  {
    type: 'evidence', id: 'gp-ev2', skill: 'citeEvidence', tier: 3,
    prompt: 'The Mimic says: “Mara wasn’t scared at all that night!” Pick TWO sentences that prove it wrong.',
    key: ['s5', 's8'], need: 2, hintParagraph: 1, hintShortlist: ['s3', 's5', 's7', 's8'],
    traps: {
      s3: { mistake: 'relatedNotEvidence', msg: 'Counting the steps happens every night, not just the night of the storm.' },
      s7: { mistake: 'notEvidence', msg: 'Taking the stairs two at a time shows hurry, not fear. Look for nerves.' },
      s4: { mistake: 'relatedNotEvidence', msg: 'That describes the storm, not Mara.' },
    },
  },
  {
    type: 'choice', id: 'gp-inf2', skill: 'inference', tier: 2,
    prompt: 'What does the grandfather mean when he says, “Thank the keeper”?',
    options: [
      { text: 'Mara is the real lighthouse keeper now.', correct: true, msg: 'Yes. He’s handing her the title.' },
      { text: 'Another keeper works the night shift.', mistake: 'literalOnly', msg: 'The story only has two people at the lighthouse. Who did the work last night?' },
      { text: 'He is annoyed that the fisherman came by.', mistake: 'unsupported', msg: 'Nothing shows he’s annoyed. Look at who he nods toward.' },
      { text: 'The fisherman should thank the lighthouse itself.', mistake: 'literalOnly', msg: 'A building can’t keep a lamp. Who is “the keeper”?' },
    ],
    hints: ['Look at what the grandfather *does* while he says it.', 'Who climbed the stairs and lit the lamp last night?'],
    partB: {
      type: 'evidence', id: 'gp-inf2b', skill: 'citeEvidence', tier: 2,
      prompt: 'Part B: Which sentence best supports your answer?',
      key: ['s1', 's2', 's10'], need: 1, hintParagraph: 0, hintShortlist: ['s1', 's2', 's14'],
      traps: { s14: { mistake: 'restatesQuestion', msg: 'That’s the line we’re asking about. Find a *different* sentence that explains it.' } },
    },
  },
  {
    type: 'choice', id: 'gp-cen1', skill: 'centralIdea', tier: 2,
    prompt: 'Which is the best statement of the story’s central idea?',
    options: [
      { text: 'Doing something hard for others can turn fear into confidence.', correct: true, msg: 'Yes. Mara starts out counting steps and ends without counting.' },
      { text: 'Lighthouse lamps burn oil and need a wick.', mistake: 'tooNarrow', msg: 'True in the story, but it’s a detail. What is the whole story about?' },
      { text: 'Storms can be dangerous.', mistake: 'tooBroad', msg: 'True in general, but it could fit a thousand stories. What changes for Mara?' },
      { text: 'Fishermen should stay away from rocks.', mistake: 'offFocus', msg: 'That’s about the fisherman. The story follows Mara.' },
    ],
    hints: ['Compare the first paragraph and the last sentence. What changed?', 'A central idea covers the whole story, not just one moment.'],
  },
];
