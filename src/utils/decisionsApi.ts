import type {
  CaseKey,
  DecisionAnalysisResponse,
  InputFormat,
  NounEntry,
  NumberKey,
  SessionReadinessResponse,
  SessionStats,
} from '../data/types';
import { analyzeAnswerLocally, evaluateSessionLocally } from './localAnalysis';

function isStaticHostFallbackResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') ?? '';
  return (
    response.status === 404 ||
    response.status === 405 ||
    response.status === 501 ||
    (response.ok && !contentType.includes('application/json'))
  );
}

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
  try {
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

    if (isStaticHostFallbackResponse(response)) {
      return analyzeAnswerLocally(params);
    }

    const data = (await response.json().catch(() => null)) as
      | ({ error?: string } & DecisionAnalysisResponse)
      | null;
    if (!data) {
      return analyzeAnswerLocally(params);
    }
    if (!response.ok) {
      throw new Error(data.error || `Ошибка сервера (${response.status})`);
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError) {
      // Offline / static host without backend server
      return analyzeAnswerLocally(params);
    }
    throw err;
  }
}

export async function evaluateSessionReadiness(
  stats: SessionStats
): Promise<SessionReadinessResponse> {
  const total = stats.correct + stats.incorrect;
  try {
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

    if (isStaticHostFallbackResponse(response)) {
      return evaluateSessionLocally(stats);
    }

    const data = (await response.json().catch(() => null)) as
      | ({ error?: string } & SessionReadinessResponse)
      | null;
    if (!data) {
      return evaluateSessionLocally(stats);
    }
    if (!response.ok) {
      throw new Error(data.error || `Ошибка сервера (${response.status})`);
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError) {
      // Offline / static host without backend server
      return evaluateSessionLocally(stats);
    }
    throw err;
  }
}
