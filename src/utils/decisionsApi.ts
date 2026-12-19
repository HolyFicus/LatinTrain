import type {
  CaseKey,
  DecisionAnalysisResponse,
  InputFormat,
  NounEntry,
  NumberKey,
  SessionReadinessResponse,
  SessionStats,
} from '../data/types';

export async function analyzeAnswerWithDecisions(params: {
  noun: NounEntry;
  caseKey: CaseKey;
  number: NumberKey;
  expectedForm: string;
  expectedEnding: string;
  userAnswer: string;
  inputMode: InputFormat;
  isExactMatch: boolean;
}): Promise<DecisionAnalysisResponse> {
  const response = await fetch('/api/analyze-answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lemma: params.noun.dictionaryForm,
      translation: params.noun.translation,
      declension: params.noun.declension,
      subtype: params.noun.subtype ?? null,
      gender: params.noun.gender,
      stem: params.noun.stem,
      caseName: params.caseKey,
      number: params.number,
      expectedForm: params.expectedForm,
      expectedEnding: params.expectedEnding,
      userAnswer: params.userAnswer,
      inputMode: params.inputMode,
      isExactMatch: params.isExactMatch,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & DecisionAnalysisResponse;
  if (!response.ok) {
    throw new Error(data.error || `Ошибка сервера (${response.status})`);
  }
  return data;
}

export async function evaluateSessionReadiness(stats: SessionStats): Promise<SessionReadinessResponse> {
  const total = stats.correct + stats.incorrect;
  const response = await fetch('/api/session-readiness', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stats: {
        correct: stats.correct,
        incorrect: stats.incorrect,
        total,
        accuracyPercent: total > 0 ? Math.round((stats.correct / total) * 100) : 0,
        byDeclension: stats.byDeclension,
      },
      recentMistakes: stats.recentMistakes.slice(0, 15).map((m) => ({
        lemma: m.lemma,
        declension: m.declension,
        subtype: m.subtype ?? null,
        caseKey: m.caseKey ?? null,
        number: m.number ?? null,
        userAnswer: m.userAnswer,
        expectedForm: m.expectedForm,
      })),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & SessionReadinessResponse;
  if (!response.ok) {
    throw new Error(data.error || `Ошибка сервера (${response.status})`);
  }
  return data;
}
