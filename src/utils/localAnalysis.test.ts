import test from 'node:test';
import assert from 'node:assert/strict';
import { NOUN_BY_ID } from '../data/nouns';
import { createInitialStats, recordAttempt } from './declension';
import { analyzeAnswerLocally, evaluateSessionLocally } from './localAnalysis';

test('analyzeAnswerLocally detects III subtype confusion, wrong stem, and typos', () => {
  const mareAbl = analyzeAnswerLocally({
    noun: NOUN_BY_ID.mare,
    caseKey: 'abl',
    number: 'sg',
    expectedForm: 'marī',
    expectedEnding: 'ī',
    userAnswer: 'mare',
    inputMode: 'full',
    isExactMatch: false,
  });
  assert.equal(mareAbl.model, 'local-heuristic');
  assert.equal(mareAbl.errorCategory?.choice, 'third_decl_subtype_error');

  const wrongStem = analyzeAnswerLocally({
    noun: NOUN_BY_ID.miles,
    caseKey: 'gen',
    number: 'sg',
    expectedForm: 'mīlitis',
    expectedEnding: 'is',
    userAnswer: 'milesis',
    inputMode: 'full',
    isExactMatch: false,
  });
  assert.equal(wrongStem.errorCategory?.choice, 'wrong_stem');

  const exact = analyzeAnswerLocally({
    noun: NOUN_BY_ID.stella,
    caseKey: 'gen',
    number: 'sg',
    expectedForm: 'stellae',
    expectedEnding: 'ae',
    userAnswer: 'stellae',
    inputMode: 'full',
    isExactMatch: true,
  });
  assert.equal(exact.errorCategory?.choice, 'correct_answer');
  assert.equal(exact.masteryRubric?.score, 3);
});

test('evaluateSessionLocally identifies weakest declension and III subtype', () => {
  let stats = createInitialStats();
  stats = recordAttempt(stats, NOUN_BY_ID.stella, true);
  stats = recordAttempt(stats, NOUN_BY_ID.pars, false, {
    userAnswer: 'partes',
    expectedForm: 'partium',
    caseKey: 'gen',
    number: 'pl',
  });
  stats = recordAttempt(stats, NOUN_BY_ID.urbs, false, {
    userAnswer: 'urbum',
    expectedForm: 'urbium',
    caseKey: 'gen',
    number: 'pl',
  });

  const evalRes = evaluateSessionLocally(stats);
  assert.equal(evalRes.model, 'local-heuristic');
  assert.equal(evalRes.recommendedFocus?.choice, 'decl_3_mixed');
  assert.ok((evalRes.readyForExam?.probability ?? 1) < 0.6);
});
