import type { Outcome } from './learner';

/** Completion and independent performance are different pieces of evidence. */
export function outcomeFor(solved: boolean, wrong: number, helped: boolean): Outcome {
  return !solved ? 'bad' : wrong > 0 || helped ? 'hint' : 'ok';
}
