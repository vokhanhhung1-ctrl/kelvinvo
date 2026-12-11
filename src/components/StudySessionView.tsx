import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  Lightbulb,
  NotebookPen,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { ChapterData, StudyItem, StudyState } from '../types';
import { qKey } from '../utils/studyLogic';
import { MintiMascot, type MintiMood } from './MintiMascot';

export interface ActiveStudySession {
  chapId: string;
  secId: string;
  title: string;
  mode: 'section' | 'mistake' | 'bookmark';
  stage: 'briefing' | 'quiz' | 'completed';
  items: StudyItem[];
  idx: number;
  answers: Record<number, number>;
  xpEarned: number;
  startedAt: number;
  finishedAt?: number;
}

interface StudySessionViewProps {
  session: ActiveStudySession;
  chapters: ChapterData[];
  state: StudyState;
  onUpdateSession: (updater: (prev: ActiveStudySession) => ActiveStudySession) => void;
  onPickAnswer: (optIdx: number) => void;
  onFinishSession: () => void;
  onRetryWrong: () => void;
  onNextSection: (chapId: string, nextSecId: string) => void;
  onToggleBookmark: (chapId: string, qId: number) => void;
  onSaveNote: (chapId: string, qId: number, note: string) => void;
  onExitHome: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

const LEVEL_LABELS: Record<string, string> = {
  nb: 'Nhận biết',
  hieu: 'Thông hiểu',
  vd: 'Vận dụng',
};

export const StudySessionView: React.FC<StudySessionViewProps> = ({
  session,
  chapters,
  state,
  onUpdateSession,
  onPickAnswer,
  onFinishSession,
  onRetryWrong,
  onNextSection,
  onToggleBookmark,
  onSaveNote,
  onExitHome,
}) => {
  const [briefOpen, setBriefOpen] = useState(true);
  const [noteOpen, setNoteOpen] = useState(false);

  const chap = chapters.find((c) => c.id === session.chapId) || chapters[0];

  // Keyboard shortcuts during quiz stage
  useEffect(() => {
    if (session.stage !== 'quiz') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const hasPicked = typeof session.answers[session.idx] === 'number';
      const isInteractiveEl =
        target !== null && (target.tagName === 'BUTTON' || target.tagName === 'A');

      if (!hasPicked) {
        if (key === '1' || key === 'a') onPickAnswer(0);
        else if (key === '2' || key === 'b') onPickAnswer(1);
        else if (key === '3' || key === 'c') onPickAnswer(2);
        else if (key === '4' || key === 'd') onPickAnswer(3);
      }

      if (e.key === 'ArrowRight' || (e.key === 'Enter' && hasPicked && !isInteractiveEl)) {
        if (session.idx < session.items.length - 1) {
          onUpdateSession((prev) => ({ ...prev, idx: prev.idx + 1 }));
        } else if (hasPicked) {
          onFinishSession();
        }
      } else if (e.key === 'ArrowLeft' && session.idx > 0) {
        onUpdateSession((prev) => ({ ...prev, idx: prev.idx - 1 }));
      } else if (key === 's') {
        const cur = session.items[session.idx];
        if (cur) onToggleBookmark(cur.chapId, cur.q.id);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, onPickAnswer, onUpdateSession, onFinishSession, onToggleBookmark]);

  // STAGE 1: PRE-STUDY BRIEFING
  if (session.stage === 'briefing') {
    const secs = chap.sections.filter((s) => s.id === session.secId);
    const displaySecs = secs.length > 0 ? secs : chap.sections;

    return (
      <div
        className="no-copy-content mx-auto max-w-4xl space-y-6"
        onCopy={(e) => e.preventDefault()}
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <MintiMascot mood="focus" size="sm" />
              <div>
                <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                  Tóm tắt cốt lõi trước khi luyện tập · {chap.code}
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
                  {session.title}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setBriefOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {briefOpen ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>Mở tóm tắt</span>
                </>
              )}
            </button>
          </div>

          {chap.commonData && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              <span className="font-sans font-semibold text-slate-900 dark:text-slate-100">
                Dữ kiện dùng chung:{' '}
              </span>
              {chap.commonData}
            </div>
          )}

          {briefOpen && (
            <div className="mt-5 space-y-4">
              {displaySecs.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-teal-800 dark:text-teal-300">
                      {sec.name}
                    </h2>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {sec.range} · ~{sec.estMin} phút
                    </span>
                  </div>

                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {sec.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>

                  {sec.formulas.length > 0 && (
                    <div className="mt-3.5 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Công thức trọng tâm:{' '}
                      </span>
                      <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-300">
                        {sec.formulas.join('   ·   ')}
                      </span>
                    </div>
                  )}

                  {sec.dentalLink && (
                    <div className="mt-3 rounded-lg border border-amber-200/90 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                      <span className="font-bold">Liên hệ Nha khoa: </span>
                      {sec.dentalLink}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={onExitHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại danh sách</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSession((prev) => ({
                  ...prev,
                  stage: 'quiz',
                  startedAt: Date.now(),
                }))
              }
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <span>Bắt đầu làm bài ({session.items.length} câu)</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STAGE 3: COMPLETED SUMMARY
  if (session.stage === 'completed') {
    const total = session.items.length;
    let correct = 0;
    for (let i = 0; i < total; i++) {
      if (session.answers[i] === session.items[i].q.a) correct++;
    }
    const wrong = total - correct;
    const acc = total > 0 ? Math.round((correct / total) * 100) : 0;
    const elapsedSec = Math.max(
      1,
      Math.round(((session.finishedAt ?? Date.now()) - session.startedAt) / 1000)
    );
    const timeStr = `${Math.floor(elapsedSec / 60)}p ${elapsedSec % 60}s`;

    const secIndex = chap.sections.findIndex((s) => s.id === session.secId);
    const nextSec =
      session.mode === 'section' && secIndex >= 0 && secIndex < chap.sections.length - 1
        ? chap.sections[secIndex + 1]
        : null;

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex justify-center">
          <MintiMascot mood={acc >= 80 ? 'celebrate' : 'encourage'} size="lg" />
        </div>
        <p className="mt-3 text-xs font-semibold text-teal-700 dark:text-teal-400">
          Hoàn thành phiên ôn luyện
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-50">
          {session.title}
        </h1>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-mono text-xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {correct}/{total}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Câu đúng
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-mono text-xl font-bold text-teal-700 tabular-nums dark:text-teal-400">
              {acc}%
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Độ chính xác
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-mono text-xl font-bold text-blue-700 tabular-nums dark:text-blue-400">
              +{session.xpEarned} XP
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Điểm thưởng
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
              {timeStr}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Thời gian
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {wrong > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Làm lại {wrong} câu sai</span>
            </button>
          )}
          {nextSec && (
            <button
              type="button"
              onClick={() => onNextSection(chap.id, nextSec.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              <span>Chuyên đề tiếp theo</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onExitHome}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Về trang chủ
          </button>
        </div>
      </div>
    );
  }

  // STAGE 2: ACTIVE QUIZ WORKSPACE
  const currentItem = session.items[session.idx];
  const q = currentItem.q;
  const itemChap = chapters.find((c) => c.id === currentItem.chapId) || chap;
  const picked = session.answers[session.idx];
  const hasPicked = typeof picked === 'number';
  const isOk = hasPicked && picked === q.a;
  const answeredCount = Object.keys(session.answers).length;
  const progressPct = Math.round((answeredCount / session.items.length) * 100);
  const key = qKey(currentItem.chapId, q.id);
  const isBookmarked = Boolean(state.bookmarks[key]);
  const noteVal = state.notes[key] || '';

  const mascotMood: MintiMood = !hasPicked
    ? 'focus'
    : isOk
    ? 'celebrate'
    : 'encourage';

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* Main Question Area */}
      <div
        className="no-copy-content rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900"
        onCopy={(e) => {
          const target = e.target as HTMLElement | null;
          if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
          e.preventDefault();
        }}
      >
        {/* Top Metadata Line (Clean unboxed typography) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-teal-700 dark:text-teal-400">
              {itemChap.code}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Câu <span className="font-mono tabular-nums">{q.id}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{LEVEL_LABELS[q.lvl] || 'Thông hiểu'}</span>
            <span aria-hidden="true">·</span>
            <span>
              Tiến độ{' '}
              <span className="font-mono tabular-nums">
                {session.idx + 1}/{session.items.length}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(currentItem.chapId, q.id)}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isBookmarked
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
            </button>

            <button
              type="button"
              onClick={() => setNoteOpen((v) => !v)}
              aria-expanded={noteOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span>{noteVal ? 'Sửa ghi chú' : 'Ghi chú'}</span>
            </button>
          </div>
        </div>

        {/* Thin progress track */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Question Stem */}
        <h2 className="mt-5 text-lg font-bold leading-relaxed text-slate-900 sm:text-xl dark:text-slate-50">
          {q.q}
        </h2>

        {/* 4 Answer Options */}
        <div className="mt-5 space-y-2.5">
          {q.o.map((optText, idx) => {
            const isCorrectOpt = idx === q.a;
            const isPickedOpt = idx === picked;
            let optStyle =
              'border-slate-200 bg-white text-slate-800 hover:border-teal-500 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-teal-500 dark:hover:bg-teal-950/30';
            let keyStyle =
              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

            if (hasPicked) {
              if (isCorrectOpt) {
                optStyle =
                  'border-emerald-500 bg-emerald-50/80 text-slate-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-slate-50';
                keyStyle = 'bg-emerald-600 text-white';
              } else if (isPickedOpt) {
                optStyle =
                  'border-red-500 bg-red-50/80 text-slate-900 dark:border-red-500 dark:bg-red-950/40 dark:text-slate-50';
                keyStyle = 'bg-red-600 text-white';
              } else {
                optStyle =
                  'border-slate-200/70 bg-slate-50/50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasPicked}
                onClick={() => onPickAnswer(idx)}
                className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:p-4 sm:text-[15px] ${optStyle}`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${keyStyle}`}
                >
                  {LETTERS[idx]}
                </span>
                <span className="flex-1 pt-0.5 leading-relaxed">{optText}</span>
                {hasPicked && isCorrectOpt && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {hasPicked && isPickedOpt && !isCorrectOpt && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Optional Personal Note Drawer */}
        {noteOpen && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <label
              htmlFor="question-note-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Ghi chú cá nhân cho Câu {q.id} (tự động lưu):
            </label>
            <textarea
              id="question-note-input"
              rows={2}
              value={noteVal}
              onChange={(e) => onSaveNote(currentItem.chapId, q.id, e.target.value)}
              placeholder="Ghi lại mẹo bấm máy hoặc lỗi sai bạn cần nhớ..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        )}

        {/* 4-WAY EXPLANATION PANEL (Clean hairline borders, zero border-l-4) */}
        {hasPicked && (
          <div
            aria-live="polite"
            className={`mt-5 overflow-hidden rounded-xl border ${
              isOk
                ? 'border-emerald-300 dark:border-emerald-800'
                : 'border-red-300 dark:border-red-800'
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm font-bold ${
                isOk
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {isOk ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <span>
                  {isOk
                    ? 'Chính xác tuyệt đối!'
                    : `Chưa đúng — Đáp án đúng là ${LETTERS[q.a]}`}
                </span>
              </span>
              <span className={`text-xs font-semibold ${isOk ? 'font-mono tabular-nums' : ''}`}>
                {isOk
                  ? session.mode === 'section'
                    ? '+10 XP'
                    : '+5 XP'
                  : 'Đã thêm vào Sổ câu sai'}
              </span>
            </div>

            <div className="space-y-3 bg-white p-4 text-sm dark:bg-slate-900">
              <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 p-3 text-slate-800 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-slate-200">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  Vì sao {LETTERS[q.a]} đúng:{' '}
                </span>
                {q.e}
              </div>

              {q.w && q.w.length > 0 && (
                <div className="space-y-1.5">
                  {q.w.map((wText, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-slate-950 dark:text-slate-300"
                    >
                      {wText}
                    </div>
                  ))}
                </div>
              )}

              {q.t && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200/90 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span className="font-bold">Mẹo nhớ &amp; Liên hệ Nha khoa: </span>
                    {q.t}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Controls + Keyboard Shortcut Hint */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={session.idx === 0}
            onClick={() =>
              onUpdateSession((prev) => ({ ...prev, idx: prev.idx - 1 }))
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Câu trước</span>
          </button>

          <span className="hidden text-xs text-slate-400 sm:inline dark:text-slate-500">
            Phím tắt: A–D chọn đáp án · ←/→ chuyển câu · S đánh dấu
          </span>

          {session.idx < session.items.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                onUpdateSession((prev) => ({ ...prev, idx: prev.idx + 1 }))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <span>Câu tiếp theo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinishSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Hoàn thành phiên học</span>
            </button>
          )}
        </div>
      </div>

      {/* Side Companion Panel */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="flex justify-center">
            <MintiMascot mood={mascotMood} size="sm" />
          </div>
          <p className="mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {mascotMood === 'celebrate'
              ? 'Chuẩn xác! Giữ vững nhịp làm bài nhé.'
              : mascotMood === 'encourage'
              ? 'Xem kỹ giải thích 4 chiều để không dính bẫy lại.'
              : 'Đọc kỹ dữ kiện đơn vị và hệ số trước khi chọn.'}
          </p>
          <div className="mt-3 flex items-center justify-center gap-4 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <span>
              Chuỗi:{' '}
              <span className="font-mono tabular-nums">{state.curStreak}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-teal-700 dark:text-teal-400">
              +{session.xpEarned} XP
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
            <span>Danh sách câu hỏi</span>
            <span className="font-mono tabular-nums text-slate-500">
              {answeredCount}/{session.items.length}
            </span>
          </div>

          <div className="mt-3 grid max-h-64 grid-cols-5 gap-1.5 overflow-y-auto pr-0.5">
            {session.items.map((it, i) => {
              const a = session.answers[i];
              const isCur = i === session.idx;
              let btnCls =
                'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300';
              if (typeof a === 'number') {
                btnCls =
                  a === it.q.a
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-red-600 bg-red-600 text-white';
              }
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onUpdateSession((prev) => ({ ...prev, idx: i }))}
                  aria-label={`Đi tới câu ${i + 1}`}
                  className={`h-8 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${btnCls} ${
                    isCur ? 'ring-2 ring-teal-700 ring-offset-1 dark:ring-teal-300 dark:ring-offset-slate-900' : ''
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {answeredCount === session.items.length && (
            <button
              type="button"
              onClick={onFinishSession}
              className="mt-4 w-full rounded-xl bg-teal-600 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              Xem tổng kết phiên học
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};
