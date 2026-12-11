import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Cloud,
  FlaskConical,
  Layers,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppView, ChapterData, StudyState } from '../types';
import {
  getBadges,
  getChapterMastery,
  getLevelInfo,
  getOverallMastery,
  getSectionMastery,
} from '../utils/studyLogic';

interface DashboardViewProps {
  chapters: ChapterData[];
  state: StudyState;
  storageOk: boolean;
  selectedChapterId: string | null;
  onSelectChapter: (chapId: string | null) => void;
  onStartSection: (
    chapId: string,
    secId: string,
    filter?: 'all' | 'vd' | 'unanswered'
  ) => void;
  onOpenChapterLab: (chapId: string) => void;
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
  onOpenBackup: () => void;
}

const CHAPTER_ART: Record<string, string> = {
  ch2: '/src/assets/images/illus_ch2_thermo_kinetics_1796918901678.jpg',
  ch3: '/src/assets/images/illus_ch3_acidbase_dental_1796918902918.jpg',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  chapters,
  state,
  storageOk,
  selectedChapterId,
  onSelectChapter,
  onStartSection,
  onOpenChapterLab,
  onNavigate,
  onToggleTheme,
  onOpenBackup,
}) => {
  const [chImgErr, setChImgErr] = useState<Record<string, boolean>>({});
  const [practiceFilter, setPracticeFilter] = useState<'all' | 'vd' | 'unanswered'>('all');

  const selectedChap = selectedChapterId
    ? chapters.find((c) => c.id === selectedChapterId) || null
    : null;

  const overall = getOverallMastery(chapters, state.answered);
  const levelInfo = getLevelInfo(state.xp);
  const mistakeCount = Object.keys(state.mistakes).length;
  const bookmarkCount = Object.values(state.bookmarks).filter(Boolean).length;
  const badges = getBadges(chapters, state);
  const earnedBadgesCount = badges.filter((b) => b.earned).length;

  // =========================================================================
  // VIEW 2: SELECTED CHAPTER DETAIL (Chương 2 / Chương 3)
  // =========================================================================
  if (selectedChap) {
    const chapMastery = getChapterMastery(selectedChap, state.answered);

    // Pick next unfinished section in this chapter for the primary quick-start button
    const nextSection =
      selectedChap.sections.find((sec) => {
        const sm = getSectionMastery(selectedChap, sec.id, state.answered);
        return sm.correct < sm.total;
      }) || selectedChap.sections[0];

    const nextShortLabel = nextSection
      ? nextSection.name.split('.')[0].trim()
      : 'I';

    return (
      <div className="space-y-6">
        {/* Top Back Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectChapter(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#00D2B8] hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#00D2B8] dark:hover:text-[#00D2B8] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại chọn chương</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Tiến độ {selectedChap.code}:</span>
            <span className="font-mono font-bold text-teal-700 tabular-nums dark:text-[#00D2B8]">
              {chapMastery.correct}/{chapMastery.total} ({chapMastery.pct}%)
            </span>
          </div>
        </div>

        {/* Chapter Header Card + Horizontal Quick Actions Row */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-teal-700 dark:text-[#00D2B8]">
            {selectedChap.code} · {selectedChap.sections.length} chuyên đề ·{' '}
            {selectedChap.questions.length} câu hỏi chuẩn lớp Răng
          </p>
          <h1 className="mt-1.5 text-xl font-extrabold leading-snug text-slate-900 [text-wrap:balance] sm:text-2xl lg:text-3xl dark:text-slate-50">
            {selectedChap.code}: {selectedChap.title}
          </h1>
          {selectedChap.commonData && (
            <p className="mt-2 font-mono text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Dữ kiện chung: {selectedChap.commonData}
            </p>
          )}

          {/* Horizontal Quick Action Row */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {nextSection && (
              <button
                type="button"
                onClick={() =>
                  onStartSection(selectedChap.id, nextSection.id, practiceFilter)
                }
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#00D2B8] px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_8px_24px_-8px_rgba(0,210,184,0.5)] transition-all hover:bg-[#19e3c9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8]"
              >
                <span>
                  Ôn tiếp: {selectedChap.code} · {nextShortLabel}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenChapterLab(selectedChap.id)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-[#00D2B8] hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-[#00D2B8] dark:hover:text-[#00D2B8]"
            >
              <FlaskConical className="h-4 w-4 text-teal-600 dark:text-[#00D2B8]" />
              <span>Mở phòng mô phỏng</span>
            </button>
          </div>
        </section>

        {/* Vertical List of Sections + Final Full-Chapter Review Card */}
        <section aria-labelledby="chapter-sections-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="chapter-sections-heading"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Các phần học trong {selectedChap.code}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Bấm trực tiếp vào từng thẻ để bắt đầu làm bài trắc nghiệm của phần đó.
              </p>
            </div>

            <div
              aria-label="Lọc dạng câu khi vào học"
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              {[
                { id: 'all', label: 'Tất cả câu' },
                { id: 'vd', label: 'Chỉ câu Vận dụng' },
                { id: 'unanswered', label: 'Câu chưa đúng' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setPracticeFilter(opt.id as 'all' | 'vd' | 'unanswered')
                  }
                  className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    practiceFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {selectedChap.sections.map((sec, idx) => {
              const sm = getSectionMastery(selectedChap, sec.id, state.answered);
              const isDone = sm.pct === 100 && sm.total > 0;
              const orderLabel = String(idx + 1).padStart(2, '0');

              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() =>
                    onStartSection(selectedChap.id, sec.id, practiceFilter)
                  }
                  className="group block w-full rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#00D2B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#00D2B8]/70 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {/* Metadata line: Index · Range · Time · Accuracy */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-bold text-teal-700 tabular-nums dark:text-[#00D2B8]">
                          {orderLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sec.range}</span>
                        <span aria-hidden="true">·</span>
                        <span>~{sec.estMin} phút</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Đúng{' '}
                          <span className="font-mono tabular-nums text-teal-700 dark:text-[#00D2B8]">
                            {sm.correct}/{sm.total} ({sm.pct}%)
                          </span>
                        </span>
                        {isDone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Hoàn thành
                            </span>
                          </>
                        )}
                      </div>

                      {/* Section Title */}
                      <h3 className="mt-1.5 text-base font-bold text-slate-900 transition-colors group-hover:text-teal-700 dark:text-slate-50 dark:group-hover:text-[#00D2B8] sm:text-lg">
                        {sec.name}
                      </h3>

                      {/* Dental Link Description */}
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                        {sec.dentalLink}
                      </p>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors group-hover:bg-[#00D2B8] group-hover:text-slate-950 dark:bg-slate-800 dark:text-slate-200 dark:group-hover:bg-[#00D2B8] dark:group-hover:text-slate-950">
                      <span>{sm.attempted > 0 ? 'Luyện tiếp' : 'Vào học'}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>

                  {/* Teal #00D2B8 Progress Bar at Bottom */}
                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#00D2B8] transition-all duration-300"
                      style={{ width: `${sm.pct}%` }}
                    />
                  </div>
                </button>
              );
            })}

            {/* Item 5: Full Chapter Review Card */}
            <button
              type="button"
              onClick={() =>
                onStartSection(
                  selectedChap.id,
                  `${selectedChap.id}-final`,
                  practiceFilter
                )
              }
              className="group block w-full rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#00D2B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#00D2B8]/70 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-teal-700 tabular-nums dark:text-[#00D2B8]">
                      {String(selectedChap.sections.length + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Toàn bộ {selectedChap.questions.length} câu</span>
                    <span aria-hidden="true">·</span>
                    <span>~35 phút</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Đúng{' '}
                      <span className="font-mono tabular-nums text-teal-700 dark:text-[#00D2B8]">
                        {chapMastery.correct}/{chapMastery.total} ({chapMastery.pct}%)
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-base font-bold text-slate-900 transition-colors group-hover:text-teal-700 dark:text-slate-50 dark:group-hover:text-[#00D2B8] sm:text-lg">
                    Tổng ôn trọn {selectedChap.code} ({selectedChap.questions.length} câu)
                  </h3>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                    Rà soát toàn diện lý thuyết, tính toán và câu hỏi lâm sàng Nha khoa của cả chương.
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition-colors group-hover:bg-[#00D2B8] group-hover:text-slate-950 dark:bg-slate-100 dark:text-slate-950 dark:group-hover:bg-[#00D2B8]">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Tổng ôn cả chương</span>
                </span>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#00D2B8] transition-all duration-300"
                  style={{ width: `${chapMastery.pct}%` }}
                />
              </div>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: CHAPTER GRID CHOOSER (Màn hình chọn Chương)
  // =========================================================================
  return (
    <div className="space-y-8">
      {/* Compact Header Banner + Utility Controls */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-[#00D2B8]">
            Hóa học Nha khoa · Chương 2 &amp; Chương 3 · {overall.total} câu hỏi chuẩn lớp Răng
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 [text-wrap:balance] sm:text-3xl dark:text-slate-50">
            Chọn chương để bắt đầu học
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Chọn từng chương bên dưới để xem danh sách chuyên đề chi tiết, làm bài trắc nghiệm kèm giải thích 4 chiều và mở phòng mô phỏng tương ứng.
          </p>
        </div>

        {/* Quiet workspace controls */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 transition-colors hover:border-[#00D2B8] hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#00D2B8] dark:hover:text-white"
          >
            {state.theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#00D2B8]" />
                <span>Giao diện Sáng</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-teal-700" />
                <span>Giao diện Tối</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 transition-colors hover:border-[#00D2B8] hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#00D2B8] dark:hover:text-white"
          >
            <Cloud className="h-3.5 w-3.5 text-teal-600 dark:text-[#00D2B8]" />
            <span>{storageOk ? 'Đã lưu cục bộ' : 'Sao lưu ngay'}</span>
          </button>
        </div>
      </section>

      {/* LARGE CHAPTER GRID CARDS (Ô vuông lớn chọn Chương 2 / Chương 3) */}
      <section
        aria-label="Danh sách chọn chương học"
        className="grid gap-6 sm:grid-cols-2"
      >
        {chapters.map((chap, idx) => {
          const mastery = getChapterMastery(chap, state.answered);
          const artUrl = CHAPTER_ART[chap.id];

          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => {
                onSelectChapter(chap.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00D2B8] hover:shadow-[0_18px_40px_-20px_rgba(0,210,184,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#00D2B8]"
            >
              {/* Visual Artwork Cover */}
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                {artUrl && !chImgErr[chap.id] ? (
                  <img
                    src={artUrl}
                    alt={`Minh họa ${chap.code}: ${chap.title}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setChImgErr((prev) => ({ ...prev, [chap.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <BookOpen className="h-12 w-12 text-[#00D2B8]" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent"
                />
                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-2">
                  <span className="font-mono text-xs font-bold tracking-wider text-[#00D2B8]">
                    0{idx + 1} · {chap.code.toUpperCase()}
                  </span>
                  <span className="font-mono text-xs font-bold text-white/90 tabular-nums">
                    {mastery.correct}/{mastery.total} câu ({mastery.pct}%)
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-teal-700 dark:text-slate-50 dark:group-hover:text-[#00D2B8] sm:text-xl">
                    {chap.code}: {chap.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                    {chap.sections.length} phần học · {chap.questions.length} câu trắc nghiệm · Phòng mô phỏng trực quan
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">
                      Tiến độ hoàn thành
                    </span>
                    <span className="font-mono text-teal-700 tabular-nums dark:text-[#00D2B8]">
                      {mastery.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#00D2B8] transition-all duration-300"
                      style={{ width: `${mastery.pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-sm font-bold text-teal-700 dark:text-[#00D2B8]">
                    <span>Vào học {chap.code}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* 4-COLUMN KPI OVERVIEW STRIP */}
      <section
        aria-label="Tổng quan tiến độ học tập"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tiến độ tổng thể
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {overall.correct}/{overall.total}
            </span>
            <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums dark:text-[#00D2B8]">
              {overall.pct}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#00D2B8] transition-all duration-300"
              style={{ width: `${overall.pct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Chuỗi đúng liên tiếp
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {state.curStreak}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Kỷ lục {state.bestStreak}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Giữ nhịp chính xác khi ôn luyện
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Cấp độ học tập
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              Cấp{' '}
              <span className="font-mono tabular-nums">{levelInfo.level}</span>
            </span>
            <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-sky-400">
              {state.xp} XP
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-300"
              style={{ width: `${levelInfo.pct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('mistakes')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#00D2B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#00D2B8]"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sổ tay ôn lại
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-bold tabular-nums ${
                mistakeCount > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-[#00D2B8]'
              }`}
            >
              {mistakeCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              câu sai · {bookmarkCount} đánh dấu
            </span>
          </div>
          <p className="mt-2 text-xs font-semibold text-teal-700 dark:text-[#00D2B8]">
            Mở sổ ôn tập →
          </p>
        </button>
      </section>

      {/* ACHIEVEMENTS STRIP */}
      <section
        aria-labelledby="badges-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-teal-600 dark:text-[#00D2B8]" />
            <h2
              id="badges-heading"
              className="text-base font-bold text-slate-900 dark:text-slate-50"
            >
              Cột mốc học tập
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Đã mở{' '}
            <span className="font-mono tabular-nums">
              {earnedBadgesCount}/{badges.length}
            </span>
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-xl border p-3.5 transition-colors ${
                b.earned
                  ? 'border-[#00D2B8]/40 bg-teal-50/60 dark:border-[#00D2B8]/40 dark:bg-teal-950/30'
                  : 'border-slate-200 bg-slate-50/70 opacity-70 dark:border-slate-800 dark:bg-slate-950/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <Sparkles
                  className={`h-4 w-4 ${
                    b.earned
                      ? 'text-teal-600 dark:text-[#00D2B8]'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                />
                <span
                  className={`text-[11px] font-semibold ${
                    b.earned
                      ? 'text-teal-700 dark:text-[#00D2B8]'
                      : 'text-slate-500 dark:text-slate-500'
                  }`}
                >
                  {b.earned ? 'Đạt được' : 'Chưa mở'}
                </span>
              </div>
              <div className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                {b.name}
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {b.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
