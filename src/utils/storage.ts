import type {
  FilterState,
  InputFormat,
  ModeProgressMap,
  PersistedTrainerState,
  SavedSessionRecord,
  SessionStats,
  TutorialMode,
  TutorialsSeen,
} from '../data/types';
import { createInitialStats } from './declension';

export const TRAINER_STORAGE_KEY = 'latin_declension_trainer_state_v2';
export const LEGACY_STATS_KEY = 'latin_declension_trainer_stats_v1';

export function createInitialModeProgress(): ModeProgressMap {
  return {
    identify: { completed: 0, correct: 0, incorrect: 0, lastPracticedAt: null },
    table: { completed: 0, correct: 0, incorrect: 0, lastPracticedAt: null },
    blitz: { completed: 0, correct: 0, incorrect: 0, lastPracticedAt: null },
  };
}

export function createInitialTutorialsSeen(): TutorialsSeen {
  return {
    identify: false,
    table: false,
    blitz: false,
  };
}

export function createInitialPersistedState(defaultNounId = 'miles'): PersistedTrainerState {
  return {
    stats: createInitialStats(),
    modeProgress: createInitialModeProgress(),
    tutorialsSeen: createInitialTutorialsSeen(),
    filters: {
      declensions: [],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      thirdSubtypes: [],
      genders: [],
      exceptionMode: 'all',
    },
    inputFormat: 'full',
    currentNounId: defaultNounId,
    sessionHistory: [],
    soundEnabled: true,
  };
}

export function recordModeProgress(
  prev: ModeProgressMap,
  mode: TutorialMode,
  isCorrect: boolean,
  now = Date.now()
): ModeProgressMap {
  const current = prev[mode];
  return {
    ...prev,
    [mode]: {
      completed: current.completed + 1,
      correct: current.correct + (isCorrect ? 1 : 0),
      incorrect: current.incorrect + (isCorrect ? 0 : 1),
      lastPracticedAt: now,
    },
  };
}

export function appendSessionSnapshot(
  history: SavedSessionRecord[],
  stats: SessionStats,
  now = Date.now()
): SavedSessionRecord[] {
  const total = stats.correct + stats.incorrect;
  if (total === 0) return history;
  const record: SavedSessionRecord = {
    id: `sess_${now}`,
    date: now,
    correct: stats.correct,
    incorrect: stats.incorrect,
    accuracyPercent: Math.round((stats.correct / total) * 100),
  };
  return [record, ...history].slice(0, 12);
}

function isValidDeclensionNumber(value: unknown): value is 1 | 2 | 3 | 4 | 5 {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function sanitizePersistedState(
  raw: unknown,
  validNounIds: Set<string>,
  defaultNounId = 'miles'
): PersistedTrainerState {
  const base = createInitialPersistedState(defaultNounId);
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<PersistedTrainerState>;

  const stats: SessionStats =
    data.stats &&
    typeof data.stats.correct === 'number' &&
    typeof data.stats.incorrect === 'number' &&
    data.stats.byDeclension &&
    Array.isArray(data.stats.missedNounIds)
      ? {
          correct: Math.max(0, data.stats.correct),
          incorrect: Math.max(0, data.stats.incorrect),
          byDeclension: {
            1: {
              correct: Number(data.stats.byDeclension[1]?.correct) || 0,
              incorrect: Number(data.stats.byDeclension[1]?.incorrect) || 0,
            },
            2: {
              correct: Number(data.stats.byDeclension[2]?.correct) || 0,
              incorrect: Number(data.stats.byDeclension[2]?.incorrect) || 0,
            },
            3: {
              correct: Number(data.stats.byDeclension[3]?.correct) || 0,
              incorrect: Number(data.stats.byDeclension[3]?.incorrect) || 0,
            },
            4: {
              correct: Number(data.stats.byDeclension[4]?.correct) || 0,
              incorrect: Number(data.stats.byDeclension[4]?.incorrect) || 0,
            },
            5: {
              correct: Number(data.stats.byDeclension[5]?.correct) || 0,
              incorrect: Number(data.stats.byDeclension[5]?.incorrect) || 0,
            },
          },
          missedNounIds: data.stats.missedNounIds.filter(
            (id): id is string => typeof id === 'string' && validNounIds.has(id)
          ),
          recentMistakes: Array.isArray(data.stats.recentMistakes)
            ? data.stats.recentMistakes.slice(0, 30)
            : [],
        }
      : base.stats;

  const modeProgress = createInitialModeProgress();
  if (data.modeProgress && typeof data.modeProgress === 'object') {
    for (const key of ['identify', 'table', 'blitz'] as TutorialMode[]) {
      const entry = data.modeProgress[key];
      if (entry && typeof entry === 'object') {
        modeProgress[key] = {
          completed: Number(entry.completed) || 0,
          correct: Number(entry.correct) || 0,
          incorrect: Number(entry.incorrect) || 0,
          lastPracticedAt: typeof entry.lastPracticedAt === 'number' ? entry.lastPracticedAt : null,
        };
      }
    }
  }

  const tutorialsSeen: TutorialsSeen = {
    identify: Boolean(data.tutorialsSeen?.identify),
    table: Boolean(data.tutorialsSeen?.table),
    blitz: Boolean(data.tutorialsSeen?.blitz),
  };

  const validSubtypes = new Set(['consonant', 'vowel', 'mixed']);
  const validGenders = new Set(['m', 'f', 'n']);
  const rawExMode = data.filters?.exceptionMode;
  const exceptionMode =
    rawExMode === 'only' || rawExMode === 'exclude' || rawExMode === 'all'
      ? rawExMode
      : data.filters?.onlyExceptions
        ? 'only'
        : 'all';

  const filters: FilterState = {
    declensions: Array.isArray(data.filters?.declensions)
      ? data.filters.declensions.filter(isValidDeclensionNumber)
      : [],
    onlyThirdThreeTypes: Boolean(data.filters?.onlyThirdThreeTypes),
    onlyExceptions: exceptionMode === 'only',
    thirdSubtypes: Array.isArray(data.filters?.thirdSubtypes)
      ? data.filters.thirdSubtypes.filter(
          (s): s is 'consonant' | 'vowel' | 'mixed' =>
            typeof s === 'string' && validSubtypes.has(s)
        )
      : [],
    genders: Array.isArray(data.filters?.genders)
      ? data.filters.genders.filter(
          (g): g is 'm' | 'f' | 'n' => typeof g === 'string' && validGenders.has(g)
        )
      : [],
    exceptionMode,
  };

  const inputFormat: InputFormat = data.inputFormat === 'ending' ? 'ending' : 'full';
  const currentNounId =
    typeof data.currentNounId === 'string' && validNounIds.has(data.currentNounId)
      ? data.currentNounId
      : defaultNounId;

  const sessionHistory: SavedSessionRecord[] = Array.isArray(data.sessionHistory)
    ? data.sessionHistory
        .filter(
          (item): item is SavedSessionRecord =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.date === 'number' &&
            typeof item.correct === 'number' &&
            typeof item.incorrect === 'number' &&
            typeof item.accuracyPercent === 'number'
        )
        .slice(0, 12)
    : [];

  const soundEnabled = typeof data.soundEnabled === 'boolean' ? data.soundEnabled : true;

  return {
    stats,
    modeProgress,
    tutorialsSeen,
    filters,
    inputFormat,
    currentNounId,
    sessionHistory,
    soundEnabled,
  };
}

export function loadPersistedState(validNounIds: Set<string>): PersistedTrainerState {
  try {
    const rawV2 = window.localStorage.getItem(TRAINER_STORAGE_KEY);
    if (rawV2) {
      return sanitizePersistedState(JSON.parse(rawV2), validNounIds);
    }
    const legacy = window.localStorage.getItem(LEGACY_STATS_KEY);
    if (legacy) {
      const stats = JSON.parse(legacy);
      return sanitizePersistedState({ stats }, validNounIds);
    }
  } catch {
    // Ignore storage read errors
  }
  return createInitialPersistedState();
}

export function savePersistedState(state: PersistedTrainerState): void {
  try {
    window.localStorage.setItem(TRAINER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}
