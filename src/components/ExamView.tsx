import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import type { ChapterData, ExamHistoryRecord, StudyItem, StudyState } from '../types';
import { shuffleArray } from '../utils/studyLogic';
import { MintiMascot } from './MintiMascot';

interface ExamItem extends StudyItem {
  order: number[];
}

export interface ExamResultSummary {
  correct: number;
  total: number;
  score10: string;
  wrongs: StudyItem[];
  sectionBreakdown: { name: string; correct: number; total: number }[];
}

interface ExamViewProps {
  chapters: ChapterData[];
  state: StudyState;
  onRunningChange: (isRunning: boolean) => void;
  onCommitExam: (
    records: { chapId: string; q: StudyItem['q']; chosenIdx: number }[],
    historyEntry: ExamHistoryRecord
  ) => void;
  onRetryWrong: (wrongs: StudyItem[]) => void;
  onGoHome: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

function formatTimer(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m < 10 ? '0' : ''}${m}:${r < 10 ? '0' : ''}${r}`;
}

export const ExamView: React.FC<ExamViewProps> = ({
  chapters,
  state,
  onRunningChange,
  onCommitExam,
  onRetryWrong,
  onGoHome,
}) => {
  const [stage, setStage] = useState<'setup' | 'running' | 'result'>('setup');
  const [source, setSource] = useState<string>(chapters[0]?.id || 'ch2');
  const [shuffleQ, setShuffleQ] = useState(false);
  const [shuffleOpt, setShuffleOpt] = useState(false);
  const [items, setItems] = useState<ExamItem[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flags, setFlags] = useState<Record<number, boolean>>({});
  const [idx, setIdx] = useState(0);
  const [remSec, setRemSec] = useState(3600);
  const [paused, setPaused] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<ExamResultSummary | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'ok'>('all');
  const submittedRef = useRef(false);

  useEffect(() => {
    onRunningChange(stage === 'running');
    return () => onRunningChange(false);
  }, [stage, onRunningChange]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOpen]);

  useEffect(() => {
    if (stage !== 'running' || paused) return;
    const id = window.setInterval(() => {
      setRemSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, paused]);

  const finishAndGrade = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    let correct = 0;
    const wrongs: StudyItem[] = [];
    const records: { chapId: string; q: StudyItem['q']; chosenIdx: number }[] = [];
    const secStats: Record<string, { name: string; correct: number; total: number }> = {};

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const sel = answers[i];
      const chosen = typeof sel === 'number' ? sel : -1;
      const isOk = chosen === it.q.a;

      const chap = chapters.find((c) => c.id === it.chapId);
      const secObj = chap?.sections.find((s) => s.id === it.q.sec);
      const secKey = `${it.chapId}::${it.q.sec}`;
      if (!secStats[secKey]) {
        secStats[secKey] = {
          name: `${chap?.code || ''} · ${secObj?.name || it.q.sec}`,
          correct: 0,
          total: 0,
        };
      }
      secStats[secKey].total += 1;

      if (isOk) {
        correct += 1;
        secStats[secKey].correct += 1;
      } else {
        wrongs.push({ chapId: it.chapId, q: it.q });
      }
      records.push({ chapId: it.chapId, q: it.q, chosenIdx: chosen });
    }

    const total = items.length;
    const score10 = total > 0 ? ((correct / total) * 10).toFixed(2) : '0.00';
    const label =
      source === 'both'
        ? 'Tổng hợp Ch.2 + Ch.3'
        : chapters.find((c) => c.id === source)?.code || source;

    onCommitExam(records, {
      date: new Date().toLocaleString('vi-VN'),
      label,
      correct,
      total,
      score10,
    });

    setResult({
      correct,
      total,
      score10,
      wrongs,
      sectionBreakdown: Object.values(secStats),
    });
    setConfirmOpen(false);
    setStage('result');
    setReviewFilter('all');
  };

  useEffect(() => {
    if (stage === 'running' && remSec === 0) {
      finishAndGrade();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remSec, stage]);

  const startExam = () => {
    let raw: StudyItem[] = [];
    let duration = 60 * 60;
    if (source === 'both') {
      for (const c of chapters) {
        for (const q of c.questions) raw.push({ chapId: c.id, q });
      }
      duration = 90 * 60;
    } else {
      const c = chapters.find((ch) => ch.id === source) || chapters[0];
      raw = c.questions.map((q) => ({ chapId: c.id, q }));
      duration = 60 * 60;
    }
    if (shuffleQ) raw = shuffleArray(raw);

    const prepared: ExamItem[] = raw.map((it) => ({
      ...it,
      order: shuffleOpt ? shuffleArray([0, 1, 2, 3]) : [0, 1, 2, 3],
    }));

    submittedRef.current = false;
    setItems(prepared);
    setAnswers({});
    setFlags({});
    setIdx(0);
    setRemSec(duration);
    setPaused(false);
    setConfirmOpen(false);
    setResult(null);
    setStage('running');
  };

  // SETUP SCREEN
  if (stage === 'setup') {
    const totalAll = chapters.reduce((s, c) => s + c.questions.length, 0);
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-4">
            <MintiMascot mood="focus" size="sm" />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
                Phòng Thi thử chuẩn đề
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Làm bài bấm giờ như phòng thi thật. Mọi câu làm sai sẽ tự động đồng bộ vào Sổ tay câu sai để bạn ôn lại.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="exam-source-select"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Chọn bộ đề thi
              </label>
              <select
                id="exam-source-select"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title} ({c.questions.length} câu · 60 phút)
                  </option>
                ))}
                <option value="both">
                  Tổng hợp Chương 2 + Chương 3 ({totalAll} câu · 90 phút)
                </option>
              </select>
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-sm">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={shuffleQ}
                  onChange={(e) => setShuffleQ(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                <span>Trộn thứ tự câu hỏi</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={shuffleOpt}
                  onChange={(e) => setShuffleOpt(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                <span>Trộn đáp án A / B / C / D</span>
              </label>
            </div>

            <button
              type="button"
              onClick={startExam}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <Clock className="h-4 w-4" />
              <span>Bắt đầu tính giờ thi</span>
            </button>
          </div>
        </div>

        {state.examHistory.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Lịch sử các lần thi gần đây
            </h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="px-3.5 py-2.5 font-semibold">Thời gian</th>
                    <th className="px-3.5 py-2.5 font-semibold">Đề thi</th>
                    <th className="px-3.5 py-2.5 font-semibold">Số câu đúng</th>
                    <th className="px-3.5 py-2.5 font-semibold">Điểm / 10</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums dark:divide-slate-800">
                  {state.examHistory.map((h, i) => (
                    <tr key={i}>
                      <td className="px-3.5 py-2.5 font-sans text-slate-600 dark:text-slate-400">
                        {h.date}
                      </td>
                      <td className="px-3.5 py-2.5 font-sans font-semibold text-slate-900 dark:text-slate-100">
                        {h.label}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {h.correct}/{h.total}
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-teal-700 dark:text-teal-400">
                        {h.score10}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    );
  }

  // RUNNING SCREEN
  if (stage === 'running') {
    const it = items[idx];
    const sel = answers[idx];
    const doneCount = Object.keys(answers).length;
    const isDangerTime = remSec <= 300;

    return (
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div
          className="no-copy-content rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900"
          onCopy={(e) => e.preventDefault()}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold text-slate-600 tabular-nums dark:text-slate-400">
              Câu {idx + 1} / {items.length}
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setFlags((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                aria-pressed={Boolean(flags[idx])}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  flags[idx]
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>{flags[idx] ? 'Đã đánh dấu xem lại' : 'Đánh dấu phân vân'}</span>
              </button>

              <span
                aria-label="Thời gian còn lại"
                className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
                  isDangerTime
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-blue-700 dark:text-blue-400'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatTimer(remSec)}</span>
              </span>
            </div>
          </div>

          <h2 className="mt-5 text-lg font-bold leading-relaxed text-slate-900 sm:text-xl dark:text-slate-50">
            {it.q.q}
          </h2>

          <div className="mt-5 space-y-2.5">
            {it.order.map((origIdx, i) => {
              const isSelected = sel === origIdx;
              return (
                <button
                  key={origIdx}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [idx]: origIdx }))}
                  className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left text-sm font-medium transition-colors sm:p-4 sm:text-[15px] ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 text-slate-900 dark:border-blue-400 dark:bg-blue-950/40 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {LETTERS[i]}
                  </span>
                  <span className="pt-0.5 leading-relaxed">{it.q.o[origIdx]}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => i - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-45 dark:border-slate-700 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Câu trước</span>
            </button>
            <button
              type="button"
              disabled={idx === items.length - 1}
              onClick={() => setIdx((i) => i + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-45 dark:bg-teal-500 dark:text-slate-950"
            >
              <span>Câu tiếp</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Side Matrix */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Ma trận câu ({doneCount}/{items.length})
            </span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              {paused ? (
                <>
                  <Play className="h-3 w-3" />
                  <span>Tiếp tục</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Tạm dừng</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3 grid max-h-72 grid-cols-5 gap-1.5 overflow-y-auto pr-0.5">
            {items.map((_, i) => {
              const hasAns = typeof answers[i] === 'number';
              const isFlagged = Boolean(flags[i]);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={`relative h-8 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${
                    hasAns
                      ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  } ${
                    i === idx
                      ? 'ring-2 ring-blue-600 ring-offset-1 dark:ring-blue-400 dark:ring-offset-slate-900'
                      : ''
                  }`}
                >
                  {i + 1}
                  {isFlagged && (
                    <span
                      aria-label="Đã đánh dấu"
                      className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-amber-500"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Nộp bài &amp; Chấm điểm</span>
          </button>
        </aside>

        {/* Submit Confirmation Modal */}
        {confirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-exam-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <h3 id="submit-exam-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                Xác nhận nộp bài thi thử?
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Bạn đã hoàn thành{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {doneCount}/{items.length}
                </strong>{' '}
                câu hỏi. Hệ thống sẽ chấm điểm ngay lập tức.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Kiểm tra lại
                </button>
                <button
                  type="button"
                  onClick={finishAndGrade}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
                >
                  Nộp bài ngay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // RESULT SCREEN
  if (!result) return null;
  const reviewItems = items
    .map((it, i) => ({
      it,
      i,
      sel: answers[i],
      ok: answers[i] === it.q.a,
    }))
    .filter((x) => {
      if (reviewFilter === 'wrong') return !x.ok;
      if (reviewFilter === 'ok') return x.ok;
      return true;
    });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex justify-center">
          <MintiMascot mood={Number(result.score10) >= 8 ? 'celebrate' : 'encourage'} size="lg" />
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
          <span className="font-mono tabular-nums">{result.score10} / 10</span> điểm
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Đúng <strong>{result.correct}/{result.total}</strong> câu · Đã cập nhật{' '}
          <strong>{result.wrongs.length}</strong> câu sai vào Sổ tay câu sai.
        </p>

        {/* Section-by-section diagnostic breakdown */}
        <div className="mx-auto mt-6 max-w-2xl space-y-2.5 text-left">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Phân tích kết quả theo từng chuyên đề:
          </div>
          {result.sectionBreakdown.map((sec, i) => {
            const pct = sec.total > 0 ? Math.round((sec.correct / sec.total) * 100) : 0;
            return (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {sec.name}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {sec.correct}/{sec.total} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 80
                        ? 'bg-emerald-600'
                        : pct >= 50
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {result.wrongs.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrong(result.wrongs)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Làm lại {result.wrongs.length} câu sai</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setStage('setup')}
            className="rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
          >
            Thi đề mới
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Về trang chủ
          </button>
        </div>
      </div>

      {/* Review filter bar */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 w-fit dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'all', label: `Tất cả (${result.total})` },
          { id: 'wrong', label: `Câu sai (${result.total - result.correct})` },
          { id: 'ok', label: `Câu đúng (${result.correct})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setReviewFilter(tab.id as 'all' | 'wrong' | 'ok')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              reviewFilter === tab.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="no-copy-content space-y-3" onCopy={(e) => e.preventDefault()}>
        {reviewItems.map((x) => (
          <article
            key={x.i}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`font-semibold ${
                  x.ok
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                Câu {x.i + 1} (Gốc C.{x.it.q.id}) · {x.ok ? 'Đúng' : 'Sai'}
              </span>
              <span className="font-bold text-teal-700 dark:text-teal-400">
                Đáp án đúng:{' '}
                <span className="font-mono">{LETTERS[x.it.q.a]}</span>
              </span>
            </div>
            <p className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              {x.it.q.q}
            </p>
            <div className="mt-2.5 space-y-1 text-xs">
              {!x.ok && (
                <div className="text-red-700 dark:text-red-400">
                  <span className="font-semibold">Bạn đã chọn: </span>
                  {typeof x.sel === 'number'
                    ? `${LETTERS[x.sel]}. ${x.it.q.o[x.sel]}`
                    : 'Bỏ trống'}
                </div>
              )}
              <div className="text-emerald-800 dark:text-emerald-300">
                <span className="font-semibold">Đáp án chuẩn: </span>
                {LETTERS[x.it.q.a]}. {x.it.q.o[x.it.q.a]}
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-emerald-200/80 bg-emerald-50/50 p-3 text-xs leading-relaxed text-slate-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-slate-300">
              <strong className="text-emerald-800 dark:text-emerald-300">
                Giải thích ({LETTERS[x.it.q.a]}):{' '}
              </strong>
              {x.it.q.e}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
