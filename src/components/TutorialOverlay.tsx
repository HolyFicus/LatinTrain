import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  ScanSearch,
  X,
  XCircle,
} from 'lucide-react';
import type { TutorialMode } from '../data/types';

interface TutorialOverlayProps {
  mode: TutorialMode | null;
  variant: 'fullscreen' | 'modal';
  onClose: () => void;
  onContinue: () => void;
}

interface StepInfo {
  title: string;
  caption: string;
  buttonExplain: string;
  durationMs: number;
}

const TUTORIAL_META: Record<
  TutorialMode,
  {
    heading: string;
    subtitle: string;
    steps: StepInfo[];
  }
> = {
  identify: {
    heading: 'Как работать в режиме «Определить склонение»',
    subtitle: 'Демонстрация выполнения задания и назначения кнопок',
    steps: [
      {
        title: '1. Посмотрите на форму Gen. sg.',
        caption: 'Склонение существительного определяется по второй словарной форме — родительному падежу ед. ч. (mīlitis → окончание -is).',
        buttonExplain: 'Кнопка «Подсказка» покажет основу слова и таблицу признаков склонений, не раскрывая правильный ответ.',
        durationMs: 2200,
      },
      {
        title: '2. Выберите склонение I–V',
        caption: 'Нажмите на нужную римскую цифру. Для слов с окончанием -is выберите III склонение.',
        buttonExplain: 'Кнопки I–V выбирают номер склонения; пока ответ не проверен, выбор можно менять.',
        durationMs: 2000,
      },
      {
        title: '3. Уточните тип III склонения',
        caption: 'После выбора III склонения автоматически откроются 3 подтипа: Согласный, Гласный и Смешанный.',
        buttonExplain: 'Под каждым типом указаны ключевые маркеры Abl. sg. и Gen. pl. для самопроверки.',
        durationMs: 2200,
      },
      {
        title: '4. Проверьте и переходите дальше',
        caption: 'Кнопка «Проверить» покажет результат и разбор правила. Ошибки автоматически попадут в список для повторения.',
        buttonExplain: 'После проверки появится кнопка «Следующее слово».',
        durationMs: 2200,
      },
    ],
  },
  table: {
    heading: 'Как работать в режиме «Полная таблица»',
    subtitle: 'Демонстрация ввода форм, проверки и кнопки «Пояснение»',
    steps: [
      {
        title: '1. Выберите формат ввода',
        caption: 'Переключатель сверху позволяет вводить слово целиком (mīlitem) или только окончание (-em), когда основа mīlit- уже подставлена.',
        buttonExplain: 'Кнопка «Только окончание» удобна для отработки окончаний без риска ошибиться в основе.',
        durationMs: 2300,
      },
      {
        title: '2. Заполните падежи (Singulāris и Plūrālis)',
        caption: 'Вводите формы без макронов — программа засчитает milite вместо mīlite и покажет эталон с долготами.',
        buttonExplain: 'Кнопка «Подсказка» открывает основу и ключевое правило; «Показать ответы» заполняет всю таблицу.',
        durationMs: 2300,
      },
      {
        title: '3. Нажмите «Проверить таблицу»',
        caption: 'Верные ячейки подсветятся зелёным, а неверные — красным с эталонной формой под полем ввода.',
        buttonExplain: 'Если в ячейке допущена ошибка, под ней появятся ссылки «Пояснение» и «Разобрать».',
        durationMs: 2200,
      },
      {
        title: '4. Откройте пояснение прямо под ячейкой',
        caption: 'Нажмите «Пояснение», чтобы раскрыть краткое правило прямо под неверным ответом, или «Разобрать» для подробной классификации ошибки.',
        buttonExplain: 'Кнопка «Следующее» загружает новое слово из выбранного фильтра.',
        durationMs: 2300,
      },
    ],
  },
  blitz: {
    heading: 'Как работать в режиме «Блиц по падежам»',
    subtitle: 'Демонстрация быстрого тренажёра падежных форм',
    steps: [
      {
        title: '1. Прочитайте задание',
        caption: 'В центре показаны словарная форма, перевод, нужный латинский падеж с русским аналогом и число.',
        buttonExplain: 'Переключатель «Целиком / Окончание» работает так же, как и в полной таблице.',
        durationMs: 2200,
      },
      {
        title: '2. Введите форму (макроны необязательны)',
        caption: 'Долготы, регистр и лишние пробелы игнорируются — например, ответ «milite» засчитается как верный.',
        buttonExplain: 'Кнопка «Подсказка» напоминает основу и правило для текущего слова.',
        durationMs: 2200,
      },
      {
        title: '3. Нажмите «Проверить» или Enter',
        caption: 'Появится результат с эталонным написанием с макронами и объяснением правила. При ошибке слово добавится в отработку.',
        buttonExplain: 'Кнопка «Разобрать ошибку» запускает калиброванную диагностику (тип ошибки и уровень усвоения).',
        durationMs: 2300,
      },
      {
        title: '4. Переходите к следующему вопросу',
        caption: 'Нажмите «Следующий вопрос» (или снова Enter), чтобы продолжить быструю тренировку.',
        buttonExplain: 'В любой момент можно открыть «Шпаргалку» справа сверху или вернуться в меню через «Латинские склонения».',
        durationMs: 2100,
      },
    ],
  },
};

function DemoCursor({ x, y, clicking }: { x: string; y: string; clicking?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-20 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ left: x, top: y }}
    >
      <div className="relative flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        {clicking && (
          <span className="animate-cursor-pulse absolute inset-0 rounded-full border-2 border-[#1B365D]" />
        )}
        <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-[#1B365D] shadow-md" />
      </div>
    </div>
  );
}

function IdentifyDemoStage({ step }: { step: number }) {
  const cursorPos =
    step === 0
      ? { x: '60%', y: '18%', click: false }
      : step === 1
        ? { x: '50%', y: '48%', click: true }
        : step === 2
          ? { x: '22%', y: '72%', click: true }
          : { x: '84%', y: '92%', click: true };

  return (
    <div className="relative rounded-xl border border-[#DCE2EA] bg-white p-5 sm:p-6">
      <div className="text-center">
        <div className="font-latin text-2xl font-semibold text-[#142030]">
          mīles,{' '}
          <span
            className={`rounded px-1 transition-colors duration-300 ${
              step === 0 ? 'bg-[#FDF7EE] text-[#9A5006] ring-1 ring-[#E8C597]' : ''
            }`}
          >
            mīlitis
          </span>{' '}
          m
        </div>
        <div className="mt-1 text-sm text-[#475569]">воин</div>
      </div>

      <div className="mt-5 grid grid-cols-5 gap-2">
        {['I', 'II', 'III', 'IV', 'V'].map((r) => {
          const isThird = r === 'III';
          const selected = isThird && step >= 1;
          return (
            <div
              key={r}
              className={`rounded-lg border py-2 text-center font-latin text-base font-semibold transition-all duration-300 ${
                step === 3 && isThird
                  ? 'border-[#0F6E56] bg-[#EDF7F4] text-[#0B5240]'
                  : selected
                    ? 'scale-[1.03] border-[#1B365D] bg-[#1B365D] text-white'
                    : 'border-[#DCE2EA] bg-white text-[#142030]'
              }`}
            >
              {r}
            </div>
          );
        })}
      </div>

      {step >= 2 && (
        <div className="animate-expand-in mt-3 grid grid-cols-3 gap-2">
          {[
            { name: 'Согласный', meta: '-e / -um', active: true },
            { name: 'Гласный', meta: '-ī / -ium', active: false },
            { name: 'Смешанный', meta: '-e / -ium', active: false },
          ].map((sub) => (
            <div
              key={sub.name}
              className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                sub.active && step >= 3
                  ? 'border-[#0F6E56] bg-[#EDF7F4] text-[#0B5240]'
                  : sub.active
                    ? 'border-[#1B365D] bg-[#E8EEF6] text-[#1B365D]'
                    : 'border-[#E2E6EC] bg-white text-[#64748B]'
              }`}
            >
              <div className="text-xs font-semibold">{sub.name}</div>
              <div className="font-mono text-[10px] opacity-80">{sub.meta}</div>
            </div>
          ))}
        </div>
      )}

      {step >= 3 && (
        <div className="animate-expand-in mt-3 flex items-center gap-2 rounded-lg border border-[#B6DDD1] bg-[#EDF7F4] px-3 py-2 text-xs text-[#0B5240]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Верно! III скл., согласный тип (Abl. sg. -e, Gen. pl. -um).</span>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-[#ECEFF4] pt-3">
        <span className="inline-flex items-center gap-1 rounded-md border border-[#DCE2EA] px-2.5 py-1.5 text-xs text-[#334155]">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Подсказка
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-white transition-all ${
            step >= 3 ? 'bg-[#0F6E56]' : 'bg-[#1B365D]'
          }`}
        >
          {step >= 3 ? (
            <>
              Следующее слово <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          ) : (
            'Проверить'
          )}
        </span>
      </div>

      <DemoCursor x={cursorPos.x} y={cursorPos.y} clicking={cursorPos.click} />
    </div>
  );
}

function TableDemoStage({ step }: { step: number }) {
  const cursorPos =
    step === 0
      ? { x: '81%', y: '13%', click: true }
      : step === 1
        ? { x: '48%', y: '44%', click: false }
        : step === 2
          ? { x: '83%', y: '90%', click: true }
          : { x: '70%', y: '67%', click: true };

  return (
    <div className="relative rounded-xl border border-[#DCE2EA] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF4] pb-3">
        <div>
          <div className="font-latin text-lg font-semibold text-[#142030]">mīles, mīlitis m</div>
          <div className="text-xs text-[#64748B]">III скл. · Согласный тип</div>
        </div>
        <div className="inline-flex rounded-md bg-[#F2F5FA] p-0.5 text-[11px]">
          <span
            className={`rounded px-2 py-1 ${step === 0 ? 'text-[#64748B]' : 'text-[#475569]'}`}
          >
            Целиком
          </span>
          <span
            className={`rounded px-2 py-1 font-semibold transition-all ${
              step >= 0 ? 'bg-white text-[#1B365D] shadow-sm' : ''
            }`}
          >
            Только окончание
          </span>
        </div>
      </div>

      <div className="mt-3 space-y-2.5 text-xs">
        <div className="grid grid-cols-12 items-center gap-2">
          <div className="col-span-5">
            <div className="font-latin font-semibold text-[#142030]">Accusatīvus (В.п.)</div>
            <div className="text-[11px] text-[#64748B]">Кого? Что?</div>
          </div>
          <div className="col-span-7">
            <div
              className={`flex items-center overflow-hidden rounded-md border transition-colors ${
                step >= 2 ? 'border-[#0F6E56] bg-[#F2FBF8]' : 'border-[#CBD5E1] bg-white'
              }`}
            >
              <span className="font-latin border-r border-[#E2E6EC] bg-[#F2F5FA] px-2 py-1.5 text-[#475569]">
                mīlit-
              </span>
              <span className="font-latin px-2.5 py-1.5 text-[#142030]">
                {step >= 1 ? '-em' : ''}
              </span>
            </div>
            {step >= 2 && (
              <div className="animate-expand-in mt-1 inline-flex items-center gap-1 text-[11px] text-[#0F6E56]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Верно
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-12 items-start gap-2">
          <div className="col-span-5 pt-1.5">
            <div className="font-latin font-semibold text-[#142030]">Genetīvus pl. (Р.п.)</div>
            <div className="text-[11px] text-[#64748B]">Кого? Чего?</div>
          </div>
          <div className="col-span-7">
            <div
              className={`flex items-center overflow-hidden rounded-md border transition-colors ${
                step >= 2 ? 'border-[#B42318] bg-[#FDF3F2]' : 'border-[#CBD5E1] bg-white'
              }`}
            >
              <span className="font-latin border-r border-[#E2E6EC] bg-[#F2F5FA] px-2 py-1.5 text-[#475569]">
                mīlit-
              </span>
              <span className="font-latin px-2.5 py-1.5 text-[#142030]">
                {step >= 1 ? 'ium' : ''}
              </span>
            </div>
            {step >= 2 && (
              <div className="animate-expand-in mt-1 space-y-1 text-[11px]">
                <div className="inline-flex items-center gap-1 font-medium text-[#B42318]">
                  <XCircle className="h-3 w-3" aria-hidden="true" /> Эталон: <strong className="font-latin">mīlitum</strong>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`font-semibold text-[#1B365D] underline underline-offset-2 ${
                      step === 3 ? 'rounded bg-[#E8EEF6] px-1' : ''
                    }`}
                  >
                    {step >= 3 ? 'Скрыть пояснение' : 'Пояснение'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[#475569] underline underline-offset-2">
                    <ScanSearch className="h-3 w-3" aria-hidden="true" /> Разобрать
                  </span>
                </div>
              </div>
            )}
            {step >= 3 && (
              <div className="animate-expand-in mt-1.5 rounded-md border border-[#F2C7C4] bg-[#FDF3F2] px-2.5 py-1.5 text-[11px] text-[#7A1D15]">
                III согласный тип: Gen. pl. оканчивается на <strong>-um</strong> (не -ium).
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#ECEFF4] pt-3 text-xs">
        <span className="inline-flex items-center gap-1 rounded-md border border-[#DCE2EA] px-2.5 py-1.5 text-[#334155]">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Подсказка
        </span>
        <span className="rounded-md bg-[#1B365D] px-3 py-1.5 font-semibold text-white">
          Проверить таблицу
        </span>
      </div>

      <DemoCursor x={cursorPos.x} y={cursorPos.y} clicking={cursorPos.click} />
    </div>
  );
}

function BlitzDemoStage({ step }: { step: number }) {
  const cursorPos =
    step === 0
      ? { x: '50%', y: '34%', click: false }
      : step === 1
        ? { x: '45%', y: '59%', click: false }
        : step === 2
          ? { x: '84%', y: '90%', click: true }
          : { x: '84%', y: '90%', click: true };

  return (
    <div className="relative rounded-xl border border-[#DCE2EA] bg-white p-5 sm:p-6">
      <div className="text-center">
        <div className="font-latin text-2xl font-semibold text-[#142030]">mīles, mīlitis m</div>
        <div className="text-xs text-[#64748B]">воин</div>
      </div>

      <div
        className={`mt-4 rounded-lg border px-4 py-3 text-center transition-colors ${
          step === 0 ? 'border-[#1B365D] bg-[#E8EEF6]' : 'border-[#DCE2EA] bg-[#F2F5FA]'
        }`}
      >
        <div className="font-latin text-base font-semibold text-[#1B365D]">
          Ablatīvus · Singulāris
        </div>
        <div className="text-xs text-[#334155]">Т.п./П.п. — Кем? Чем? Где? · Ед. ч.</div>
      </div>

      <div
        className={`mt-4 rounded-lg border px-3.5 py-2.5 font-latin text-base transition-colors ${
          step >= 2
            ? 'border-[#0F6E56] bg-[#F2FBF8] text-[#0B5240]'
            : 'border-[#CBD5E1] bg-white text-[#142030]'
        }`}
      >
        {step >= 1 ? 'milite' : <span className="font-sans text-xs text-[#94A3B8]">Введите форму слова</span>}
      </div>

      {step >= 2 && (
        <div className="animate-expand-in mt-3 flex items-center gap-2 rounded-lg border border-[#B6DDD1] bg-[#EDF7F4] px-3 py-2 text-xs text-[#0B5240]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Верно! <strong className="font-latin">mīlite</strong> (засчитано без макронов).
          </span>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-[#ECEFF4] pt-3 text-xs">
        <span className="inline-flex items-center gap-1 rounded-md border border-[#DCE2EA] px-2.5 py-1.5 text-[#334155]">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Подсказка
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold text-white transition-all ${
            step >= 3 ? 'bg-[#0F6E56]' : 'bg-[#1B365D]'
          }`}
        >
          {step >= 3 ? (
            <>
              Следующий вопрос <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          ) : (
            'Проверить'
          )}
        </span>
      </div>

      <DemoCursor x={cursorPos.x} y={cursorPos.y} clicking={cursorPos.click} />
    </div>
  );
}

export function TutorialOverlay({ mode, variant, onClose, onContinue }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const [finished, setFinished] = useState(false);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    if (!mode) return;
    setStep(0);
    setFinished(false);
  }, [mode, runKey]);

  useEffect(() => {
    if (!mode) return;
    const steps = TUTORIAL_META[mode].steps;
    let cancelled = false;
    let timerId: number;

    const advance = (idx: number) => {
      if (cancelled) return;
      if (idx >= steps.length - 1) {
        timerId = window.setTimeout(() => {
          if (!cancelled) setFinished(true);
        }, steps[idx].durationMs);
        return;
      }
      timerId = window.setTimeout(() => {
        if (!cancelled) {
          setStep(idx + 1);
          advance(idx + 1);
        }
      }, steps[idx].durationMs);
    };

    advance(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [mode, runKey]);

  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const meta = TUTORIAL_META[mode];
  const current = meta.steps[step] ?? meta.steps[0];
  const progressRatio = finished ? 1 : (step + 1) / meta.steps.length;

  const content = (
    <div
      className={
        variant === 'fullscreen'
          ? 'mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-between px-4 py-6 sm:px-8 sm:py-10'
          : 'animate-modal-in relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#DCE2EA] bg-[#F6F7FA] shadow-2xl'
      }
    >
      {/* Top bar with close button on right */}
      <div
        className={`flex items-start justify-between gap-4 ${
          variant === 'modal' ? 'border-b border-[#E2E6EC] bg-white px-5 py-4 sm:px-6' : 'pb-5'
        }`}
      >
        <div>
          <h2 id="tutorial-heading" className="font-latin text-xl font-semibold text-[#1B365D] sm:text-2xl">
            {meta.heading}
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] sm:text-sm">{meta.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть туториал"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#DCE2EA] bg-white text-[#475569] hover:border-[#1B365D] hover:text-[#142030]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main animated walkthrough stage */}
      <div className={variant === 'modal' ? 'overflow-y-auto px-5 py-5 sm:px-6' : 'my-auto py-4'}>
        {/* Progress bar */}
        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#64748B]">
            <span className="font-semibold text-[#1B365D]">
              {finished ? 'Обучение завершено' : `Шаг ${step + 1} из ${meta.steps.length}`}
            </span>
            <span>Наглядный показ (действия выполняются автоматически)</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE2EA]">
            <div
              className="h-full origin-left bg-[#1B365D] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        </div>

        {/* Non-interactive demo mockup */}
        <div className="pointer-events-none select-none" aria-hidden="true">
          {mode === 'identify' && <IdentifyDemoStage step={step} />}
          {mode === 'table' && <TableDemoStage step={step} />}
          {mode === 'blitz' && <BlitzDemoStage step={step} />}
        </div>

        {/* Caption & button explanation */}
        <div
          key={`${mode}-${step}`}
          className="animate-expand-in mt-4 rounded-xl border border-[#E2E6EC] bg-white p-4 sm:p-5"
        >
          <div className="text-sm font-semibold text-[#142030] sm:text-base">{current.title}</div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">{current.caption}</p>
          <p className="mt-2 border-t border-[#ECEFF4] pt-2 text-xs leading-relaxed text-[#475569]">
            <strong className="font-semibold text-[#1B365D]">Назначение кнопок:</strong>{' '}
            {current.buttonExplain}
          </p>
        </div>

        {/* Step dots */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {meta.steps.map((s, idx) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx <= step ? 'w-7 bg-[#1B365D]' : 'w-2 bg-[#CBD5E1]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom area: "Продолжить" appears cleanly after animation finishes */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          variant === 'modal'
            ? 'border-t border-[#E2E6EC] bg-white px-5 py-4 sm:px-6'
            : 'border-t border-[#DCE2EA] pt-5'
        }`}
      >
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DCE2EA] bg-white px-3.5 py-2 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Повторить показ</span>
        </button>

        {finished ? (
          <button
            type="button"
            onClick={onContinue}
            className="animate-expand-in inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#1B365D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0F1E33]"
          >
            <span>Продолжить</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <div className="text-xs text-[#64748B]">
            Кнопка «Продолжить» появится после окончания показа
          </div>
        )}
      </div>
    </div>
  );

  if (variant === 'fullscreen') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-heading"
        className="animate-overlay-in fixed inset-0 z-50 overflow-y-auto bg-[#F6F7FA]"
      >
        {content}
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-heading"
      className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E33]/55 p-3 backdrop-blur-[1px] sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {content}
    </div>
  );
}
