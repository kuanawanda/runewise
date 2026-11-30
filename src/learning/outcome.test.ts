import { expect, it } from 'vitest';
import { outcomeFor } from './outcome';

it.each([
  [true, 0, false, 'ok'],
  [true, 1, false, 'hint'],
  [true, 0, true, 'hint'],
  [false, 1, true, 'bad'],
] as const)('classifies solved=%s, wrong=%s, helped=%s as %s', (solved, wrong, helped, expected) => {
  expect(outcomeFor(solved, wrong, helped)).toBe(expected);
});
