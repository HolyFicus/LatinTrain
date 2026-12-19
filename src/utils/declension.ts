import { CASES } from '../data/grammar';
import type {
  CaseKey,
  Declension3Subtype,
  DeclensionNumber,
  FilterState,
  FormEntry,
  InputFormat,
  MistakeRecord,
  NounEntry,
  NumberKey,
  SessionStats,
} from '../data/types';

/**
 * Strip Latin macrons, breves, and diacritics, lowercase, and trim whitespace
 * so answers without macrons (e.g., "amici" for "amīcī") are accepted as correct.
 */
export function normalizeLatin(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Normalize ending input by stripping an optional leading hyphen (e.g., "-em" -> "em").
 */
export function normalizeEnding(raw: string): string {
  const cleaned = normalizeLatin(raw);
  return cleaned.replace(/^[-–—]+/, '');
}

/**
 * Returns whether the canonical form strictly starts with the noun's stem
 * (ignoring macrons), so ending-only mode knows when to prefill the stem.
 */
export function formUsesStemPrefix(noun: NounEntry, entry: FormEntry): boolean {
  if (!entry.form || !entry.ending) return false;
  if (entry.ending === entry.form) return false;
  const normForm = normalizeLatin(entry.form);
  const normStem = normalizeLatin(noun.stem);
  const normEnding = normalizeLatin(entry.ending);
  return normForm === `${normStem}${normEnding}`;
}

export interface FormCheckResult {
  isCorrect: boolean;
  isEmpty: boolean;
  isAttentionWarning?: boolean;
  matchedEnding?: string;
  usedAlternate: boolean;
  matchedForm: string | null;
  missingMacrons: boolean;
  explanation: string;
}

const NOM_SG_LATIN_ENDINGS = new Set([
  'a', 'ae', 'am', 'e', 'er', 'es', 'i', 'im', 'is', 'o', 'on', 'or', 'os', 's',
  'u', 'um', 'ur', 'us', 'ut', 'x', 'al', 'ar', 'as', 'en', 'ex', 'ax', 'ox', 'ix',
]);

function getAllowedEndingsForFullWordCell(
  noun: NounEntry,
  caseKey: CaseKey,
  number: NumberKey,
  entry: FormEntry
): Set<string> {
  const allowed = new Set<string>();
  const normForm = entry.form ? normalizeLatin(entry.form) : '';

  const addIfShort = (raw: string | undefined) => {
    if (!raw) return;
    const norm = normalizeEnding(raw);
    if (norm && norm.length < normForm.length) {
      allowed.add(norm);
    }
  };

  addIfShort(entry.ending);
  for (const altEnd of entry.alternateEndings ?? []) {
    addIfShort(altEnd);
  }

  // Canonical endings for declension/number/case (e.g. bōs -> boum/-um, būbus/-bus, vīs -> vim/-im)
  if (number === 'pl' && caseKey === 'gen') {
    allowed.add('um');
    allowed.add('ium');
    allowed.add('arum');
    allowed.add('orum');
    allowed.add('uum');
    allowed.add('erum');
  } else if (number === 'pl' && (caseKey === 'dat' || caseKey === 'abl')) {
    allowed.add('bus');
    allowed.add('ibus');
    allowed.add('ubus');
    allowed.add('ebus');
    allowed.add('is');
  } else if (number === 'sg' && caseKey === 'acc') {
    allowed.add('im');
    allowed.add('em');
    allowed.add('am');
    allowed.add('um');
    allowed.add('u');
    allowed.add('en');
    allowed.add('us');
    allowed.add('ut');
    allowed.add('er');
    allowed.add('al');
    allowed.add('ar');
  } else if (number === 'sg' && caseKey === 'abl') {
    allowed.add('i');
    allowed.add('e');
    allowed.add('a');
    allowed.add('o');
    allowed.add('u');
  } else if (number === 'sg' && (caseKey === 'nom' || caseKey === 'voc')) {
    for (const end of NOM_SG_LATIN_ENDINGS) {
      allowed.add(end);
    }
  }

  // Also include noun's declension-specific canonical vowel endings
  if (noun.declension === 2 && number === 'sg' && caseKey === 'voc') {
    allowed.add('i');
    allowed.add('e');
    allowed.add('er');
  }

  return allowed;
}

/**
 * Detects when a user in ending-only mode typed a valid ending (e.g. "-es", "us", "er", "-um", "ī")
 * into a cell that actually requires the full word (e.g. Nom. sg. with stem shift or Voc. fīlī).
 */
export function detectEndingOnlyInput(
  noun: NounEntry,
  caseKey: CaseKey,
  number: NumberKey,
  rawAnswer: string,
  entry: FormEntry
): string | null {
  if (!entry.form) return null;
  const trimmed = rawAnswer.trim();
  if (!trimmed) return null;

  const candidateForms = [entry.form, ...(entry.alternates ?? [])].map(normalizeLatin);
  const userEnding = normalizeEnding(trimmed);
  if (!userEnding || userEnding.length > 4) return null;

  const allowed = getAllowedEndingsForFullWordCell(noun, caseKey, number, entry);
  if (!allowed.has(userEnding)) return null;

  const matchesSuffixOfValidForm = candidateForms.some(
    (formNorm) => userEnding.length < formNorm.length && formNorm.endsWith(userEnding)
  );

  return matchesSuffixOfValidForm ? userEnding : null;
}

/**
 * Smart error explanation tailored to the noun's declension, subtype, gender, case, and number.
 */
export function buildFormExplanation(
  noun: NounEntry,
  caseKey: CaseKey,
  number: NumberKey,
  entry: FormEntry
): string {
  const caseMeta = CASES[caseKey];
  const parts: string[] = [];

  if (entry.note) {
    parts.push(entry.note);
  }

  if (noun.gender === 'n' && (caseKey === 'acc' || caseKey === 'voc' || caseKey === 'nom')) {
    if (number === 'pl') {
      const plEnding =
        noun.declension === 3 && noun.subtype === 'vowel'
          ? '-ia'
          : noun.declension === 4
            ? '-ua'
            : '-a';
      parts.push(`Средний род: Acc. совпадает с Nom., во мн. ч. окончание ${plEnding}.`);
    } else if (caseKey === 'acc') {
      parts.push('Средний род: Acc. sg. всегда совпадает с Nom. sg.');
    }
  }

  if (noun.declension === 2 && noun.gender === 'm' && caseKey === 'voc' && number === 'sg') {
    if (noun.nomSg.endsWith('ius')) {
      parts.push(`Во II скл. у слов на -ius в Voc. sg. окончание -ī (${noun.nomSg} → ${entry.form}).`);
    } else if (noun.nomSg.endsWith('us')) {
      parts.push(`Во II скл. у слов м. р. на -us в Voc. sg. окончание -e (${noun.nomSg} → ${entry.form}).`);
    } else {
      parts.push('Во II скл. у слов на -er и vir Voc. sg. совпадает с Nom. sg.');
    }
  }

  if (noun.declension === 3 && noun.subtype) {
    if (caseKey === 'abl' && number === 'sg') {
      if (noun.subtype === 'consonant') {
        parts.push('III согласный тип: Abl. sg. оканчивается на -e.');
      } else if (noun.subtype === 'vowel') {
        parts.push('III гласный тип: Abl. sg. оканчивается на -ī.');
      } else {
        parts.push('III смешанный тип: Abl. sg. на -e (но Gen. pl. на -ium!).');
      }
    }
    if (caseKey === 'gen' && number === 'pl') {
      if (noun.subtype === 'consonant') {
        parts.push('III согласный тип: Gen. pl. оканчивается на -um.');
      } else if (noun.subtype === 'vowel') {
        parts.push('III гласный тип: Gen. pl. оканчивается на -ium.');
      } else {
        parts.push('III смешанный тип: Abl. sg. на -e, но Gen. pl. на -ium.');
      }
    }
    if (caseKey === 'acc' && number === 'sg' && noun.subtype === 'vowel' && noun.gender === 'f') {
      parts.push('В гласном типе ж. р. (turris, secūris, vīs) Acc. sg. имеет окончание -im.');
    }
  }

  if (noun.declension === 4 && number === 'sg' && caseKey === 'gen') {
    parts.push('В IV скл. Gen. sg. имеет окончание -ūs (с долгим ū).');
  }

  if (noun.declension === 4 && number === 'sg' && caseKey === 'dat' && noun.gender !== 'n') {
    parts.push('В IV скл. у м. и ж. р. Dat. sg. оканчивается на -uī.');
  }

  if (noun.declension === 5 && (caseKey === 'gen' || caseKey === 'dat') && number === 'sg') {
    parts.push(`В V скл. Gen./Dat. sg. оканчивается на -${entry.ending}.`);
  }

  if (parts.length === 0) {
    parts.push(
      `${noun.ruleHint} (${caseMeta.shortLatin} ${number === 'sg' ? 'sg.' : 'pl.'} — ${caseMeta.russianShort}, ${caseMeta.questions})`
    );
  }

  return Array.from(new Set(parts)).join(' ');
}

export function checkNounForm(
  noun: NounEntry,
  caseKey: CaseKey,
  number: NumberKey,
  rawAnswer: string,
  inputFormat: InputFormat
): FormCheckResult {
  const entry = noun.forms[number][caseKey];
  if (!entry.form) {
    return {
      isCorrect: true,
      isEmpty: false,
      usedAlternate: false,
      matchedForm: null,
      missingMacrons: false,
      explanation: entry.note ?? 'Форма не употребляется.',
    };
  }

  const trimmed = rawAnswer.trim();
  if (!trimmed) {
    return {
      isCorrect: false,
      isEmpty: true,
      usedAlternate: false,
      matchedForm: entry.form,
      missingMacrons: false,
      explanation: buildFormExplanation(noun, caseKey, number, entry),
    };
  }

  const usesStem = inputFormat === 'ending' && formUsesStemPrefix(noun, entry);

  if (usesStem) {
    const userEndingNorm = normalizeEnding(trimmed);
    const expectedEndingNorm = normalizeEnding(entry.ending);
    const altEndings = (entry.alternateEndings ?? []).map((e, idx) => ({
      norm: normalizeEnding(e),
      form: entry.alternates?.[idx] ?? entry.form!,
      raw: e,
    }));

    if (userEndingNorm === expectedEndingNorm) {
      const hasMacronDiff = trimmed.replace(/^[-–—]+/, '').toLowerCase() !== entry.ending.toLowerCase();
      return {
        isCorrect: true,
        isEmpty: false,
        usedAlternate: false,
        matchedForm: entry.form,
        missingMacrons: hasMacronDiff,
        explanation: buildFormExplanation(noun, caseKey, number, entry),
      };
    }

    const matchedAlt = altEndings.find((a) => a.norm === userEndingNorm);
    if (matchedAlt) {
      return {
        isCorrect: true,
        isEmpty: false,
        usedAlternate: true,
        matchedForm: matchedAlt.form,
        missingMacrons: trimmed.replace(/^[-–—]+/, '').toLowerCase() !== matchedAlt.raw.toLowerCase(),
        explanation: `Допустимый вариант! Эталонная форма: ${entry.form}. ${buildFormExplanation(noun, caseKey, number, entry)}`,
      };
    }

    // Also accept if user accidentally typed the full word in ending mode
    const userFullNorm = normalizeLatin(trimmed);
    if (userFullNorm === normalizeLatin(entry.form)) {
      return {
        isCorrect: true,
        isEmpty: false,
        usedAlternate: false,
        matchedForm: entry.form,
        missingMacrons: trimmed.toLowerCase() !== entry.form.toLowerCase(),
        explanation: buildFormExplanation(noun, caseKey, number, entry),
      };
    }

    return {
      isCorrect: false,
      isEmpty: false,
      usedAlternate: false,
      matchedForm: entry.form,
      missingMacrons: false,
      explanation: buildFormExplanation(noun, caseKey, number, entry),
    };
  }

  // Full-word mode
  const userNorm = normalizeLatin(trimmed);
  const expectedNorm = normalizeLatin(entry.form);

  if (userNorm === expectedNorm) {
    return {
      isCorrect: true,
      isEmpty: false,
      usedAlternate: false,
      matchedForm: entry.form,
      missingMacrons: trimmed.replace(/\s+/g, '').toLowerCase() !== entry.form.toLowerCase(),
      explanation: buildFormExplanation(noun, caseKey, number, entry),
    };
  }

  for (const alt of entry.alternates ?? []) {
    if (userNorm === normalizeLatin(alt)) {
      return {
        isCorrect: true,
        isEmpty: false,
        usedAlternate: true,
        matchedForm: alt,
        missingMacrons: trimmed.replace(/\s+/g, '').toLowerCase() !== alt.toLowerCase(),
        explanation: `Допустимый вариант! Основная форма: ${entry.form}. ${buildFormExplanation(noun, caseKey, number, entry)}`,
      };
    }
  }

  if (inputFormat === 'ending' && !usesStem) {
    const matchedEnding = detectEndingOnlyInput(noun, caseKey, number, trimmed, entry);
    if (matchedEnding) {
      return {
        isCorrect: false,
        isEmpty: false,
        isAttentionWarning: true,
        matchedEnding,
        usedAlternate: false,
        matchedForm: entry.form,
        missingMacrons: false,
        explanation: `Вы указали верное окончание (-${matchedEnding}), но в этом поле основа не подставлена — нужно ввести слово целиком.`,
      };
    }
  }

  return {
    isCorrect: false,
    isEmpty: false,
    usedAlternate: false,
    matchedForm: entry.form,
    missingMacrons: false,
    explanation: buildFormExplanation(noun, caseKey, number, entry),
  };
}

export interface IdentifyCheckResult {
  isCorrect: boolean;
  declensionCorrect: boolean;
  subtypeCorrect: boolean;
  explanation: string;
}

export function checkDeclensionIdentification(
  noun: NounEntry,
  selectedDeclension: DeclensionNumber,
  selectedSubtype: Declension3Subtype | null
): IdentifyCheckResult {
  const declensionCorrect = selectedDeclension === noun.declension;
  const subtypeCorrect = noun.declension === 3 ? selectedSubtype === noun.subtype : true;
  const isCorrect = declensionCorrect && subtypeCorrect;

  let explanation = noun.ruleHint;
  if (!declensionCorrect) {
    const genHints: Record<DeclensionNumber, string> = {
      1: '-ae',
      2: '-ī',
      3: '-is',
      4: '-ūs',
      5: '-ēī / -eī',
    };
    explanation = `Склонение определяется по окончанию Gen. sg. (${noun.genSg} → окончание ${genHints[noun.declension]}). ${noun.ruleHint}`;
  } else if (!subtypeCorrect) {
    explanation = `Склонение определено верно (III), но тип указан неточно. ${noun.ruleHint}`;
  }

  return {
    isCorrect,
    declensionCorrect,
    subtypeCorrect,
    explanation,
  };
}

export function filterNouns(
  allNouns: NounEntry[],
  filters: FilterState,
  practiceMistakesOnly: boolean,
  missedNounIds: string[]
): NounEntry[] {
  let pool = allNouns;

  if (practiceMistakesOnly) {
    const missedSet = new Set(missedNounIds);
    return pool.filter((n) => missedSet.has(n.id));
  }

  if (filters.onlyThirdThreeTypes) {
    pool = pool.filter((n) => n.declension === 3);
  } else if (filters.declensions.length > 0) {
    const declSet = new Set(filters.declensions);
    pool = pool.filter((n) => declSet.has(n.declension));
  }

  if (filters.thirdSubtypes && filters.thirdSubtypes.length > 0) {
    const subSet = new Set(filters.thirdSubtypes);
    pool = pool.filter((n) => n.declension !== 3 || (n.subtype ? subSet.has(n.subtype) : false));
  }

  if (filters.genders && filters.genders.length > 0) {
    const gSet = new Set(filters.genders);
    pool = pool.filter((n) => {
      if (n.gender === 'm/f') return gSet.has('m') || gSet.has('f');
      return gSet.has(n.gender);
    });
  }

  const effectiveExceptionMode =
    filters.exceptionMode ?? (filters.onlyExceptions ? 'only' : 'all');
  if (effectiveExceptionMode === 'only') {
    pool = pool.filter((n) => n.isException);
  } else if (effectiveExceptionMode === 'exclude') {
    pool = pool.filter((n) => !n.isException);
  }

  return pool;
}

export function describeActiveFilters(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.onlyThirdThreeTypes) {
    parts.push('только III скл.');
  } else if (filters.declensions.length > 0) {
    const romans: Record<DeclensionNumber, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
    parts.push(`скл. ${filters.declensions.map((d) => romans[d]).join(', ')}`);
  } else {
    parts.push('все склонения (I–V)');
  }

  if (filters.thirdSubtypes && filters.thirdSubtypes.length > 0 && filters.thirdSubtypes.length < 3) {
    const labels: Record<Declension3Subtype, string> = {
      consonant: 'согл.',
      vowel: 'гласн.',
      mixed: 'смеш.',
    };
    parts.push(`III: ${filters.thirdSubtypes.map((s) => labels[s]).join(', ')}`);
  }

  if (filters.genders && filters.genders.length > 0 && filters.genders.length < 3) {
    parts.push(`род: ${filters.genders.join('/')}`);
  }

  const exMode = filters.exceptionMode ?? (filters.onlyExceptions ? 'only' : 'all');
  if (exMode === 'only') parts.push('только исключения');
  if (exMode === 'exclude') parts.push('без исключений');

  return parts.join(' · ');
}

export function createInitialStats(): SessionStats {
  return {
    correct: 0,
    incorrect: 0,
    byDeclension: {
      1: { correct: 0, incorrect: 0 },
      2: { correct: 0, incorrect: 0 },
      3: { correct: 0, incorrect: 0 },
      4: { correct: 0, incorrect: 0 },
      5: { correct: 0, incorrect: 0 },
    },
    missedNounIds: [],
    recentMistakes: [],
  };
}

export function recordAttempt(
  prev: SessionStats,
  noun: NounEntry,
  isCorrect: boolean,
  mistakeInfo?: Omit<MistakeRecord, 'nounId' | 'lemma' | 'declension' | 'subtype' | 'timestamp'>
): SessionStats {
  const declBucket = prev.byDeclension[noun.declension];
  const nextMissed = new Set(prev.missedNounIds);

  if (isCorrect) {
    nextMissed.delete(noun.id);
  } else {
    nextMissed.add(noun.id);
  }

  const nextRecent =
    !isCorrect && mistakeInfo
      ? [
          {
            nounId: noun.id,
            lemma: noun.dictionaryForm,
            declension: noun.declension,
            subtype: noun.subtype,
            ...mistakeInfo,
            timestamp: Date.now(),
          },
          ...prev.recentMistakes,
        ].slice(0, 30)
      : prev.recentMistakes;

  return {
    correct: prev.correct + (isCorrect ? 1 : 0),
    incorrect: prev.incorrect + (isCorrect ? 0 : 1),
    byDeclension: {
      ...prev.byDeclension,
      [noun.declension]: {
        correct: declBucket.correct + (isCorrect ? 1 : 0),
        incorrect: declBucket.incorrect + (isCorrect ? 0 : 1),
      },
    },
    missedNounIds: Array.from(nextMissed),
    recentMistakes: nextRecent,
  };
}

export function getAccuracyPercent(stats: SessionStats): number {
  const total = stats.correct + stats.incorrect;
  if (total === 0) return 0;
  return Math.round((stats.correct / total) * 100);
}

export function pickNextNoun(pool: NounEntry[], currentId?: string): NounEntry | null {
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const candidates = pool.filter((n) => n.id !== currentId);
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export interface BlitzPrompt {
  noun: NounEntry;
  caseKey: CaseKey;
  number: NumberKey;
}

export function pickBlitzPrompt(pool: NounEntry[], prevKey?: string): BlitzPrompt | null {
  if (pool.length === 0) return null;
  const allCases: CaseKey[] = ['nom', 'gen', 'dat', 'acc', 'abl', 'voc'];

  for (let attempt = 0; attempt < 25; attempt++) {
    const noun = pool[Math.floor(Math.random() * pool.length)];
    const validPairs: Array<{ caseKey: CaseKey; number: NumberKey }> = [];

    for (const number of ['sg', 'pl'] as NumberKey[]) {
      for (const caseKey of allCases) {
        if (noun.forms[number][caseKey].form) {
          validPairs.push({ caseKey, number });
        }
      }
    }

    if (validPairs.length === 0) continue;

    // Slightly favor high-value oblique cases (Gen, Dat, Acc, Abl, Voc) in Blitz
    const oblique = validPairs.filter((p) => p.caseKey !== 'nom' || p.number === 'pl');
    const source = oblique.length > 0 && Math.random() < 0.85 ? oblique : validPairs;
    const picked = source[Math.floor(Math.random() * source.length)];
    const key = `${noun.id}:${picked.number}:${picked.caseKey}`;
    if (key !== prevKey || pool.length === 1) {
      return { noun, ...picked };
    }
  }

  const fallbackNoun = pool[0];
  return { noun: fallbackNoun, caseKey: 'gen', number: 'sg' };
}
