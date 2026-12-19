import type {
  CaseKey,
  DecisionAnalysisResponse,
  DeclensionNumber,
  InputFormat,
  NounEntry,
  NumberKey,
  SessionReadinessResponse,
  SessionStats,
} from '../data/types';
import { normalizeEnding, normalizeLatin } from './declension';

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function analyzeAnswerLocally(params: {
  noun: NounEntry;
  caseKey: CaseKey;
  number: NumberKey;
  expectedForm: string;
  expectedEnding: string;
  userAnswer: string;
  inputMode: InputFormat;
  isExactMatch: boolean;
}): DecisionAnalysisResponse {
  const expectedNorm = normalizeLatin(params.expectedForm);
  const expectedEndNorm = normalizeEnding(params.expectedEnding);
  const userNorm =
    params.inputMode === 'ending'
      ? normalizeEnding(params.userAnswer)
      : normalizeLatin(params.userAnswer);
  const targetForCompare =
    params.inputMode === 'ending' && userNorm.length <= expectedEndNorm.length + 2
      ? expectedEndNorm
      : expectedNorm;

  const dist = levenshtein(userNorm, targetForCompare);
  const maxLen = Math.max(1, targetForCompare.length);
  const nearMissProb = params.isExactMatch
    ? 1
    : dist <= 1
      ? 0.85
      : dist === 2 && maxLen >= 5
        ? 0.65
        : dist <= 3 && maxLen >= 7
          ? 0.35
          : 0.12;

  let choice = 'other';
  let confidence = 0.72;
  let score = 0.8;

  if (params.isExactMatch) {
    choice = 'correct_answer';
    confidence = 1;
    score = 3;
  } else if (
    params.noun.declension === 3 &&
    ((params.caseKey === 'abl' &&
      params.number === 'sg' &&
      ((expectedEndNorm === 'i' && userNorm.endsWith('e')) ||
        (expectedEndNorm === 'e' && userNorm.endsWith('i')))) ||
      (params.caseKey === 'gen' &&
        params.number === 'pl' &&
        ((expectedEndNorm === 'ium' && userNorm.endsWith('um') && !userNorm.endsWith('ium')) ||
          (expectedEndNorm === 'um' && userNorm.endsWith('ium')))))
  ) {
    choice = 'third_decl_subtype_error';
    confidence = 0.92;
    score = 1.8;
  } else if (
    params.noun.gender === 'n' &&
    (params.caseKey === 'nom' || params.caseKey === 'acc' || params.caseKey === 'voc')
  ) {
    choice = 'neuter_rule_error';
    confidence = 0.84;
    score = 1.5;
  } else if (
    params.inputMode === 'full' &&
    expectedEndNorm &&
    userNorm.endsWith(expectedEndNorm) &&
    !userNorm.startsWith(normalizeLatin(params.noun.stem))
  ) {
    choice = 'wrong_stem';
    confidence = 0.82;
    score = 1.6;
  } else if (dist === 1 || (dist === 2 && maxLen >= 6)) {
    choice = 'typo_or_spelling';
    confidence = 0.78;
    score = 2.2;
  } else if (userNorm.endsWith('ae') || userNorm.endsWith('arum') || userNorm.endsWith('orum') || userNorm.endsWith('uum') || userNorm.endsWith('erum')) {
    choice = 'declension_confusion';
    confidence = 0.7;
    score = 1.2;
  } else {
    choice = 'case_confusion';
    confidence = 0.65;
    score = 1.1;
  }

  return {
    model: 'local-heuristic',
    errorCategory: {
      choice,
      confidence,
      probabilities: { [choice]: confidence },
    },
    isNearMiss: {
      probability: nearMissProb,
      confidence: 0.75,
    },
    masteryRubric: {
      score,
      maxScore: 3,
      confidence: 0.75,
      probabilities: {},
      legend: {
        '0': 'Нужно повторить базовое правило',
        '1': 'Частичное понимание',
        '2': 'Близко к верному',
        '3': 'Уверенное знание',
      },
    },
  };
}

export function evaluateSessionLocally(stats: SessionStats): SessionReadinessResponse {
  const total = stats.correct + stats.incorrect;
  const accuracy = total > 0 ? stats.correct / total : 0;

  let recommendedFocus = 'mixed_review';
  let weakestRate = 1.01;

  for (const decl of [1, 2, 3, 4, 5] as DeclensionNumber[]) {
    const bucket = stats.byDeclension[decl];
    const bucketTotal = bucket.correct + bucket.incorrect;
    if (bucketTotal === 0) continue;
    const rate = bucket.correct / bucketTotal;
    if (bucket.incorrect > 0 && rate < weakestRate) {
      weakestRate = rate;
      recommendedFocus = `decl_${decl}`;
    }
  }

  // Refine III declension recommendation by subtype errors when present
  if (recommendedFocus === 'decl_3') {
    const subtypeCounts: Record<string, number> = { consonant: 0, vowel: 0, mixed: 0 };
    for (const m of stats.recentMistakes) {
      if (m.declension === 3 && m.subtype && m.subtype in subtypeCounts) {
        subtypeCounts[m.subtype]++;
      }
    }
    const topSubtype = Object.entries(subtypeCounts).sort((a, b) => b[1] - a[1])[0];
    if (topSubtype && topSubtype[1] > 0) {
      recommendedFocus = `decl_3_${topSubtype[0]}`;
    }
  }

  const volumeFactor = Math.min(1, total / 12);
  const readyProb = Math.max(0.05, Math.min(0.98, accuracy * (0.55 + 0.45 * volumeFactor)));
  const readinessScore = Math.max(0, Math.min(4, readyProb * 4));

  return {
    model: 'local-heuristic',
    recommendedFocus: {
      choice: recommendedFocus,
      confidence: total >= 5 ? 0.8 : 0.6,
      probabilities: { [recommendedFocus]: total >= 5 ? 0.8 : 0.6 },
    },
    readyForExam: {
      probability: readyProb,
      confidence: Math.min(0.9, 0.45 + 0.45 * volumeFactor),
    },
    readinessLevel: {
      score: readinessScore,
      maxScore: 4,
      confidence: Math.min(0.9, 0.45 + 0.45 * volumeFactor),
      probabilities: {},
      legend: {},
    },
  };
}
