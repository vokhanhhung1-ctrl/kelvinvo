import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { CHAPTERS_DATA } from './data/chapters';
import type {
  AppView,
  ExamHistoryRecord,
  StudyItem,
  StudyState,
} from './types';
import { applyAnswer, qKey } from './utils/studyLogic';
import {
  createDefaultState,
  loadStudyState,
  sanitizeStudyState,
  saveStudyState,
} from './utils/storage';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import {
  StudySessionView,
  type ActiveStudySession,
} from './components/StudySessionView';
import { InteractiveLabView, type LabTab } from './components/InteractiveLabView';
import { FlashcardsView } from './components/FlashcardsView';
import { FormulasView } from './components/FormulasView';
import { MistakesView } from './components/MistakesView';
import { ExamView } from './components/ExamView';
import { DonateView } from './components/DonateView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChemCalculator } from './components/ChemCalculator';
import { BackupModal } from './components/Modals';
import { shouldSkipWelcome } from './utils/welcomeLogic';

const TheoryView = lazy(() =>
  import('./components/TheoryView').then((m) => ({ default: m.TheoryView }))
);

interface ToastItem {
  id: number;
  msg: string;
  type: 'ok' | 'err' | 'warn';
}

export default function App() {
  const initialLoad = useMemo(() => loadStudyState(), []);
  const [state, setState] = useState<StudyState>(initialLoad.state);
  const [storageOk, setStorageOk] = useState<boolean>(initialLoad.storageOk);
  const [view, setView] = useState<AppView>('home');
  const [showWelcome, setShowWelcome] = useState<boolean>(() =>
    typeof window !== 'undefined' ? !shouldSkipWelcome(window.location.search) : true
  );
  const [enteredFromWelcome, setEnteredFromWelcome] = useState<boolean>(false);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [labPreset, setLabPreset] = useState<{ tab: LabTab; nonce: number }>({
    tab: 'stephan',
    nonce: 0,
  });
  const [theoryResetSignal, setTheoryResetSignal] = useState(0);
  const [session, setSession] = useState<ActiveStudySession | null>(null);
  const [examIsRunning, setExamIsRunning] = useState(false);

  const [pendingNav, setPendingNav] = useState<AppView | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcPreset, setCalcPreset] = useState<{ expr: string; nonce: number } | undefined>(
    undefined
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const chapters = useMemo(
    () => [...CHAPTERS_DATA, ...(state.customChapters || [])],
    [state.customChapters]
  );

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist state on change
  useEffect(() => {
    const ok = saveStudyState(state);
    setStorageOk(ok);
  }, [state]);

  // Close mid-session exit confirmation dialog on Escape
  useEffect(() => {
    if (!pendingNav) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingNav(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingNav]);

  const showToast = useCallback((msg: string, type: 'ok' | 'err' | 'warn' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const isMidSession =
    (view === 'study' &&
      session !== null &&
      session.stage === 'quiz' &&
      Object.keys(session.answers).length > 0 &&
      Object.keys(session.answers).length < session.items.length) ||
    (view === 'exam' && examIsRunning);

  const handleNavigate = useCallback(
    (nextView: AppView, force = false, keepChapter = false) => {
      if (!force && nextView !== view && isMidSession) {
        setPendingNav(nextView);
        return;
      }
      setPendingNav(null);
      if (nextView === 'home' && !keepChapter) {
        setSelectedChapterId(null);
      }
      if (nextView === 'theory' && view === 'theory') {
        setTheoryResetSignal((n) => n + 1);
      }
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view, isMidSession]
  );

  const handleStartSection = useCallback(
    (
      chapId: string,
      secId: string,
      filter: 'all' | 'vd' | 'unanswered' = 'all'
    ) => {
      const chap = chapters.find((c) => c.id === chapId) || chapters[0];
      const isFinal = secId === `${chap.id}-final`;
      const secObj = chap.sections.find((s) => s.id === secId);

      let qs = isFinal
        ? chap.questions.slice()
        : chap.questions.filter((q) => q.sec === secId);

      if (filter === 'vd') {
        const vdQs = qs.filter((q) => q.lvl === 'vd');
        if (vdQs.length > 0) qs = vdQs;
        else showToast('Chuyên đề này không có câu Vận dụng riêng, mở toàn bộ câu.', 'warn');
      } else if (filter === 'unanswered') {
        const rem = qs.filter((q) => {
          const rec = state.answered[qKey(chap.id, q.id)];
          return !rec || !rec.ok;
        });
        if (rem.length > 0) qs = rem;
        else showToast('Bạn đã làm đúng hết chuyên đề này, mở toàn bộ để ôn lại.', 'ok');
      }

      setSession({
        chapId: chap.id,
        secId,
        title: isFinal
          ? `Tổng ôn ${chap.code} (${qs.length} câu)`
          : secObj?.name || chap.title,
        mode: 'section',
        stage: 'briefing',
        items: qs.map((q) => ({ chapId: chap.id, q })),
        idx: 0,
        answers: {},
        xpEarned: 0,
        startedAt: Date.now(),
      });
      setView('study');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [chapters, state.answered, showToast]
  );

  const handleStartReviewSession = useCallback(
    (items: StudyItem[], title: string, mode: 'mistake' | 'bookmark') => {
      if (!items.length) {
        showToast('Không có câu hỏi nào để luyện lại.', 'warn');
        return;
      }
      setSession({
        chapId: items[0].chapId,
        secId: mode,
        title,
        mode,
        stage: 'quiz',
        items,
        idx: 0,
        answers: {},
        xpEarned: 0,
        startedAt: Date.now(),
      });
      setView('study');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [showToast]
  );

  const handlePickSessionAnswer = useCallback(
    (optIdx: number) => {
      if (!session || typeof session.answers[session.idx] === 'number') return;
      const item = session.items[session.idx];
      const isMistakeMode = session.mode !== 'section';
      const result = applyAnswer(state, item.chapId, item.q, optIdx, isMistakeMode);

      setState(result.nextState);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              answers: { ...prev.answers, [prev.idx]: optIdx },
              xpEarned: prev.xpEarned + result.gainedXp,
            }
          : prev
      );

      if (result.graduatedFromMistakes) {
        showToast(`Đã gỡ Câu ${item.q.id} khỏi Sổ tay câu sai.`, 'ok');
      }
    },
    [session, state, showToast]
  );

  const handleFinishSession = useCallback(() => {
    if (!session) return;
    const total = session.items.length;
    let correct = 0;
    for (let i = 0; i < total; i++) {
      if (session.answers[i] === session.items[i].q.a) correct++;
    }
    const acc = total > 0 ? Math.round((correct / total) * 100) : 0;

    if (session.mode === 'section') {
      const k = `${session.chapId}::${session.secId}`;
      setState((prev) => {
        const old = prev.sectionProgress[k] || {
          completed: false,
          bestAcc: 0,
          attempts: 0,
        };
        const bonusXp = !old.completed && acc >= 80 ? 50 : 0;
        return {
          ...prev,
          xp: prev.xp + bonusXp,
          sectionProgress: {
            ...prev.sectionProgress,
            [k]: {
              completed: old.completed || acc >= 80,
              bestAcc: Math.max(old.bestAcc, acc),
              attempts: old.attempts + 1,
            },
          },
        };
      });
    }

    setSession((prev) =>
      prev ? { ...prev, stage: 'completed', finishedAt: Date.now() } : prev
    );
  }, [session]);

  const handleRetrySessionWrong = useCallback(() => {
    if (!session) return;
    const wrongs = session.items.filter((it, i) => session.answers[i] !== it.q.a);
    handleStartReviewSession(wrongs, `Làm lại câu sai · ${session.title}`, 'mistake');
  }, [session, handleStartReviewSession]);

  const handleToggleBookmark = useCallback(
    (chapId: string, qId: number) => {
      const k = qKey(chapId, qId);
      setState((prev) => {
        const nextVal = !prev.bookmarks[k];
        return {
          ...prev,
          bookmarks: { ...prev.bookmarks, [k]: nextVal },
        };
      });
    },
    []
  );

  const handleSaveNote = useCallback(
    (chapId: string, qId: number, note: string) => {
      const k = qKey(chapId, qId);
      setState((prev) => ({
        ...prev,
        notes: { ...prev.notes, [k]: note },
      }));
    },
    []
  );

  const handleCommitExam = useCallback(
    (
      records: { chapId: string; q: StudyItem['q']; chosenIdx: number }[],
      historyEntry: ExamHistoryRecord
    ) => {
      setState((prev) => {
        let next = prev;
        for (const r of records) {
          next = applyAnswer(next, r.chapId, r.q, r.chosenIdx, false).nextState;
        }
        return {
          ...next,
          examHistory: [historyEntry, ...next.examHistory].slice(0, 12),
        };
      });
    },
    []
  );

  const handleRestoreState = useCallback(
    (restored: Partial<StudyState>) => {
      try {
        const clean = sanitizeStudyState(restored);
        setState(clean);
        setSession(null);
        setView('home');
        showToast('Đã khôi phục tiến độ học tập thành công.', 'ok');
      } catch {
        showToast('Dữ liệu tiến độ không hợp lệ.', 'err');
      }
    },
    [showToast]
  );

  const handleResetAll = useCallback(() => {
    setState(createDefaultState());
    setSession(null);
    setView('home');
    showToast('Đã đặt lại toàn bộ tiến độ.', 'ok');
  }, [showToast]);

  const handleSendToCalc = useCallback((expr: string) => {
    setCalcPreset((prev) => ({ expr, nonce: (prev?.nonce ?? 0) + 1 }));
    setCalcOpen(true);
  }, []);

  const handleCompleteWelcome = useCallback(() => {
    setView('home');
    setSelectedChapterId(null);
    setEnteredFromWelcome(true);
    setShowWelcome(false);
    window.scrollTo({ top: 0 });
  }, []);

  const handleOpenChapterLab = useCallback(
    (chapId: string) => {
      const targetTab: LabTab = chapId === 'ch2' ? 'thermo' : 'stephan';
      setLabPreset((prev) => ({ tab: targetTab, nonce: prev.nonce + 1 }));
      handleNavigate('lab');
    },
    [handleNavigate]
  );

  const mistakeCount = Object.keys(state.mistakes).length;
  const activeChapId =
    state.activeChapterTab === 'both' ? chapters[0].id : state.activeChapterTab;

  if (showWelcome) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <WelcomeScreen onComplete={handleCompleteWelcome} />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 ${
        enteredFromWelcome ? 'app-main-enter' : ''
      }`}
    >
      <Header
        activeView={view}
        mistakeCount={mistakeCount}
        onNavigate={(v) => handleNavigate(v)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 sm:py-8">
        {view === 'donate' && <DonateView />}

        {view === 'home' && (
          <DashboardView
            chapters={chapters}
            state={state}
            storageOk={storageOk}
            selectedChapterId={selectedChapterId}
            onSelectChapter={(chapId) => {
              setSelectedChapterId(chapId);
              if (chapId) {
                setState((prev) => ({ ...prev, activeChapterTab: chapId }));
              }
            }}
            onStartSection={handleStartSection}
            onOpenChapterLab={handleOpenChapterLab}
            onNavigate={(v) => handleNavigate(v)}
            onToggleTheme={() =>
              setState((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            onOpenBackup={() => setBackupOpen(true)}
          />
        )}

        {view === 'study' && session && (
          <StudySessionView
            session={session}
            chapters={chapters}
            state={state}
            onUpdateSession={(updater) =>
              setSession((prev) => (prev ? updater(prev) : prev))
            }
            onPickAnswer={handlePickSessionAnswer}
            onFinishSession={handleFinishSession}
            onRetryWrong={handleRetrySessionWrong}
            onNextSection={(chapId, nextSecId) =>
              handleStartSection(chapId, nextSecId, 'all')
            }
            onToggleBookmark={handleToggleBookmark}
            onSaveNote={handleSaveNote}
            onExitHome={() => handleNavigate('home', true, true)}
          />
        )}

        {view === 'theory' && (
          <Suspense
            fallback={
              <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                Đang mở mục Lý thuyết...
              </div>
            }
          >
            <TheoryView resetSignal={theoryResetSignal} />
          </Suspense>
        )}

        {view === 'lab' && (
          <InteractiveLabView
            initialTab={labPreset.tab}
            tabNonce={labPreset.nonce}
          />
        )}

        {view === 'flashcards' && (
          <FlashcardsView
            chapters={chapters}
            state={state}
            initialChapId={activeChapId}
            onToggleKnown={(cardId) =>
              setState((prev) => ({
                ...prev,
                fcKnown: { ...prev.fcKnown, [cardId]: !prev.fcKnown[cardId] },
              }))
            }
          />
        )}

        {view === 'formulas' && (
          <FormulasView
            chapters={chapters}
            initialChapId={activeChapId}
            onSendToCalculator={handleSendToCalc}
          />
        )}

        {view === 'mistakes' && (
          <MistakesView
            chapters={chapters}
            state={state}
            onChangeMistakeGrad={(grad) => {
              setState((prev) => ({ ...prev, mistakeGrad: grad }));
              showToast('Đã cập nhật quy tắc gỡ câu sai.', 'ok');
            }}
            onClearMistakes={() => {
              setState((prev) => ({ ...prev, mistakes: {} }));
              showToast('Đã xóa sạch Sổ tay câu sai.', 'ok');
            }}
            onToggleBookmark={handleToggleBookmark}
            onStartReviewSession={handleStartReviewSession}
            onGoHome={() => handleNavigate('home', true)}
          />
        )}

        {view === 'exam' && (
          <ExamView
            chapters={chapters}
            state={state}
            onRunningChange={setExamIsRunning}
            onCommitExam={handleCommitExam}
            onRetryWrong={(wrongs) =>
              handleStartReviewSession(wrongs, 'Làm lại câu sai đề thi thử', 'mistake')
            }
            onGoHome={() => handleNavigate('home', true)}
          />
        )}
      </main>

      {/* Floating Scientific Chemistry Calculator */}
      <ChemCalculator
        open={calcOpen}
        onToggle={(next) => setCalcOpen((prev) => (typeof next === 'boolean' ? next : !prev))}
        presetExpr={calcPreset?.expr}
        presetNonce={calcPreset?.nonce}
      />

      {/* Backup Modal */}
      <BackupModal
        open={backupOpen}
        state={state}
        storageOk={storageOk}
        onClose={() => setBackupOpen(false)}
        onRestore={handleRestoreState}
        onResetAll={handleResetAll}
        onToast={showToast}
      />

      {/* Mid-session Exit Confirmation Dialog */}
      {pendingNav && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="exit-confirm-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              Bạn đang làm bài dở
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Nếu rời khỏi màn hình này, phiên làm bài hiện tại sẽ kết thúc. Các câu bạn đã trả lời vẫn được lưu tự động.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingNav(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Ở lại làm tiếp
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(pendingNav, true)}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Xác nhận rời đi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-16 right-4 z-50 flex flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg ${
              t.type === 'err'
                ? 'bg-red-600'
                : t.type === 'warn'
                ? 'bg-amber-600'
                : 'bg-teal-700'
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
