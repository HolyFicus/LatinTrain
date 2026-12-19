export type DeclensionNumber = 1 | 2 | 3 | 4 | 5;

export type Declension3Subtype = 'consonant' | 'vowel' | 'mixed';

export type Gender = 'm' | 'f' | 'n' | 'm/f';

export type CaseKey = 'nom' | 'gen' | 'dat' | 'acc' | 'abl' | 'voc';

export type NumberKey = 'sg' | 'pl';

export type InputFormat = 'full' | 'ending';

export type TrainerMode = 'menu' | 'identify' | 'table' | 'blitz' | 'dictionary';

export type TutorialMode = 'identify' | 'table' | 'blitz';

export type TutorialsSeen = Record<TutorialMode, boolean>;

export interface ModeProgressEntry {
  completed: number;
  correct: number;
  incorrect: number;
  lastPracticedAt: number | null;
}

export type ModeProgressMap = Record<TutorialMode, ModeProgressEntry>;

export interface SavedSessionRecord {
  id: string;
  date: number;
  correct: number;
  incorrect: number;
  accuracyPercent: number;
}

export interface PersistedTrainerState {
  stats: SessionStats;
  modeProgress: ModeProgressMap;
  tutorialsSeen: TutorialsSeen;
  filters: FilterState;
  inputFormat: InputFormat;
  currentNounId: string;
  sessionHistory: SavedSessionRecord[];
  soundEnabled?: boolean;
}

export interface FormEntry {
  /** Full canonical form with macrons (or null if defective / unattested). */
  form: string | null;
  /** Ending after stem with macrons (empty string if defective or unsplit irregular). */
  ending: string;
  /** Alternate grammatically valid forms accepted during checking (with macrons). */
  alternates?: string[];
  /** Optional alternate endings accepted in ending-only mode. */
  alternateEndings?: string[];
  /** Optional short note for this specific cell (e.g. locative or irregular note). */
  note?: string;
}

export interface NounEntry {
  id: string;
  nomSg: string;
  genSg: string;
  /** Display dictionary entry matching textbook format, e.g. "mīles, mīlitis m" */
  dictionaryForm: string;
  gender: Gender;
  translation: string;
  declension: DeclensionNumber;
  subtype?: Declension3Subtype;
  /** Clean stem without trailing hyphen (e.g. "mīlit", "rēg"). */
  stem: string;
  /** Whether the noun is an exception (gender exception, IV/II mixed, defective, irregular). */
  isException: boolean;
  /** Short Russian exception badge text when applicable. */
  exceptionLabel?: string;
  /** Key rule explanation shown in hints and feedback. */
  ruleHint: string;
  /** Singular forms are unattested if false (not used in current set). */
  singularOnly?: boolean;
  /** Special note on stem / ending behavior (e.g. II decl Voc. sg. -e, III mixed). */
  specialNote?: string;
  /** Display override for ending-only stem prompt when stem shifts inside paradigm (e.g. Iuppiter). */
  forms: {
    sg: Record<CaseKey, FormEntry>;
    pl: Record<CaseKey, FormEntry>;
  };
}

export interface CaseMeta {
  key: CaseKey;
  latin: string;
  shortLatin: string;
  russianName: string;
  russianShort: string;
  questions: string;
  fullLabel: string;
  functions: string;
}

export type ExceptionFilterMode = 'all' | 'only' | 'exclude';

export type GenderFilter = 'm' | 'f' | 'n';

export interface FilterState {
  declensions: DeclensionNumber[];
  onlyThirdThreeTypes: boolean;
  onlyExceptions: boolean;
  thirdSubtypes?: Declension3Subtype[];
  genders?: GenderFilter[];
  exceptionMode?: ExceptionFilterMode;
}

export interface MistakeRecord {
  nounId: string;
  lemma: string;
  declension: DeclensionNumber;
  subtype?: Declension3Subtype;
  caseKey?: CaseKey;
  number?: NumberKey;
  userAnswer: string;
  expectedForm: string;
  timestamp: number;
}

export interface SessionStats {
  correct: number;
  incorrect: number;
  byDeclension: Record<DeclensionNumber, { correct: number; incorrect: number }>;
  missedNounIds: string[];
  recentMistakes: MistakeRecord[];
}

export interface DecisionAnalysisResponse {
  model: string;
  errorCategory: {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
  isNearMiss: {
    probability: number;
    confidence: number;
  } | null;
  masteryRubric: {
    score: number;
    maxScore: number;
    confidence: number;
    probabilities: Record<string, number>;
    legend: Record<string, string>;
  } | null;
}

export interface SessionReadinessResponse {
  model: string;
  recommendedFocus: {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
  readyForExam: {
    probability: number;
    confidence: number;
  } | null;
  readinessLevel: {
    score: number;
    maxScore: number;
    confidence: number;
    probabilities: Record<string, number>;
    legend: Record<string, string>;
  } | null;
}
