import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendSessionSnapshot,
  createInitialModeProgress,
  recordModeProgress,
  sanitizePersistedState,
} from './storage';
import { createInitialStats } from './declension';

test('recordModeProgress increments mode counts independently', () => {
  let progress = createInitialModeProgress();
  progress = recordModeProgress(progress, 'identify', true, 1000);
  progress = recordModeProgress(progress, 'identify', false, 2000);
  progress = recordModeProgress(progress, 'blitz', true, 3000);

  assert.equal(progress.identify.completed, 2);
  assert.equal(progress.identify.correct, 1);
  assert.equal(progress.identify.incorrect, 1);
  assert.equal(progress.identify.lastPracticedAt, 2000);
  assert.equal(progress.blitz.completed, 1);
  assert.equal(progress.table.completed, 0);
});

test('sanitizePersistedState filters invalid noun IDs and restores tutorialsSeen & filters', () => {
  const validIds = new Set(['miles', 'pars', 'domus']);
  const sanitized = sanitizePersistedState(
    {
      stats: {
        correct: 4,
        incorrect: 1,
        byDeclension: { 3: { correct: 4, incorrect: 1 } },
        missedNounIds: ['pars', 'nonexistent_word'],
      },
      tutorialsSeen: { identify: true, table: false, blitz: true },
      filters: {
        declensions: [3, 9],
        onlyThirdThreeTypes: false,
        onlyExceptions: true,
        thirdSubtypes: ['vowel', 'mixed', 'invalid' as never],
        genders: ['n', 'x' as never],
        exceptionMode: 'exclude',
      },
      inputFormat: 'ending',
      currentNounId: 'missing',
      soundEnabled: false,
    },
    validIds
  );

  assert.deepEqual(sanitized.stats.missedNounIds, ['pars']);
  assert.equal(sanitized.tutorialsSeen.identify, true);
  assert.equal(sanitized.tutorialsSeen.table, false);
  assert.equal(sanitized.tutorialsSeen.blitz, true);
  assert.deepEqual(sanitized.filters.declensions, [3]);
  assert.deepEqual(sanitized.filters.thirdSubtypes, ['vowel', 'mixed']);
  assert.deepEqual(sanitized.filters.genders, ['n']);
  assert.equal(sanitized.filters.exceptionMode, 'exclude');
  assert.equal(sanitized.filters.onlyExceptions, false);
  assert.equal(sanitized.inputFormat, 'ending');
  assert.equal(sanitized.currentNounId, 'miles');
  assert.equal(sanitized.soundEnabled, false);
  assert.equal(sanitizePersistedState({}, validIds).soundEnabled, true);
});

test('appendSessionSnapshot stores non-empty sessions newest first', () => {
  const emptyStats = createInitialStats();
  assert.equal(appendSessionSnapshot([], emptyStats, 1000).length, 0);

  const stats = { ...emptyStats, correct: 3, incorrect: 1 };
  const list = appendSessionSnapshot([], stats, 5000);
  assert.equal(list.length, 1);
  assert.equal(list[0].accuracyPercent, 75);
});
