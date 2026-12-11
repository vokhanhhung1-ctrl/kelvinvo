import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Flame, ShieldCheck, Syringe } from 'lucide-react';
import {
  computeAnestheticFraction,
  computeGibbs,
  computeStephanCurve,
  computeVantHoff,
} from '../utils/chemistryMath';

export type LabTab = 'stephan' | 'anesthetic' | 'thermo';

interface InteractiveLabViewProps {
  initialTab?: LabTab;
  tabNonce?: number;
}

export const InteractiveLabView: React.FC<InteractiveLabViewProps> = ({
  initialTab = 'stephan',
  tabNonce = 0,
}) => {
  const [activeTab, setActiveTab] = useState<LabTab>(initialTab);
  const [bannerErr, setBannerErr] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabNonce]);

  // Lab 1: Stephan Curve state
  const [salivaFlow, setSalivaFlow] = useState(1.0);
  const [sugarIntensity, setSugarIntensity] = useState(1.1);
  const [criticalPh, setCriticalPh] = useState(5.5);

  // Lab 2: Local Anesthetic state (defaults to Ch.3 Q48: pH 7.00, pKa 7.80 -> 13.7%)
  const [tissuePh, setTissuePh] = useState(7.0);
  const [anestheticPka, setAnestheticPka] = useState(7.8);

  // Lab 3: Thermodynamics & Catalyst Ea state
  const [hasCatalyst, setHasCatalyst] = useState(false);
  const [deltaH, setDeltaH] = useState(-40);
  const [deltaS, setDeltaS] = useState(-100);
  const [tempK, setTempK] = useState(298);
  const [gammaInput, setGammaInput] = useState('2');
  const [t1Input, setT1Input] = useState('30');
  const [t2Input, setT2Input] = useState('50');

  const stephan = useMemo(
    () => computeStephanCurve({ salivaFlow, sugarIntensity, criticalPh }),
    [salivaFlow, sugarIntensity, criticalPh]
  );

  const anesthetic = useMemo(
    () => computeAnestheticFraction(tissuePh, anestheticPka),
    [tissuePh, anestheticPka]
  );

  const gibbs = useMemo(
    () => computeGibbs(deltaH, deltaS, tempK),
    [deltaH, deltaS, tempK]
  );

  const vantHoff = useMemo(() => {
    const parsedGamma = parseFloat(gammaInput);
    const safeGamma = Number.isFinite(parsedGamma)
      ? Math.min(4, Math.max(1, parsedGamma))
      : 2;
    const parsedT1 = parseFloat(t1Input);
    const parsedT2 = parseFloat(t2Input);
    const safeT1 = Number.isFinite(parsedT1) ? parsedT1 : 30;
    const rawDiff = (Number.isFinite(parsedT2) ? parsedT2 : 50) - safeT1;
    const clampedDiff = Math.max(-60, Math.min(100, rawDiff));
    return computeVantHoff(safeGamma, safeT1, safeT1 + clampedDiff, 80);
  }, [gammaInput, t1Input, t2Input]);

  // Build SVG path for Stephan Curve (x: 0..60 min -> 55..565, y: pH 3.8..7.6 -> 250..30)
  const stephanSvg = useMemo(() => {
    const xMap = (t: number) => 55 + (t / 60) * 510;
    const yMap = (ph: number) => 250 - ((ph - 3.8) / (7.6 - 3.8)) * 220;
    const linePath = stephan.points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xMap(pt.t).toFixed(1)} ${yMap(pt.pH).toFixed(1)}`)
      .join(' ');
    const critY = yMap(criticalPh);
    return { linePath, critY, xMap, yMap };
  }, [stephan, criticalPh]);

  // Deterministic molecule dots for anesthetic membrane visualization (24 molecules total)
  const anestheticMolecules = useMemo(() => {
    const total = 24;
    const neutralCount = Math.max(1, Math.round((anesthetic.pctBase / 100) * total));
    return Array.from({ length: total }, (_, i) => {
      const isNeutral = i < neutralCount;
      // Spread across left (extracellular) and right (intracellular for neutral B)
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = isNeutral ? 355 + col * 48 + (row % 2) * 14 : 45 + col * 46 + (row % 2) * 12;
      const y = 44 + row * 36;
      return { id: i, isNeutral, x, y };
    });
  }, [anesthetic.pctBase]);

  return (
    <div className="space-y-6">
      {/* Compact Illustrated Lab Header */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 lg:col-span-7">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              Phòng thí nghiệm mô phỏng trực quan
            </p>
            <h1 className="mt-1.5 text-2xl font-bold leading-snug tracking-normal text-slate-900 [text-wrap:balance] dark:text-slate-50">
              Quan sát cơ chế hóa học ngay khi thay đổi thông số
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Kéo các thanh trượt để hiểu sâu bản chất đường cong Stephan, tỷ lệ thuốc tê không ion hóa tại mô viêm và năng lượng tự do Gibbs thay vì học vẹt công thức.
            </p>
          </div>

          <div className="relative min-h-[180px] border-t border-slate-100 bg-slate-100 lg:col-span-5 lg:border-t-0 lg:border-l dark:border-slate-800 dark:bg-slate-950">
            {!bannerErr ? (
              <img
                src="/src/assets/images/illus_interactive_lab_banner_1796918925732.jpg"
                alt="Minh họa lát cắt trụ men răng, lớp đệm nước bọt và màng lipid tế bào"
                referrerPolicy="no-referrer"
                onError={() => setBannerErr(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-teal-700">
                <ShieldCheck className="h-10 w-10" />
              </div>
            )}
          </div>
        </div>

        {/* Full-width balanced Lab Switcher Strip */}
        <div
          role="tablist"
          aria-label="Chọn mô phỏng hóa học nha khoa"
          className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50/80 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-950/80"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'stephan'}
            onClick={() => setActiveTab('stephan')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'stephan'
                ? 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Đường cong Stephan (Ch.3)</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'anesthetic'}
            onClick={() => setActiveTab('anesthetic')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'anesthetic'
                ? 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Syringe className="h-3.5 w-3.5" />
            <span>Thuốc tê vùng viêm (Ch.3)</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'thermo'}
            onClick={() => setActiveTab('thermo')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'thermo'
                ? 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>ΔG, Xúc tác &amp; Van't Hoff (Ch.2)</span>
          </button>
        </div>
      </section>

      {/* LAB 1: STEPHAN CURVE & SALIVARY BUFFER */}
      {activeTab === 'stephan' && (
        <section className="grid items-start gap-6 lg:grid-cols-12">
          {/* Interactive Visual Stage (Left ~65%) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                  Biểu đồ Đường cong Stephan theo thời gian
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Liên kết Câu 41–45 &amp; Câu 50 Chương 3 · Hệ đệm H₂CO₃/HCO₃⁻ của nước bọt kích thích
                </p>
              </div>
              <span
                className={`text-xs font-bold ${
                  stephan.minutesBelowCritical > 15
                    ? 'text-red-600 dark:text-red-400'
                    : stephan.minutesBelowCritical > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {stephan.minutesBelowCritical > 15
                  ? '▲ Nguy cơ khử khoáng cao'
                  : stephan.minutesBelowCritical > 0
                  ? '● Có vùng khử khoáng ngắn'
                  : '✓ An toàn cho men răng'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox="0 0 600 295"
                className="w-full min-w-[460px]"
                role="img"
                aria-label="Biểu đồ Đường cong Stephan thể hiện pH mảng bám giảm sau ăn đường và hồi phục nhờ nước bọt"
              >
                {/* Critical demineralization shaded area */}
                <rect
                  x="55"
                  y={stephanSvg.critY}
                  width="510"
                  height={250 - stephanSvg.critY}
                  fill="rgba(220, 38, 38, 0.08)"
                />
                <text
                  x="558"
                  y={Math.min(242, stephanSvg.critY + 18)}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="700"
                  fill="#DC2626"
                >
                  Vùng khử khoáng men răng (pH &lt; {criticalPh.toFixed(1)})
                </text>

                {/* Horizontal Grid Lines & pH Axis Labels */}
                {[4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5].map((phVal) => {
                  const y = stephanSvg.yMap(phVal);
                  return (
                    <g key={phVal}>
                      <line
                        x1="55"
                        y1={y}
                        x2="565"
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-slate-800"
                        strokeWidth="1"
                      />
                      <text
                        x="46"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        className="fill-slate-500 font-mono"
                      >
                        {phVal.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* X Axis Minutes */}
                {[0, 10, 20, 30, 40, 50, 60].map((min) => {
                  const x = stephanSvg.xMap(min);
                  return (
                    <g key={min}>
                      <line
                        x1={x}
                        y1="30"
                        x2={x}
                        y2="250"
                        stroke="currentColor"
                        className="text-slate-100 dark:text-slate-800/70"
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y="268"
                        textAnchor="middle"
                        fontSize="11"
                        className="fill-slate-500 font-mono"
                      >
                        {min}p
                      </text>
                    </g>
                  );
                })}

                {/* Critical pH Dashed Line */}
                <line
                  x1="55"
                  y1={stephanSvg.critY}
                  x2="565"
                  y2={stephanSvg.critY}
                  stroke="#DC2626"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />

                {/* Stephan Curve Line */}
                <path
                  d={stephanSvg.linePath}
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Minimum pH dot */}
                <circle
                  cx={stephanSvg.xMap(6)}
                  cy={stephanSvg.yMap(stephan.minPh)}
                  r="5.5"
                  fill="#0D9488"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={stephanSvg.xMap(6) + 10}
                  y={stephanSvg.yMap(stephan.minPh) + 4}
                  fontSize="11"
                  fontWeight="700"
                  fill="#0F766E"
                >
                  Đáy pH {stephan.minPh.toFixed(2)}
                </text>

                {/* Axis Titles */}
                <text
                  x="310"
                  y="288"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  className="fill-slate-500"
                >
                  Thời gian sau thử thách đường (phút)
                </text>
                <text
                  x="16"
                  y="145"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  className="fill-slate-500"
                  transform="rotate(-90 16 145)"
                >
                  pH mảng bám
                </text>
              </svg>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">pH đáy mảng bám</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                  {stephan.minPh.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Thời gian dưới pH tới hạn
                </div>
                <div
                  className={`mt-0.5 text-lg font-bold ${
                    stephan.minutesBelowCritical > 15
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                >
                  <span className="font-mono tabular-nums">
                    {stephan.minutesBelowCritical}
                  </span>{' '}
                  phút
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">Hệ đệm chủ đạo</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-blue-700 dark:text-blue-400">
                  {salivaFlow >= 1.1 ? 'H₂CO₃ / HCO₃⁻' : 'H₂PO₄⁻ / HPO₄²⁻ + HCO₃⁻'}
                </div>
              </div>
            </div>
          </div>

          {/* Control Deck (Right ~35%) */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Điều chỉnh điều kiện khoang miệng
            </h3>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="saliva-slider" className="text-slate-700 dark:text-slate-300">
                  Lưu lượng nước bọt (đệm HCO₃⁻)
                </label>
                <span className="font-mono text-teal-700 tabular-nums dark:text-teal-400">
                  {salivaFlow.toFixed(1)}×
                </span>
              </div>
              <input
                id="saliva-slider"
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={salivaFlow}
                onChange={(e) => setSalivaFlow(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="sugar-slider" className="text-slate-700 dark:text-slate-300">
                  Mức độ nạp đường / đồ uống acid
                </label>
                <span className="font-mono text-amber-700 tabular-nums dark:text-amber-400">
                  {sugarIntensity.toFixed(1)}×
                </span>
              </div>
              <input
                id="sugar-slider"
                type="range"
                min="0.5"
                max="1.5"
                step="0.1"
                value={sugarIntensity}
                onChange={(e) => setSugarIntensity(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="crit-ph-slider" className="text-slate-700 dark:text-slate-300">
                  pH tới hạn men răng (thay đổi theo Ca/F⁻)
                </label>
                <span className="font-mono text-red-600 tabular-nums dark:text-red-400">
                  pH {criticalPh.toFixed(1)}
                </span>
              </div>
              <input
                id="crit-ph-slider"
                type="range"
                min="4.5"
                max="6.0"
                step="0.1"
                value={criticalPh}
                onChange={(e) => setCriticalPh(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-600"
              />
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Kịch bản lâm sàng nhanh:
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSalivaFlow(0.6);
                    setSugarIntensity(1.4);
                    setCriticalPh(5.5);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-200"
                >
                  Khô miệng + ăn ngọt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSalivaFlow(1.8);
                    setSugarIntensity(0.9);
                    setCriticalPh(5.5);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-200"
                >
                  Kích thích nước bọt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSalivaFlow(1.2);
                    setSugarIntensity(1.0);
                    setCriticalPh(4.8);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-200"
                >
                  Men giàu Fluor (pH 4,8)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-white">Ghi nhớ lâm sàng: </span>
              Tăng lưu lượng nước bọt làm tăng bicarbonat (H₂CO₃/HCO₃⁻) giúp kéo pH hồi phục nhanh. Không chải răng mạnh ngay sau uống acid khi men vừa mềm hóa.
            </div>
          </div>
        </section>
      )}

      {/* LAB 2: LOCAL ANESTHETIC IN INFLAMED TISSUE */}
      {activeTab === 'anesthetic' && (
        <section className="grid items-start gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                  Khuếch tán thuốc tê base yếu qua màng lipid thần kinh
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Liên kết Câu 48 &amp; Câu 49 Chương 3 · Phương trình Henderson–Hasselbalch: [B]/[BH⁺] = 10^(pH − pKₐ)
                </p>
              </div>
              <span
                className={`text-xs font-bold ${
                  anesthetic.onsetLevel === 'slow'
                    ? 'text-red-600 dark:text-red-400'
                    : anesthetic.onsetLevel === 'fast'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {anesthetic.onsetLevel === 'slow'
                  ? '▲ Khởi phát chậm (Mô viêm)'
                  : anesthetic.onsetLevel === 'fast'
                  ? '✓ Khuếch tán tốt'
                  : '● Khuếch tán trung bình'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox="0 0 600 265"
                className="w-full min-w-[460px]"
                role="img"
                aria-label="Mô phỏng tỷ lệ dạng thuốc tê không ion hóa B đi qua màng lipid và dạng ion hóa BH+ bị giữ lại ngoài màng"
              >
                {/* Extracellular Zone */}
                <rect x="12" y="16" width="248" height="232" rx="12" fill="rgba(239, 68, 68, 0.06)" />
                <text x="136" y="34" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-slate-600 dark:fill-slate-300">
                  Môi trường mô ngoài màng (pH = {tissuePh.toFixed(2)})
                </text>

                {/* Lipid Bilayer Membrane */}
                <rect x="272" y="16" width="56" height="232" rx="8" fill="#0F766E" opacity="0.16" />
                <line x1="278" y1="22" x2="278" y2="242" stroke="#0D9488" strokeWidth="3" strokeDasharray="5 5" />
                <line x1="322" y1="22" x2="322" y2="242" stroke="#0D9488" strokeWidth="3" strokeDasharray="5 5" />
                <text
                  x="300"
                  y="134"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0F766E"
                  transform="rotate(-90 300 134)"
                >
                  Màng lipid tế bào thần kinh
                </text>

                {/* Intracellular Axon Zone */}
                <rect x="340" y="16" width="248" height="232" rx="12" fill="rgba(13, 148, 136, 0.07)" />
                <text x="464" y="34" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-teal-800 dark:fill-teal-300">
                  Trong sợi thần kinh (Chỉ dạng B đi qua)
                </text>

                {/* Molecule Dots */}
                {anestheticMolecules.map((m) => (
                  <g key={m.id}>
                    <circle
                      cx={m.x}
                      cy={m.y + 12}
                      r="11"
                      fill={m.isNeutral ? '#0D9488' : '#EA580C'}
                      opacity={m.isNeutral ? 0.92 : 0.85}
                    />
                    <text
                      x={m.x}
                      y={m.y + 15.5}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {m.isNeutral ? 'B' : 'BH⁺'}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Live Percentage Distribution Bar */}
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-teal-700 dark:text-teal-400">
                  Dạng base không ion hóa B (qua màng): {anesthetic.pctBase.toFixed(1)}%
                </span>
                <span className="text-orange-700 dark:text-orange-400">
                  Dạng ion hóa BH⁺: {anesthetic.pctIonized.toFixed(1)}%
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-orange-500/80">
                <div
                  className="h-full bg-teal-600 transition-all duration-200 dark:bg-teal-400"
                  style={{ width: `${anesthetic.pctBase}%` }}
                />
              </div>
              <div className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                r = [B]/[BH⁺] = 10^({tissuePh.toFixed(2)} − {anestheticPka.toFixed(2)}) ={' '}
                {anesthetic.ratio.toFixed(3)} · %B = r / (1 + r) × 100% ={' '}
                {anesthetic.pctBase.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Thông số thuốc tê &amp; mô đích
            </h3>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="tissue-ph-slider" className="text-slate-700 dark:text-slate-300">
                  pH mô tại vị trí tiêm
                </label>
                <span className="font-mono text-teal-700 tabular-nums dark:text-teal-400">
                  pH {tissuePh.toFixed(2)}
                </span>
              </div>
              <input
                id="tissue-ph-slider"
                type="range"
                min="6.2"
                max="7.6"
                step="0.05"
                value={tissuePh}
                onChange={(e) => setTissuePh(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="pka-slider" className="text-slate-700 dark:text-slate-300">
                  pKₐ của thuốc tê
                </label>
                <span className="font-mono text-blue-700 tabular-nums dark:text-blue-400">
                  pKₐ {anestheticPka.toFixed(2)}
                </span>
              </div>
              <input
                id="pka-slider"
                type="range"
                min="7.4"
                max="8.4"
                step="0.05"
                value={anestheticPka}
                onChange={(e) => setAnestheticPka(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-600"
              />
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Mốc đối chiếu đề thi:
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTissuePh(7.4);
                    setAnestheticPka(7.8);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-200"
                >
                  Mô bình thường (pH 7,4)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTissuePh(7.0);
                    setAnestheticPka(7.8);
                  }}
                  className="rounded-lg border border-teal-300 bg-teal-50/70 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-700 dark:bg-teal-950/50 dark:text-teal-300"
                >
                  Câu 48 (pH 7,0 · pKₐ 7,8)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTissuePh(6.4);
                    setAnestheticPka(7.8);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-200"
                >
                  Ổ viêm áp-xe (pH 6,4)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              {anesthetic.clinicalNote}
            </div>
          </div>
        </section>
      )}

      {/* LAB 3: THERMODYNAMICS (ΔG = ΔH - TΔS), CATALYST Ea & VAN'T HOFF */}
      {activeTab === 'thermo' && (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Activation Energy & Catalyst Interactive Diagram */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Biểu đồ Năng lượng hoạt hóa (Ea) &amp; Chất xúc tác
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Liên kết Câu 24, Câu 38 &amp; Câu 39 Chương 2
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHasCatalyst((v) => !v)}
                aria-pressed={hasCatalyst}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  hasCatalyst
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'border border-slate-300 text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-200'
                }`}
              >
                {hasCatalyst ? 'Đang có chất xúc tác' : 'Thêm chất xúc tác'}
              </button>
            </div>

            <svg
              viewBox="0 0 540 245"
              className="mt-4 w-full"
              role="img"
              aria-label="Biểu đồ năng lượng hoạt hóa cho thấy chất xúc tác hạ rào Ea nhưng không thay đổi ΔH hay ΔG"
            >
              {/* Axes */}
              <line x1="48" y1="20" x2="48" y2="215" stroke="currentColor" className="text-slate-400" strokeWidth="1.5" />
              <line x1="48" y1="215" x2="515" y2="215" stroke="currentColor" className="text-slate-400" strokeWidth="1.5" />

              {/* Reactant & Product level reference lines */}
              <line x1="55" y1="130" x2="445" y2="130" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1" />
              <line x1="330" y1="185" x2="445" y2="185" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1" />

              {/* Uncatalyzed curve (always visible as reference) */}
              <path
                d="M 60 130 C 145 130, 185 32, 245 32 C 305 32, 330 185, 435 185"
                fill="none"
                stroke="#64748B"
                strokeWidth={hasCatalyst ? '2' : '3.5'}
                strokeDasharray={hasCatalyst ? '6 5' : undefined}
              />

              {/* Catalyzed lower Ea curve */}
              {hasCatalyst && (
                <path
                  d="M 60 130 C 145 130, 185 84, 245 84 C 305 84, 330 185, 435 185"
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="3.5"
                />
              )}

              {/* Ea arrow */}
              <line
                x1="245"
                y1="130"
                x2="245"
                y2={hasCatalyst ? 88 : 36}
                stroke={hasCatalyst ? '#0D9488' : '#2563EB'}
                strokeWidth="2"
              />
              <text
                x="245"
                y={hasCatalyst ? 70 : 20}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={hasCatalyst ? '#0F766E' : '#1D4ED8'}
              >
                {hasCatalyst ? 'Ea giảm (nhanh hơn)' : 'Ea không xúc tác'}
              </text>

              {/* Delta H / Delta G unchanged arrow */}
              <line x1="425" y1="130" x2="425" y2="185" stroke="#D97706" strokeWidth="2" />
              <text x="434" y="153" fontSize="11" fontWeight="700" fill="#B45309">
                <tspan x="434" dy="0">ΔH, ΔG°</tspan>
                <tspan x="434" dy="14">không đổi</tspan>
              </text>

              <text x="60" y="118" fontSize="11" fontWeight="600" className="fill-slate-600 dark:fill-slate-300">
                Chất đầu
              </text>
              <text x="355" y="203" fontSize="11" fontWeight="600" className="fill-slate-600 dark:fill-slate-300">
                Sản phẩm
              </text>
              <text x="275" y="236" textAnchor="middle" fontSize="11" className="fill-slate-500">
                Tiến trình phản ứng
              </text>
            </svg>

            <p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              <strong>Bẫy đề hay gặp:</strong> Chất xúc tác chỉ tạo cơ chế mới có rào <strong>Ea thấp hơn</strong> giúp cân bằng thiết lập nhanh hơn, hoàn toàn <strong>không làm đổi ΔG°, ΔH hay hằng số cân bằng K</strong>.
            </p>
          </div>

          {/* Gibbs ΔG = ΔH - TΔS + Van't Hoff Interactive Calculator */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Mô phỏng tự diễn biến: ΔG = ΔH − TΔS
                </h2>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDeltaH(-40);
                      setDeltaS(-100);
                      setTempK(298);
                    }}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Câu 10
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeltaH(25);
                      setDeltaS(100);
                      setTempK(250);
                    }}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-teal-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Câu 15
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold">
                    <label htmlFor="dh-slider">ΔH (kJ/mol)</label>
                    <span className="font-mono tabular-nums">{deltaH} kJ/mol</span>
                  </div>
                  <input
                    id="dh-slider"
                    type="range"
                    min="-100"
                    max="100"
                    step="5"
                    value={deltaH}
                    onChange={(e) => setDeltaH(Number(e.target.value))}
                    className="mt-1 w-full accent-teal-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold">
                    <label htmlFor="ds-slider">ΔS (J·mol⁻¹·K⁻¹)</label>
                    <span className="font-mono tabular-nums">{deltaS} J/(mol·K)</span>
                  </div>
                  <input
                    id="ds-slider"
                    type="range"
                    min="-200"
                    max="200"
                    step="10"
                    value={deltaS}
                    onChange={(e) => setDeltaS(Number(e.target.value))}
                    className="mt-1 w-full accent-teal-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold">
                    <label htmlFor="tk-slider">Nhiệt độ T (K)</label>
                    <span className="font-mono tabular-nums">{tempK} K</span>
                  </div>
                  <input
                    id="tk-slider"
                    type="range"
                    min="200"
                    max="600"
                    step="2"
                    value={tempK}
                    onChange={(e) => setTempK(Number(e.target.value))}
                    className="mt-1 w-full accent-teal-600"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    ΔG = {gibbs.deltaGKJ} kJ/mol
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {gibbs.regimeLabel}
                  </div>
                </div>
                <span
                  className={`text-xs font-bold ${
                    gibbs.spontaneous
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {gibbs.spontaneous ? '✓ Tự diễn biến (ΔG < 0)' : '✕ Không tự diễn biến'}
                </span>
              </div>
            </div>

            {/* Van't Hoff quick interactive model */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                Quy tắc Van't Hoff: v₂/v₁ = t₁/t₂ = γ^((T₂ − T₁)/10)
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-2.5 text-xs">
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Hệ số γ (1–4)</span>
                  <input
                    type="number"
                    min="1"
                    max="4"
                    step="0.5"
                    value={gammaInput}
                    onChange={(e) => setGammaInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono font-bold dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">T₁ (°C)</span>
                  <input
                    type="number"
                    min="-50"
                    max="200"
                    value={t1Input}
                    onChange={(e) => setT1Input(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono font-bold dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">T₂ (°C)</span>
                  <input
                    type="number"
                    min="-50"
                    max="200"
                    value={t2Input}
                    onChange={(e) => setT2Input(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono font-bold dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span>
                  Vận tốc tăng:{' '}
                  <strong className="font-mono tabular-nums text-teal-700 dark:text-teal-400">
                    {vantHoff.speedRatio}×
                  </strong>
                </span>
                <span>
                  Nếu ở T₁ mất 80p ➔ ở T₂ còn{' '}
                  <strong className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                    {vantHoff.newTimeMin}
                  </strong>{' '}
                  phút
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
