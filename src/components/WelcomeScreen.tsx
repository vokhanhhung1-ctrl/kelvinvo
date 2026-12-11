import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ShieldCheck, Smartphone } from 'lucide-react';

interface WelcomeScreenProps {
  onComplete: () => void;
}

interface RippleState {
  id: number;
  x: number;
  y: number;
  size: number;
}

const INTRO_HIGHLIGHTS = [
  {
    index: '01',
    icon: Smartphone,
    text: 'Bạn có thể dùng trực tiếp trên web Zalo bằng điện thoại để học lúc rảnh, có sẵn lưu tiến trình bạn đã làm.',
  },
  {
    index: '02',
    icon: BookOpen,
    text: 'Có mục lý thuyết cho bạn ôn trước khi làm bài.',
  },
  {
    index: '03',
    icon: ShieldCheck,
    text: 'Mọi kiến thức đều của lớp Răng, không lấy ở ngoài, không lo lệch.',
  },
] as const;

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'idle' | 'clicking' | 'exiting'>('idle');
  const [ripple, setRipple] = useState<RippleState | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const handleEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (phase !== 'idle') return;

    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const isKeyboardClick = e.clientX === 0 && e.clientY === 0;
    const x = isKeyboardClick ? rect.width / 2 : e.clientX - rect.left;
    const y = isKeyboardClick ? rect.height / 2 : e.clientY - rect.top;
    const size = Math.max(rect.width, rect.height) * 2.2;

    setRipple({ id: Date.now(), x, y, size });
    setPhase('clicking');

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 260);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 720);

    timersRef.current.push(exitTimer, completeTimer);
  };

  return (
    <section
      aria-label="Màn hình chào mừng ChemDent Studio"
      data-testid="welcome-screen"
      data-phase={phase}
      className={`welcome-screen relative flex min-h-[100dvh] w-full flex-col justify-center overflow-x-hidden bg-slate-50 px-4 py-7 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:py-12 ${
        phase === 'exiting' ? 'is-exiting' : ''
      }`}
    >
      {/* Subtle architectural clinical backdrop (restrained, non-distracting) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="welcome-ambient-glow absolute -top-28 left-1/2 h-[360px] w-[680px] -translate-x-1/2 rounded-full bg-teal-500/12 blur-3xl dark:bg-teal-500/14" />
        <div className="absolute -bottom-32 right-[-8%] h-[280px] w-[380px] rounded-full bg-cyan-500/8 blur-3xl dark:bg-sky-500/10" />
        <div className="welcome-grid-pattern absolute inset-0 opacity-[0.45] dark:opacity-[0.22]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center">
        {/* Brand lockup + concise title */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-sm font-extrabold text-white shadow-sm dark:bg-teal-500 dark:text-slate-950">
              Cd
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-xl">
              ChemDent Studio
            </span>
          </div>

          <p className="mt-3 text-xs font-semibold tracking-wide text-teal-700 dark:text-teal-400 sm:text-sm">
            Ôn thi Hóa học Nha khoa · Dành riêng cho lớp Răng
          </p>

          <h1 className="mt-2 max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-slate-900 [text-wrap:balance] dark:text-white sm:text-4xl lg:text-[42px]">
            Học gọn trên mọi thiết bị, mọi lúc, mọi nơi
          </h1>
        </div>

        {/* 3 Introduction Highlights — positioned clearly above the CTA button */}
        <div
          aria-label="Điểm nổi bật khi học tập"
          className="mt-6 grid w-full grid-cols-1 gap-3 sm:mt-9 sm:gap-4 md:grid-cols-3"
        >
          {INTRO_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.index}
                className="group relative flex flex-row items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white/90 p-4 backdrop-blur-xs transition-colors duration-200 hover:border-teal-500/50 dark:border-slate-800/90 dark:bg-slate-900/80 dark:hover:border-teal-500/40 md:flex-col md:gap-4 md:p-6"
              >
                <div className="flex shrink-0 items-center justify-between md:w-full">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors duration-200 group-hover:bg-teal-100 dark:bg-teal-500/12 dark:text-teal-300 dark:group-hover:bg-teal-500/20 sm:h-11 sm:w-11">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="hidden font-mono text-xs font-semibold text-slate-400 tabular-nums dark:text-slate-600 md:inline">
                    {item.index}
                  </span>
                </div>

                <p className="text-[14.5px] leading-relaxed font-medium text-slate-700 dark:text-slate-200 sm:text-[15px]">
                  {item.text}
                </p>
              </article>
            );
          })}
        </div>

        {/* Prominent Centered CTA Button directly below intro highlights */}
        <div className="mt-7 flex flex-col items-center sm:mt-10">
          <div className="relative inline-flex items-center justify-center">
            {phase !== 'idle' && (
              <span
                aria-hidden="true"
                className="welcome-cta-burst pointer-events-none absolute -inset-1.5 rounded-[22px]"
              />
            )}

            <button
              type="button"
              onClick={handleEnter}
              disabled={phase !== 'idle'}
              className={`btn-welcome-cta group relative inline-flex min-h-[54px] cursor-pointer select-none items-center justify-center gap-2.5 rounded-2xl px-8 py-3.5 text-base font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400 disabled:cursor-default sm:min-h-[58px] sm:px-10 sm:py-4 sm:text-lg ${
                phase === 'clicking' ? 'is-clicking' : ''
              }`}
            >
              {ripple && (
                <span
                  key={ripple.id}
                  aria-hidden="true"
                  className="welcome-cta-ripple pointer-events-none absolute rounded-full"
                  style={{
                    left: `${ripple.x - ripple.size / 2}px`,
                    top: `${ripple.y - ripple.size / 2}px`,
                    width: `${ripple.size}px`,
                    height: `${ripple.size}px`,
                  }}
                />
              )}

              <span className="relative z-10 whitespace-nowrap">
                Vào học thôi nào
              </span>
              <ArrowRight
                aria-hidden="true"
                className="relative z-10 h-5 w-5 transition-transform duration-200 group-hover:translate-x-1"
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
