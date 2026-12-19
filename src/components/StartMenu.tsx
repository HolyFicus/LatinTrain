import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Library,
  PlayCircle,
  RotateCcw,
  Save,
  Table2,
  Zap,
  ListChecks,
} from 'lucide-react';
import type {
  FilterState,
  ModeProgressMap,
  NounEntry,
  SavedSessionRecord,
  SessionStats,
  TutorialMode,
  TutorialsSeen,
} from '../data/types';
import { getAccuracyPercent } from '../utils/declension';
import { FilterBar } from './FilterBar';

interface StartMenuProps {
  allNouns: NounEntry[];
  matchingCount: number;
  filters: FilterState;
  onFiltersChange: (next: FilterState) => void;
  stats: SessionStats;
  modeProgress: ModeProgressMap;
  tutorialsSeen: TutorialsSeen;
  sessionHistory: SavedSessionRecord[];
  onSelectMode: (mode: TutorialMode) => void;
  onOpenDictionary: () => void;
  onOpenCheatSheet: () => void;
  onWatchTutorial: (mode: TutorialMode) => void;
  onStartMistakesPractice: () => void;
  onSaveSessionSnapshot: () => void;
  onResetAllProgress: () => void;
}

const MODE_CARDS: Array<{
  id: TutorialMode;
  title: string;
  subtitle: string;
  description: string;
  icon: typeof ListChecks;
}> = [
  {
    id: 'identify',
    title: 'Определить склонение',
    subtitle: 'I–V склонения и 3 типа III',
    description:
      'По словарной форме и переводу определите склонение существительного, а для III склонения — согласный, гласный или смешанный тип.',
    icon: ListChecks,
  },
  {
    id: 'table',
    title: 'Полная таблица',
    subtitle: '6 падежей × 2 числа',
    description:
      'Заполните полную парадигму в Singulāris и Plūrālis. Можно вводить слово целиком или только окончание при подставленной основе.',
    icon: Table2,
  },
  {
    id: 'blitz',
    title: 'Блиц по падежам',
    subtitle: 'Быстрая проверка форм',
    description:
      'Случайное слово, конкретный падеж с русским аналогом и число — быстрый ввод ответа с проверкой без учёта макронов.',
    icon: Zap,
  },
];

function formatDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function StartMenu({
  allNouns,
  matchingCount,
  filters,
  onFiltersChange,
  stats,
  modeProgress,
  tutorialsSeen,
  sessionHistory,
  onSelectMode,
  onOpenDictionary,
  onOpenCheatSheet,
  onWatchTutorial,
  onStartMistakesPractice,
  onSaveSessionSnapshot,
  onResetAllProgress,
}: StartMenuProps) {
  const totalNouns = allNouns.length;
  const [confirmReset, setConfirmReset] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const totalAnswered = stats.correct + stats.incorrect;
  const accuracy = getAccuracyPercent(stats);

  const handleSave = () => {
    onSaveSessionSnapshot();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <div className="animate-view-enter space-y-6">
      {/* Intro block */}
      <section className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8">
        <div className="max-w-3xl">
          <h1 className="font-latin text-3xl font-semibold tracking-tight text-[#142030] sm:text-4xl">
            Тренажёр склонений латинских существительных
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#475569] sm:text-base">
            Выберите режим тренировки. При первом запуске каждого тренажёра откроется краткий
            анимированный туториал с разбором кнопок и примером выполнения задания.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
            <span>{totalNouns} существительных</span>
            <span aria-hidden="true">·</span>
            <span>I–V склонения</span>
            <span aria-hidden="true">·</span>
            <span>3 типа III склонения</span>
            <span aria-hidden="true">·</span>
            <span>Прогресс сохраняется автоматически</span>
          </div>
        </div>
      </section>

      {/* Declension & training configurator */}
      <FilterBar
        allNouns={allNouns}
        filters={filters}
        onChange={onFiltersChange}
        matchingCount={matchingCount}
        practiceMistakesOnly={false}
        missedCount={stats.missedNounIds.length}
        onExitMistakesMode={() => undefined}
        embedded
      />

      {/* Mode cards */}
      <section aria-label="Выбор режима тренировки" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {MODE_CARDS.map((card) => {
          const Icon = card.icon;
          const progress = modeProgress[card.id];
          const cardAccuracy =
            progress.completed > 0
              ? Math.round((progress.correct / progress.completed) * 100)
              : null;

          return (
            <article
              key={card.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] bg-white p-5 transition-colors hover:border-[#B6C2D4]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F2F5FA] text-[#1B365D]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="tabular-nums text-xs text-[#64748B]">
                    {progress.completed > 0
                      ? `${progress.completed} отв. · ${cardAccuracy}%`
                      : 'Не начато'}
                  </span>
                </div>

                <h2 className="font-latin mt-4 text-xl font-semibold text-[#142030]">
                  {card.title}
                </h2>
                <div className="mt-0.5 text-xs font-medium text-[#1B365D]">{card.subtitle}</div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">{card.description}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#ECEFF4] pt-4">
                <button
                  type="button"
                  disabled={matchingCount === 0}
                  onClick={() => onSelectMode(card.id)}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#1B365D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F1E33] disabled:cursor-not-allowed disabled:bg-[#94A3B8]"
                >
                  <span>{progress.completed > 0 ? 'Продолжить' : 'Начать'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onWatchTutorial(card.id)}
                  aria-label={`Туториал для режима «${card.title}»`}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-3 py-2 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
                >
                  <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tutorialsSeen[card.id] ? 'Туториал' : 'Обучение'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Reference tools + Saved sessions */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-3 rounded-xl border border-[#E2E6EC] bg-white p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-[#1B365D]">Справочные материалы и работа над ошибками</h2>
          <button
            type="button"
            onClick={onOpenDictionary}
            className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E6EC] bg-[#FAFBFD] px-4 py-3 text-left hover:border-[#1B365D] hover:bg-[#F2F5FA]"
          >
            <div className="flex items-center gap-3">
              <Library className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[#142030]">Словарь существительных</div>
                <div className="text-xs text-[#64748B]">Поиск и полные таблицы для всех {totalNouns} слов</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenCheatSheet}
            className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E6EC] bg-[#FAFBFD] px-4 py-3 text-left hover:border-[#1B365D] hover:bg-[#F2F5FA]"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[#142030]">Шпаргалка по окончаниям</div>
                <div className="text-xs text-[#64748B]">Сводные таблицы, падежи и особые слова</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={stats.missedNounIds.length === 0}
            onClick={onStartMistakesPractice}
            className="flex items-center justify-between rounded-lg border border-[#1B365D]/30 bg-[#F2F5FA] px-4 py-3 text-left hover:border-[#1B365D] disabled:cursor-not-allowed disabled:border-[#E2E6EC] disabled:bg-[#F6F7FA] disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[#142030]">
                  Отработать ошибки
                  {stats.missedNounIds.length > 0 ? ` (${stats.missedNounIds.length})` : ''}
                </div>
                <div className="text-xs text-[#64748B]">
                  {stats.missedNounIds.length > 0
                    ? 'Тренировка только по словам с ошибками'
                    : 'Сейчас нет слов для повторения'}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#1B365D]" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF4] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#1B365D]">Прогресс сессий</h2>
              <p className="text-xs text-[#64748B]">
                Текущий счёт: <span className="tabular-nums font-semibold text-[#142030]">{stats.correct}</span> верно ·{' '}
                <span className="tabular-nums font-semibold text-[#142030]">{stats.incorrect}</span> ошибок ·{' '}
                точность <span className="tabular-nums font-semibold text-[#1B365D]">{totalAnswered > 0 ? `${accuracy}%` : '—'}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={totalAnswered === 0}
                onClick={handleSave}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DCE2EA] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {justSaved ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F6E56]" aria-hidden="true" />
                    <span className="text-[#0F6E56]">Сохранено</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Сохранить сессию</span>
                  </>
                )}
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  disabled={totalAnswered === 0 && sessionHistory.length === 0}
                  onClick={() => setConfirmReset(true)}
                  className="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:bg-[#F2F5FA] hover:text-[#B42318] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Сбросить всё
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllProgress();
                      setConfirmReset(false);
                    }}
                    className="cursor-pointer rounded-md bg-[#B42318] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#912018]"
                  >
                    Подтвердить
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cursor-pointer rounded-md px-2 py-1.5 text-xs text-[#475569] hover:bg-[#F2F5FA]"
                  >
                    Отмена
                  </button>
                </div>
              )}
            </div>
          </div>

          {sessionHistory.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#64748B]">
              Начните тренировку и сохраняйте промежуточные результаты, чтобы отслеживать динамику по дням.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECEFF4] text-[#64748B]">
                    <th className="py-2 pr-3 font-medium">Дата</th>
                    <th className="px-3 py-2 font-medium">Верно</th>
                    <th className="px-3 py-2 font-medium">Ошибок</th>
                    <th className="py-2 pl-3 font-medium text-right">Точность</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF4]">
                  {sessionHistory.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 pr-3 text-[#475569]">{formatDate(item.date)}</td>
                      <td className="tabular-nums px-3 py-2 font-medium text-[#0F6E56]">{item.correct}</td>
                      <td className="tabular-nums px-3 py-2 font-medium text-[#B42318]">{item.incorrect}</td>
                      <td className="tabular-nums py-2 pl-3 text-right font-semibold text-[#1B365D]">
                        {item.accuracyPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
