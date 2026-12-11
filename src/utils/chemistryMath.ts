/**
 * Pure scientific math & simulation formulas for Dental Chemistry (Chapters 2 & 3).
 */

export const AUTHOR_SECRET_CODE = '031108';

export const AUTHOR_SIGNATURE = {
  name: 'Võ Khánh Hưng RHM26',
  subtitle: 'Tác giả & Bản quyền nội dung',
} as const;

export function isAuthorVerificationCode(rawExpr: string): boolean {
  return rawExpr.trim() === AUTHOR_SECRET_CODE;
}

export type ChemEvalResult =
  | {
      ok: true;
      value: number;
      formatted: string;
      isAuthorSignature?: boolean;
    }
  | { ok: false; error: string };

export function evaluateChemExpression(rawExpr: string): ChemEvalResult {
  const trimmed = rawExpr.trim();
  if (!trimmed) {
    return { ok: false, error: 'Nhập biểu thức để tính' };
  }

  if (isAuthorVerificationCode(trimmed)) {
    return {
      ok: true,
      value: 31108,
      formatted: AUTHOR_SIGNATURE.name,
      isAuthorSignature: true,
    };
  }

  // Normalize user-friendly chemistry symbols
  let normalized = trimmed
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/\bsqrt\(/gi, 'Math.sqrt(')
    .replace(/\bln\(/gi, 'Math.log(')
    .replace(/\blog\(/gi, 'Math.log10(')
    .replace(/\be\^\(/gi, 'Math.exp(')
    .replace(/\^\s*([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/gi, '**($1)')
    .replace(/\^/g, '**');

  // Strict allowlist check: only digits, math operators, scientific notation 'e'/'E', and Math.* tokens
  const stripped = normalized
    .replace(/Math\.(sqrt|log10|log|exp)/g, '')
    .replace(/[0-9.+\-*/()eE\s]/g, '');

  if (stripped.length > 0) {
    return { ok: false, error: 'Biểu thức chứa ký tự không hợp lệ' };
  }

  try {
    // Safe evaluation on strictly allowlisted arithmetic tokens
    const fn = new Function(`"use strict"; return (${normalized});`);
    const value = fn() as unknown;
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { ok: false, error: 'Kết quả không xác định' };
    }
    const formatted =
      Math.abs(value) > 0 && (Math.abs(value) < 1e-3 || Math.abs(value) >= 1e6)
        ? value.toExponential(4)
        : Number(value.toFixed(4)).toString();
    return { ok: true, value, formatted };
  } catch {
    return { ok: false, error: 'Cú pháp chưa đúng (kiểm tra ngoặc)' };
  }
}

export interface AnestheticResult {
  ratio: number;
  pctBase: number;
  pctIonized: number;
  clinicalNote: string;
  onsetLevel: 'fast' | 'moderate' | 'slow';
}

/**
 * Henderson–Hasselbalch for weak-base local anesthetic (B / BH+):
 * [B] / [BH+] = 10^(pH - pKa)
 * %B = r / (1 + r) * 100%
 */
export function computeAnestheticFraction(pH: number, pKa: number): AnestheticResult {
  const ratio = Math.pow(10, pH - pKa);
  const pctBase = (ratio / (1 + ratio)) * 100;
  const pctIonized = 100 - pctBase;

  let onsetLevel: AnestheticResult['onsetLevel'] = 'moderate';
  let clinicalNote =
    'Tỷ lệ dạng base không ion hóa B ở mức trung bình — thuốc tê khuếch tán qua màng thần kinh bình thường.';

  if (pctBase < 16) {
    onsetLevel = 'slow';
    clinicalNote =
      'Môi trường mô viêm (pH thấp): cân bằng dịch mạnh về dạng ion hóa BH⁺, lượng dạng base B tan trong lipid đi qua màng rất ít ➔ thuốc tê khởi phát chậm hoặc kém hiệu quả.';
  } else if (pctBase >= 28) {
    onsetLevel = 'fast';
    clinicalNote =
      'pH mô cao hơn gần pKₐ: tỷ lệ dạng base không ion hóa B cao ➔ dễ dàng khuếch tán qua màng lipid sợi thần kinh, khởi phát tê nhanh.';
  }

  return {
    ratio,
    pctBase,
    pctIonized,
    clinicalNote,
    onsetLevel,
  };
}

export interface StephanPoint {
  t: number; // minutes 0..60
  pH: number;
}

export interface StephanResult {
  points: StephanPoint[];
  minPh: number;
  minutesBelowCritical: number;
}

/**
 * Generates a realistic Stephan Curve (plaque pH after sugar challenge)
 * controlled by salivary flow rate (bicarbonate buffer H2CO3/HCO3-) and sugar challenge intensity.
 */
export function computeStephanCurve(options: {
  salivaFlow: number; // 0.5 (low) to 2.0 (high stimulated)
  sugarIntensity: number; // 0.5 (mild) to 1.5 (frequent/strong sugar)
  criticalPh: number; // around 5.5
}): StephanResult {
  const restingPh = 6.95 + (options.salivaFlow - 1) * 0.15;
  const maxDrop = (2.15 * options.sugarIntensity) / Math.pow(options.salivaFlow, 0.42);
  const recoveryRate = 0.055 * options.salivaFlow;

  const points: StephanPoint[] = [];
  let minPh = 14;
  let minutesBelowCritical = 0;

  for (let t = 0; t <= 60; t += 1) {
    let pH: number;
    if (t <= 6) {
      // Rapid drop due to plaque bacterial fermentation
      const frac = 1 - Math.exp(-0.55 * t);
      pH = restingPh - maxDrop * frac;
    } else {
      const trough = restingPh - maxDrop * (1 - Math.exp(-0.55 * 6));
      const recovered = 1 - Math.exp(-recoveryRate * (t - 6));
      pH = trough + (restingPh - trough) * recovered;
    }
    pH = Math.max(3.8, Math.min(7.5, pH));
    if (pH < minPh) minPh = pH;
    if (pH < options.criticalPh) minutesBelowCritical += 1;
    points.push({ t, pH });
  }

  return {
    points,
    minPh: Number(minPh.toFixed(2)),
    minutesBelowCritical,
  };
}

export interface GibbsResult {
  deltaGKJ: number;
  spontaneous: boolean;
  thresholdTempK: number | null;
  regimeLabel: string;
}

/**
 * ΔG = ΔH - T * ΔS (with ΔH in kJ/mol, ΔS in J/(mol·K), T in K)
 */
export function computeGibbs(deltaHKJ: number, deltaSJ: number, tempK: number): GibbsResult {
  const deltaSKJ = deltaSJ / 1000;
  const deltaGKJ = deltaHKJ - tempK * deltaSKJ;
  const spontaneous = deltaGKJ < 0;

  let thresholdTempK: number | null = null;
  if (deltaSJ !== 0 && deltaHKJ * deltaSJ > 0) {
    thresholdTempK = (deltaHKJ * 1000) / deltaSJ;
  }

  let regimeLabel = '';
  if (deltaHKJ < 0 && deltaSJ > 0) {
    regimeLabel = 'ΔH < 0, ΔS > 0: Tự diễn biến ở mọi nhiệt độ.';
  } else if (deltaHKJ > 0 && deltaSJ < 0) {
    regimeLabel = 'ΔH > 0, ΔS < 0: Không tự diễn biến theo chiều thuận ở mọi nhiệt độ.';
  } else if (deltaHKJ > 0 && deltaSJ > 0) {
    regimeLabel = `ΔH > 0, ΔS > 0: Chỉ tự diễn biến ở nhiệt độ đủ cao (T > ${thresholdTempK?.toFixed(0)} K).`;
  } else if (deltaHKJ < 0 && deltaSJ < 0) {
    regimeLabel = `ΔH < 0, ΔS < 0: Chỉ tự diễn biến ở nhiệt độ đủ thấp (T < ${thresholdTempK?.toFixed(0)} K).`;
  } else {
    regimeLabel = 'Xét dấu trực tiếp theo ΔG = ΔH − TΔS.';
  }

  return {
    deltaGKJ: Number(deltaGKJ.toFixed(2)),
    spontaneous,
    thresholdTempK: thresholdTempK !== null ? Number(thresholdTempK.toFixed(1)) : null,
    regimeLabel,
  };
}

/**
 * Van't Hoff rule: v2 / v1 = t1 / t2 = gamma^((T2 - T1) / 10)
 */
export function computeVantHoff(gamma: number, t1C: number, t2C: number, timeAtT1Min: number) {
  const steps = (t2C - t1C) / 10;
  const speedRatio = Math.pow(gamma, steps);
  const newTimeMin = timeAtT1Min / speedRatio;
  return {
    speedRatio: Number(speedRatio.toFixed(2)),
    newTimeMin: Number(newTimeMin.toFixed(1)),
  };
}
