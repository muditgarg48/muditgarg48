import assert from 'node:assert/strict';
import test from 'node:test';
import { longestStreak } from './render.mjs';

const days = (...counts) => counts.map((contributionCount) => ({ contributionCount }));

test('longest streak', () => {
  assert.equal(longestStreak(days(1, 1, 0, 2, 3, 4, 0)), 3);
  assert.equal(longestStreak(days(0, 5, 5)), 2);
  assert.equal(longestStreak(days(0, 0)), 0);
});
