import React, { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Play,
  Trash2,
} from 'lucide-react';
import type { ChapterData, StudyItem, StudyState } from '../types';
import { qKey } from '../utils/studyLogic';
import { MintiMascot } from './MintiMascot';

interface MistakesViewProps {
  chapters: ChapterData[];
  state: StudyState;
  onChangeMistakeGrad: (grad: 1 | 2) => void;
  onClearMistakes: () => void;
  onToggleBookmark: (chapId: string, qId: number) => void;
  onStartReviewSession: (
    items: StudyItem[],
    title: string,
    mode: 'mistake' | 'bookmark'
  ) => void;
  onGoHome: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const MistakesView: React.FC<MistakesViewProps> = ({
  chapters,
  state,
  onChangeMistakeGrad,
  onClearMistakes,
  onToggleBookmark,
  onStartReviewSession,
  onGoHome,
}) => {
  const [subTab, setSubTab] = useState<'mistakes' | 'bookmarks'>('mistakes');
  const [chapFilter, setChapFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'count' | 'recent'>('count');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  // Resolve mistakes
  const resolvedMistakes = Object.entries(state.mistakes)
    .map(([k, m]) => {
      const chap = chapters.find((c) => c.id === m.chapId);
      const q = chap?.questions.find((item) => item.id === m.qId);
      if (!chap || !q) return null;
      return { k, m, chap, q };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) =>
      sortBy === 'count'
        ? b.m.wrongCount - a.m.wrongCount || b.m.at - a.m.at
        : b.m.at - a.m.at
    );

  const filteredMistakes = resolvedMistakes.filter(
    (it) => chapFilter === 'all' || it.m.chapId === chapFilter
  );

  // Resolve bookmarked questions
  const resolvedBookmarks = Object.entries(state.bookmarks)
    .filter(([, isStarred]) => Boolean(isStarred))
    .map(([k]) => {
      const [chapId, qIdStr] = k.split('::');
      const chap = chapters.find((c) => c.id === chapId);
      const q = chap?.questions.find((item) => item.id === Number(qIdStr));
      if (!chap || !q) return null;
      return { k, chap, q };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .filter((it) => chapFilter === 'all' || it.chap.id === chapFilter);

  const toggleExpand = (k: string) =>
    setExpanded((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
              Sổ tay Câu sai &amp; Câu đã đánh dấu
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Tự động gom mọi câu sai từ Luyện tập và Thi thử. Trả lời đúng lại được cộng +5 XP/câu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {subTab === 'mistakes' ? (
              <>
                <select
                  aria-label="Quy tắc gỡ câu khỏi sổ sai"
                  value={state.mistakeGrad}
                  onChange={(e) => onChangeMistakeGrad(Number(e.target.value) === 1 ? 1 : 2)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <option value={1}>Gỡ sau 1 lần đúng</option>
                  <option value={2}>Gỡ sau 2 lần đúng liên tiếp</option>
                </select>

                <button
                  type="button"
                  disabled={filteredMistakes.length === 0}
                  onClick={() =>
                    onStartReviewSession(
                      filteredMistakes.map((it) => ({ chapId: it.chap.id, q: it.q })),
                      `Ôn lại Sổ tay câu sai (${filteredMistakes.length} câu)`,
                      'mistake'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-45 dark:bg-teal-500 dark:text-slate-950"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Ôn lại {filteredMistakes.length} câu sai</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={resolvedBookmarks.length === 0}
                onClick={() =>
                  onStartReviewSession(
                    resolvedBookmarks.map((it) => ({ chapId: it.chap.id, q: it.q })),
                    `Luyện câu đã đánh dấu (${resolvedBookmarks.length} câu)`,
                    'bookmark'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-45 dark:bg-teal-500 dark:text-slate-950"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Luyện {resolvedBookmarks.length} câu đánh dấu</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-tabs + Filters */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Chọn danh sách ôn lại"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
          >
            <button
              role="tab"
              type="button"
              aria-selected={subTab === 'mistakes'}
              onClick={() => setSubTab('mistakes')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                subTab === 'mistakes'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Câu hay sai ({resolvedMistakes.length})
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={subTab === 'bookmarks'}
              onClick={() => setSubTab('bookmarks')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                subTab === 'bookmarks'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Câu đã đánh dấu ({resolvedBookmarks.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Lọc theo chương"
              value={chapFilter}
              onChange={(e) => setChapFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="all">Tất cả các chương</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>

            {subTab === 'mistakes' && (
              <select
                aria-label="Sắp xếp danh sách câu sai"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'count' | 'recent')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="count">Sai nhiều nhất trước</option>
                <option value="recent">Sai gần đây nhất</option>
              </select>
            )}

            {subTab === 'mistakes' && resolvedMistakes.length > 0 && (
              !confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:border-red-400 dark:border-slate-700 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa sạch sổ</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearMistakes();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Xác nhận xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Hủy
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* List Content */}
      {subTab === 'mistakes' ? (
        filteredMistakes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="flex justify-center">
              <MintiMascot mood="celebrate" size="lg" />
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-slate-50">
              Sổ tay câu sai đang trống sạch!
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Bạn chưa có câu nào làm sai trong bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="mt-5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              Quay về trang học bài
            </button>
          </div>
        ) : (
          <div className="no-copy-content space-y-3" onCopy={(e) => e.preventDefault()}>
            {filteredMistakes.map((it) => {
              const isOpen = Boolean(expanded[it.k]);
              const wrongLabel =
                it.m.lastWrong >= 0 && it.m.lastWrong < 4
                  ? LETTERS[it.m.lastWrong]
                  : 'Bỏ trống';
              const personalNote = state.notes[qKey(it.chap.id, it.q.id)];

              return (
                <article
                  key={it.k}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-teal-700 dark:text-teal-400">
                        {it.chap.code} · Câu {it.q.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        Sai {it.m.wrongCount} lần
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Chọn nhầm: {wrongLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        Sửa đúng {it.m.consecutiveOk}/{state.mistakeGrad}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(it.k)}
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                    >
                      {isOpen ? (
                        <>
                          <span>Ẩn giải thích</span>
                          <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          <span>Xem giải thích 4 chiều</span>
                          <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-2.5 text-sm font-bold leading-relaxed text-slate-900 dark:text-slate-100">
                    {it.q.q}
                  </p>

                  {personalNote && (
                    <p className="mt-2 text-xs text-blue-700 dark:text-blue-300">
                      Ghi chú của bạn: {personalNote}
                    </p>
                  )}

                  {isOpen && (
                    <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-slate-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-200">
                        <strong className="text-emerald-800 dark:text-emerald-300">
                          Đáp án đúng {LETTERS[it.q.a]}. {it.q.o[it.q.a]}:{' '}
                        </strong>
                        {it.q.e}
                      </div>
                      {it.q.w.map((w, i) => (
                        <div
                          key={i}
                          className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600 dark:bg-slate-950 dark:text-slate-300"
                        >
                          {w}
                        </div>
                      ))}
                      {it.q.t && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                          <strong>Mẹo nhớ: </strong>
                          {it.q.t}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : resolvedBookmarks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <Bookmark className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-slate-50">
            Chưa có câu hỏi nào được đánh dấu
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Khi đang làm bài, nhấn nút “Đánh dấu” (hoặc phím S) để lưu những câu dễ dính bẫy vào đây.
          </p>
        </div>
      ) : (
        <div className="no-copy-content space-y-3" onCopy={(e) => e.preventDefault()}>
          {resolvedBookmarks.map((it) => {
            const isOpen = Boolean(expanded[it.k]);
            return (
              <article
                key={it.k}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {it.chap.code} · Câu {it.q.id}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(it.k)}
                      className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                    >
                      {isOpen ? 'Ẩn đáp án' : 'Xem đáp án'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(it.chap.id, it.q.id)}
                      className="text-xs font-semibold text-slate-500 hover:text-red-600"
                    >
                      Bỏ đánh dấu
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {it.q.q}
                </p>
                {isOpen && (
                  <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-slate-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-200">
                    <strong>
                      {LETTERS[it.q.a]}. {it.q.o[it.q.a]}:{' '}
                    </strong>
                    {it.q.e}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
