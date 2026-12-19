import test from 'node:test';
import assert from 'node:assert/strict';
import { NOUNS, NOUN_BY_ID } from '../data/nouns';
import {
  checkDeclensionIdentification,
  checkNounForm,
  createInitialStats,
  filterNouns,
  formUsesStemPrefix,
  getAccuracyPercent,
  normalizeLatin,
  recordAttempt,
} from './declension';

test('dictionary has at least 60-80 nouns evenly covering all 5 declensions and exceptions', () => {
  assert.ok(NOUNS.length >= 80, `Expected >= 80 nouns, got ${NOUNS.length}`);
  const byDecl = [1, 2, 3, 4, 5].map((d) => NOUNS.filter((n) => n.declension === d).length);
  assert.ok(byDecl[0] >= 10, `I decl count: ${byDecl[0]}`);
  assert.ok(byDecl[1] >= 10, `II decl count: ${byDecl[1]}`);
  assert.ok(byDecl[2] >= 25, `III decl count: ${byDecl[2]}`);
  assert.ok(byDecl[3] >= 10, `IV decl count: ${byDecl[3]}`);
  assert.ok(byDecl[4] >= 6, `V decl count: ${byDecl[4]}`);

  for (const required of ['nauta', 'agricola', 'incola', 'miles', 'rex', 'corpus', 'tempus', 'caput', 'mare', 'turris', 'securis', 'vis', 'urbs', 'nubes', 'pars', 'civis', 'exercitus', 'fructus', 'cornu', 'domus', 'manus', 'res', 'dies', 'bos', 'iuppiter']) {
    assert.ok(NOUN_BY_ID[required], `Missing required noun: ${required}`);
  }
});

test('all neuter nouns obey the neuter rule (Acc === Nom, plural ends in -a / -ia / -ua)', () => {
  for (const noun of NOUNS.filter((n) => n.gender === 'n')) {
    assert.equal(noun.forms.sg.acc.form, noun.forms.sg.nom.form, `${noun.id} sg acc !== nom`);
    assert.equal(noun.forms.pl.acc.form, noun.forms.pl.nom.form, `${noun.id} pl acc !== nom`);
    assert.equal(noun.forms.pl.voc.form, noun.forms.pl.nom.form, `${noun.id} pl voc !== nom`);
    const plNom = noun.forms.pl.nom.form ?? '';
    if (noun.declension === 3 && noun.subtype === 'vowel') {
      assert.ok(plNom.endsWith('ia'), `${noun.id} vowel neuter pl should end in -ia, got ${plNom}`);
    } else if (noun.declension === 4) {
      assert.ok(plNom.endsWith('ua'), `${noun.id} IV neuter pl should end in -ua, got ${plNom}`);
    } else {
      assert.ok(plNom.endsWith('a'), `${noun.id} neuter pl should end in -a, got ${plNom}`);
    }
  }
});

test('II declension masculine -us has Voc. sg. -e (and -ius has -ī)', () => {
  assert.equal(NOUN_BY_ID.lupus.forms.sg.voc.form, 'lupe');
  assert.equal(NOUN_BY_ID.amicus.forms.sg.voc.form, 'amīce');
  assert.equal(NOUN_BY_ID.filius.forms.sg.voc.form, 'fīlī');
  assert.equal(NOUN_BY_ID.puer.forms.sg.voc.form, 'puer');
  assert.equal(NOUN_BY_ID.ager.forms.sg.voc.form, 'ager');
});

test('III declension subtypes obey Abl. sg. and Gen. pl. rules', () => {
  const miles = NOUN_BY_ID.miles;
  assert.equal(miles.subtype, 'consonant');
  assert.equal(miles.forms.sg.abl.form, 'mīlite');
  assert.equal(miles.forms.pl.gen.form, 'mīlitum');

  const mare = NOUN_BY_ID.mare;
  assert.equal(mare.subtype, 'vowel');
  assert.equal(mare.forms.sg.abl.form, 'marī');
  assert.equal(mare.forms.pl.gen.form, 'marium');
  assert.equal(mare.forms.pl.nom.form, 'maria');

  const turris = NOUN_BY_ID.turris;
  assert.equal(turris.subtype, 'vowel');
  assert.equal(turris.forms.sg.acc.form, 'turrim');
  assert.equal(turris.forms.sg.abl.form, 'turrī');

  const pars = NOUN_BY_ID.pars;
  assert.equal(pars.subtype, 'mixed');
  assert.equal(pars.forms.sg.abl.form, 'parte');
  assert.equal(pars.forms.pl.gen.form, 'partium');
});

test('irregular nouns domus, vis, bos, Iuppiter match textbook forms', () => {
  assert.equal(NOUN_BY_ID.domus.forms.sg.abl.form, 'domō');
  assert.equal(NOUN_BY_ID.domus.forms.pl.gen.form, 'domōrum');
  assert.ok(NOUN_BY_ID.domus.forms.pl.gen.alternates?.includes('domuum'));
  assert.equal(NOUN_BY_ID.domus.forms.pl.acc.form, 'domōs');
  assert.ok(NOUN_BY_ID.domus.forms.pl.acc.alternates?.includes('domūs'));

  assert.equal(NOUN_BY_ID.vis.forms.sg.gen.form, null);
  assert.equal(NOUN_BY_ID.vis.forms.sg.acc.form, 'vim');
  assert.equal(NOUN_BY_ID.vis.forms.pl.nom.form, 'vīrēs');
  assert.equal(NOUN_BY_ID.vis.forms.pl.gen.form, 'vīrium');

  assert.equal(NOUN_BY_ID.bos.forms.pl.gen.form, 'boum');
  assert.equal(NOUN_BY_ID.bos.forms.pl.dat.form, 'būbus');

  assert.equal(NOUN_BY_ID.iuppiter.forms.sg.gen.form, 'Iovis');
  assert.equal(NOUN_BY_ID.iuppiter.forms.pl.nom.form, null);
});

test('macron-tolerant checking accepts amici for amīcī and ending-only mode accepts -em and em', () => {
  assert.equal(normalizeLatin('  Amīcī  '), 'amici');
  const amicusRes = checkNounForm(NOUN_BY_ID.amicus, 'gen', 'sg', '  AMICI ', 'full');
  assert.equal(amicusRes.isCorrect, true);
  assert.equal(amicusRes.missingMacrons, true);
  assert.equal(amicusRes.matchedForm, 'amīcī');

  const miles = NOUN_BY_ID.miles;
  assert.equal(formUsesStemPrefix(miles, miles.forms.sg.nom), false);
  assert.equal(formUsesStemPrefix(miles, miles.forms.sg.acc), true);
  assert.equal(checkNounForm(miles, 'acc', 'sg', '-em', 'ending').isCorrect, true);
  assert.equal(checkNounForm(miles, 'acc', 'sg', 'em', 'ending').isCorrect, true);
  assert.equal(checkNounForm(miles, 'acc', 'sg', 'militem', 'ending').isCorrect, true);
  assert.equal(checkNounForm(miles, 'acc', 'sg', 'um', 'ending').isCorrect, false);

  // Alternate form accepted for domus Gen. pl.
  assert.equal(checkNounForm(NOUN_BY_ID.domus, 'gen', 'pl', 'domuum', 'full').isCorrect, true);
  assert.equal(checkNounForm(NOUN_BY_ID.domus, 'gen', 'pl', 'domorum', 'full').isCorrect, true);
});

test('identification checking requires subtype for III declension', () => {
  const pars = NOUN_BY_ID.pars;
  assert.equal(checkDeclensionIdentification(pars, 3, 'mixed').isCorrect, true);
  assert.equal(checkDeclensionIdentification(pars, 3, 'consonant').isCorrect, false);
  assert.equal(checkDeclensionIdentification(pars, 3, 'consonant').declensionCorrect, true);
  assert.equal(checkDeclensionIdentification(pars, 3, 'consonant').subtypeCorrect, false);
  assert.equal(checkDeclensionIdentification(NOUN_BY_ID.stella, 1, null).isCorrect, true);
});

test('filtering and session stats tracking work accurately', () => {
  const thirdOnly = filterNouns(NOUNS, { declensions: [1], onlyThirdThreeTypes: true, onlyExceptions: false }, false, []);
  assert.ok(thirdOnly.every((n) => n.declension === 3));

  const exceptionsOnly = filterNouns(NOUNS, { declensions: [], onlyThirdThreeTypes: false, onlyExceptions: true }, false, []);
  assert.ok(exceptionsOnly.every((n) => n.isException));
  assert.ok(exceptionsOnly.some((n) => n.id === 'nauta'));
  assert.ok(exceptionsOnly.some((n) => n.id === 'domus'));

  let stats = createInitialStats();
  stats = recordAttempt(stats, NOUN_BY_ID.pars, false, {
    userAnswer: 'partes',
    expectedForm: 'partium',
    caseKey: 'gen',
    number: 'pl',
  });
  assert.equal(stats.incorrect, 1);
  assert.deepEqual(stats.missedNounIds, ['pars']);
  assert.equal(getAccuracyPercent(stats), 0);

  const missedPool = filterNouns(NOUNS, { declensions: [], onlyThirdThreeTypes: false, onlyExceptions: false }, true, stats.missedNounIds);
  assert.equal(missedPool.length, 1);
  assert.equal(missedPool[0].id, 'pars');

  stats = recordAttempt(stats, NOUN_BY_ID.pars, true);
  assert.equal(stats.correct, 1);
  assert.equal(stats.missedNounIds.length, 0);
  assert.equal(getAccuracyPercent(stats), 50);
});

test('granular filtering by III subtype, gender, and exception exclusion', () => {
  const vowelAndMixed = filterNouns(
    NOUNS,
    {
      declensions: [3],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      thirdSubtypes: ['vowel', 'mixed'],
    },
    false,
    []
  );
  assert.ok(vowelAndMixed.length > 0);
  assert.ok(vowelAndMixed.every((n) => n.declension === 3 && (n.subtype === 'vowel' || n.subtype === 'mixed')));
  assert.ok(!vowelAndMixed.some((n) => n.id === 'miles'));

  const decl1And3Mixed = filterNouns(
    NOUNS,
    {
      declensions: [1, 3],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      thirdSubtypes: ['mixed'],
    },
    false,
    []
  );
  assert.ok(decl1And3Mixed.some((n) => n.declension === 1));
  assert.ok(decl1And3Mixed.some((n) => n.declension === 3 && n.subtype === 'mixed'));
  assert.ok(!decl1And3Mixed.some((n) => n.declension === 3 && n.subtype === 'consonant'));

  const neuterOnly = filterNouns(
    NOUNS,
    {
      declensions: [],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      genders: ['n'],
    },
    false,
    []
  );
  assert.ok(neuterOnly.length > 0);
  assert.ok(neuterOnly.every((n) => n.gender === 'n'));

  const noExceptions = filterNouns(
    NOUNS,
    {
      declensions: [1],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      exceptionMode: 'exclude',
    },
    false,
    []
  );
  assert.ok(noExceptions.every((n) => !n.isException));
  assert.ok(!noExceptions.some((n) => n.id === 'nauta'));
});

test('ending-only mode flags valid endings in full-word cells with Внимательнее warning instead of error', () => {
  const milesNomEs = checkNounForm(NOUN_BY_ID.miles, 'nom', 'sg', '-es', 'ending');
  assert.equal(milesNomEs.isCorrect, false);
  assert.equal(milesNomEs.isAttentionWarning, true);
  assert.equal(milesNomEs.matchedEnding, 'es');

  const filiusVocI = checkNounForm(NOUN_BY_ID.filius, 'voc', 'sg', 'i', 'ending');
  assert.equal(filiusVocI.isCorrect, false);
  assert.equal(filiusVocI.isAttentionWarning, true);

  const corpusNomUs = checkNounForm(NOUN_BY_ID.corpus, 'nom', 'sg', 'us', 'ending');
  assert.equal(corpusNomUs.isAttentionWarning, true);

  const corpusNomWrong = checkNounForm(NOUN_BY_ID.corpus, 'nom', 'sg', '-ae', 'ending');
  assert.equal(Boolean(corpusNomWrong.isAttentionWarning), false);
  assert.equal(corpusNomWrong.isCorrect, false);

  const bosGenPlUm = checkNounForm(NOUN_BY_ID.bos, 'gen', 'pl', '-um', 'ending');
  assert.equal(bosGenPlUm.isAttentionWarning, true);

  const milesNomFull = checkNounForm(NOUN_BY_ID.miles, 'nom', 'sg', 'miles', 'ending');
  assert.equal(milesNomFull.isCorrect, true);
  assert.equal(Boolean(milesNomFull.isAttentionWarning), false);

  // In full-word mode, short ending is still treated as a normal error
  const corpusFullMode = checkNounForm(NOUN_BY_ID.corpus, 'nom', 'sg', 'us', 'full');
  assert.equal(Boolean(corpusFullMode.isAttentionWarning), false);
  assert.equal(corpusFullMode.isCorrect, false);
});
