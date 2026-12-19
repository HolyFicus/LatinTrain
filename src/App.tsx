import { useCallback, useEffect, useMemo, useState } from 'react';
import { BlitzMode } from './components/BlitzMode';
import { CheatSheetModal } from './components/CheatSheetModal';
import { DictionaryView } from './components/DictionaryView';
import { FilterBar } from './components/FilterBar';
import { FullTableMode } from './components/FullTableMode';
import { Header } from './components/Header';
import { IdentifyMode } from './components/IdentifyMode';
import { SessionStatsBar } from './components/SessionStatsBar';
import { StartMenu } from './components/StartMenu';
import { TutorialOverlay } from './components/TutorialOverlay';
import { NOUN_BY_ID, NOUNS } from './data/nouns';
import type {
  CaseKey,
  FilterState,
  InputFormat,
  ModeProgressMap,
  NounEntry,
  NumberKey,
  SavedSessionRecord,
  SessionStats,
  TrainerMode,
  TutorialMode,
  TutorialsSeen,
} from './data/types';
import {
  createInitialStats,
  filterNouns,
  pickBlitzPrompt,
  pickNextNoun,
  recordAttempt,
  type BlitzPrompt,
} from './utils/declension';
import {
  attachGlobalSoundListeners,
  playUnmuteChime,
  setSoundEnabled as applySoundEnabled,
} from './utils/audio';
import {
  appendSessionSnapshot,
  createInitialModeProgress,
  createInitialTutorialsSeen,
  loadPersistedState,
  recordModeProgress,
  savePersistedState,
} from './utils/storage';

const VALID_NOUN_IDS = new Set(NOUNS.map((n) => n.id));

function getInitialModeFromUrl(): TrainerMode {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramMode = params.get('mode');
    if (
      paramMode === 'identify' ||
      paramMode === 'table' ||
      paramMode === 'blitz' ||
      paramMode === 'dictionary'
    ) {
      return paramMode;
    }
    if (params.get('autostart') === '1') {
      return 'identify';
    }
  } catch {
    // Ignore URL errors
  }
  return 'menu';
}

function isTutorialMode(mode: TrainerMode): mode is TutorialMode {
  return mode === 'identify' || mode === 'table' || mode === 'blitz';
}

export default function App() {
  const initialState = useMemo(() => loadPersistedState(VALID_NOUN_IDS), []);

  const [mode, setMode] = useState<TrainerMode>(() => getInitialModeFromUrl());
  const [inputFormat, setInputFormat] = useState<InputFormat>(initialState.inputFormat);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [practiceMistakesOnly, setPracticeMistakesOnly] = useState(false);
  const [filters, setFilters] = useState<FilterState>(initialState.filters);
  const [stats, setStats] = useState<SessionStats>(initialState.stats);
  const [modeProgress, setModeProgress] = useState<ModeProgressMap>(initialState.modeProgress);
  const [tutorialsSeen, setTutorialsSeen] = useState<TutorialsSeen>(initialState.tutorialsSeen);
  const [sessionHistory, setSessionHistory] = useState<SavedSessionRecord[]>(
    initialState.sessionHistory
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialState.soundEnabled ?? true);
  const [currentNounId, setCurrentNounId] = useState<string>(initialState.currentNounId);
  const [blitzPrompt, setBlitzPrompt] = useState<BlitzPrompt | null>(() => ({
    noun: NOUN_BY_ID[initialState.currentNounId] ?? NOUN_BY_ID.miles ?? NOUNS[0],
    caseKey: 'abl',
    number: 'sg',
  }));

  // Tutorial overlay state: fullscreen for first-time launch, modal for rewatch
  const [tutorialState, setTutorialState] = useState<{
    mode: TutorialMode | null;
    variant: 'fullscreen' | 'modal';
    enterModeOnDone: boolean;
  }>({
    mode: null,
    variant: 'fullscreen',
    enterModeOnDone: false,
  });

  // Attach global click & typing sound listeners once
  useEffect(() => {
    return attachGlobalSoundListeners();
  }, []);

  // Sync mute state to audio engine
  useEffect(() => {
    applySoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // Persist entire session progress automatically on every change
  useEffect(() => {
    savePersistedState({
      stats,
      modeProgress,
      tutorialsSeen,
      filters,
      inputFormat,
      currentNounId,
      sessionHistory,
      soundEnabled,
    });
  }, [
    stats,
    modeProgress,
    tutorialsSeen,
    filters,
    inputFormat,
    currentNounId,
    sessionHistory,
    soundEnabled,
  ]);

  const pool = useMemo(
    () => filterNouns(NOUNS, filters, practiceMistakesOnly, stats.missedNounIds),
    [filters, practiceMistakesOnly, stats.missedNounIds]
  );

  // Keep current noun valid whenever pool changes
  useEffect(() => {
    if (pool.length === 0) return;
    if (!pool.some((n) => n.id === currentNounId)) {
      setCurrentNounId(pool[0].id);
    }
    if (!blitzPrompt || !pool.some((n) => n.id === blitzPrompt.noun.id)) {
      setBlitzPrompt(pickBlitzPrompt(pool));
    }
  }, [pool, currentNounId, blitzPrompt]);

  // Automatically exit mistakes mode when all missed words are fixed
  useEffect(() => {
    if (practiceMistakesOnly && stats.missedNounIds.length === 0) {
      setPracticeMistakesOnly(false);
    }
  }, [practiceMistakesOnly, stats.missedNounIds.length]);

  const currentNoun: NounEntry | null = useMemo(() => {
    if (pool.length === 0) return null;
    return pool.find((n) => n.id === currentNounId) ?? pool[0];
  }, [pool, currentNounId]);

  const navigateToMode = useCallback(
    (nextMode: TrainerMode) => {
      if (isTutorialMode(nextMode) && !tutorialsSeen[nextMode]) {
        setTutorialState({
          mode: nextMode,
          variant: 'fullscreen',
          enterModeOnDone: true,
        });
        return;
      }
      setMode(nextMode);
    },
    [tutorialsSeen]
  );

  const openTutorialModal = useCallback((target: TutorialMode) => {
    setTutorialState({
      mode: target,
      variant: 'modal',
      enterModeOnDone: false,
    });
  }, []);

  const handleTutorialFinish = useCallback(() => {
    setTutorialState((prev) => {
      if (prev.mode) {
        setTutorialsSeen((seen) => ({ ...seen, [prev.mode!]: true }));
        if (prev.enterModeOnDone) {
          setMode(prev.mode);
        }
      }
      return { mode: null, variant: 'modal', enterModeOnDone: false };
    });
  }, []);

  const handleNextNoun = useCallback(() => {
    const next = pickNextNoun(pool, currentNoun?.id);
    if (next) setCurrentNounId(next.id);
  }, [pool, currentNoun?.id]);

  const handleNextBlitz = useCallback(() => {
    const prevKey = blitzPrompt
      ? `${blitzPrompt.noun.id}:${blitzPrompt.number}:${blitzPrompt.caseKey}`
      : undefined;
    const next = pickBlitzPrompt(pool, prevKey);
    setBlitzPrompt(next);
  }, [pool, blitzPrompt]);

  const handleAttemptResult = useCallback(
    (
      noun: NounEntry,
      isCorrect: boolean,
      detail?: { caseKey?: CaseKey; number?: NumberKey; userAnswer: string; expectedForm: string }
    ) => {
      setStats((prev) => recordAttempt(prev, noun, isCorrect, detail));
      if (isTutorialMode(mode)) {
        setModeProgress((prev) => recordModeProgress(prev, mode, isCorrect));
      }
    },
    [mode]
  );

  const handleStartMistakesPractice = useCallback(() => {
    if (stats.missedNounIds.length === 0) return;
    setPracticeMistakesOnly(true);
    const missedPool = NOUNS.filter((n) => stats.missedNounIds.includes(n.id));
    if (missedPool.length > 0) {
      setCurrentNounId(missedPool[0].id);
      setBlitzPrompt(pickBlitzPrompt(missedPool));
    }
    if (mode === 'dictionary' || mode === 'menu') {
      navigateToMode('blitz');
    }
  }, [stats.missedNounIds, mode, navigateToMode]);

  const handleSaveSessionSnapshot = useCallback(() => {
    setSessionHistory((prev) => appendSessionSnapshot(prev, stats));
  }, [stats]);

  const handleResetStats = useCallback(() => {
    setSessionHistory((prev) => appendSessionSnapshot(prev, stats));
    setStats(createInitialStats());
    setPracticeMistakesOnly(false);
  }, [stats]);

  const handleResetAllProgress = useCallback(() => {
    setStats(createInitialStats());
    setModeProgress(createInitialModeProgress());
    setTutorialsSeen(createInitialTutorialsSeen());
    setSessionHistory([]);
    setPracticeMistakesOnly(false);
    setFilters({
      declensions: [],
      onlyThirdThreeTypes: false,
      onlyExceptions: false,
      thirdSubtypes: [],
      genders: [],
      exceptionMode: 'all',
    });
  }, []);

  const handleApplyRecommendedFocus = useCallback(
    (focusKey: string) => {
      setPracticeMistakesOnly(false);
      const base = {
        declensions: [] as FilterState['declensions'],
        onlyThirdThreeTypes: false,
        onlyExceptions: false,
        thirdSubtypes: [] as NonNullable<FilterState['thirdSubtypes']>,
        genders: [] as NonNullable<FilterState['genders']>,
        exceptionMode: 'all' as NonNullable<FilterState['exceptionMode']>,
      };
      if (focusKey === 'decl_1') {
        setFilters({ ...base, declensions: [1] });
      } else if (focusKey === 'decl_2') {
        setFilters({ ...base, declensions: [2] });
      } else if (focusKey === 'decl_3_consonant') {
        setFilters({ ...base, declensions: [3], thirdSubtypes: ['consonant'] });
      } else if (focusKey === 'decl_3_vowel') {
        setFilters({ ...base, declensions: [3], thirdSubtypes: ['vowel'] });
      } else if (focusKey === 'decl_3_mixed') {
        setFilters({ ...base, declensions: [3], thirdSubtypes: ['mixed'] });
      } else if (focusKey === 'decl_4') {
        setFilters({ ...base, declensions: [4] });
      } else if (focusKey === 'decl_5') {
        setFilters({ ...base, declensions: [5] });
      } else if (focusKey === 'exceptions') {
        setFilters({ ...base, onlyExceptions: true, exceptionMode: 'only' });
      } else {
        setFilters(base);
      }
      navigateToMode('blitz');
    },
    [navigateToMode]
  );

  const handlePracticeFromDictionary = useCallback(
    (noun: NounEntry) => {
      setPracticeMistakesOnly(false);
      setFilters({
        declensions: [],
        onlyThirdThreeTypes: false,
        onlyExceptions: false,
        thirdSubtypes: [],
        genders: [],
        exceptionMode: 'all',
      });
      setCurrentNounId(noun.id);
      navigateToMode('table');
    },
    [navigateToMode]
  );

  const modeHeading =
    mode === 'identify'
      ? 'Определение склонения и типа III склонения'
      : mode === 'table'
        ? 'Полная таблица склонения (6 падежей × 2 числа)'
        : mode === 'blitz'
          ? 'Блиц по падежам и числам'
          : 'Словарь существительных и таблицы форм';

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      applySoundEnabled(next);
      if (next) {
        playUnmuteChime();
      }
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F7FA] text-[#142030]">
      <Header
        mode={mode}
        onModeChange={navigateToMode}
        onOpenCheatSheet={() => setCheatSheetOpen(true)}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {mode === 'menu' ? (
          <StartMenu
            allNouns={NOUNS}
            matchingCount={pool.length}
            filters={filters}
            onFiltersChange={setFilters}
            stats={stats}
            modeProgress={modeProgress}
            tutorialsSeen={tutorialsSeen}
            sessionHistory={sessionHistory}
            onSelectMode={navigateToMode}
            onOpenDictionary={() => navigateToMode('dictionary')}
            onOpenCheatSheet={() => setCheatSheetOpen(true)}
            onWatchTutorial={openTutorialModal}
            onStartMistakesPractice={handleStartMistakesPractice}
            onSaveSessionSnapshot={handleSaveSessionSnapshot}
            onResetAllProgress={handleResetAllProgress}
          />
        ) : (
          <div key={mode} className="animate-view-enter space-y-5">
            {/* Compact page intro */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h1 className="font-latin text-2xl font-semibold tracking-tight text-[#142030] sm:text-[26px]">
                  {modeHeading}
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  {NOUNS.length} существительных из учебных материалов · I–V склонения · 3 типа III склонения · проверка без учёта макронов
                </p>
              </div>
            </div>

            {/* Session stats always visible across active modes */}
            <SessionStatsBar
              stats={stats}
              practiceMistakesOnly={practiceMistakesOnly}
              onStartMistakesPractice={handleStartMistakesPractice}
              onResetStats={handleResetStats}
              onApplyRecommendedFocus={handleApplyRecommendedFocus}
            />

            {/* Filters for training modes */}
            {mode !== 'dictionary' && (
              <FilterBar
                allNouns={NOUNS}
                filters={filters}
                onChange={setFilters}
                matchingCount={pool.length}
                practiceMistakesOnly={practiceMistakesOnly}
                missedCount={stats.missedNounIds.length}
                onExitMistakesMode={() => setPracticeMistakesOnly(false)}
              />
            )}

            {/* Main interactive stage */}
            {mode === 'identify' && (
              <IdentifyMode
                noun={currentNoun}
                onResult={handleAttemptResult}
                onNext={handleNextNoun}
                onOpenTutorial={() => openTutorialModal('identify')}
              />
            )}

            {mode === 'table' && (
              <FullTableMode
                noun={currentNoun}
                inputFormat={inputFormat}
                onInputFormatChange={setInputFormat}
                onResult={handleAttemptResult}
                onNext={handleNextNoun}
                onOpenTutorial={() => openTutorialModal('table')}
              />
            )}

            {mode === 'blitz' && (
              <BlitzMode
                prompt={blitzPrompt}
                inputFormat={inputFormat}
                onInputFormatChange={setInputFormat}
                onResult={handleAttemptResult}
                onNext={handleNextBlitz}
                onOpenTutorial={() => openTutorialModal('blitz')}
              />
            )}

            {mode === 'dictionary' && (
              <DictionaryView
                nouns={NOUNS}
                onPracticeNoun={handlePracticeFromDictionary}
              />
            )}
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-6xl border-t border-[#E2E6EC] px-4 py-5 text-xs text-[#64748B] sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Тренажёр склонений латинских существительных · Прогресс сохраняется в браузере
          </span>
          <button
            type="button"
            onClick={() => setCheatSheetOpen(true)}
            className="cursor-pointer font-medium text-[#1B365D] hover:underline"
          >
            Открыть шпаргалку
          </button>
        </div>
      </footer>

      <CheatSheetModal open={cheatSheetOpen} onClose={() => setCheatSheetOpen(false)} />

      <TutorialOverlay
        mode={tutorialState.mode}
        variant={tutorialState.variant}
        onClose={handleTutorialFinish}
        onContinue={handleTutorialFinish}
      />
    </div>
  );
}
