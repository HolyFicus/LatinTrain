import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { DECLENSION_ROMAN, SUBTYPE_META } from '../data/grammar';
import type {
  Declension3Subtype,
  DeclensionNumber,
  ExceptionFilterMode,
  FilterState,
  GenderFilter,
  NounEntry,
} from '../data/types';
import { describeActiveFilters } from '../utils/declension';

interface FilterBarProps {
  allNouns: NounEntry[];
  filters: FilterState;
  onChange: (next: FilterState) => void;
  matchingCount: number;
  practiceMistakesOnly: boolean;
  missedCount: number;
  onExitMistakesMode: () => void;
  /** When true, renders the full configurator expanded (used on StartMenu). */
  embedded?: boolean;
}

const DECLENSIONS: DeclensionNumber[] = [1, 2, 3, 4, 5];
const SUBTYPES: Declension3Subtype[] = ['consonant', 'vowel', 'mixed'];
const GENDERS: Array<{ id: GenderFilter; label: string }> = [
  { id: 'm', label: 'm (муж.)' },
  { id: 'f', label: 'f (жен.)' },
  { id: 'n', label: 'n (сред.)' },
];

export function FilterBar({
  allNouns,
  filters,
  onChange,
  matchingCount,
  practiceMistakesOnly,
  missedCount,
  onExitMistakesMode,
  embedded = false,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(embedded);

  const counts = useMemo(() => {
    const decl: Record<DeclensionNumber, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const sub: Record<Declension3Subtype, number> = { consonant: 0, vowel: 0, mixed: 0 };
    for (const n of allNouns) {
      decl[n.declension]++;
      if (n.declension === 3 && n.subtype) sub[n.subtype]++;
    }
    return { decl, sub };
  }, [allNouns]);

  if (practiceMistakesOnly && !embedded) {
    return (
      <section
        aria-label="Режим отработки ошибок"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0D5B2] bg-[#FDF7EE] px-4 py-3 text-sm text-[#6E3A05]"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Режим отработки ошибок</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            Осталось слов: <strong>{missedCount}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={onExitMistakesMode}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DEC098] bg-white px-3 py-1.5 text-xs font-medium text-[#6E3A05] hover:bg-[#FAF1E4]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ко всему словарю</span>
        </button>
      </section>
    );
  }

  const thirdSubtypes = filters.thirdSubtypes ?? [];
  const genders = filters.genders ?? [];
  const exceptionMode: ExceptionFilterMode =
    filters.exceptionMode ?? (filters.onlyExceptions ? 'only' : 'all');

  const isDeclensionSelected = (d: DeclensionNumber) =>
    filters.onlyThirdThreeTypes ? d === 3 : filters.declensions.includes(d);

  const thirdIsActive =
    filters.onlyThirdThreeTypes ||
    filters.declensions.length === 0 ||
    filters.declensions.includes(3);

  const hasActiveFilter =
    filters.declensions.length > 0 ||
    filters.onlyThirdThreeTypes ||
    thirdSubtypes.length > 0 ||
    genders.length > 0 ||
    exceptionMode !== 'all';

  const resetFilters = () =>
    onChange({
      declensions: [],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      thirdSubtypes: [],
      genders: [],
      exceptionMode: 'all',
    });

  const toggleDeclension = (d: DeclensionNumber) => {
    if (filters.onlyThirdThreeTypes) {
      if (d === 3) {
        onChange({ ...filters, onlyThirdThreeTypes: false, declensions: [] });
      } else {
        onChange({
          ...filters,
          onlyThirdThreeTypes: false,
          declensions: ([d, 3] as DeclensionNumber[]).sort((a, b) => a - b),
        });
      }
      return;
    }

    const exists = filters.declensions.includes(d);
    const nextDecl = exists
      ? filters.declensions.filter((item) => item !== d)
      : [...filters.declensions, d].sort((a, b) => a - b);

    const includesThird = nextDecl.length === 0 || nextDecl.includes(3);
    onChange({
      ...filters,
      declensions: nextDecl,
      onlyThirdThreeTypes: false,
      thirdSubtypes: includesThird ? thirdSubtypes : [],
    });
  };

  const toggleSubtype = (st: Declension3Subtype) => {
    const exists = thirdSubtypes.includes(st);
    const nextSub = exists ? thirdSubtypes.filter((s) => s !== st) : [...thirdSubtypes, st];

    // If user explicitly picks a III subtype while III isn't in declensions, include III cleanly
    const nextDecl =
      !filters.onlyThirdThreeTypes && filters.declensions.length > 0 && !filters.declensions.includes(3)
        ? ([...filters.declensions, 3] as DeclensionNumber[]).sort((a, b) => a - b)
        : filters.declensions;

    onChange({
      ...filters,
      declensions: nextDecl,
      thirdSubtypes: nextSub,
    });
  };

  const toggleGender = (g: GenderFilter) => {
    const exists = genders.includes(g);
    const nextGenders = exists ? genders.filter((item) => item !== g) : [...genders, g];
    onChange({
      ...filters,
      genders: nextGenders,
    });
  };

  const setExceptionMode = (mode: ExceptionFilterMode) => {
    onChange({
      ...filters,
      exceptionMode: mode,
      onlyExceptions: mode === 'only',
    });
  };

  const applyPreset = (preset: 'all' | '12' | '3' | '45' | 'exceptions') => {
    if (preset === 'all') {
      resetFilters();
    } else if (preset === '12') {
      onChange({
        declensions: [1, 2],
        onlyThirdThreeTypes: false,
        onlyExceptions: false,
        thirdSubtypes: [],
        genders: [],
        exceptionMode: 'all',
      });
    } else if (preset === '3') {
      onChange({
        declensions: [],
        onlyThirdThreeTypes: true,
        onlyExceptions: false,
        thirdSubtypes: [],
        genders: [],
        exceptionMode: 'all',
      });
    } else if (preset === '45') {
      onChange({
        declensions: [4, 5],
        onlyThirdThreeTypes: false,
        onlyExceptions: false,
        thirdSubtypes: [],
        genders: [],
        exceptionMode: 'all',
      });
    } else if (preset === 'exceptions') {
      onChange({
        declensions: [],
        onlyThirdThreeTypes: false,
        onlyExceptions: true,
        thirdSubtypes: [],
        genders: [],
        exceptionMode: 'only',
      });
    }
  };

  return (
    <section
      aria-label={embedded ? 'Настройка тренировки' : 'Фильтры словаря'}
      className={`rounded-xl border border-[#E2E6EC] bg-white ${embedded ? 'p-5 sm:p-6' : 'p-4'}`}
    >
      {/* Top row: quick declension toggles + summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {embedded ? (
            <div className="mr-1 flex items-center gap-2 text-sm font-semibold text-[#1B365D]">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Настройка тренировки</span>
            </div>
          ) : (
            <span className="mr-1 text-xs font-semibold text-[#64748B]">Склонения:</span>
          )}

          {!embedded && (
            <>
              <div
                className="flex items-center gap-1 rounded-md bg-[#F2F5FA] p-1"
                role="group"
                aria-label="Выбор склонений"
              >
                {DECLENSIONS.map((d) => {
                  const active = isDeclensionSelected(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDeclension(d)}
                      className={`min-w-9 shrink-0 cursor-pointer whitespace-nowrap rounded px-2.5 py-1 text-xs font-semibold ${
                        active
                          ? 'bg-[#1B365D] text-white'
                          : 'text-[#334155] hover:bg-white hover:text-[#142030]'
                      }`}
                    >
                      {DECLENSION_ROMAN[d]}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-pressed={filters.onlyThirdThreeTypes}
                onClick={() =>
                  onChange({
                    ...filters,
                    onlyThirdThreeTypes: !filters.onlyThirdThreeTypes,
                    declensions: !filters.onlyThirdThreeTypes ? [] : filters.declensions,
                    thirdSubtypes: !filters.onlyThirdThreeTypes ? thirdSubtypes : [],
                  })
                }
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium ${
                  filters.onlyThirdThreeTypes
                    ? 'border-[#1B365D] bg-[#E8EEF6] text-[#1B365D]'
                    : 'border-[#DCE2EA] bg-white text-[#334155] hover:border-[#B6C2D4] hover:text-[#142030]'
                }`}
              >
                Только III скл. (3 типа)
              </button>

              <button
                type="button"
                aria-pressed={exceptionMode === 'only'}
                onClick={() => setExceptionMode(exceptionMode === 'only' ? 'all' : 'only')}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium ${
                  exceptionMode === 'only'
                    ? 'border-[#9A5006] bg-[#FDF4E7] text-[#7A3F04]'
                    : 'border-[#DCE2EA] bg-white text-[#334155] hover:border-[#B6C2D4] hover:text-[#142030]'
                }`}
              >
                Слова-исключения
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
          <span className="tabular-nums">
            {embedded ? 'В тренировке:' : 'В выборке:'}{' '}
            <strong className={`font-semibold ${matchingCount === 0 ? 'text-[#B42318]' : 'text-[#142030]'}`}>
              {matchingCount}
            </strong>{' '}
            из {allNouns.length}
          </span>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="shrink-0 cursor-pointer whitespace-nowrap font-medium text-[#1B365D] underline decoration-[#B6C2D4] underline-offset-2 hover:decoration-[#1B365D]"
            >
              Сбросить
            </button>
          )}

          {!embedded && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[#DCE2EA] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Настроить</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Expanded configurator */}
      {expanded && (
        <div
          className={`animate-expand-in space-y-4 ${
            embedded ? 'mt-4 border-t border-[#ECEFF4] pt-4' : 'mt-3 border-t border-[#ECEFF4] pt-3.5'
          }`}
        >
          {/* Active summary & quick presets */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-[#475569]">
              Текущий выбор: <strong className="font-medium text-[#142030]">{describeActiveFilters(filters)}</strong>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Готовые наборы">
              <span className="mr-1 text-[11px] text-[#64748B]">Наборы:</span>
              <button
                type="button"
                onClick={() => applyPreset('all')}
                className="cursor-pointer rounded border border-[#DCE2EA] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
              >
                Все
              </button>
              <button
                type="button"
                onClick={() => applyPreset('12')}
                className="cursor-pointer rounded border border-[#DCE2EA] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
              >
                I–II
              </button>
              <button
                type="button"
                onClick={() => applyPreset('3')}
                className="cursor-pointer rounded border border-[#DCE2EA] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
              >
                Только III
              </button>
              <button
                type="button"
                onClick={() => applyPreset('45')}
                className="cursor-pointer rounded border border-[#DCE2EA] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#1B365D] hover:text-[#1B365D]"
              >
                IV–V
              </button>
              <button
                type="button"
                onClick={() => applyPreset('exceptions')}
                className="cursor-pointer rounded border border-[#DCE2EA] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#9A5006] hover:text-[#7A3F04]"
              >
                Исключения
              </button>
            </div>
          </div>

          {/* Declensions grid with counts (shown in embedded mode) */}
          {embedded && (
            <div>
              <div className="mb-2 text-xs font-semibold text-[#475569]">
                Склонения (можно выбрать несколько):
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Склонения для тренировки">
                {DECLENSIONS.map((d) => {
                  const active = isDeclensionSelected(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDeclension(d)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-left ${
                        active
                          ? 'border-[#1B365D] bg-[#1B365D] text-white'
                          : 'border-[#DCE2EA] bg-white text-[#142030] hover:border-[#1B365D] hover:bg-[#F2F5FA]'
                      }`}
                    >
                      <span className="font-latin text-sm font-semibold">{DECLENSION_ROMAN[d]} скл.</span>
                      <span className={`tabular-nums text-xs ${active ? 'text-white/80' : 'text-[#64748B]'}`}>
                        {counts.decl[d]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Granular options: III subtypes, Gender, Exceptions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* III declension subtypes */}
            <div>
              <div className="mb-1.5 text-xs font-semibold text-[#475569]">
                Типы III склонения:
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Подтипы III склонения">
                {SUBTYPES.map((st) => {
                  const active = thirdSubtypes.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      disabled={!thirdIsActive && !active}
                      onClick={() => toggleSubtype(st)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45 ${
                        active
                          ? 'border-[#1B365D] bg-[#E8EEF6] text-[#1B365D]'
                          : 'border-[#DCE2EA] bg-white text-[#334155] hover:border-[#B6C2D4]'
                      }`}
                    >
                      {SUBTYPE_META[st].shortLabel}{' '}
                      <span className="tabular-nums opacity-70">({counts.sub[st]})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gender filter */}
            <div>
              <div className="mb-1.5 text-xs font-semibold text-[#475569]">Род существительных:</div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Фильтр по роду">
                {GENDERS.map((g) => {
                  const active = genders.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleGender(g.id)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                        active
                          ? 'border-[#1B365D] bg-[#E8EEF6] text-[#1B365D]'
                          : 'border-[#DCE2EA] bg-white text-[#334155] hover:border-[#B6C2D4]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Exceptions mode */}
            <div>
              <div className="mb-1.5 text-xs font-semibold text-[#475569]">Исключения и особые слова:</div>
              <div
                className="inline-flex rounded-md bg-[#F2F5FA] p-1"
                role="group"
                aria-label="Фильтр исключений"
              >
                {(
                  [
                    { id: 'all', label: 'Все' },
                    { id: 'only', label: 'Только' },
                    { id: 'exclude', label: 'Без них' },
                  ] as Array<{ id: ExceptionFilterMode; label: string }>
                ).map((item) => {
                  const active = exceptionMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setExceptionMode(item.id)}
                      className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium ${
                        active
                          ? 'bg-white text-[#1B365D] shadow-sm'
                          : 'text-[#475569] hover:text-[#142030]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {matchingCount === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#F2C7C4] bg-[#FDF3F2] px-3 py-2 text-xs text-[#912018]">
              <span>По этим настройкам не найдено ни одного слова.</span>
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer font-semibold underline underline-offset-2"
              >
                Сбросить настройки
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
