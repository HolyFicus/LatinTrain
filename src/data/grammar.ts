import type { CaseKey, CaseMeta, Declension3Subtype, DeclensionNumber } from './types';

export const CASE_ORDER: CaseKey[] = ['nom', 'gen', 'dat', 'acc', 'abl', 'voc'];

export const CASES: Record<CaseKey, CaseMeta> = {
  nom: {
    key: 'nom',
    latin: 'Nominatīvus',
    shortLatin: 'Nom.',
    russianName: 'Именительный',
    russianShort: 'И.п.',
    questions: 'Кто? Что?',
    fullLabel: 'Nominatīvus (И.п. — Кто? Что?)',
    functions: 'Подлежащее, именная часть сказуемого. Без предлогов.',
  },
  gen: {
    key: 'gen',
    latin: 'Genetīvus',
    shortLatin: 'Gen.',
    russianName: 'Родительный',
    russianShort: 'Р.п.',
    questions: 'Кого? Чего?',
    fullLabel: 'Genetīvus (Р.п. — Кого? Чего?)',
    functions: 'Определение (чей? из чего?). По Gen. sg. определяют склонение.',
  },
  dat: {
    key: 'dat',
    latin: 'Datīvus',
    shortLatin: 'Dat.',
    russianName: 'Дательный',
    russianShort: 'Д.п.',
    questions: 'Кому? Чему?',
    fullLabel: 'Datīvus (Д.п. — Кому? Чему?)',
    functions: 'Адресат действия, цель, обладатель при глаголе esse. Без предлогов.',
  },
  acc: {
    key: 'acc',
    latin: 'Accusatīvus',
    shortLatin: 'Acc.',
    russianName: 'Винительный',
    russianShort: 'В.п.',
    questions: 'Кого? Что?',
    fullLabel: 'Accusatīvus (В.п. — Кого? Что?)',
    functions: 'Прямое дополнение; направление движения (in, ad, per, contra, inter).',
  },
  abl: {
    key: 'abl',
    latin: 'Ablatīvus',
    shortLatin: 'Abl.',
    russianName: 'Творительный / Предложный',
    russianShort: 'Т.п./П.п.',
    questions: 'Кем? Чем? Где?',
    fullLabel: 'Ablatīvus (Т.п./П.п. — Кем? Чем? Где?)',
    functions: 'Орудие, место, время, причина, деятель в пассиве (ā/ab, cum, in, dē, ē/ex, sine).',
  },
  voc: {
    key: 'voc',
    latin: 'Vocatīvus',
    shortLatin: 'Voc.',
    russianName: 'Звательный',
    russianShort: 'Зват.',
    questions: 'Обращение',
    fullLabel: 'Vocatīvus (Зват. — Обращение)',
    functions: 'Обращение. Совпадает с Nom., кроме II скл. m на -us в ед. ч. (lupus → lupe).',
  },
};

export const DECLENSION_ROMAN: Record<DeclensionNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
};

export const DECLENSION_SUMMARY: Array<{
  declension: DeclensionNumber;
  roman: string;
  stem: string;
  genSg: string;
  genders: string;
  example: string;
  rule: string;
}> = [
  {
    declension: 1,
    roman: 'I',
    stem: '-ā-',
    genSg: '-ae',
    genders: 'f (искл. m — профессии)',
    example: 'stella, -ae f (звезда)',
    rule: 'Признак I склонения — Gen. sg. на -ae. Мужские профессии на -a (nauta, agricola, incola, poēta) относятся к мужскому роду, но склоняются по I скл.',
  },
  {
    declension: 2,
    roman: 'II',
    stem: '-ŏ- / -ŭ-',
    genSg: '-ī',
    genders: 'm (-us / -er), n (-um)',
    example: 'lupus, -ī m (волк); verbum, -ī n (слово)',
    rule: 'Признак II склонения — Gen. sg. на -ī. В ед. ч. у слов м. р. на -us Voc. sg. оканчивается на -e (lupus → lupe; у слов на -ius → -ī: fīlius → fīlī). У среднего рода Acc. = Nom., а во мн. ч. -a.',
  },
  {
    declension: 3,
    roman: 'III',
    stem: 'согласный / -ĭ-',
    genSg: '-is',
    genders: 'm, f, n (все три)',
    example: 'mīles, -itis m; mare, -is n; pars, partis f',
    rule: 'Признак III склонения — Gen. sg. на -is. Основу находят, отбросив -is от Gen. sg. Тип определяет Abl. sg., Gen. pl. и Nom./Acc. pl. среднего рода.',
  },
  {
    declension: 4,
    roman: 'IV',
    stem: '-ŭ-',
    genSg: '-ūs',
    genders: 'm (-us), n (-ū); искл. f',
    example: 'frūctus, -ūs m (плод); cornū, -ūs n (рог)',
    rule: 'Признак IV склонения — Gen. sg. на -ūs. У среднего рода (-ū) в ед. ч. все падежи, кроме Gen. (-ūs), оканчиваются на -ū; во мн. ч. Nom./Acc./Voc. на -ua. Слова manus, domus, tribus — ж. р.',
  },
  {
    declension: 5,
    roman: 'V',
    stem: '-ē-',
    genSg: '-ēī / -eī',
    genders: 'f (искл. diēs, merīdiēs m)',
    example: 'rēs, reī f (дело); diēs, diēī m (день)',
    rule: 'Признак V склонения — Gen. sg. на -ēī (после гласного: diēī) или -eī (после согласного: reī, speī, fideī). В Nom. pl. и Acc. pl. окончание -ēs.',
  },
];

export const SUBTYPE_META: Record<
  Declension3Subtype,
  {
    label: string;
    shortLabel: string;
    criteria: string;
    ablSg: string;
    genPl: string;
    nomAccPlN: string;
    examples: string;
  }
> = {
  consonant: {
    label: 'Согласный тип',
    shortLabel: 'Согласный',
    criteria: 'Неравносложные слова с 1 согласным перед -is в Gen. sg.',
    ablSg: '-e',
    genPl: '-um',
    nomAccPlN: '-a',
    examples: 'mīles, mīlitis m; corpus, corporis n; rex, rēgis m',
  },
  vowel: {
    label: 'Гласный тип',
    shortLabel: 'Гласный',
    criteria: 'Слова ср. рода на -e, -al, -ar; также равносложные ж. р. turris, secūris, vīs (Acc. sg. -im).',
    ablSg: '-ī',
    genPl: '-ium',
    nomAccPlN: '-ia',
    examples: 'mare, maris n; animal, animālis n; turris, turris f',
  },
  mixed: {
    label: 'Смешанный тип',
    shortLabel: 'Смешанный',
    criteria: '1) Равносложные на -is, -ēs; 2) Слова с 2 согласными перед -is в Gen. sg.',
    ablSg: '-e',
    genPl: '-ium',
    nomAccPlN: '—',
    examples: 'nūbēs, nūbis f; urbs, urbis f; pars, partis f; cīvis, cīvis m/f',
  },
};

export const ENDINGS_MATRIX: Array<{
  number: 'sg' | 'pl';
  numberLabel: string;
  rows: Array<{
    caseKey: CaseKey;
    d1: string;
    d2m: string;
    d2n: string;
    d3mf: string;
    d3n: string;
    d4m: string;
    d4n: string;
    d5: string;
  }>;
}> = [
  {
    number: 'sg',
    numberLabel: 'Singulāris (Единственное число)',
    rows: [
      { caseKey: 'nom', d1: '-a', d2m: '-us / -er', d2n: '-um', d3mf: 'разные', d3n: 'разные', d4m: '-us', d4n: '-ū', d5: '-ēs' },
      { caseKey: 'gen', d1: '-ae', d2m: '-ī', d2n: '-ī', d3mf: '-is', d3n: '-is', d4m: '-ūs', d4n: '-ūs', d5: '-ēī / -eī' },
      { caseKey: 'dat', d1: '-ae', d2m: '-ō', d2n: '-ō', d3mf: '-ī', d3n: '-ī', d4m: '-uī', d4n: '-ū', d5: '-ēī / -eī' },
      { caseKey: 'acc', d1: '-am', d2m: '-um', d2n: '-um', d3mf: '-em (-im)', d3n: '= Nom.', d4m: '-um', d4n: '-ū', d5: '-em' },
      { caseKey: 'abl', d1: '-ā', d2m: '-ō', d2n: '-ō', d3mf: '-e (гл. -ī)', d3n: '-e (гл. -ī)', d4m: '-ū', d4n: '-ū', d5: '-ē' },
      { caseKey: 'voc', d1: '-a', d2m: '-e / -er', d2n: '-um', d3mf: '= Nom.', d3n: '= Nom.', d4m: '-us', d4n: '-ū', d5: '-ēs' },
    ],
  },
  {
    number: 'pl',
    numberLabel: 'Plūrālis (Множественное число)',
    rows: [
      { caseKey: 'nom', d1: '-ae', d2m: '-ī', d2n: '-a', d3mf: '-ēs', d3n: '-a (гл. -ia)', d4m: '-ūs', d4n: '-ua', d5: '-ēs' },
      { caseKey: 'gen', d1: '-ārum', d2m: '-ōrum', d2n: '-ōrum', d3mf: '-um (гл./см. -ium)', d3n: '-um (гл. -ium)', d4m: '-uum', d4n: '-uum', d5: '-ērum' },
      { caseKey: 'dat', d1: '-īs', d2m: '-īs', d2n: '-īs', d3mf: '-ibus', d3n: '-ibus', d4m: '-ibus (-ubus)', d4n: '-ibus', d5: '-ēbus' },
      { caseKey: 'acc', d1: '-ās', d2m: '-ōs', d2n: '-a', d3mf: '-ēs', d3n: '-a (гл. -ia)', d4m: '-ūs', d4n: '-ua', d5: '-ēs' },
      { caseKey: 'abl', d1: '-īs', d2m: '-īs', d2n: '-īs', d3mf: '-ibus', d3n: '-ibus', d4m: '-ibus (-ubus)', d4n: '-ibus', d5: '-ēbus' },
      { caseKey: 'voc', d1: '-ae', d2m: '-ī', d2n: '-a', d3mf: '-ēs', d3n: '-a (гл. -ia)', d4m: '-ūs', d4n: '-ua', d5: '-ēs' },
    ],
  },
];

export const EXCEPTIONS_GUIDE: Array<{ title: string; detail: string; examples: string }> = [
  {
    title: 'Правило среднего рода (Regula generis neutrī)',
    detail: 'Во всех склонениях у существительных среднего рода Accusatīvus (В.п.) совпадает с Nominatīvus (И.п.) и Vocatīvus (Зват.), а во множественном числе эти падежи оканчиваются на -a (II и III согл.: verba, corpora), -ia (III гласн.: maria) или -ua (IV: cornua).',
    examples: 'verbum → verba; corpus → corpora; mare → maria; cornū → cornua',
  },
  {
    title: 'Исключения по роду в I склонении',
    detail: 'Названия лиц мужского пола и профессий на -a относятся к мужскому роду, но склоняются по I склонению.',
    examples: 'nauta, -ae m; poēta, -ae m; agricola, -ae m; incola, -ae m; scrība, -ae m; aurīga, -ae m',
  },
  {
    title: 'Исключения по роду в IV и V склонениях',
    detail: 'В IV склонении к женскому роду относятся domus (дом), manus (рука; отряд), tribus (триба), Īdūs (только мн. ч.). В V склонении diēs может быть м. р. и ж. р., merīdiēs (полдень) — м. р.',
    examples: 'manus, -ūs f; tribus, -ūs f; domus, -ūs f; merīdiēs, -ēī m',
  },
  {
    title: 'Особые слова из учебника',
    detail: 'Четыре ключевых неправильных / смешанных слова, требующих отдельного запоминания:',
    examples:
      'domus, -ūs f (Abl. sg. domō; Gen. pl. domōrum / domuum; Acc. pl. domōs / domūs; loc. domī) · vīs, vīs f (sg.: vīs, —, —, vim, vī, vīs; pl.: vīrēs, vīrium, vīribus, vīrēs, vīribus, vīrēs) · bōs, bovis m/f (Gen. pl. boum; Dat./Abl. pl. būbus / bōbus) · Iuppiter, Iovis m (только ед. ч., основа Iov-)',
  },
];

export const ERROR_CATEGORY_LABELS: Record<string, string> = {
  correct_answer: 'Верный ответ',
  wrong_stem: 'Ошибка в основе слова',
  third_decl_subtype_error: 'Смешение типов III склонения',
  neuter_rule_error: 'Нарушение правила среднего рода',
  declension_confusion: 'Окончание другого склонения',
  case_confusion: 'Ошибка в выборе падежа или числа',
  typo_or_spelling: 'Опечатка',
  other: 'Другая ошибка',
};

export const FOCUS_LABELS: Record<string, string> = {
  decl_1: 'I склонение',
  decl_2: 'II склонение',
  decl_3_consonant: 'III склонение (согласный тип)',
  decl_3_vowel: 'III склонение (гласный тип)',
  decl_3_mixed: 'III склонение (смешанный тип)',
  decl_4: 'IV склонение',
  decl_5: 'V склонение',
  exceptions: 'Слова-исключения',
  mixed_review: 'Смешанное повторение всех склонений',
};
