import { BookOpen, Volume2, VolumeX } from 'lucide-react';
import type { TrainerMode } from '../data/types';

interface HeaderProps {
  mode: TrainerMode;
  onModeChange: (mode: TrainerMode) => void;
  onOpenCheatSheet: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const NAV_ITEMS: Array<{ id: TrainerMode; label: string }> = [
  { id: 'identify', label: 'Определить' },
  { id: 'table', label: 'Полная таблица' },
  { id: 'blitz', label: 'Блиц' },
  { id: 'dictionary', label: 'Словарь' },
];

export function Header({
  mode,
  onModeChange,
  onOpenCheatSheet,
  soundEnabled,
  onToggleSound,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onModeChange('menu')}
          aria-label="Латинские склонения — перейти в главное меню"
          className="font-latin shrink-0 cursor-pointer whitespace-nowrap text-lg font-semibold tracking-tight text-[#1B365D] transition-colors hover:text-[#0F1E33] focus-visible:outline-2 focus-visible:outline-[#1B365D] sm:text-xl"
        >
          Латинские склонения
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Режимы тренажёра" className="hidden h-full items-stretch gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex shrink-0 items-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#1B365D] ${
                  active ? 'text-[#1B365D]' : 'text-[#475569] hover:text-[#142030]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#1B365D]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Sound toggle + Primary action */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-sound-toggle="true"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Выключить звуки' : 'Включить звуки'}
            title={soundEnabled ? 'Выключить звуки' : 'Включить звуки'}
            className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] ${
              soundEnabled
                ? 'border-[#DCE2EA] bg-white text-[#1B365D] hover:border-[#1B365D] hover:bg-[#F2F5FA]'
                : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#94A3B8] hover:border-[#B6C2D4] hover:text-[#475569]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCheatSheet}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#1B365D] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F1E33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] sm:px-3.5"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Шпаргалка</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip: balanced 4-column grid, zero clipping */}
      <nav
        aria-label="Режимы тренажёра (мобильное меню)"
        className="grid grid-cols-4 gap-1 border-t border-[#ECEFF4] px-2 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = mode === item.id;
          const mobileLabel = item.id === 'table' ? 'Таблица' : item.label;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 truncate rounded px-1.5 py-2 text-center text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#E8EEF6] text-[#1B365D]'
                  : 'text-[#475569] hover:bg-[#F2F5FA] hover:text-[#142030]'
              }`}
            >
              {mobileLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
