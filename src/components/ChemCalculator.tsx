import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Calculator, Delete, X } from 'lucide-react';
import {
  AUTHOR_SIGNATURE,
  evaluateChemExpression,
  isAuthorVerificationCode,
} from '../utils/chemistryMath';

interface ChemCalculatorProps {
  open: boolean;
  onToggle: (next?: boolean) => void;
  presetExpr?: string;
  presetNonce?: number;
}

const CHEM_KEYS = [
  { label: 'R=8.314', insert: '8.314', chem: true },
  { label: 'R=.08206', insert: '0.08206', chem: true },
  { label: '298K', insert: '298', chem: true },
  { label: 'ln 2', insert: '0.693', chem: true },
  { label: 'ln(', insert: 'ln(', chem: true },
  { label: 'log(', insert: 'log(', chem: true },
  { label: '10^(', insert: '10^(', chem: true },
  { label: 'e^(', insert: 'e^(', chem: true },
  { label: '√(', insert: '√(', chem: true },
  { label: '14−', insert: '14-', chem: true },
  { label: '1e-14', insert: '1e-14', chem: true },
  { label: '^', insert: '^', chem: true },
  { label: '7', insert: '7' },
  { label: '8', insert: '8' },
  { label: '9', insert: '9' },
  { label: '÷', insert: '/' },
  { label: '4', insert: '4' },
  { label: '5', insert: '5' },
  { label: '6', insert: '6' },
  { label: '×', insert: '*' },
  { label: '1', insert: '1' },
  { label: '2', insert: '2' },
  { label: '3', insert: '3' },
  { label: '−', insert: '-' },
  { label: '0', insert: '0' },
  { label: '.', insert: '.' },
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
];

export const ChemCalculator: React.FC<ChemCalculatorProps> = ({
  open,
  onToggle,
  presetExpr,
  presetNonce = 0,
}) => {
  const [expr, setExpr] = useState('');
  const [resultText, setResultText] = useState('');
  const [isErr, setIsErr] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isAuthorVerified = isAuthorVerificationCode(expr);

  useEffect(() => {
    if (presetExpr && presetNonce > 0) {
      setExpr(presetExpr);
      const res = evaluateChemExpression(presetExpr);
      if (res.ok && !res.isAuthorSignature) {
        setResultText(`= ${res.formatted}`);
        setIsErr(false);
      } else {
        setResultText('');
        setIsErr(false);
      }
    }
  }, [presetExpr, presetNonce]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const updateExpr = (next: string) => {
    setExpr(next);
    if (isAuthorVerificationCode(next)) {
      setResultText('');
      setIsErr(false);
    } else if (isErr) {
      setIsErr(false);
      setResultText('');
    }
  };

  const handleEval = () => {
    if (isAuthorVerificationCode(expr)) {
      setResultText('');
      setIsErr(false);
      return;
    }
    const res = evaluateChemExpression(expr);
    if (res.ok) {
      setResultText(`= ${res.formatted}`);
      setIsErr(false);
    } else {
      setResultText(res.error);
      setIsErr(true);
    }
  };

  const handleInsert = (token: string) => {
    updateExpr(expr + token);
    inputRef.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => onToggle(!open)}
        aria-label={open ? 'Đóng máy tính Hóa học' : 'Mở máy tính Hóa học'}
        aria-expanded={open}
        className="fixed right-5 bottom-5 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-teal-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D2B8] dark:bg-[#00D2B8] dark:text-slate-950 dark:hover:bg-[#19e3c9]"
      >
        {open ? <X className="h-5 w-5" /> : <Calculator className="h-5 w-5" />}
      </button>

      {open && (
        <section
          aria-label="Máy tính Hóa học Nha khoa"
          className="fixed right-5 bottom-20 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Máy tính Hóa – Nha khoa
            </h2>
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label="Đóng máy tính"
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <label htmlFor="chem-calc-input" className="sr-only">
            Biểu thức hóa học
          </label>
          <input
            id="chem-calc-input"
            ref={inputRef}
            type="text"
            value={expr}
            onChange={(e) => updateExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEval();
            }}
            placeholder="VD: -log(2.5e-4) hoặc 14-2.87"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold text-slate-900 outline-none focus:border-[#00D2B8] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-[#00D2B8]"
          />

          {isAuthorVerified ? (
            <div
              role="status"
              aria-live="polite"
              data-testid="author-signature-card"
              className="mt-2.5 flex items-center gap-3 rounded-xl border border-[#00D2B8]/60 bg-teal-50/90 px-3.5 py-2.5 shadow-[0_6px_20px_-8px_rgba(0,210,184,0.45)] dark:border-[#00D2B8]/50 dark:bg-[#00D2B8]/12"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00D2B8]/20 text-teal-700 dark:text-[#00D2B8]">
                <BadgeCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-[#00D2B8]">
                  {AUTHOR_SIGNATURE.name}
                </div>
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {AUTHOR_SIGNATURE.subtitle}
                </div>
              </div>
            </div>
          ) : (
            <div
              aria-live="polite"
              className={`mt-2 min-h-[24px] text-right font-mono text-sm font-bold tabular-nums ${
                isErr
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-teal-700 dark:text-[#00D2B8]'
              }`}
            >
              {resultText}
            </div>
          )}

          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {CHEM_KEYS.map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => handleInsert(k.insert)}
                className={`rounded-lg border px-1 py-2 text-xs font-semibold transition-colors ${
                  k.chem
                    ? 'border-blue-200 bg-blue-50/70 font-mono text-blue-800 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:bg-blue-900/70'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {k.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setExpr('');
                setResultText('');
                setIsErr(false);
              }}
              className="rounded-lg border border-slate-200 bg-slate-100 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              AC
            </button>
            <button
              type="button"
              onClick={() => updateExpr(expr.slice(0, -1))}
              aria-label="Xóa một ký tự"
              className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 py-2 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Delete className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleInsert('+')}
              className="rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              +
            </button>
            <button
              type="button"
              onClick={handleEval}
              className="rounded-lg bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700 dark:bg-[#00D2B8] dark:text-slate-950 dark:hover:bg-[#19e3c9]"
            >
              =
            </button>
          </div>
        </section>
      )}
    </>
  );
};
