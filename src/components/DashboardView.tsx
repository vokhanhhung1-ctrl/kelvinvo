import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Cloud,
  FlaskConical,
  Layers,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppView, ChapterData, StudyState } from '../types';
import {
  getBadges,
  getChapterMastery,
  getLevelInfo,
  getOverallMastery,
  getRecommendedSection,
  getSectionMastery,
} from '../utils/studyLogic';

interface DashboardViewProps {
  chapters: ChapterData[];
  state: StudyState;
  storageOk: boolean;
  onSelectChapterTab: (tabId: string) => void;
  onStartSection: (
    chapId: string,
    secId: string,
    filter?: 'all' | 'vd' | 'unanswered'
  ) => void;
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
  onOpenBackup: () => void;
  onOpenImportChapter: () => void;
}

const CHAPTER_ART: Record<string, string> = {
  ch2: '/src/assets/images/illus_ch2_thermo_kinetics_1796918901678.jpg',
  ch3: '/src/assets/images/illus_ch3_acidbase_dental_1796918902918.jpg',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  chapters,
  state,
  storageOk,
  onSelectChapterTab,
  onStartSection,
  onNavigate,
  onToggleTheme,
  onOpenBackup,
  onOpenImportChapter,
}) => {
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [chImgErr, setChImgErr] = useState<Record<string, boolean>>({});
  const [practiceFilter, setPracticeFilter] = useState<'all' | 'vd' | 'unanswered'>('all');

  const isBoth = state.activeChapterTab === 'both';
  const activeChap =
    chapters.find((c) => c.id === state.activeChapterTab) || chapters[0];

  const overall = getOverallMastery(chapters, state.answered);
  const levelInfo = getLevelInfo(state.xp);
  const mistakeCount = Object.keys(state.mistakes).length;
  const bookmarkCount = Object.values(state.bookmarks).filter(Boolean).length;
  const recommended = getRecommendedSection(chapters, state);
  const badges = getBadges(chapters, state);
  const earnedBadgesCount = badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-8">
      {/* HERO SPLIT (2-column balanced, full desktop presence) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                Hóa học Nha khoa · Chương 2 &amp; Chương 3 · {overall.total} câu hỏi chuẩn
              </p>
              <h1 className="mt-2 text-2xl font-bold leading-tight tracking-normal text-slate-900 [text-wrap:balance] sm:text-3xl lg:text-4xl dark:text-slate-50">
                Hiểu sâu bản chất hóa học, làm chủ lâm sàng Nha khoa
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Luyện trọn bộ 100 câu trắc nghiệm kèm giải thích 4 chiều, tương tác trực tiếp với mô phỏng đường cong Stephan, thuốc tê mô viêm và nhiệt động học ngay trên một không gian duy nhất.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {recommended ? (
                <button
                  type="button"
                  onClick={() =>
                    onStartSection(recommended.chapId, recommended.secId, 'all')
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <span>
                    {overall.attempted === 0
                      ? 'Bắt đầu học Chương 2'
                      : `Ôn tiếp: ${recommended.chapCode} · ${recommended.secName.split('.')[0]}`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
              >
                <FlaskConical className="h-4 w-4" />
                <span>Mở phòng mô phỏng</span>
              </button>
            </div>

            {/* Quiet workspace utility controls (kept out of top header) */}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                {state.theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>Giao diện Sáng</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>Giao diện Tối</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenBackup}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>
                  {storageOk ? 'Đã lưu cục bộ · Đồng bộ' : 'Sao lưu ngay'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenImportChapter}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Nạp chương JSON</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] border-t border-slate-100 bg-teal-50/40 lg:col-span-5 lg:border-t-0 lg:border-l dark:border-slate-800 dark:bg-slate-950">
            {!heroImgErr ? (
              <img
                src="/src/assets/images/hero_dental_chemistry_1796918901778.jpg"
                alt="Minh họa cấu trúc men răng hydroxyapatite và dụng cụ hóa học nha khoa"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgErr(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <FlaskConical className="h-12 w-12 text-teal-600" />
                <p className="mt-2 text-sm font-semibold text-teal-800 dark:text-teal-300">
                  Hóa học Nha khoa Trực quan
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-COLUMN KPI STRIP (Full-width row below hero split, tabular numerals) */}
      <section
        aria-label="Tổng quan tiến độ học tập"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tiến độ chinh phục
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {overall.correct}/{overall.total}
            </span>
            <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums dark:text-teal-400">
              {overall.pct}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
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
            <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
              {state.xp} XP
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-400"
              style={{ width: `${levelInfo.pct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('mistakes')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sổ tay ôn lại
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-bold tabular-nums ${
                mistakeCount > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {mistakeCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              câu sai · {bookmarkCount} đánh dấu
            </span>
          </div>
          <p className="mt-2 text-xs font-semibold text-teal-700 dark:text-teal-400">
            Mở sổ ôn tập →
          </p>
        </button>
      </section>

      {/* VISUAL CHAPTER CARDS (Chapter 2 & Chapter 3 Side-by-Side Showcase) */}
      <section aria-labelledby="chapters-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="chapters-heading"
              className="text-xl font-bold tracking-normal text-slate-900 dark:text-slate-50"
            >
              Chọn chương học &amp; chuyên đề
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Tất cả chuyên đề đều mở sẵn để bạn chủ động ôn theo tốc độ của mình.
            </p>
          </div>

          {/* Segmented Chapter Switcher */}
          <div
            role="tablist"
            aria-label="Chuyển đổi chương"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            {chapters.map((c) => {
              const active = state.activeChapterTab === c.id;
              return (
                <button
                  key={c.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onSelectChapterTab(c.id)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {c.shortTitle || `${c.code} (${c.questions.length} câu)`}
                </button>
              );
            })}
            <button
              role="tab"
              type="button"
              aria-selected={isBoth}
              onClick={() => onSelectChapterTab('both')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isBoth
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Tổng hợp ({overall.total} câu)
            </button>
          </div>
        </div>

        {/* Visual Illustrated Chapter Overview Cards */}
        <div className="grid gap-5 md:grid-cols-2">
          {chapters.map((chap) => {
            const mastery = getChapterMastery(chap, state.answered);
            const isSelected = !isBoth && activeChap.id === chap.id;
            const artUrl = CHAPTER_ART[chap.id];
            return (
              <article
                key={chap.id}
                className={`overflow-hidden rounded-2xl border bg-white transition-colors dark:bg-slate-900 ${
                  isSelected
                    ? 'border-teal-600 dark:border-teal-400'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                <div className="grid sm:grid-cols-5">
                  <div className="relative aspect-[4/3] bg-slate-100 sm:col-span-2 sm:aspect-auto dark:bg-slate-950">
                    {artUrl && !chImgErr[chap.id] ? (
                      <img
                        src={artUrl}
                        alt={`Minh họa ${chap.code}: ${chap.title}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setChImgErr((prev) => ({ ...prev, [chap.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-6">
                        <BookOpen className="h-10 w-10 text-teal-600" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col justify-between p-5 sm:col-span-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-teal-700 dark:text-teal-400">
                          {chap.code}
                        </span>
                        <span>
                          <span className="font-mono tabular-nums">
                            {mastery.correct}/{mastery.total}
                          </span>{' '}
                          câu ·{' '}
                          <span className="font-mono tabular-nums">
                            {mastery.pct}%
                          </span>
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-900 dark:text-slate-50">
                        {chap.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {chap.sections.length} chuyên đề · {chap.formulas.length} công thức · {chap.flashcards.length} thẻ ghi nhớ
                      </p>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                          style={{ width: `${mastery.pct}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectChapterTab(chap.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'border border-slate-300 text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {isSelected ? 'Đang xem chuyên đề' : 'Xem chuyên đề'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onStartSection(chap.id, `${chap.id}-final`, 'all')
                          }
                          className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                        >
                          Tổng ôn {chap.questions.length} câu →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* SECTION LIST FOR ACTIVE CHAPTER OR COMBINED */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                {isBoth
                  ? 'Danh sách toàn bộ các chương'
                  : `${activeChap.code}: ${activeChap.title}`}
              </h3>
              {!isBoth && activeChap.commonData && (
                <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Dữ kiện chung: {activeChap.commonData}
                </p>
              )}
            </div>

            {!isBoth && (
              <div
                aria-label="Lọc dạng câu khi vào học"
                className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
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
                    className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      practiceFilter === opt.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isBoth ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {chapters.map((c, idx) => {
                const cm = getChapterMastery(c, state.answered);
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-4 last:pb-0"
                  >
                    <div className="min-w-[240px] flex-1">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        0{idx + 1} · {c.code} · {cm.correct}/{cm.total} câu ({cm.pct}%)
                      </div>
                      <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                        {c.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {c.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectChapterTab(c.id)}
                        className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        Mở các chuyên đề
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onStartSection(c.id, `${c.id}-final`, 'all')
                        }
                        className="rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
                      >
                        Tổng ôn {c.questions.length} câu
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeChap.sections.map((sec, idx) => {
                const sm = getSectionMastery(activeChap, sec.id, state.answered);
                const isDone = sm.pct === 100 && sm.total > 0;
                return (
                  <div
                    key={sec.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-[240px] flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                          0{idx + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sec.range}</span>
                        <span aria-hidden="true">·</span>
                        <span>~{sec.estMin} phút</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Đúng{' '}
                          <span className="font-mono tabular-nums">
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
                      <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                        {sec.name}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {sec.dentalLink}
                      </p>
                      <div className="mt-2.5 h-1.5 max-w-md overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isDone
                              ? 'bg-emerald-600 dark:bg-emerald-400'
                              : 'bg-teal-600 dark:bg-teal-400'
                          }`}
                          style={{ width: `${sm.pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onStartSection(activeChap.id, sec.id, practiceFilter)
                      }
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                        isDone
                          ? 'border border-slate-300 bg-white text-slate-800 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                          : 'bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400'
                      }`}
                    >
                      <span>{sm.attempted > 0 ? 'Luyện tiếp' : 'Vào học'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}

              {/* Full Chapter Final Review Row */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                <div className="min-w-[240px] flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                      05
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Toàn bộ {activeChap.questions.length} câu</span>
                    <span aria-hidden="true">·</span>
                    <span>~35 phút</span>
                  </div>
                  <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    Tổng ôn trọn {activeChap.code} ({activeChap.questions.length} câu)
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Rà soát toàn diện lý thuyết, tính toán và câu hỏi lâm sàng Nha khoa của cả chương.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onStartSection(
                      activeChap.id,
                      `${activeChap.id}-final`,
                      practiceFilter
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Tổng ôn cả chương</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ACHIEVEMENTS & QUICK STUDY TOOLS */}
      <section aria-labelledby="badges-heading" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-teal-600 dark:text-teal-400" />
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
                  ? 'border-teal-200 bg-teal-50/60 dark:border-teal-800 dark:bg-teal-950/30'
                  : 'border-slate-200 bg-slate-50/70 opacity-70 dark:border-slate-800 dark:bg-slate-950/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <Sparkles
                  className={`h-4 w-4 ${
                    b.earned
                      ? 'text-teal-600 dark:text-teal-400'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                />
                <span
                  className={`text-[11px] font-semibold ${
                    b.earned
                      ? 'text-teal-700 dark:text-teal-300'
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
