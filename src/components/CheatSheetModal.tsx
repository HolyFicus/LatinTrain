import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CASE_ORDER,
  CASES,
  DECLENSION_SUMMARY,
  ENDINGS_MATRIX,
  EXCEPTIONS_GUIDE,
  SUBTYPE_META,
} from '../data/grammar';
import { NOUN_BY_ID } from '../data/nouns';

interface CheatSheetModalProps {
  open: boolean;
  onClose: () => void;
}

type CheatTab = 'endings' | 'third' | 'cases' | 'exceptions';

const TABS: Array<{ id: CheatTab; label: string }> = [
  { id: 'endings', label: '5 склонений' },
  { id: 'third', label: 'III скл. (3 типа)' },
  { id: 'cases', label: 'Падежи и вопросы' },
  { id: 'exceptions', label: 'Исключения' },
];

export function CheatSheetModal({ open, onClose }: CheatSheetModalProps) {
  const [tab, setTab] = useState<CheatTab>('endings');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sampleThird = [
    { noun: NOUN_BY_ID.miles, label: 'Согл. (m)' },
    { noun: NOUN_BY_ID.corpus, label: 'Согл. (n)' },
    { noun: NOUN_BY_ID.mare, label: 'Гласн. (n)' },
    { noun: NOUN_BY_ID.pars, label: 'Смеш. (f)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E33]/50 p-3 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cheatsheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#DCE2EA] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-4 sm:px-6">
          <div>
            <h2 id="cheatsheet-title" className="font-latin text-xl font-semibold text-[#1B365D]">
              Шпаргалка по склонениям и падежам
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Сводная таблица окончаний всех 5 склонений, 3 типов III склонения и особых слов
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть шпаргалку"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475569] transition-colors hover:bg-[#F2F5FA] hover:text-[#142030]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E6EC] bg-[#F8FAFC] px-5 py-2 sm:px-6" role="tablist">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-white text-[#1B365D] shadow-sm ring-1 ring-[#DCE2EA]'
                    : 'text-[#475569] hover:text-[#142030]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          {tab === 'endings' && (
            <div className="space-y-6">
              {ENDINGS_MATRIX.map((block) => (
                <div key={block.number}>
                  <h3 className="mb-2.5 text-sm font-semibold text-[#1B365D]">{block.numberLabel}</h3>
                  <div className="overflow-x-auto rounded-lg border border-[#E2E6EC]">
                    <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-[#1B365D] text-white">
                          <th className="px-3 py-2.5 font-medium">Падеж (русский аналог)</th>
                          <th className="px-2.5 py-2.5 font-medium">I (f)</th>
                          <th className="px-2.5 py-2.5 font-medium">II (m)</th>
                          <th className="px-2.5 py-2.5 font-medium">II (n)</th>
                          <th className="px-2.5 py-2.5 font-medium">III (m/f)</th>
                          <th className="px-2.5 py-2.5 font-medium">III (n)</th>
                          <th className="px-2.5 py-2.5 font-medium">IV (m)</th>
                          <th className="px-2.5 py-2.5 font-medium">IV (n)</th>
                          <th className="px-2.5 py-2.5 font-medium">V (f)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEFF4]">
                        {block.rows.map((row) => {
                          const c = CASES[row.caseKey];
                          return (
                            <tr key={row.caseKey} className="hover:bg-[#F8FAFC]">
                              <td className="px-3 py-2">
                                <div className="font-latin font-medium text-[#142030]">{c.latin}</div>
                                <div className="text-xs text-[#64748B]">
                                  {c.russianShort} — {c.questions}
                                </div>
                              </td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d1}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d2m}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d2n}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d3mf}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d3n}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d4m}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d4n}</td>
                              <td className="px-2.5 py-2 font-mono text-xs text-[#142030]">{row.d5}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-[#1B365D]">
                  Определение склонения по Gen. sg.
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EC]">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-[#F2F5FA] text-[#1B365D]">
                        <th className="px-3 py-2 font-semibold">Склонение</th>
                        <th className="px-3 py-2 font-semibold">Признак (Gen. sg.)</th>
                        <th className="px-3 py-2 font-semibold">Основной род</th>
                        <th className="px-3 py-2 font-semibold">Образец</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEFF4]">
                      {DECLENSION_SUMMARY.map((item) => (
                        <tr key={item.declension}>
                          <td className="px-3 py-2 font-medium text-[#142030]">{item.roman} склонение</td>
                          <td className="px-3 py-2 font-mono text-xs font-semibold text-[#1B365D]">
                            {item.genSg}
                          </td>
                          <td className="px-3 py-2 text-[#475569]">{item.genders}</td>
                          <td className="font-latin px-3 py-2 text-[#142030]">{item.example}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'third' && (
            <div className="space-y-6">
              <div className="overflow-x-auto rounded-lg border border-[#E2E6EC]">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#1B365D] text-white">
                      <th className="px-3 py-2.5 font-medium">Тип III скл.</th>
                      <th className="px-3 py-2.5 font-medium">Какие слова относятся</th>
                      <th className="px-3 py-2.5 font-medium">Abl. sg.</th>
                      <th className="px-3 py-2.5 font-medium">Gen. pl.</th>
                      <th className="px-3 py-2.5 font-medium">Nom./Acc. pl. (n)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFF4]">
                    {(['consonant', 'vowel', 'mixed'] as const).map((key) => {
                      const info = SUBTYPE_META[key];
                      return (
                        <tr key={key}>
                          <td className="px-3 py-3 font-semibold text-[#142030]">{info.shortLabel}</td>
                          <td className="px-3 py-3 text-[#475569]">
                            <div>{info.criteria}</div>
                            <div className="font-latin mt-1 text-xs text-[#64748B]">{info.examples}</div>
                          </td>
                          <td className="px-3 py-3 font-mono text-sm font-semibold text-[#1B365D]">
                            {info.ablSg}
                          </td>
                          <td className="px-3 py-3 font-mono text-sm font-semibold text-[#1B365D]">
                            {info.genPl}
                          </td>
                          <td className="px-3 py-3 font-mono text-sm font-semibold text-[#1B365D]">
                            {info.nomAccPlN}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-[#1B365D]">
                  Образцы склонения трёх типов
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#E2E6EC]">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-[#F2F5FA] text-[#1B365D]">
                        <th className="px-3 py-2 font-semibold">Падеж и число</th>
                        {sampleThird.map((s) => (
                          <th key={s.noun.id} className="px-3 py-2 font-semibold">
                            <span className="font-latin">{s.noun.nomSg}</span>
                            <div className="text-[11px] font-normal text-[#64748B]">{s.label}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEFF4]">
                      {(['sg', 'pl'] as const).flatMap((number) =>
                        CASE_ORDER.filter((c) => c !== 'voc').map((caseKey) => {
                          const meta = CASES[caseKey];
                          const highlight =
                            (number === 'sg' && caseKey === 'abl') ||
                            (number === 'pl' && caseKey === 'gen');
                          return (
                            <tr
                              key={`${number}-${caseKey}`}
                              className={highlight ? 'bg-[#F2F5FA]/70 font-medium' : ''}
                            >
                              <td className="px-3 py-1.5 text-xs text-[#475569]">
                                <span className="font-latin font-medium text-[#142030]">
                                  {meta.shortLatin} {number}.
                                </span>{' '}
                                ({meta.russianShort})
                              </td>
                              {sampleThird.map((s) => (
                                <td key={s.noun.id} className="font-latin px-3 py-1.5 text-[#142030]">
                                  {s.noun.forms[number][caseKey].form ?? '—'}
                                </td>
                              ))}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'cases' && (
            <div className="overflow-x-auto rounded-lg border border-[#E2E6EC]">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="px-3 py-2.5 font-medium">Латинский падеж</th>
                    <th className="px-3 py-2.5 font-medium">Русский аналог</th>
                    <th className="px-3 py-2.5 font-medium">Вопросы</th>
                    <th className="px-3 py-2.5 font-medium">Основные функции и предлоги</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF4]">
                  {CASE_ORDER.map((key) => {
                    const c = CASES[key];
                    return (
                      <tr key={key}>
                        <td className="font-latin px-3 py-3 font-semibold text-[#1B365D]">
                          {c.latin} ({c.shortLatin})
                        </td>
                        <td className="px-3 py-3 text-[#142030]">
                          {c.russianName} ({c.russianShort})
                        </td>
                        <td className="px-3 py-3 font-medium text-[#142030]">{c.questions}</td>
                        <td className="px-3 py-3 text-[#475569]">{c.functions}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'exceptions' && (
            <div className="space-y-4">
              {EXCEPTIONS_GUIDE.map((item) => (
                <div
                  key={item.title}
                  className="rounded-lg border border-[#E2E6EC] bg-[#FAFBFD] p-4"
                >
                  <h3 className="text-sm font-semibold text-[#1B365D]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">{item.detail}</p>
                  <p className="font-latin mt-2 text-sm text-[#142030]">{item.examples}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
