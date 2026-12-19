import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { CASE_ORDER, CASES, DECLENSION_ROMAN, SUBTYPE_META } from '../data/grammar';
import type { Declension3Subtype, DeclensionNumber, NounEntry } from '../data/types';
import { normalizeLatin } from '../utils/declension';

interface DictionaryViewProps {
  nouns: NounEntry[];
  onPracticeNoun: (noun: NounEntry) => void;
}

export function DictionaryView({ nouns, onPracticeNoun }: DictionaryViewProps) {
  const [query, setQuery] = useState('');
  const [declFilter, setDeclFilter] = useState<DeclensionNumber | 'all'>('all');
  const [subtypeFilter, setSubtypeFilter] = useState<Declension3Subtype | 'all'>('all');
  const [onlyExceptions, setOnlyExceptions] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(nouns[0]?.id ?? '');

  const filtered = useMemo(() => {
    const qNorm = normalizeLatin(query);
    const qRu = query.trim().toLowerCase();
    return nouns.filter((n) => {
      if (declFilter !== 'all' && n.declension !== declFilter) return false;
      if (declFilter === 3 && subtypeFilter !== 'all' && n.subtype !== subtypeFilter) return false;
      if (onlyExceptions && !n.isException) return false;
      if (qNorm || qRu) {
        const hitLatin = normalizeLatin(n.dictionaryForm).includes(qNorm);
        const hitRu = n.translation.toLowerCase().includes(qRu);
        return hitLatin || hitRu;
      }
      return true;
    });
  }, [nouns, query, declFilter, subtypeFilter, onlyExceptions]);

  const selectedNoun =
    filtered.find((n) => n.id === selectedId) ?? filtered[0] ?? null;

  return (
    <section aria-label="Встроенный словарь существительных" className="space-y-4">
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по латыни или переводу…"
              aria-label="Поиск по словарю"
              className="w-full rounded-md border border-[#CFD7E2] bg-white py-2 pr-3 pl-9 text-sm text-[#142030] placeholder:text-[#94A3B8] focus:border-[#1B365D] focus:outline-none focus:ring-2 focus:ring-[#1B365D]/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-md bg-[#F2F5FA] p-1">
              <button
                type="button"
                onClick={() => {
                  setDeclFilter('all');
                  setSubtypeFilter('all');
                }}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${
                  declFilter === 'all' ? 'bg-[#1B365D] text-white' : 'text-[#334155]'
                }`}
              >
                Все
              </button>
              {([1, 2, 3, 4, 5] as DeclensionNumber[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDeclFilter(d);
                    if (d !== 3) setSubtypeFilter('all');
                  }}
                  className={`min-w-8 rounded px-2 py-1 text-xs font-semibold ${
                    declFilter === d ? 'bg-[#1B365D] text-white' : 'text-[#334155]'
                  }`}
                >
                  {DECLENSION_ROMAN[d]}
                </button>
              ))}
            </div>

            {declFilter === 3 && (
              <div className="flex items-center gap-1 rounded-md bg-[#F2F5FA] p-1">
                {(['all', 'consonant', 'vowel', 'mixed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSubtypeFilter(st)}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      subtypeFilter === st ? 'bg-white text-[#1B365D] shadow-sm' : 'text-[#475569]'
                    }`}
                  >
                    {st === 'all' ? 'Все типы' : SUBTYPE_META[st].shortLabel}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              aria-pressed={onlyExceptions}
              onClick={() => setOnlyExceptions((v) => !v)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                onlyExceptions
                  ? 'border-[#9A5006] bg-[#FDF4E7] text-[#7A3F04]'
                  : 'border-[#DCE2EA] bg-white text-[#334155] hover:border-[#B6C2D4]'
              }`}
            >
              Исключения
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Noun list */}
        <div className="max-h-[560px] overflow-y-auto rounded-xl border border-[#E2E6EC] bg-white lg:col-span-5">
          <div className="sticky top-0 flex items-center justify-between border-b border-[#ECEFF4] bg-[#F8FAFC] px-4 py-2.5 text-xs font-medium text-[#64748B]">
            <span>Словарь учебника</span>
            <span className="tabular-nums">Найдено: {filtered.length}</span>
          </div>
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#64748B]">Ничего не найдено.</div>
          ) : (
            <ul className="divide-y divide-[#ECEFF4]">
              {filtered.map((noun) => {
                const active = selectedNoun?.id === noun.id;
                return (
                  <li key={noun.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(noun.id)}
                      className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors ${
                        active ? 'bg-[#E8EEF6]/80' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div>
                        <div className="font-latin text-sm font-semibold text-[#142030]">
                          {noun.dictionaryForm}
                        </div>
                        <div className="mt-0.5 text-xs text-[#475569]">{noun.translation}</div>
                      </div>
                      <div className="shrink-0 text-right text-[11px] text-[#64748B]">
                        <div className="font-medium text-[#1B365D]">
                          {DECLENSION_ROMAN[noun.declension]} скл.
                        </div>
                        {noun.subtype && <div>{SUBTYPE_META[noun.subtype].shortLabel}</div>}
                        {noun.isException && (
                          <div className="font-medium text-[#9A5006]">искл.</div>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Full paradigm preview */}
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 sm:p-6 lg:col-span-7">
          {selectedNoun ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECEFF4] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <span>{DECLENSION_ROMAN[selectedNoun.declension]} склонение</span>
                    {selectedNoun.subtype && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{SUBTYPE_META[selectedNoun.subtype].label}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>основа: {selectedNoun.stem}-</span>
                  </div>
                  <h3 className="font-latin mt-1 text-2xl font-semibold text-[#142030]">
                    {selectedNoun.dictionaryForm}
                  </h3>
                  <p className="mt-0.5 text-sm text-[#475569]">{selectedNoun.translation}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onPracticeNoun(selectedNoun)}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1B365D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F1E33]"
                >
                  <span>Тренировать таблицу</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#475569]">{selectedNoun.ruleHint}</p>

              <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E6EC]">
                <table className="w-full min-w-[460px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#F8FAFC] text-xs font-semibold text-[#1B365D]">
                      <th className="px-3 py-2.5">Падеж (русский аналог)</th>
                      <th className="px-3 py-2.5">Singulāris</th>
                      <th className="px-3 py-2.5">Plūrālis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFF4]">
                    {CASE_ORDER.map((ck) => {
                      const c = CASES[ck];
                      const sg = selectedNoun.forms.sg[ck];
                      const pl = selectedNoun.forms.pl[ck];
                      return (
                        <tr key={ck}>
                          <td className="px-3 py-2">
                            <div className="font-latin text-sm font-medium text-[#142030]">
                              {c.latin}
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              {c.russianShort} — {c.questions}
                            </div>
                          </td>
                          <td className="font-latin px-3 py-2 text-[#142030]">
                            <div>{sg.form ?? '—'}</div>
                            {sg.alternates && sg.alternates.length > 0 && (
                              <div className="text-[11px] text-[#64748B]">
                                или {sg.alternates.join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="font-latin px-3 py-2 text-[#142030]">
                            <div>{pl.form ?? '—'}</div>
                            {pl.alternates && pl.alternates.length > 0 && (
                              <div className="text-[11px] text-[#64748B]">
                                или {pl.alternates.join(', ')}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-[#64748B]">
              Выберите слово слева, чтобы посмотреть полную таблицу склонения.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
