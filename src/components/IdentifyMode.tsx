import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, PlayCircle, XCircle } from 'lucide-react';
import { DECLENSION_ROMAN, SUBTYPE_META } from '../data/grammar';
import type { Declension3Subtype, DeclensionNumber, NounEntry } from '../data/types';
import { playFeedbackSound } from '../utils/audio';
import { checkDeclensionIdentification, type IdentifyCheckResult } from '../utils/declension';

interface IdentifyModeProps {
  noun: NounEntry | null;
  onResult: (noun: NounEntry, isCorrect: boolean, detail?: { userAnswer: string; expectedForm: string }) => void;
  onNext: () => void;
  onOpenTutorial: () => void;
}

const DECLENSIONS: DeclensionNumber[] = [1, 2, 3, 4, 5];
const SUBTYPES: Declension3Subtype[] = ['consonant', 'vowel', 'mixed'];

export function IdentifyMode({ noun, onResult, onNext, onOpenTutorial }: IdentifyModeProps) {
  const [selectedDecl, setSelectedDecl] = useState<DeclensionNumber | null>(null);
  const [selectedSubtype, setSelectedSubtype] = useState<Declension3Subtype | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<IdentifyCheckResult | null>(null);

  useEffect(() => {
    setSelectedDecl(null);
    setSelectedSubtype(null);
    setShowHint(false);
    setResult(null);
  }, [noun?.id]);

  if (!noun) {
    return (
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-10 text-center">
        <p className="text-base font-medium text-[#142030]">По выбранным фильтрам нет подходящих слов.</p>
        <p className="mt-1 text-sm text-[#64748B]">Измените или сбросьте фильтры выше, чтобы продолжить тренировку.</p>
      </div>
    );
  }

  const canCheck =
    selectedDecl !== null && (selectedDecl !== 3 || selectedSubtype !== null) && !result;

  const handleCheck = () => {
    if (!canCheck || selectedDecl === null) return;
    const check = checkDeclensionIdentification(noun, selectedDecl, selectedSubtype);
    setResult(check);
    playFeedbackSound(check.isCorrect ? 'correct' : 'incorrect');

    const expectedLabel =
      noun.declension === 3 && noun.subtype
        ? `III (${SUBTYPE_META[noun.subtype].shortLabel.toLowerCase()})`
        : `${DECLENSION_ROMAN[noun.declension]} скл.`;
    const userLabel =
      selectedDecl === 3 && selectedSubtype
        ? `III (${SUBTYPE_META[selectedSubtype].shortLabel.toLowerCase()})`
        : `${DECLENSION_ROMAN[selectedDecl]} скл.`;

    onResult(noun, check.isCorrect, {
      userAnswer: userLabel,
      expectedForm: expectedLabel,
    });
  };

  return (
    <section
      aria-label="Режим: Определи склонение"
      className="overflow-x-hidden rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8"
    >
      <div key={noun.id} className="animate-task-swipe mx-auto max-w-2xl">
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={onOpenTutorial}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
          >
            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Туториал</span>
          </button>
        </div>

        <div className="text-center">
          <div className="text-xs font-medium text-[#64748B]">
            Определите склонение по форме Genetīvus singulāris
          </div>
          <div className="font-latin mt-4 text-3xl font-semibold tracking-tight text-[#142030] sm:text-4xl">
            {noun.dictionaryForm}
          </div>
          <div className="mt-2 text-lg text-[#475569]">{noun.translation}</div>
          {result && noun.exceptionLabel && (
            <div className="mt-2 text-xs font-medium text-[#9A5006]">{noun.exceptionLabel}</div>
          )}
        </div>

        {/* Declension selection */}
        <div className="mt-8">
          <div className="mb-2.5 text-xs font-semibold text-[#475569]">Выберите склонение:</div>
          <div className="grid grid-cols-5 gap-2" role="group" aria-label="Номер склонения">
            {DECLENSIONS.map((d) => {
              const selected = selectedDecl === d;
              let cls =
                'border-[#DCE2EA] bg-white text-[#142030] hover:border-[#1B365D] hover:bg-[#F2F5FA]';
              if (result) {
                if (d === noun.declension) {
                  cls = 'border-[#0F6E56] bg-[#EDF7F4] text-[#0B5240]';
                } else if (selected && d !== noun.declension) {
                  cls = 'border-[#B42318] bg-[#FDF3F2] text-[#912018]';
                } else {
                  cls = 'border-[#E2E6EC] bg-[#F8FAFC] text-[#94A3B8]';
                }
              } else if (selected) {
                cls = 'border-[#1B365D] bg-[#1B365D] text-white';
              }

              return (
                <button
                  key={d}
                  type="button"
                  disabled={Boolean(result)}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedDecl(d);
                    if (d !== 3) setSelectedSubtype(null);
                  }}
                  className={`min-h-12 rounded-lg border px-2 py-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] disabled:cursor-default ${cls}`}
                >
                  <div className="font-latin text-lg font-semibold leading-none">
                    {DECLENSION_ROMAN[d]}
                  </div>
                  <div className={`mt-1 text-[11px] ${selected && !result ? 'text-white/80' : 'text-[#64748B]'}`}>
                    скл.
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* III Declension subtype selection */}
        {(selectedDecl === 3 || (result && noun.declension === 3)) && (
          <div className="mt-5">
            <div className="mb-2.5 text-xs font-semibold text-[#475569]">
              Уточните тип III склонения:
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="group" aria-label="Тип III склонения">
              {SUBTYPES.map((st) => {
                const selected = selectedSubtype === st;
                let cls =
                  'border-[#DCE2EA] bg-white text-[#142030] hover:border-[#1B365D] hover:bg-[#F2F5FA]';
                if (result && noun.declension === 3) {
                  if (st === noun.subtype) {
                    cls = 'border-[#0F6E56] bg-[#EDF7F4] text-[#0B5240]';
                  } else if (selected && st !== noun.subtype) {
                    cls = 'border-[#B42318] bg-[#FDF3F2] text-[#912018]';
                  } else {
                    cls = 'border-[#E2E6EC] bg-[#F8FAFC] text-[#94A3B8]';
                  }
                } else if (selected) {
                  cls = 'border-[#1B365D] bg-[#E8EEF6] text-[#1B365D]';
                }

                return (
                  <button
                    key={st}
                    type="button"
                    disabled={Boolean(result)}
                    aria-pressed={selected}
                    onClick={() => setSelectedSubtype(st)}
                    className={`rounded-lg border px-3 py-3 text-left transition-colors disabled:cursor-default ${cls}`}
                  >
                    <div className="text-sm font-semibold">{SUBTYPE_META[st].shortLabel}</div>
                    <div className="mt-0.5 font-mono text-[11px] opacity-80">
                      Abl. {SUBTYPE_META[st].ablSg} · Gen. pl. {SUBTYPE_META[st].genPl}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Hint box (no spoiler of exact declension answer) */}
        {showHint && !result && (
          <div className="mt-5 rounded-lg border border-[#F0D5B2] bg-[#FDF7EE] p-4 text-sm text-[#6E3A05]">
            <div className="font-semibold">Подсказка</div>
            <p className="mt-1 leading-relaxed">
              Посмотрите на вторую форму (Gen. sg.):{' '}
              <span className="font-latin font-semibold">{noun.genSg}</span>. Сравните её окончание с признаками
              склонений: <span className="font-mono text-xs">-ae</span> (I),{' '}
              <span className="font-mono text-xs">-ī</span> (II),{' '}
              <span className="font-mono text-xs">-is</span> (III),{' '}
              <span className="font-mono text-xs">-ūs</span> (IV),{' '}
              <span className="font-mono text-xs">-ēī/-eī</span> (V). Чистая основа слова:{' '}
              <span className="font-latin font-semibold">{noun.stem}-</span>.
            </p>
          </div>
        )}

        {/* Feedback */}
        {result && (
          <div
            role="status"
            className={`mt-6 rounded-lg border p-4 text-sm ${
              result.isCorrect
                ? 'border-[#B6DDD1] bg-[#EDF7F4] text-[#0B5240]'
                : 'border-[#F2C7C4] bg-[#FDF3F2] text-[#912018]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {result.isCorrect ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <div>
                <div className="font-semibold">
                  {result.isCorrect
                    ? 'Верно!'
                    : `Ошибка. Правильный ответ: ${DECLENSION_ROMAN[noun.declension]} склонение${
                        noun.declension === 3 && noun.subtype
                          ? ` (${SUBTYPE_META[noun.subtype].shortLabel.toLowerCase()} тип)`
                          : ''
                      }`}
                </div>
                <p className="mt-1 leading-relaxed opacity-95">{result.explanation}</p>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEFF4] pt-5">
          <button
            type="button"
            disabled={Boolean(result)}
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] transition-colors hover:border-[#B6C2D4] hover:text-[#142030] disabled:opacity-50"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>{showHint ? 'Скрыть подсказку' : 'Подсказка'}</span>
          </button>

          <div className="flex items-center gap-2">
            {!result ? (
              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheck}
                className="shrink-0 whitespace-nowrap rounded-md bg-[#1B365D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F1E33] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
              >
                Проверить
              </button>
            ) : (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#1B365D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F1E33]"
              >
                <span>Следующее слово</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
