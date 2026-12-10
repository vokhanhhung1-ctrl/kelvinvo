import React from 'react';
import type { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  mistakeCount: number;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'Học bài' },
  { id: 'theory', label: 'Lý thuyết' },
  { id: 'lab', label: 'Mô phỏng' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'formulas', label: 'Công thức' },
  { id: 'exam', label: 'Thi thử' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  mistakeCount,
  onNavigate,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-extrabold tracking-tight text-slate-900 transition-colors hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-slate-50 dark:hover:text-teal-400"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-extrabold text-white">
            Cd
          </span>
          <span>ChemDent Studio</span>
        </button>

        {/* Zone 2: 6 Concise Single-Line Nav Links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-5 md:flex lg:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isCurrent =
              activeView === item.id ||
              (item.id === 'home' && activeView === 'study');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 ${
                  isCurrent
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-teal-600 dark:bg-teal-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => onNavigate('mistakes')}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-4 sm:text-sm ${
              activeView === 'mistakes'
                ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
                : 'bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400'
            }`}
          >
            {mistakeCount > 0 ? `Sổ câu sai (${mistakeCount})` : 'Sổ câu sai'}
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation strip */}
      <nav
        aria-label="Điều hướng di động"
        className="flex items-center justify-between gap-0.5 overflow-x-auto border-t border-slate-200/80 px-2 py-1.5 dark:border-slate-800 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isCurrent =
            activeView === item.id ||
            (item.id === 'home' && activeView === 'study');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`shrink-0 whitespace-nowrap rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-2.5 sm:text-xs ${
                isCurrent
                  ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
