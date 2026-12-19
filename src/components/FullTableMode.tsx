import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  PlayCircle,
  RotateCcw,
  ScanSearch,
  XCircle,
} from 'lucide-react';
import { CASE_ORDER, CASES, DECLENSION_ROMAN, SUBTYPE_META } from '../data/grammar';
import type {
  CaseKey,
  DecisionAnalysisResponse,
  InputFormat,
  NounEntry,
  NumberKey,
} from '../data/types';
import { playFeedbackSound } from '../utils/audio';
import { analyzeAnswerWithDecisions } from '../utils/decisionsApi';
import { checkNounForm, formUsesStemPrefix, type FormCheckResult } from '../utils/declension';
import { DecisionDiagnosisPanel } from './DecisionDiagnosisPanel';

interface FullTableModeProps {
  noun: NounEntry | null;
  inputFormat: InputFormat;
  onInputFormatChange: (fmt: InputFormat) => void;
  onResult: (
    noun: NounEntry,
    isCorrect: boolean,
    detail?: { caseKey: CaseKey; number: NumberKey; userAnswer: string; expectedForm: string }
  ) => void;
  onNext: () => void;
  onOpenTutorial: () => void;
}

type CellKey = `${NumberKey}:${CaseKey}`;

export function FullTableMode({
  noun,
  inputFormat,
  onInputFormatChange,
  onResult,
  onNext,
  onOpenTutorial,
}: FullTableModeProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, FormCheckResult> | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [selectedCell, setSelectedCell] = useState<CellKey | null>(null);
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<DecisionAnalysisResponse | null>(null);

  useEffect(() => {
    setValues({});
    setChecked(null);
    setShowHint(false);
    setRevealed(false);
    setSelectedCell(null);
    setExpandedExplanations({});
    setAnalysisError(null);
    setAnalysisResult(null);
  }, [noun?.id]);

  if (!noun) {
    return (
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-10 text-center">
        <p className="text-base font-medium text-[#142030]">По выбранным фильтрам нет подходящих слов.</p>
        <p className="mt-1 text-sm text-[#64748B]">Измените или сбросьте фильтры выше, чтобы продолжить.</p>
      </div>
    );
  }

  const handleCheckAll = () => {
    const results: Record<string, FormCheckResult> = {};
    let firstMistake: { caseKey: CaseKey; number: NumberKey; userAnswer: string; expectedForm: string } | null = null;
    let firstWarning: CellKey | null = null;
    let allCorrect = true;
    let mistakeCount = 0;
    let warningCount = 0;

    for (const number of ['sg', 'pl'] as NumberKey[]) {
      for (const caseKey of CASE_ORDER) {
        const key: CellKey = `${number}:${caseKey}`;
        const entry = noun.forms[number][caseKey];
        if (!entry.form) continue;
        const raw = values[key] ?? '';
        const res = checkNounForm(noun, caseKey, number, raw, inputFormat);
        results[key] = res;
        if (res.isAttentionWarning) {
          allCorrect = false;
          warningCount++;
          if (!firstWarning) firstWarning = key;
        } else if (!res.isCorrect) {
          allCorrect = false;
          mistakeCount++;
          if (!firstMistake) {
            firstMistake = {
              caseKey,
              number,
              userAnswer: raw.trim() || '(пусто)',
              expectedForm: entry.form,
            };
          }
        }
      }
    }

    setChecked(results);
    setExpandedExplanations({});
    setSelectedCell(
      firstMistake ? `${firstMistake.number}:${firstMistake.caseKey}` : firstWarning
    );
    setAnalysisResult(null);
    setAnalysisError(null);

    if (allCorrect) {
      playFeedbackSound('correct');
      onResult(noun, true);
    } else if (mistakeCount === 0 && warningCount > 0) {
      // Do not record an error when user entered valid endings instead of full words
      playFeedbackSound('warning');
    } else if (firstMistake) {
      playFeedbackSound('incorrect');
      onResult(noun, false, {
        ...firstMistake,
        userAnswer: `${firstMistake.userAnswer} (ошибок в таблице: ${mistakeCount})`,
      });
    }
  };

  const handleReveal = () => {
    const filled: Record<string, string> = {};
    const autoResults: Record<string, FormCheckResult> = {};
    for (const number of ['sg', 'pl'] as NumberKey[]) {
      for (const caseKey of CASE_ORDER) {
        const entry = noun.forms[number][caseKey];
        const key: CellKey = `${number}:${caseKey}`;
        if (!entry.form) continue;
        const usesStem = inputFormat === 'ending' && formUsesStemPrefix(noun, entry);
        filled[key] = usesStem ? entry.ending : entry.form;
        autoResults[key] = checkNounForm(noun, caseKey, number, filled[key], inputFormat);
      }
    }
    setValues(filled);
    setChecked(autoResults);
    setRevealed(true);
  };

  const handleAnalyzeCell = async (number: NumberKey, caseKey: CaseKey) => {
    const entry = noun.forms[number][caseKey];
    if (!entry.form) return;
    const key: CellKey = `${number}:${caseKey}`;
    const raw = values[key] ?? '';
    if (!raw.trim()) {
      setAnalysisError('Сначала введите свой вариант формы в эту ячейку, чтобы выполнить разбор.');
      return;
    }

    setSelectedCell(key);
    setAnalysisLoading(true);
    setAnalysisError(null);
    setAnalysisResult(null);
    try {
      const res = await analyzeAnswerWithDecisions({
        noun,
        caseKey,
        number,
        expectedForm: entry.form,
        expectedEnding: entry.ending,
        userAnswer: raw,
        inputMode: inputFormat,
        isExactMatch: Boolean(checked?.[key]?.isCorrect),
      });
      setAnalysisResult(res);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Ошибка анализа ответа.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  const summaryCounts = checked
    ? Object.values(checked).reduce(
        (acc, item) => ({
          total: acc.total + 1,
          correct: acc.correct + (item.isCorrect ? 1 : 0),
          warnings: acc.warnings + (item.isAttentionWarning ? 1 : 0),
        }),
        { total: 0, correct: 0, warnings: 0 }
      )
    : null;

  const selectedCellParts = selectedCell ? (selectedCell.split(':') as [NumberKey, CaseKey]) : null;
  const selectedCellCheck = selectedCell && checked ? checked[selectedCell] : null;

  return (
    <section
      aria-label="Режим: Полное склонение"
      className="overflow-x-hidden rounded-xl border border-[#E2E6EC] bg-white p-5 sm:p-7"
    >
      <div key={noun.id} className="animate-task-swipe">
      {/* Noun header & input format switch */}
      <div className="flex flex-col gap-4 border-b border-[#ECEFF4] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#64748B]">
            <span>{DECLENSION_ROMAN[noun.declension]} склонение</span>
            {noun.subtype && (
              <>
                <span aria-hidden="true">·</span>
                <span>{SUBTYPE_META[noun.subtype].label}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>род: {noun.gender}</span>
            {noun.exceptionLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#9A5006]">{noun.exceptionLabel}</span>
              </>
            )}
          </div>
          <h2 className="font-latin mt-1.5 text-2xl font-semibold text-[#142030] sm:text-3xl">
            {noun.dictionaryForm}
          </h2>
          <p className="mt-0.5 text-base text-[#475569]">{noun.translation}</p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenTutorial}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
            >
              <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Туториал</span>
            </button>
          </div>
          <div
            className="inline-flex rounded-lg bg-[#F2F5FA] p-1"
            role="group"
            aria-label="Формат ввода"
          >
            <button
              type="button"
              aria-pressed={inputFormat === 'full'}
              onClick={() => {
                onInputFormatChange('full');
                setChecked(null);
                setValues({});
              }}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                inputFormat === 'full'
                  ? 'bg-white text-[#1B365D] shadow-sm'
                  : 'text-[#475569] hover:text-[#142030]'
              }`}
            >
              Слово целиком
            </button>
            <button
              type="button"
              aria-pressed={inputFormat === 'ending'}
              onClick={() => {
                onInputFormatChange('ending');
                setChecked(null);
                setValues({});
              }}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                inputFormat === 'ending'
                  ? 'bg-white text-[#1B365D] shadow-sm'
                  : 'text-[#475569] hover:text-[#142030]'
              }`}
            >
              Только окончание
            </button>
          </div>
        </div>
      </div>

      {/* Hint box */}
      {showHint && (
        <div className="mt-4 rounded-lg border border-[#F0D5B2] bg-[#FDF7EE] p-4 text-sm text-[#6E3A05]">
          <div className="font-semibold">Подсказка: основа и ключевое правило</div>
          <p className="mt-1 leading-relaxed">
            Основа слова: <span className="font-latin font-semibold">{noun.stem}-</span>. {noun.ruleHint}
          </p>
        </div>
      )}

      {/* Declension 6 x 2 Table */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DCE2EA] bg-[#F8FAFC] text-[#1B365D]">
              <th className="w-[34%] px-3 py-3 text-xs font-semibold">
                Падеж (русский аналог — вопросы)
              </th>
              <th className="w-[33%] px-3 py-3 text-xs font-semibold">
                Singulāris (Единственное число)
              </th>
              <th className="w-[33%] px-3 py-3 text-xs font-semibold">
                Plūrālis (Множественное число)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEFF4]">
            {CASE_ORDER.map((caseKey) => {
              const meta = CASES[caseKey];
              return (
                <tr key={caseKey} className="align-top">
                  <td className="px-3 py-3 pr-4">
                    <div className="font-latin font-semibold text-[#142030]">
                      {meta.latin} ({meta.shortLatin})
                    </div>
                    <div className="mt-0.5 text-xs text-[#64748B]">
                      {meta.russianShort} — {meta.questions}
                    </div>
                  </td>

                  {(['sg', 'pl'] as NumberKey[]).map((number) => {
                    const key: CellKey = `${number}:${caseKey}`;
                    const entry = noun.forms[number][caseKey];

                    if (!entry.form) {
                      return (
                        <td key={key} className="px-3 py-3 text-xs text-[#94A3B8]">
                          <div className="rounded-md bg-[#F6F7FA] px-3 py-2 italic">
                            — (не употребляется)
                          </div>
                        </td>
                      );
                    }

                    const usesStem = inputFormat === 'ending' && formUsesStemPrefix(noun, entry);
                    const cellRes = checked?.[key];
                    const val = values[key] ?? '';

                    let inputStateCls =
                      'border-[#CFD7E2] bg-white focus-within:border-[#1B365D] focus-within:ring-2 focus-within:ring-[#1B365D]/15';
                    if (cellRes) {
                      if (cellRes.isAttentionWarning) {
                        inputStateCls = 'border-[#D97706] bg-[#FFFBEB] focus-within:ring-2 focus-within:ring-[#D97706]/20';
                      } else {
                        inputStateCls = cellRes.isCorrect
                          ? 'border-[#0F6E56] bg-[#F2FBF8]'
                          : 'border-[#B42318] bg-[#FDF3F2]';
                      }
                    }

                    return (
                      <td key={key} className="px-3 py-2.5">
                        <div
                          className={`flex items-center overflow-hidden rounded-md border transition-colors ${inputStateCls}`}
                        >
                          {usesStem && (
                            <span className="font-latin select-none border-r border-[#E2E6EC] bg-[#F2F5FA] px-2.5 py-2 text-sm text-[#475569]">
                              {noun.stem}-
                            </span>
                          )}
                          <input
                            type="text"
                            value={val}
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-label={`${meta.latin} ${number === 'sg' ? 'Singularis' : 'Pluralis'}`}
                            placeholder={usesStem ? 'окончание' : 'форма'}
                            onChange={(e) => {
                              setValues((prev) => ({ ...prev, [key]: e.target.value }));
                              if (checked && checked[key]) {
                                setChecked((prev) => {
                                  if (!prev) return null;
                                  const next = { ...prev };
                                  delete next[key];
                                  return next;
                                });
                              }
                            }}
                            className="font-latin w-full min-w-0 bg-transparent px-2.5 py-2 text-sm text-[#142030] placeholder:font-sans placeholder:text-xs placeholder:text-[#94A3B8] focus:outline-none"
                          />
                        </div>

                        {cellRes && (
                          <div className="mt-1.5 flex flex-wrap items-start justify-between gap-1 text-xs">
                            {cellRes.isCorrect ? (
                              <span className="inline-flex items-center gap-1 text-[#0F6E56]">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {cellRes.missingMacrons ? (
                                    <>
                                      Верно · эталон:{' '}
                                      <strong className="font-latin">{entry.form}</strong>
                                    </>
                                  ) : cellRes.usedAlternate ? (
                                    <>
                                      Допустимо ({cellRes.matchedForm})
                                    </>
                                  ) : (
                                    'Верно'
                                  )}
                                </span>
                              </span>
                            ) : cellRes.isAttentionWarning ? (
                              <span className="inline-flex items-start gap-1 font-medium text-[#9A5006]">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  <strong>Внимательнее!</strong> Нужно ввести слово целиком
                                </span>
                              </span>
                            ) : (
                              <div className="flex w-full flex-col gap-1">
                                <span className="inline-flex items-center gap-1 font-medium text-[#B42318]">
                                  <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>
                                    Эталон:{' '}
                                    <strong className="font-latin">{entry.form}</strong>
                                  </span>
                                </span>
                                <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                                  <button
                                    type="button"
                                    aria-expanded={Boolean(expandedExplanations[key])}
                                    onClick={() => {
                                      setExpandedExplanations((prev) => ({
                                        ...prev,
                                        [key]: !prev[key],
                                      }));
                                      setSelectedCell(key);
                                    }}
                                    className="cursor-pointer font-semibold text-[#1B365D] underline decoration-[#9BB0CC] underline-offset-2 hover:text-[#0F1E33] hover:decoration-[#1B365D]"
                                  >
                                    {expandedExplanations[key] ? 'Скрыть пояснение' : 'Пояснение'}
                                  </button>
                                  {val.trim() && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExpandedExplanations((prev) => ({
                                          ...prev,
                                          [key]: true,
                                        }));
                                        handleAnalyzeCell(number, caseKey);
                                      }}
                                      className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#475569] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#1B365D]"
                                    >
                                      <ScanSearch className="h-3 w-3" aria-hidden="true" />
                                      <span>Разобрать</span>
                                    </button>
                                  )}
                                </div>
                                {expandedExplanations[key] && (
                                  <div
                                    role="region"
                                    aria-label={`Пояснение для ${meta.latin} ${number === 'sg' ? 'Singularis' : 'Pluralis'}`}
                                    className="animate-expand-in mt-1.5 rounded-md border border-[#F2C7C4] bg-[#FDF3F2] px-2.5 py-2 text-[11px] leading-relaxed text-[#7A1D15]"
                                  >
                                    {cellRes.explanation}
                                    {selectedCell === key && (
                                      <DecisionDiagnosisPanel
                                        loading={analysisLoading}
                                        error={analysisError}
                                        result={analysisResult}
                                      />
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected error rule note + Gemini Decision 2 panel */}
      {checked && summaryCounts && (
        <div className="mt-5 rounded-lg border border-[#E2E6EC] bg-[#FAFBFD] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-[#142030]">
              Результат таблицы:{' '}
              <span
                className={
                  summaryCounts.correct === summaryCounts.total
                    ? 'text-[#0F6E56]'
                    : summaryCounts.warnings > 0 &&
                        summaryCounts.correct + summaryCounts.warnings === summaryCounts.total
                      ? 'text-[#9A5006]'
                      : 'text-[#B42318]'
                }
              >
                {summaryCounts.correct} из {summaryCounts.total}
              </span>
              {summaryCounts.warnings > 0 && (
                <span className="ml-2 text-xs font-medium text-[#9A5006]">
                  · Внимательнее! ({summaryCounts.warnings} не засчитано как ошибка)
                </span>
              )}
              {revealed && (
                <span className="ml-2 text-xs font-normal text-[#64748B]">
                  (эталонные формы показаны)
                </span>
              )}
            </div>
            <div className="text-xs text-[#64748B]">
              Долготы (макроны), регистр и лишние пробелы при проверке не считаются ошибкой.
            </div>
          </div>

          {selectedCellParts &&
            selectedCellCheck &&
            selectedCellCheck.isAttentionWarning && (
              <div className="animate-expand-in mt-3 rounded-md border border-[#F0D5B2] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#7A3F04]">
                <div className="font-semibold">
                  Внимательнее! {CASES[selectedCellParts[1]].latin}{' '}
                  {selectedCellParts[0] === 'sg' ? 'Singulāris' : 'Plūrālis'}
                </div>
                <p className="mt-1 leading-relaxed">{selectedCellCheck.explanation}</p>
              </div>
            )}

          {selectedCellParts &&
            selectedCellCheck &&
            !selectedCellCheck.isCorrect &&
            !selectedCellCheck.isAttentionWarning &&
            !expandedExplanations[selectedCell ?? ''] && (
              <div className="animate-expand-in mt-3 rounded-md border border-[#F2C7C4] bg-[#FDF3F2] px-3.5 py-2.5 text-xs text-[#7A1D15]">
                <div className="font-semibold">
                  {CASES[selectedCellParts[1]].latin}{' '}
                  {selectedCellParts[0] === 'sg' ? 'Singulāris' : 'Plūrālis'} (
                  {CASES[selectedCellParts[1]].russianShort}) —{' '}
                  <span className="font-latin">{selectedCellCheck.matchedForm}</span>
                </div>
                <p className="mt-1 leading-relaxed">{selectedCellCheck.explanation}</p>
              </div>
            )}

          {!expandedExplanations[selectedCell ?? ''] && (
            <DecisionDiagnosisPanel
              loading={analysisLoading}
              error={analysisError}
              result={analysisResult}
            />
          )}
        </div>
      )}

      {/* Action bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEFF4] pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] transition-colors hover:border-[#B6C2D4] hover:text-[#142030]"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>{showHint ? 'Скрыть подсказку' : 'Подсказка'}</span>
          </button>

          <button
            type="button"
            onClick={handleReveal}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] transition-colors hover:border-[#B6C2D4] hover:text-[#142030]"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Показать ответы</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setValues({});
              setChecked(null);
              setRevealed(false);
              setSelectedCell(null);
              setAnalysisResult(null);
              setAnalysisError(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-[#64748B] transition-colors hover:bg-[#F2F5FA] hover:text-[#142030]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Очистить</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCheckAll}
            className="shrink-0 whitespace-nowrap rounded-md bg-[#1B365D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F1E33]"
          >
            Проверить таблицу
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#1B365D] bg-white px-4 py-2 text-sm font-semibold text-[#1B365D] transition-colors hover:bg-[#F2F5FA]"
          >
            <span>Следующее</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      </div>
    </section>
  );
}
