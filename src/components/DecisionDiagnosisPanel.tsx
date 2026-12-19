import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { ERROR_CATEGORY_LABELS } from '../data/grammar';
import type { DecisionAnalysisResponse } from '../data/types';

interface DecisionDiagnosisPanelProps {
  loading: boolean;
  error: string | null;
  result: DecisionAnalysisResponse | null;
  onRetry?: () => void;
}

export function DecisionDiagnosisPanel({
  loading,
  error,
  result,
  onRetry,
}: DecisionDiagnosisPanelProps) {
  if (loading) {
    return (
      <div className="mt-3 rounded-md border border-[#E2E6EC] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
        Анализируем характер ошибки и уровень усвоения…
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#F2C7C4] bg-[#FDF3F2] px-3.5 py-2.5 text-xs text-[#912018]"
      >
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 whitespace-nowrap font-medium underline underline-offset-2"
          >
            Повторить
          </button>
        )}
      </div>
    );
  }

  if (!result) return null;

  const category = result.errorCategory;
  const nearMiss = result.isNearMiss;
  const rubric = result.masteryRubric;

  return (
    <div className="mt-3 rounded-md border border-[#DCE2EA] bg-[#F8FAFC] p-3.5 text-xs text-[#334155]">
      <div className="mb-2 flex items-center gap-1.5 font-semibold text-[#1B365D]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {result.model === 'local-heuristic'
            ? 'Локальный разбор ответа'
            : 'Калиброванный разбор ответа'}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {category && (
          <div>
            <div className="text-[#64748B]">Тип ошибки</div>
            <div className="mt-0.5 font-semibold text-[#142030]">
              {ERROR_CATEGORY_LABELS[category.choice] ?? category.choice}
            </div>
            <div className="tabular-nums text-[11px] text-[#64748B]">
              Уверенность: {Math.round(category.confidence * 100)}%
            </div>
          </div>
        )}
        {nearMiss && (
          <div>
            <div className="text-[#64748B]">Похоже на опечатку / промах рядом</div>
            <div className="mt-0.5 tabular-nums font-semibold text-[#142030]">
              {Math.round(nearMiss.probability * 100)}%
            </div>
            <div className="text-[11px] text-[#64748B]">
              {nearMiss.probability >= 0.6 ? 'Незначительное расхождение' : 'Грамматическое расхождение'}
            </div>
          </div>
        )}
        {rubric && (
          <div>
            <div className="text-[#64748B]">Уровень усвоения формы</div>
            <div className="mt-0.5 tabular-nums font-semibold text-[#142030]">
              {rubric.score.toFixed(1)} / {rubric.maxScore}
            </div>
            <div className="text-[11px] text-[#64748B]">
              {rubric.score >= 2.5
                ? 'Уверенное знание'
                : rubric.score >= 1.5
                  ? 'Близко к верному'
                  : 'Требует повторения'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
