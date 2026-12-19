import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, HelpCircle, PlayCircle, ScanSearch, XCircle } from 'lucide-react';
import { CASES, DECLENSION_ROMAN, SUBTYPE_META } from '../data/grammar';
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

interface BlitzModeProps {
  prompt: { noun: NounEntry; caseKey: CaseKey; number: NumberKey } | null;
  inputFormat: InputFormat;
  onInputFormatChange: (fmt: InputFormat) => void;
  onResult: (
    noun: NounEntry,
    isCorrect: boolean,
    detail: { caseKey: CaseKey; number: NumberKey; userAnswer: string; expectedForm: string }
  ) => void;
  onNext: () => void;
  onOpenTutorial: () => void;
}

export function BlitzMode({
  prompt,
  inputFormat,
  onInputFormatChange,
  onResult,
  onNext,
  onOpenTutorial,
}: BlitzModeProps) {
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<FormCheckResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<DecisionAnalysisResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAnswer('');
    setResult(null);
    setShowHint(false);
    setAnalysisLoading(false);
    setAnalysisError(null);
    setAnalysisResult(null);
    inputRef.current?.focus();
  }, [prompt?.noun.id, prompt?.caseKey, prompt?.number]);

  if (!prompt) {
    return (
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-10 text-center">
        <p className="text-base font-medium text-[#142030]">По выбранным фильтрам нет подходящих слов.</p>
        <p className="mt-1 text-sm text-[#64748B]">Измените или сбросьте фильтры выше, чтобы продолжить блиц.</p>
      </div>
    );
  }

  const { noun, caseKey, number } = prompt;
  const entry = noun.forms[number][caseKey];
  const meta = CASES[caseKey];
  const usesStem = inputFormat === 'ending' && formUsesStemPrefix(noun, entry);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (result && !result.isAttentionWarning) {
      onNext();
      return;
    }
    if (!answer.trim()) return;

    const checked = checkNounForm(noun, caseKey, number, answer, inputFormat);
    setResult(checked);
    if (checked.isAttentionWarning) {
      // Do not count as an error; give soft attention chime and let user retype full word
      playFeedbackSound('warning');
      inputRef.current?.focus();
      return;
    }
    playFeedbackSound(checked.isCorrect ? 'correct' : 'incorrect');
    onResult(noun, checked.isCorrect, {
      caseKey,
      number,
      userAnswer: answer.trim(),
      expectedForm: entry.form ?? '',
    });
  };

  const handleAnalyze = async () => {
    if (!entry.form || !answer.trim()) return;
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
        userAnswer: answer,
        inputMode: inputFormat,
        isExactMatch: Boolean(result?.isCorrect),
      });
      setAnalysisResult(res);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Ошибка анализа ответа.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  const promptKey = `${noun.id}:${number}:${caseKey}`;
  const isLockedResult = Boolean(result && !result.isAttentionWarning);

  return (
    <section
      aria-label="Режим: Блиц по падежам"
      className="overflow-x-hidden rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8"
    >
      <div key={promptKey} className="animate-task-swipe mx-auto max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFF4] pb-4">
          <div className="text-xs font-medium text-[#64748B]">
            <span>{DECLENSION_ROMAN[noun.declension]} склонение</span>
            {noun.subtype && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{SUBTYPE_META[noun.subtype].shortLabel} тип</span>
              </>
            )}
            <span aria-hidden="true"> · </span>
            <span>род: {noun.gender}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenTutorial}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
            >
              <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Туториал</span>
            </button>
            <div className="inline-flex rounded-lg bg-[#F2F5FA] p-1" role="group" aria-label="Формат ввода блиц-режима">
            <button
              type="button"
              aria-pressed={inputFormat === 'full'}
              onClick={() => {
                onInputFormatChange('full');
                setResult(null);
                setAnswer('');
              }}
              className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                inputFormat === 'full' ? 'bg-white text-[#1B365D] shadow-sm' : 'text-[#475569]'
              }`}
            >
              Целиком
            </button>
            <button
              type="button"
              aria-pressed={inputFormat === 'ending'}
              onClick={() => {
                onInputFormatChange('ending');
                setResult(null);
                setAnswer('');
              }}
              className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                inputFormat === 'ending' ? 'bg-white text-[#1B365D] shadow-sm' : 'text-[#475569]'
              }`}
            >
              Окончание
            </button>
            </div>
          </div>
        </div>

        {/* Target Word */}
        <div className="mt-6 text-center">
          <div className="font-latin text-3xl font-semibold text-[#142030] sm:text-4xl">
            {noun.dictionaryForm}
          </div>
          <div className="mt-1.5 text-lg text-[#475569]">{noun.translation}</div>
          {noun.exceptionLabel && (
            <div className="mt-1.5 text-xs font-medium text-[#9A5006]">{noun.exceptionLabel}</div>
          )}
        </div>

        {/* Target Case & Number Prompt */}
        <div className="mt-6 rounded-lg border border-[#DCE2EA] bg-[#F2F5FA] px-5 py-4 text-center">
          <div className="text-xs font-medium text-[#475569]">Образуйте форму:</div>
          <div className="font-latin mt-1 text-xl font-semibold text-[#1B365D] sm:text-2xl">
            {meta.latin} · {number === 'sg' ? 'Singulāris' : 'Plūrālis'}
          </div>
          <div className="mt-1 text-sm font-medium text-[#334155]">
            {meta.russianName} ({meta.russianShort} — {meta.questions}) ·{' '}
            {number === 'sg' ? 'Единственное число' : 'Множественное число'}
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="blitz-answer-input" className="sr-only">
            Ваш ответ
          </label>
          <div
            className={`flex items-center overflow-hidden rounded-lg border transition-colors ${
              result
                ? result.isAttentionWarning
                  ? 'border-[#D97706] bg-[#FFFBEB] focus-within:ring-2 focus-within:ring-[#D97706]/20'
                  : result.isCorrect
                    ? 'border-[#0F6E56] bg-[#F2FBF8]'
                    : 'border-[#B42318] bg-[#FDF3F2]'
                : 'border-[#CBD5E1] bg-white focus-within:border-[#1B365D] focus-within:ring-2 focus-within:ring-[#1B365D]/15'
            }`}
          >
            {usesStem && (
              <span className="font-latin select-none border-r border-[#E2E6EC] bg-[#F2F5FA] px-3.5 py-3 text-lg font-medium text-[#475569] sm:px-4">
                {noun.stem}-
              </span>
            )}
            <input
              ref={inputRef}
              id="blitz-answer-input"
              type="text"
              value={answer}
              readOnly={isLockedResult}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={
                usesStem
                  ? 'Окончание (напр., -em)'
                  : 'Введите форму слова'
              }
              onChange={(e) => {
                setAnswer(e.target.value);
                if (result?.isAttentionWarning) {
                  setResult(null);
                }
              }}
              className="font-latin w-full min-w-0 bg-transparent px-3.5 py-3 text-lg text-[#142030] placeholder:font-sans placeholder:text-sm placeholder:text-[#94A3B8] focus:outline-none sm:px-4"
            />
          </div>

          {showHint && !result && (
            <div className="mt-4 rounded-lg border border-[#F0D5B2] bg-[#FDF7EE] p-4 text-sm text-[#6E3A05]">
              <div className="font-semibold">Подсказка</div>
              <p className="mt-1 leading-relaxed">
                Основа слова: <span className="font-latin font-semibold">{noun.stem}-</span>. {noun.ruleHint}
              </p>
            </div>
          )}

          {result && (
            <div
              role="status"
              className={`animate-expand-in mt-4 rounded-lg border p-4 text-sm ${
                result.isAttentionWarning
                  ? 'border-[#F0D5B2] bg-[#FFFBEB] text-[#7A3F04]'
                  : result.isCorrect
                    ? 'border-[#B6DDD1] bg-[#EDF7F4] text-[#0B5240]'
                    : 'border-[#F2C7C4] bg-[#FDF3F2] text-[#912018]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.isAttentionWarning ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                ) : result.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                )}
                <div className="w-full">
                  <div className="font-semibold">
                    {result.isAttentionWarning ? (
                      'Внимательнее!'
                    ) : result.isCorrect ? (
                      <>
                        Верно!{' '}
                        <span className="font-latin font-semibold">
                          {entry.form}
                        </span>
                        {result.missingMacrons && (
                          <span className="ml-1.5 font-normal opacity-90">
                            (засчитано без макронов)
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        Ошибка. Правильная форма:{' '}
                        <span className="font-latin font-semibold">{entry.form}</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed opacity-95">{result.explanation}</p>

                  {!result.isCorrect && !result.isAttentionWarning && (
                    <div className="mt-3">
                      <button
                        type="button"
                        disabled={analysisLoading}
                        onClick={handleAnalyze}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5B8B4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#F2F5FA] disabled:opacity-60"
                      >
                        <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{analysisLoading ? 'Анализ…' : 'Разобрать ошибку'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <DecisionDiagnosisPanel
            loading={analysisLoading}
            error={analysisError}
            result={analysisResult}
            onRetry={handleAnalyze}
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEFF4] pt-5">
            <button
              type="button"
              disabled={isLockedResult}
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] transition-colors hover:border-[#B6C2D4] hover:text-[#142030] disabled:opacity-50"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>{showHint ? 'Скрыть подсказку' : 'Подсказка'}</span>
            </button>

            <div className="flex items-center gap-2">
              {!isLockedResult ? (
                <button
                  type="submit"
                  disabled={!answer.trim()}
                  className="shrink-0 whitespace-nowrap rounded-md bg-[#1B365D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F1E33] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
                >
                  Проверить
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#1B365D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F1E33]"
                >
                  <span>Следующий вопрос</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
