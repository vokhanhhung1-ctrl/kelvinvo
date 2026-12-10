import React, { useState } from 'react';
import { Calculator, Search } from 'lucide-react';
import type { ChapterData } from '../types';

interface FormulasViewProps {
  chapters: ChapterData[];
  initialChapId?: string;
  onSendToCalculator: (expr: string) => void;
}

const SAMPLE_CALC_BY_CODE: Record<string, string> = {
  A4: '-40 - 298*(-0.100)',
  A5: '25000 / 100',
  A6: '-8.314 * 298 * ln(10) / 1000',
  B1: '0.20 * 0.08206 * 298',
  C2: '0.693 / 0.0693',
  C3: '2^((50-20)/10)',
  C4: '8.314 * ln(4) / (1/300 - 1/330) / 1000',
  D1: '-log(2.5e-4)',
  D2: '14 - (-log(4e-4))',
  D6: '-log(√(1.8e-5 * 0.1))',
  D7: '14 - (-log(√(1.8e-5 * 0.1)))',
  D8: '1e-14 / 1.8e-5',
  D10: '-log(0.80 * 1e-2)',
  D11: '4.76 + log(0.2/0.1)',
  D13: '10^(7.00 - 7.80) / (1 + 10^(7.00 - 7.80)) * 100',
};

export const FormulasView: React.FC<FormulasViewProps> = ({
  chapters,
  initialChapId,
  onSendToCalculator,
}) => {
  const [chapId, setChapId] = useState(initialChapId || chapters[0].id);
  const [query, setQuery] = useState('');

  const chap = chapters.find((c) => c.id === chapId) || chapters[0];
  const q = query.trim().toLowerCase();

  const formulas = chap.formulas.filter(
    (f) => !q || `${f.code} ${f.group} ${f.name} ${f.expr} ${f.note}`.toLowerCase().includes(q)
  );
  const dentalMap = chap.dentalMap.filter(
    (d) => !q || `${d.title} ${d.theory} ${d.clinic}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
              Kho Công thức &amp; Bản đồ Lý thuyết ↔ Nha khoa
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Tra cứu nhanh công thức, bẫy đơn vị và ứng dụng lâm sàng bám sát 100% nội dung bài học.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Chọn chương công thức"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
            >
              {chapters.map((c) => (
                <button
                  key={c.id}
                  role="tab"
                  type="button"
                  aria-selected={chap.id === c.id}
                  onClick={() => setChapId(c.id)}
                  className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    chap.id === c.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {c.code}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <label htmlFor="formula-search" className="sr-only">
                Tìm công thức hoặc từ khóa
              </label>
              <input
                id="formula-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm công thức, bẫy đề..."
                className="w-56 rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {chap.commonData && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <span className="font-sans font-semibold text-slate-900 dark:text-slate-100">
              Hằng số &amp; Dữ kiện chung ({chap.code}):{' '}
            </span>
            {chap.commonData}
          </div>
        )}
      </div>

      {/* Formula Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            Bảng công thức chuẩn ({formulas.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Bấm “Tính thử” để nạp ngay ví dụ vào Máy tính Hóa học
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="px-3.5 py-2.5">Mã</th>
                <th className="px-3.5 py-2.5">Nhóm</th>
                <th className="px-3.5 py-2.5">Tên công thức</th>
                <th className="px-3.5 py-2.5">Biểu thức chuẩn</th>
                <th className="px-3.5 py-2.5">Lưu ý &amp; Bẫy đề</th>
                <th className="px-3.5 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {formulas.map((f) => {
                const sample = SAMPLE_CALC_BY_CODE[f.code];
                return (
                  <tr
                    key={f.code}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-950/50"
                  >
                    <td className="px-3.5 py-3 font-mono text-xs font-bold text-teal-700 tabular-nums dark:text-teal-400">
                      {f.code}
                    </td>
                    <td className="px-3.5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {f.group}
                    </td>
                    <td className="px-3.5 py-3 text-xs font-bold text-slate-900 dark:text-slate-100">
                      {f.name}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-xs font-semibold text-blue-700 dark:text-blue-300">
                      {f.expr}
                    </td>
                    <td className="px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {f.note}
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      {sample ? (
                        <button
                          type="button"
                          onClick={() => onSendToCalculator(sample)}
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-teal-700 hover:border-teal-600 hover:bg-teal-50 dark:border-slate-700 dark:text-teal-400 dark:hover:bg-teal-950/50"
                        >
                          <Calculator className="h-3 w-3" />
                          <span>Tính thử</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {formulas.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Không tìm thấy công thức phù hợp với từ khóa “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dental-Chemistry Clinical Map */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
          Bản đồ Lý thuyết Hóa học ↔ Ứng dụng Nha khoa ({dentalMap.length})
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {dentalMap.map((d, i) => (
            <article
              key={i}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <h3 className="text-sm font-bold text-teal-800 dark:text-teal-300">
                {d.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-blue-300">
                  Bản chất hóa học:{' '}
                </span>
                {d.theory}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Lâm sàng Nha khoa:{' '}
                </span>
                {d.clinic}
              </p>
            </article>
          ))}
          {dentalMap.length === 0 && (
            <p className="col-span-2 py-6 text-center text-sm text-slate-500">
              Không tìm thấy mục liên hệ lâm sàng phù hợp.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
