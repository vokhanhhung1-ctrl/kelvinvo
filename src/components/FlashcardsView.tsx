import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCw, Shuffle } from 'lucide-react';
import type { ChapterData, StudyState } from '../types';
import { shuffleArray } from '../utils/studyLogic';

interface FlashcardsViewProps {
  chapters: ChapterData[];
  state: StudyState;
  initialChapId?: string;
  onToggleKnown: (cardId: string) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  chapters,
  state,
  initialChapId,
  onToggleKnown,
}) => {
  const [chapId, setChapId] = useState(initialChapId || chapters[0].id);
  const [filter, setFilter] = useState<'all' | 'unknown' | 'known'>('all');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const chap = chapters.find((c) => c.id === chapId) || chapters[0];

  const orderedCards = useMemo(() => {
    return shuffleSeed > 0 ? shuffleArray(chap.flashcards) : chap.flashcards;
  }, [chap, shuffleSeed]);

  const cards = useMemo(() => {
    return orderedCards.filter((c) => {
      if (filter === 'known') return Boolean(state.fcKnown[c.id]);
      if (filter === 'unknown') return !state.fcKnown[c.id];
      return true;
    });
  }, [orderedCards, filter, state.fcKnown]);

  const safeIdx = cards.length > 0 ? Math.min(idx, cards.length - 1) : 0;
  const current = cards[safeIdx];
  const knownCount = chap.flashcards.filter((c) => Boolean(state.fcKnown[c.id])).length;
  const knownPct = chap.flashcards.length
    ? Math.round((knownCount / chap.flashcards.length) * 100)
    : 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!cards.length || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.code === 'Space') {
        if (t && (t.tagName === 'BUTTON' || t.tagName === 'A')) return;
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        setIdx((i) => (i + 1) % cards.length);
        setFlipped(false);
      } else if (e.key === 'ArrowLeft') {
        setIdx((i) => (i - 1 + cards.length) % cards.length);
        setFlipped(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cards.length]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
              Thẻ ghi nhớ 3D · {chap.code}
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Đã thuộc{' '}
              <span className="font-mono font-bold tabular-nums text-teal-700 dark:text-teal-400">
                {knownCount}/{chap.flashcards.length} ({knownPct}%)
              </span>{' '}
              · Nhấn thẻ hoặc phím Space để lật đáp án.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Chọn chương flashcard"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
            >
              {chapters.map((c) => (
                <button
                  key={c.id}
                  role="tab"
                  type="button"
                  aria-selected={chap.id === c.id}
                  onClick={() => {
                    setChapId(c.id);
                    setIdx(0);
                    setFlipped(false);
                    setShuffleSeed(0);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    chap.id === c.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {c.code}
                </button>
              ))}
            </div>

            <select
              aria-label="Lọc trạng thái thẻ"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as 'all' | 'unknown' | 'known');
                setIdx(0);
                setFlipped(false);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="all">Tất cả thẻ</option>
              <option value="unknown">Cần ôn lại</option>
              <option value="known">Đã thuộc</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setIdx(0);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Xáo thẻ</span>
            </button>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
            style={{ width: `${knownPct}%` }}
          />
        </div>
      </div>

      {!current ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-bold text-slate-900 dark:text-slate-100">
            Không có thẻ nào trong bộ lọc này
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Hãy chuyển về chế độ xem tất cả thẻ để tiếp tục ôn tập.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
          >
            Xem tất cả thẻ
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 3D Flip Card Button */}
          <div className="fc-perspective mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? 'Lật về mặt câu hỏi' : 'Lật xem đáp án thẻ'}
              className={`fc-inner relative block min-h-[280px] w-full text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 ${
                flipped ? 'is-flipped' : ''
              }`}
            >
              {/* Front Face */}
              <div className="fc-face absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-teal-500/70 bg-white p-8 shadow-sm dark:border-teal-500/60 dark:bg-slate-900">
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                  Thẻ{' '}
                  <span className="font-mono tabular-nums">
                    {safeIdx + 1} / {cards.length}
                  </span>{' '}
                  · Câu hỏi gợi nhớ
                </span>
                <p className="mt-4 text-xl font-extrabold leading-snug text-slate-900 dark:text-slate-50">
                  {current.front}
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Chạm thẻ hoặc nhấn Space để xem đáp án</span>
                </span>
              </div>

              {/* Back Face */}
              <div className="fc-face fc-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-blue-500/70 bg-teal-50/40 p-8 shadow-sm dark:border-blue-500/60 dark:bg-slate-900">
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Đáp án &amp; Trọng tâm ghi nhớ
                </span>
                <p className="mt-4 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg dark:text-slate-100">
                  {current.back}
                </p>
                <span className="mt-6 text-xs text-slate-500 dark:text-slate-400">
                  Nhấn để lật lại mặt câu hỏi
                </span>
              </div>
            </button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIdx((safeIdx - 1 + cards.length) % cards.length);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Thẻ trước</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleKnown(current.id)}
              aria-pressed={Boolean(state.fcKnown[current.id])}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                state.fcKnown[current.id]
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-slate-300 bg-white text-slate-800 hover:border-emerald-600 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {state.fcKnown[current.id] ? 'Đã thuộc thẻ này' : 'Đánh dấu đã thuộc'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIdx((safeIdx + 1) % cards.length);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <span>Thẻ tiếp theo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
