import { InputIcon } from './InputIcons';
import type { GameCategory, InputSupport } from '../types/game';

const CATEGORIES: Array<'All' | GameCategory> = [
  'All',
  'FPS',
  'Tactical',
  'Action',
  '3D',
  'Sports',
];

const INPUT_FILTERS: Array<'All' | InputSupport> = [
  'All',
  'Desktop',
  'Mobile Touch',
  'Gamepad',
];

interface FilterBarProps {
  category: 'All' | GameCategory;
  input: 'All' | InputSupport;
  resultCount: number;
  hasActiveFilters: boolean;
  onCategoryChange: (value: 'All' | GameCategory) => void;
  onInputChange: (value: 'All' | InputSupport) => void;
  onReset: () => void;
}

export function FilterBar({
  category,
  input,
  resultCount,
  hasActiveFilters,
  onCategoryChange,
  onInputChange,
  onReset,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-center lg:justify-between">
      {/* Category selector */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
        role="group"
        aria-label="Filter by category"
      >
        {CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onCategoryChange(item)}
              aria-pressed={active}
              className={`h-8 shrink-0 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-orange-500 text-zinc-950'
                  : 'bg-zinc-900/90 text-zinc-300 border border-white/[0.06] hover:border-white/[0.16] hover:text-zinc-100'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Input filters & count */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-zinc-900/75 p-1"
          role="group"
          aria-label="Filter by input support"
        >
          {INPUT_FILTERS.map((item) => {
            const active = input === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onInputChange(item)}
                aria-pressed={active}
                className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item !== 'All' && (
                  <InputIcon
                    input={item}
                    className={`h-3.5 w-3.5 ${active ? 'text-zinc-950' : 'text-zinc-400'}`}
                  />
                )}
                <span>{item === 'All' ? 'All Inputs' : item === 'Mobile Touch' ? 'Touch' : item}</span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-zinc-500 tabular-nums whitespace-nowrap">
          {resultCount} {resultCount === 1 ? 'game' : 'games'}
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-orange-400 hover:text-orange-300 whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
