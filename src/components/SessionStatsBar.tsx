import { useState } from 'react';
import { AlertCircle, CheckCircle2, Compass, RotateCcw, XCircle } from 'lucide-react';
import { FOCUS_LABELS } from '../data/grammar';
import type { SessionReadinessResponse, SessionStats } from '../data/types';
import { evaluateSessionReadiness } from '../utils/decisionsApi';
import { getAccuracyPercent } from '../utils/declension';

interface SessionStatsBarProps {
  stats: SessionStats;
  practiceMistakesOnly: boolean;
  onStartMistakesPractice: () => void;
  onResetStats: () => void;
  onApplyRecommendedFocus: (focusKey: string) => void;
}

export function SessionStatsBar({
  stats,
  practiceMistakesOnly,
  onStartMistakesPractice,
  onResetStats,
  onApplyRecommendedFocus,
}: SessionStatsBarProps) {
  const [loading, setLoading] = useState(false);
  const [readiness, setReadiness] = useState<SessionReadinessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const total = stats.correct + stats.incorrect;
  const accuracy = getAccuracyPercent(stats);

  const handleEvaluate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await evaluateSessionReadiness(stats);
      setReadiness(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось получить оценку готовности.');
      setReadiness(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      aria-label="Статистика сессии"
      className="rounded-lg border border-[#E2E6EC] bg-white p-4"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0F6E56]" aria-hidden="true" />
            <span className="text-[#475569]">Верно:</span>
            <span className="tabular-nums font-semibold text-[#142030]">{stats.correct}</span>
          </div>
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-[#B42318]" aria-hidden="true" />
            <span className="text-[#475569]">Ошибок:</span>
            <span className="tabular-nums font-semibold text-[#142030]">{stats.incorrect}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#475569]">Точность:</span>
            <span className="tabular-nums font-semibold text-[#1B365D]">
              {total === 0 ? '—' : `${accuracy}%`}
            </span>
          </div>
          {stats.missedNounIds.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-[#7A3F04]">
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Слов с ошибками: {stats.missedNounIds.length}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={stats.missedNounIds.length === 0 || practiceMistakesOnly}
            onClick={onStartMistakesPractice}
            className="shrink-0 whitespace-nowrap rounded-md border border-[#1B365D] bg-[#F2F5FA] px-3 py-1.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#E8EEF6] disabled:cursor-not-allowed disabled:border-[#DCE2EA] disabled:bg-[#F6F7FA] disabled:text-[#94A3B8]"
          >
            Отработать ошибки{stats.missedNounIds.length > 0 ? ` (${stats.missedNounIds.length})` : ''}
          </button>

          <button
            type="button"
            disabled={total === 0 || loading}
            onClick={handleEvaluate}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#1B365D] hover:text-[#1B365D] disabled:cursor-not-allowed disabled:text-[#94A3B8]"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loading ? 'Оценка…' : 'Оценить готовность'}</span>
          </button>

          {total > 0 && (
            <button
              type="button"
              onClick={() => {
                setReadiness(null);
                setError(null);
                onResetStats();
              }}
              aria-label="Сбросить статистику"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F2F5FA] hover:text-[#142030]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Сбросить</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-md border border-[#F2C7C4] bg-[#FDF3F2] px-3 py-2 text-xs text-[#912018]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {readiness && (
        <div className="mt-3 border-t border-[#ECEFF4] pt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              {readiness.readinessLevel && (
                <div>
                  <span className="text-[#64748B]">Уровень готовности: </span>
                  <span className="tabular-nums font-semibold text-[#142030]">
                    {readiness.readinessLevel.score.toFixed(1)} / {readiness.readinessLevel.maxScore}
                  </span>
                </div>
              )}
              {readiness.readyForExam && (
                <div>
                  <span className="text-[#64748B]">Вероятность сдачи смешанного теста: </span>
                  <span className="tabular-nums font-semibold text-[#1B365D]">
                    {Math.round(readiness.readyForExam.probability * 100)}%
                  </span>
                </div>
              )}
              {readiness.recommendedFocus && (
                <div>
                  <span className="text-[#64748B]">Рекомендуемый фокус: </span>
                  <span className="font-semibold text-[#142030]">
                    {FOCUS_LABELS[readiness.recommendedFocus.choice] ?? readiness.recommendedFocus.choice}
                  </span>
                  <span className="ml-1 tabular-nums text-[#64748B]">
                    ({Math.round(readiness.recommendedFocus.confidence * 100)}%)
                  </span>
                </div>
              )}
            </div>

            {readiness.recommendedFocus && readiness.recommendedFocus.choice !== 'mixed_review' && (
              <button
                type="button"
                onClick={() => onApplyRecommendedFocus(readiness.recommendedFocus!.choice)}
                className="shrink-0 whitespace-nowrap rounded-md bg-[#E8EEF6] px-3 py-1.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#D8E3F2]"
              >
                Перейти к теме
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
