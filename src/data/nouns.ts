import type { CaseKey, Declension3Subtype, FormEntry, Gender, NounEntry } from './types';

function cell(
  form: string | null,
  ending: string,
  extra?: Pick<FormEntry, 'alternates' | 'alternateEndings' | 'note'>
): FormEntry {
  return { form, ending, ...extra };
}

function makeDecl1(
  id: string,
  stem: string,
  gender: Gender,
  translation: string,
  opts?: { isException?: boolean; exceptionLabel?: string; specialNote?: string }
): NounEntry {
  const nom = `${stem}a`;
  const isMasc = gender === 'm';
  return {
    id,
    nomSg: nom,
    genSg: `${stem}ae`,
    dictionaryForm: `${nom}, -ae ${gender}`,
    gender,
    translation,
    declension: 1,
    stem,
    isException: opts?.isException ?? isMasc,
    exceptionLabel: opts?.exceptionLabel ?? (isMasc ? 'Исключение по роду (m в I скл.)' : undefined),
    specialNote: opts?.specialNote,
    ruleHint: isMasc
      ? `I склонение (Gen. sg. -ae), основа ${stem}-. Несмотря на мужской род (профессия/лицо), склоняется строго по I склонению.`
      : `I склонение (Gen. sg. -ae), основа ${stem}-. Abl. sg. на -ā, Gen. pl. на -ārum, Acc. pl. на -ās.`,
    forms: {
      sg: {
        nom: cell(`${stem}a`, 'a'),
        gen: cell(`${stem}ae`, 'ae'),
        dat: cell(`${stem}ae`, 'ae'),
        acc: cell(`${stem}am`, 'am'),
        abl: cell(`${stem}ā`, 'ā'),
        voc: cell(`${stem}a`, 'a'),
      },
      pl: {
        nom: cell(`${stem}ae`, 'ae'),
        gen: cell(`${stem}ārum`, 'ārum'),
        dat: cell(`${stem}īs`, 'īs'),
        acc: cell(`${stem}ās`, 'ās'),
        abl: cell(`${stem}īs`, 'īs'),
        voc: cell(`${stem}ae`, 'ae'),
      },
    },
  };
}

function makeDecl2MascUs(
  id: string,
  stem: string,
  translation: string,
  opts?: { isIus?: boolean; specialNote?: string; isException?: boolean; exceptionLabel?: string }
): NounEntry {
  const nom = `${stem}us`;
  const vocSg = opts?.isIus ? `${stem.slice(0, -1)}ī` : `${stem}e`;
  const vocEnding = opts?.isIus ? 'ī' : 'e';
  return {
    id,
    nomSg: nom,
    genSg: `${stem}ī`,
    dictionaryForm: `${nom}, -ī m`,
    gender: 'm',
    translation,
    declension: 2,
    stem,
    isException: opts?.isException ?? Boolean(opts?.isIus),
    exceptionLabel: opts?.exceptionLabel ?? (opts?.isIus ? 'Особый Voc. sg. (-ī)' : undefined),
    specialNote: opts?.specialNote,
    ruleHint: opts?.isIus
      ? `II склонение (Gen. sg. -ī), м. р., основа ${stem}-. У слов на -ius в Voc. sg. окончание -ī (${nom} → ${vocSg}).`
      : `II склонение (Gen. sg. -ī), м. р., основа ${stem}-. Помните особый Voc. sg. на -e (${nom} → ${vocSg}) и Gen. pl. на -ōrum.`,
    forms: {
      sg: {
        nom: cell(`${stem}us`, 'us'),
        gen: cell(`${stem}ī`, 'ī'),
        dat: cell(`${stem}ō`, 'ō'),
        acc: cell(`${stem}um`, 'um'),
        abl: cell(`${stem}ō`, 'ō'),
        voc: cell(
          vocSg,
          vocEnding,
          opts?.isIus
            ? { note: 'У существительных на -ius звательный падеж ед. ч. оканчивается на -ī.' }
            : { note: 'Особый Voc. sg. во II склонении на -us: окончание -e.' }
        ),
      },
      pl: {
        nom: cell(`${stem}ī`, 'ī'),
        gen: cell(`${stem}ōrum`, 'ōrum'),
        dat: cell(`${stem}īs`, 'īs'),
        acc: cell(`${stem}ōs`, 'ōs'),
        abl: cell(`${stem}īs`, 'īs'),
        voc: cell(`${stem}ī`, 'ī'),
      },
    },
  };
}

function makeDecl2MascEr(
  id: string,
  nomSg: string,
  stem: string,
  translation: string
): NounEntry {
  const keepsE = nomSg === stem;
  return {
    id,
    nomSg,
    genSg: `${stem}ī`,
    dictionaryForm: `${nomSg}, ${stem}ī m`,
    gender: 'm',
    translation,
    declension: 2,
    stem,
    isException: false,
    ruleHint: keepsE
      ? `II склонение на -er (Gen. sg. -ī), м. р., основа ${stem}-. Гласный -e- сохраняется во всех падежах; Voc. sg. совпадает с Nom. sg.`
      : `II склонение на -er (Gen. sg. -ī), м. р., основа ${stem}- (беглое -e- выпадает в косвенных падежах). Voc. sg. совпадает с Nom. sg.`,
    forms: {
      sg: {
        nom: cell(nomSg, keepsE ? '' : 'er'),
        gen: cell(`${stem}ī`, 'ī'),
        dat: cell(`${stem}ō`, 'ō'),
        acc: cell(`${stem}um`, 'um'),
        abl: cell(`${stem}ō`, 'ō'),
        voc: cell(nomSg, keepsE ? '' : 'er', { note: 'У слов на -er и vir Voc. sg. совпадает с Nom. sg.' }),
      },
      pl: {
        nom: cell(`${stem}ī`, 'ī'),
        gen: cell(`${stem}ōrum`, 'ōrum'),
        dat: cell(`${stem}īs`, 'īs'),
        acc: cell(`${stem}ōs`, 'ōs'),
        abl: cell(`${stem}īs`, 'īs'),
        voc: cell(`${stem}ī`, 'ī'),
      },
    },
  };
}

function makeDecl2Neuter(id: string, stem: string, translation: string): NounEntry {
  return {
    id,
    nomSg: `${stem}um`,
    genSg: `${stem}ī`,
    dictionaryForm: `${stem}um, -ī n`,
    gender: 'n',
    translation,
    declension: 2,
    stem,
    isException: false,
    ruleHint: `II склонение (Gen. sg. -ī), средний род, основа ${stem}-. Правило ср. рода: Acc. = Nom. (-um в ед. ч., -a во мн. ч.).`,
    forms: {
      sg: {
        nom: cell(`${stem}um`, 'um'),
        gen: cell(`${stem}ī`, 'ī'),
        dat: cell(`${stem}ō`, 'ō'),
        acc: cell(`${stem}um`, 'um'),
        abl: cell(`${stem}ō`, 'ō'),
        voc: cell(`${stem}um`, 'um'),
      },
      pl: {
        nom: cell(`${stem}a`, 'a'),
        gen: cell(`${stem}ōrum`, 'ōrum'),
        dat: cell(`${stem}īs`, 'īs'),
        acc: cell(`${stem}a`, 'a'),
        abl: cell(`${stem}īs`, 'īs'),
        voc: cell(`${stem}a`, 'a'),
      },
    },
  };
}

function makeDecl3(
  id: string,
  nomSg: string,
  genSg: string,
  stem: string,
  gender: Gender,
  subtype: Declension3Subtype,
  translation: string,
  opts?: {
    accSgOverride?: FormEntry;
    ablSgOverride?: FormEntry;
    genPlOverride?: FormEntry;
    nomPlOverride?: FormEntry;
    accPlOverride?: FormEntry;
    isException?: boolean;
    exceptionLabel?: string;
    specialNote?: string;
  }
): NounEntry {
  const isNeuter = gender === 'n';
  const isVowel = subtype === 'vowel';
  const isMixed = subtype === 'mixed';

  const nomSgEnding = nomSg.startsWith(stem) ? nomSg.slice(stem.length) : nomSg;
  const ablSgEnding = isVowel ? 'ī' : 'e';
  const genPlEnding = isVowel || isMixed ? 'ium' : 'um';
  const nomAccPlEnding = isNeuter ? (isVowel ? 'ia' : 'a') : 'ēs';

  const subtypeRule =
    subtype === 'consonant'
      ? `III скл., согласный тип (основа ${stem}-): Abl. sg. на -e, Gen. pl. на -um${isNeuter ? ', во мн. ч. ср. рода Nom./Acc./Voc. на -a' : ''}.`
      : subtype === 'vowel'
        ? `III скл., гласный тип (основа ${stem}-): Abl. sg. на -ī, Gen. pl. на -ium${isNeuter ? ', во мн. ч. ср. рода Nom./Acc./Voc. на -ia' : ', Acc. sg. на -im'}.`
        : `III скл., смешанный тип (основа ${stem}-): Abl. sg. на -e (как у согл.), но Gen. pl. на -ium (как у гласн.).`;

  const accSg: FormEntry = opts?.accSgOverride
    ? opts.accSgOverride
    : isNeuter
      ? cell(nomSg, nomSgEnding, { note: 'Средний род: Acc. sg. совпадает с Nom. sg.' })
      : cell(`${stem}em`, 'em');

  const ablSg: FormEntry = opts?.ablSgOverride ?? cell(`${stem}${ablSgEnding}`, ablSgEnding);
  const genPl: FormEntry = opts?.genPlOverride ?? cell(`${stem}${genPlEnding}`, genPlEnding);
  const nomPl: FormEntry = opts?.nomPlOverride ?? cell(`${stem}${nomAccPlEnding}`, nomAccPlEnding);
  const accPl: FormEntry = opts?.accPlOverride
    ? opts.accPlOverride
    : isMixed && !isNeuter
      ? cell(`${stem}ēs`, 'ēs', {
          alternates: [`${stem}īs`],
          alternateEndings: ['īs'],
          note: 'В смешанном типе в Acc. pl. допустима и классическая форма на -īs.',
        })
      : cell(`${stem}${nomAccPlEnding}`, nomAccPlEnding);

  return {
    id,
    nomSg,
    genSg,
    dictionaryForm: `${nomSg}, ${genSg} ${gender}`,
    gender,
    translation,
    declension: 3,
    subtype,
    stem,
    isException: Boolean(opts?.isException),
    exceptionLabel: opts?.exceptionLabel,
    specialNote: opts?.specialNote,
    ruleHint: opts?.specialNote ? `${subtypeRule} ${opts.specialNote}` : subtypeRule,
    forms: {
      sg: {
        nom: cell(nomSg, nomSgEnding),
        gen: cell(`${stem}is`, 'is'),
        dat: cell(`${stem}ī`, 'ī'),
        acc: accSg,
        abl: ablSg,
        voc: cell(nomSg, nomSgEnding),
      },
      pl: {
        nom: nomPl,
        gen: genPl,
        dat: cell(`${stem}ibus`, 'ibus'),
        acc: accPl,
        abl: cell(`${stem}ibus`, 'ibus'),
        voc: nomPl,
      },
    },
  };
}

function makeDecl4Masc(
  id: string,
  stem: string,
  gender: Gender,
  translation: string,
  opts?: { isException?: boolean; exceptionLabel?: string; datAblPlUbus?: boolean }
): NounEntry {
  const isFem = gender === 'f';
  const datAblPl = opts?.datAblPlUbus
    ? cell(`${stem}ubus`, 'ubus', { alternates: [`${stem}ibus`], alternateEndings: ['ibus'] })
    : cell(`${stem}ibus`, 'ibus');

  return {
    id,
    nomSg: `${stem}us`,
    genSg: `${stem}ūs`,
    dictionaryForm: `${stem}us, -ūs ${gender}`,
    gender,
    translation,
    declension: 4,
    stem,
    isException: opts?.isException ?? isFem,
    exceptionLabel: opts?.exceptionLabel ?? (isFem ? 'Исключение по роду (f в IV скл.)' : undefined),
    ruleHint: isFem
      ? `IV склонение (Gen. sg. -ūs), основа ${stem}-. Исключение по роду: женский род в IV склонении! Abl. sg. -ū, Gen. pl. -uum.`
      : `IV склонение (Gen. sg. -ūs), основа ${stem}-. Внимание: Gen. sg. -ūs (долгое), Dat. sg. -uī, Abl. sg. -ū, Gen. pl. -uum.`,
    forms: {
      sg: {
        nom: cell(`${stem}us`, 'us'),
        gen: cell(`${stem}ūs`, 'ūs'),
        dat: cell(`${stem}uī`, 'uī'),
        acc: cell(`${stem}um`, 'um'),
        abl: cell(`${stem}ū`, 'ū'),
        voc: cell(`${stem}us`, 'us'),
      },
      pl: {
        nom: cell(`${stem}ūs`, 'ūs'),
        gen: cell(`${stem}uum`, 'uum'),
        dat: datAblPl,
        acc: cell(`${stem}ūs`, 'ūs'),
        abl: datAblPl,
        voc: cell(`${stem}ūs`, 'ūs'),
      },
    },
  };
}

function makeDecl4Neuter(id: string, stem: string, translation: string): NounEntry {
  return {
    id,
    nomSg: `${stem}ū`,
    genSg: `${stem}ūs`,
    dictionaryForm: `${stem}ū, -ūs n`,
    gender: 'n',
    translation,
    declension: 4,
    stem,
    isException: false,
    ruleHint: `IV склонение (Gen. sg. -ūs), средний род, основа ${stem}-. В ед. ч. все падежи на -ū (кроме Gen. sg. -ūs); во мн. ч. Nom./Acc./Voc. на -ua.`,
    forms: {
      sg: {
        nom: cell(`${stem}ū`, 'ū'),
        gen: cell(`${stem}ūs`, 'ūs'),
        dat: cell(`${stem}ū`, 'ū'),
        acc: cell(`${stem}ū`, 'ū'),
        abl: cell(`${stem}ū`, 'ū'),
        voc: cell(`${stem}ū`, 'ū'),
      },
      pl: {
        nom: cell(`${stem}ua`, 'ua'),
        gen: cell(`${stem}uum`, 'uum'),
        dat: cell(`${stem}ibus`, 'ibus'),
        acc: cell(`${stem}ua`, 'ua'),
        abl: cell(`${stem}ibus`, 'ibus'),
        voc: cell(`${stem}ua`, 'ua'),
      },
    },
  };
}

function makeDecl5(
  id: string,
  stem: string,
  gender: Gender,
  translation: string,
  afterVowel: boolean,
  opts?: { isException?: boolean; exceptionLabel?: string; specialNote?: string }
): NounEntry {
  const genDatEnding = afterVowel ? 'ēī' : 'eī';
  const genSg = `${stem}${genDatEnding}`;
  return {
    id,
    nomSg: `${stem}ēs`,
    genSg,
    dictionaryForm: `${stem}ēs, ${genSg} ${gender}`,
    gender,
    translation,
    declension: 5,
    stem,
    isException: Boolean(opts?.isException),
    exceptionLabel: opts?.exceptionLabel,
    specialNote: opts?.specialNote,
    ruleHint: `V склонение (Gen. sg. -${genDatEnding}), основа ${stem}-. После ${afterVowel ? 'гласного пишется -ēī' : 'согласного пишется -eī'}; Acc. sg. -em, Abl. sg. -ē, Gen. pl. -ērum.`,
    forms: {
      sg: {
        nom: cell(`${stem}ēs`, 'ēs'),
        gen: cell(`${stem}${genDatEnding}`, genDatEnding),
        dat: cell(`${stem}${genDatEnding}`, genDatEnding),
        acc: cell(`${stem}em`, 'em'),
        abl: cell(`${stem}ē`, 'ē'),
        voc: cell(`${stem}ēs`, 'ēs'),
      },
      pl: {
        nom: cell(`${stem}ēs`, 'ēs'),
        gen: cell(`${stem}ērum`, 'ērum'),
        dat: cell(`${stem}ēbus`, 'ēbus'),
        acc: cell(`${stem}ēs`, 'ēs'),
        abl: cell(`${stem}ēbus`, 'ēbus'),
        voc: cell(`${stem}ēs`, 'ēs'),
      },
    },
  };
}

const domusNoun: NounEntry = {
  id: 'domus',
  nomSg: 'domus',
  genSg: 'domūs',
  dictionaryForm: 'domus, -ūs f',
  gender: 'f',
  translation: 'дом',
  declension: 4,
  stem: 'dom',
  isException: true,
  exceptionLabel: 'Особое слово (IV / II скл., ж. р.)',
  specialNote: 'Локатив: domī (дома). Смешивает формы IV и II склонений.',
  ruleHint:
    'Особое слово domus, -ūs f (IV/II скл.): Abl. sg. domō, Gen. pl. domōrum (или domuum), Acc. pl. domōs (или domūs), локатив domī (дома).',
  forms: {
    sg: {
      nom: cell('domus', 'us'),
      gen: cell('domūs', 'ūs'),
      dat: cell('domuī', 'uī', { alternates: ['domō'], alternateEndings: ['ō'] }),
      acc: cell('domum', 'um'),
      abl: cell('domō', 'ō', { note: 'Форма II склонения (вместо domū).' }),
      voc: cell('domus', 'us'),
    },
    pl: {
      nom: cell('domūs', 'ūs'),
      gen: cell('domōrum', 'ōrum', {
        alternates: ['domuum'],
        alternateEndings: ['uum'],
        note: 'Допустимы обе формы: domōrum (II скл.) и domuum (IV скл.).',
      }),
      dat: cell('domibus', 'ibus'),
      acc: cell('domōs', 'ōs', {
        alternates: ['domūs'],
        alternateEndings: ['ūs'],
        note: 'Допустимы обе формы: domōs (II скл.) и domūs (IV скл.).',
      }),
      abl: cell('domibus', 'ibus'),
      voc: cell('domūs', 'ūs'),
    },
  },
};

const visNoun: NounEntry = {
  id: 'vis',
  nomSg: 'vīs',
  genSg: 'vīs',
  dictionaryForm: 'vīs, vīs f',
  gender: 'f',
  translation: 'сила, могущество',
  declension: 3,
  subtype: 'vowel',
  stem: 'vīr',
  isException: true,
  exceptionLabel: 'Особое слово (недостаточное в ед. ч.)',
  specialNote: 'В ед. ч. Gen. и Dat. не употребляются; во мн. ч. основа vīr-.',
  ruleHint:
    'Особое слово vīs f (III гласный тип): ед. ч. vīs, —, —, vim, vī, vīs; мн. ч. от основы vīr-: vīrēs, vīrium, vīribus, vīrēs, vīribus, vīrēs.',
  forms: {
    sg: {
      nom: cell('vīs', 'vīs'),
      gen: cell(null, '', { note: 'В единственном числе форма Gen. sg. обычно отсутствует.' }),
      dat: cell(null, '', { note: 'В единственном числе форма Dat. sg. обычно отсутствует.' }),
      acc: cell('vim', 'vim'),
      abl: cell('vī', 'vī'),
      voc: cell('vīs', 'vīs'),
    },
    pl: {
      nom: cell('vīrēs', 'ēs'),
      gen: cell('vīrium', 'ium'),
      dat: cell('vīribus', 'ibus'),
      acc: cell('vīrēs', 'ēs', { alternates: ['vīrīs'], alternateEndings: ['īs'] }),
      abl: cell('vīribus', 'ibus'),
      voc: cell('vīrēs', 'ēs'),
    },
  },
};

const bosNoun: NounEntry = {
  id: 'bos',
  nomSg: 'bōs',
  genSg: 'bovis',
  dictionaryForm: 'bōs, bovis m, f',
  gender: 'm/f',
  translation: 'бык, корова',
  declension: 3,
  subtype: 'consonant',
  stem: 'bov',
  isException: true,
  exceptionLabel: 'Особое слово (Gen. pl. boum, Dat./Abl. pl. būbus)',
  ruleHint:
    'Особое слово bōs, bovis m/f (III согл. тип): основа bov-, но в Gen. pl. boum, а в Dat./Abl. pl. būbus (или bōbus).',
  forms: {
    sg: {
      nom: cell('bōs', 'bōs'),
      gen: cell('bovis', 'is'),
      dat: cell('bovī', 'ī'),
      acc: cell('bovem', 'em'),
      abl: cell('bove', 'e'),
      voc: cell('bōs', 'bōs'),
    },
    pl: {
      nom: cell('bovēs', 'ēs'),
      gen: cell('boum', 'boum', { note: 'Особая форма Gen. pl.: boum (не bovum).' }),
      dat: cell('būbus', 'būbus', { alternates: ['bōbus'], note: 'Особая форма: būbus (или bōbus).' }),
      acc: cell('bovēs', 'ēs'),
      abl: cell('būbus', 'būbus', { alternates: ['bōbus'], note: 'Особая форма: būbus (или bōbus).' }),
      voc: cell('bovēs', 'ēs'),
    },
  },
};

const iuppiterNoun: NounEntry = {
  id: 'iuppiter',
  nomSg: 'Iuppiter',
  genSg: 'Iovis',
  dictionaryForm: 'Iuppiter, Iovis m',
  gender: 'm',
  translation: 'Юпитер',
  declension: 3,
  subtype: 'consonant',
  stem: 'Iov',
  isException: true,
  exceptionLabel: 'Особое слово (только ед. ч., основа Iov-)',
  singularOnly: true,
  specialNote: 'Имя собственное, склоняется только в единственном числе от основы Iov-.',
  ruleHint:
    'Особое слово Iuppiter, Iovis m (III скл.): только единственное число, в косвенных падежах основа меняется на Iov- (Iovis, Iovī, Iovem, Iove).',
  forms: {
    sg: {
      nom: cell('Iuppiter', 'Iuppiter'),
      gen: cell('Iovis', 'is'),
      dat: cell('Iovī', 'ī'),
      acc: cell('Iovem', 'em'),
      abl: cell('Iove', 'e'),
      voc: cell('Iuppiter', 'Iuppiter'),
    },
    pl: {
      nom: cell(null, '', { note: 'Употребляется только в единственном числе.' }),
      gen: cell(null, '', { note: 'Употребляется только в единственном числе.' }),
      dat: cell(null, '', { note: 'Употребляется только в единственном числе.' }),
      acc: cell(null, '', { note: 'Употребляется только в единственном числе.' }),
      abl: cell(null, '', { note: 'Употребляется только в единственном числе.' }),
      voc: cell(null, '', { note: 'Употребляется только в единственном числе.' }),
    },
  },
};

/**
 * 85 grammatically verified Latin nouns sourced directly from the 4 attached PDFs.
 */
export const NOUNS: NounEntry[] = [
  // === I склонение (14 существительных, включая исключения м. р.) ===
  makeDecl1('stella', 'stell', 'f', 'звезда, планета'),
  makeDecl1('aqua', 'aqu', 'f', 'вода'),
  makeDecl1('terra', 'terr', 'f', 'земля'),
  makeDecl1('femina', 'fēmin', 'f', 'женщина'),
  makeDecl1('patria', 'patri', 'f', 'отечество, родина'),
  makeDecl1('victoria', 'victōri', 'f', 'победа'),
  makeDecl1('fortuna', 'fortūn', 'f', 'судьба, счастье'),
  makeDecl1('silva', 'silv', 'f', 'лес'),
  makeDecl1('epistula', 'epistul', 'f', 'письмо'),
  makeDecl1('nauta', 'naut', 'm', 'моряк'),
  makeDecl1('agricola', 'agricol', 'm', 'земледелец'),
  makeDecl1('incola', 'incol', 'm', 'житель'),
  makeDecl1('poeta', 'poēt', 'm', 'поэт'),
  makeDecl1('scriba', 'scrīb', 'm', 'писец'),

  // === II склонение (16 существительных: -us, -er, -um) ===
  makeDecl2MascUs('lupus', 'lup', 'волк'),
  makeDecl2MascUs('amicus', 'amīc', 'друг'),
  makeDecl2MascUs('dominus', 'domin', 'господин, хозяин'),
  makeDecl2MascUs('servus', 'serv', 'раб, слуга'),
  makeDecl2MascUs('populus', 'popul', 'народ'),
  makeDecl2MascUs('oculus', 'ocul', 'глаз'),
  makeDecl2MascUs('discipulus', 'discipul', 'ученик'),
  makeDecl2MascUs('filius', 'fīli', 'сын', { isIus: true }),
  makeDecl2MascEr('ager', 'ager', 'agr', 'поле, пашня'),
  makeDecl2MascEr('puer', 'puer', 'puer', 'ребёнок, мальчик'),
  makeDecl2MascEr('magister', 'magister', 'magistr', 'учитель, наставник'),
  makeDecl2MascEr('vir', 'vir', 'vir', 'муж, мужчина, человек'),
  makeDecl2Neuter('verbum', 'verb', 'слово, глагол'),
  makeDecl2Neuter('bellum', 'bell', 'война'),
  makeDecl2Neuter('exemplum', 'exempl', 'пример, образец'),
  makeDecl2Neuter('oppidum', 'oppid', 'город, укрепление'),

  // === III склонение: согласный тип (16 существительных) ===
  makeDecl3('miles', 'mīles', 'mīlitis', 'mīlit', 'm', 'consonant', 'воин'),
  makeDecl3('rex', 'rex', 'rēgis', 'rēg', 'm', 'consonant', 'царь'),
  makeDecl3('corpus', 'corpus', 'corporis', 'corpor', 'n', 'consonant', 'тело'),
  makeDecl3('tempus', 'tempus', 'temporis', 'tempor', 'n', 'consonant', 'время'),
  makeDecl3('caput', 'caput', 'capitis', 'capit', 'n', 'consonant', 'голова, столица'),
  makeDecl3('orator', 'ōrātor', 'ōrātōris', 'ōrātōr', 'm', 'consonant', 'оратор'),
  makeDecl3('homo', 'homō', 'hominis', 'homin', 'm', 'consonant', 'человек'),
  makeDecl3('nomen', 'nōmen', 'nōminis', 'nōmin', 'n', 'consonant', 'имя'),
  makeDecl3('flumen', 'flūmen', 'flūminis', 'flūmin', 'n', 'consonant', 'река, поток'),
  makeDecl3('carmen', 'carmen', 'carminis', 'carmin', 'n', 'consonant', 'песня, стихотворение'),
  makeDecl3('lex', 'lex', 'lēgis', 'lēg', 'f', 'consonant', 'закон'),
  makeDecl3('pax', 'pax', 'pācis', 'pāc', 'f', 'consonant', 'мир, покой'),
  makeDecl3('vox', 'vox', 'vōcis', 'vōc', 'f', 'consonant', 'голос'),
  makeDecl3('civitas', 'cīvitās', 'cīvitātis', 'cīvitāt', 'f', 'consonant', 'государство, гражданство'),
  makeDecl3('virtus', 'virtūs', 'virtūtis', 'virtūt', 'f', 'consonant', 'мужество, доблесть'),
  makeDecl3('iter', 'iter', 'itineris', 'itiner', 'n', 'consonant', 'путь, поход', {
    isException: true,
    exceptionLabel: 'Особая основа (iter → itiner-)',
  }),

  // === III склонение: гласный тип (7 существительных) ===
  makeDecl3('mare', 'mare', 'maris', 'mar', 'n', 'vowel', 'море'),
  makeDecl3('animal', 'animal', 'animālis', 'animāl', 'n', 'vowel', 'животное'),
  makeDecl3('exemplar', 'exemplar', 'exemplāris', 'exemplār', 'n', 'vowel', 'образец, копия'),
  makeDecl3('calcar', 'calcar', 'calcāris', 'calcār', 'n', 'vowel', 'шпора'),
  makeDecl3('insigne', 'īnsigne', 'īnsignis', 'īnsign', 'n', 'vowel', 'знак отличия'),
  makeDecl3('turris', 'turris', 'turris', 'turr', 'f', 'vowel', 'башня', {
    accSgOverride: cell('turrim', 'im', {
      alternates: ['turrem'],
      alternateEndings: ['em'],
      note: 'Гласный тип ж. р.: Acc. sg. на -im (реже -em).',
    }),
    ablSgOverride: cell('turrī', 'ī', {
      alternates: ['turre'],
      alternateEndings: ['e'],
      note: 'Гласный тип: Abl. sg. на -ī.',
    }),
  }),
  makeDecl3('securis', 'secūris', 'secūris', 'secūr', 'f', 'vowel', 'топор, секира', {
    accSgOverride: cell('secūrim', 'im', { note: 'Гласный тип ж. р.: Acc. sg. на -im.' }),
    ablSgOverride: cell('secūrī', 'ī', { note: 'Гласный тип: Abl. sg. на -ī.' }),
  }),

  // === III склонение: смешанный тип (11 существительных) ===
  makeDecl3('urbs', 'urbs', 'urbis', 'urb', 'f', 'mixed', 'город'),
  makeDecl3('nubes', 'nūbēs', 'nūbis', 'nūb', 'f', 'mixed', 'облако, туча'),
  makeDecl3('pars', 'pars', 'partis', 'part', 'f', 'mixed', 'часть, сторона'),
  makeDecl3('civis', 'cīvis', 'cīvis', 'cīv', 'm/f', 'mixed', 'гражданин'),
  makeDecl3('hostis', 'hostis', 'hostis', 'host', 'm', 'mixed', 'враг, неприятель'),
  makeDecl3('navis', 'nāvis', 'nāvis', 'nāv', 'f', 'mixed', 'корабль'),
  makeDecl3('mons', 'mōns', 'montis', 'mont', 'm', 'mixed', 'гора'),
  makeDecl3('pons', 'pōns', 'pontis', 'pont', 'm', 'mixed', 'мост'),
  makeDecl3('nox', 'nox', 'noctis', 'noct', 'f', 'mixed', 'ночь'),
  makeDecl3('mors', 'mors', 'mortis', 'mort', 'f', 'mixed', 'смерть'),
  makeDecl3('ars', 'ars', 'artis', 'art', 'f', 'mixed', 'искусство, ремесло'),

  // === III склонение: особые/неправильные слова (3) ===
  visNoun,
  bosNoun,
  iuppiterNoun,

  // === IV склонение (11 существительных, включая domus, manus, tribus) ===
  makeDecl4Masc('exercitus', 'exercit', 'm', 'войско'),
  makeDecl4Masc('fructus', 'frūct', 'm', 'плод'),
  makeDecl4Masc('casus', 'cās', 'm', 'случай, падение, падеж'),
  makeDecl4Masc('gradus', 'grad', 'm', 'шаг, ступень'),
  makeDecl4Masc('impetus', 'impet', 'm', 'натиск, нападение'),
  makeDecl4Masc('sensus', 'sēns', 'm', 'чувство'),
  makeDecl4Masc('adventus', 'advent', 'm', 'приход, прибытие'),
  makeDecl4Neuter('cornu', 'corn', 'рог, фланг войска'),
  makeDecl4Neuter('genu', 'gen', 'колено'),
  makeDecl4Masc('manus', 'man', 'f', 'рука; отряд'),
  makeDecl4Masc('tribus', 'trib', 'f', 'триба (округ)', { datAblPlUbus: true }),
  domusNoun,

  // === V склонение (7 существительных) ===
  makeDecl5('res', 'r', 'f', 'вещь, дело, обстоятельство', false),
  makeDecl5('dies', 'di', 'm', 'день, срок', true, {
    isException: true,
    exceptionLabel: 'Исключение по роду (чаще m в V скл.)',
    specialNote: 'Обычно м. р., иногда (при значении «срок») — ж. р.',
  }),
  makeDecl5('acies', 'aci', 'f', 'острие, боевой строй', true),
  makeDecl5('facies', 'faci', 'f', 'лицо, внешний вид', true),
  makeDecl5('fides', 'fid', 'f', 'верность, вера, доверие', false),
  makeDecl5('spes', 'sp', 'f', 'надежда', false),
  makeDecl5('meridies', 'merīdi', 'm', 'полдень', true, {
    isException: true,
    exceptionLabel: 'Исключение по роду (m в V скл.)',
  }),
];

export const NOUN_BY_ID: Record<string, NounEntry> = Object.fromEntries(
  NOUNS.map((n) => [n.id, n])
);

export const ALL_DECLENSION_CASES: CaseKey[] = ['nom', 'gen', 'dat', 'acc', 'abl', 'voc'];
