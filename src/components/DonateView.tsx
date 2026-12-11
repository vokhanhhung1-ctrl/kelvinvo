import React, { useMemo, useState } from 'react';
import { Award, Check, Copy, Heart, Search, Sparkles } from 'lucide-react';

interface DonorEntry {
  id: string;
  message: string;
}

// Danh sách ghi danh những người đã ủng hộ — thêm người mới vào mảng này
const DONOR_LIST: DonorEntry[] = [
  {
    id: 'donor-1',
    message: 'Cảm ơn Bảo Tiến RHM26 đã ủng hộ',
  },
];

// Chuẩn hóa tiếng Việt để tìm kiếm không phân biệt hoa/thường và dấu
function normalizeVietnamese(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const DonateView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredDonors = useMemo(() => {
    const q = normalizeVietnamese(searchQuery);
    if (!q) return DONOR_LIST;
    return DONOR_LIST.filter((entry) =>
      normalizeVietnamese(entry.message).includes(q)
    );
  }, [searchQuery]);

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText('Văn A RHM26 cảm ơn a Kelvin');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* 1. Dòng tiêu đề nổi bật trên cùng */}
      <section className="rounded-2xl border border-amber-500/30 bg-white p-6 text-center shadow-sm sm:p-8 dark:border-amber-400/25 dark:bg-slate-900">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300">
          <Heart className="h-5 w-5" />
        </div>
        <h1 className="mt-4 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
          Cảm ơn bạn đã đóng góp và hỗ trợ
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Mọi sự ủng hộ của bạn là động lực giúp duy trì và phát triển thêm nhiều tài liệu ôn thi, mô phỏng trực quan cho cộng đồng sinh viên Nha khoa.
        </p>

        {/* 2. Khu vực mã QR chuyển khoản ở chính giữa */}
        <div className="mt-7 flex flex-col items-center">
          <div className="w-full max-w-[320px] overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-white p-3 shadow-md dark:border-amber-400/40 dark:bg-slate-950">
            {/* ==============================================================
                THAY LINK HOẶC FILE ẢNH MÃ QR CỦA BẠN TẠI THẺ <img> BÊN DƯỚI
                (Ví dụ: đặt file mới vào thư mục public/ rồi đổi thuộc tính src)
               ============================================================== */}
            <img
              src="/assets/aistudio/1796959741307_46013404408295079_7836416919689208260_e484cd9b648246da727d310b1a974763_3308bc2f.jpg"
              alt="Mã QR chuyển khoản ủng hộ"
              className="mx-auto block h-auto w-full rounded-xl object-contain"
            />
          </div>
          <p className="mt-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            Quét mã VietQR / MoMo bằng ứng dụng ngân hàng hoặc ví điện tử
          </p>
        </div>

        {/* 3. Hộp hướng dẫn cú pháp nội dung chuyển khoản */}
        <div className="mx-auto mt-6 max-w-lg rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-left sm:p-5 dark:border-amber-500/30 dark:bg-amber-950/25">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-900 dark:text-amber-300">
              Hướng dẫn nội dung chuyển khoản
            </h2>
            <button
              type="button"
              onClick={handleCopySample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/80 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/60"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Sao chép mẫu</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3 space-y-2 text-sm text-slate-800 dark:text-slate-200">
            <div className="rounded-lg border border-amber-200/80 bg-white/90 px-3.5 py-2.5 dark:border-amber-500/20 dark:bg-slate-900/90">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Cú pháp:
              </span>
              <p className="mt-0.5 font-bold text-slate-900 dark:text-amber-200">
                Tên + Lớp + Nội dung chuyển khoản
              </p>
            </div>
            <div className="rounded-lg border border-amber-200/80 bg-white/90 px-3.5 py-2.5 dark:border-amber-500/20 dark:bg-slate-900/90">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Ví dụ mẫu:
              </span>
              <p className="mt-0.5 font-semibold text-teal-700 dark:text-teal-300">
                Vd: Văn A RHM26 cảm ơn a Kelvin
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Khu vực "Ghi danh" ở phía dưới cùng */}
      <section
        aria-labelledby="donor-wall-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="donor-wall-heading"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Ghi danh
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tri ân những người bạn đã đồng hành và ủng hộ dự án
              </p>
            </div>
          </div>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
            Tổng cộng:{' '}
            <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-300">
              {DONOR_LIST.length}
            </span>
          </span>
        </div>

        {/* Thanh tìm kiếm lọc danh sách ghi danh theo thời gian thực */}
        <div className="relative mt-5">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <label htmlFor="donor-search-input" className="sr-only">
            Tìm kiếm tên trong danh sách ghi danh
          </label>
          <input
            id="donor-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nhập tên hoặc lớp để tìm nhanh trong danh sách ghi danh..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-amber-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-400 dark:focus:bg-slate-950"
          />
        </div>

        {/* Danh sách ghi danh */}
        <div className="mt-4">
          {filteredDonors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Không tìm thấy kết quả phù hợp với &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {filteredDonors.map((donor, index) => (
                <li
                  key={donor.id}
                  className="flex items-center justify-between gap-3 bg-slate-50/60 px-4 py-3.5 transition-colors hover:bg-amber-50/50 dark:bg-slate-950/60 dark:hover:bg-amber-950/20"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 font-mono text-xs font-bold tabular-nums text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                      {index + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {donor.message}
                    </span>
                  </div>
                  <Sparkles
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-300"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
