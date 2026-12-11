import React, { useEffect, useRef, useState } from 'react';
import type * as PdfjsTypes from 'pdfjs-dist';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

let pdfjsPromise: Promise<typeof PdfjsTypes> | null = null;

function loadPdfJs(): Promise<typeof PdfjsTypes> {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjsLib, workerMod]) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
      return pdfjsLib;
    });
  }
  return pdfjsPromise;
}

interface TheoryDocMeta {
  id: 'ch2' | 'ch3';
  code: string;
  title: string;
  subtitle: string;
  pagesCount: number;
  pdfUrl: string;
  downloadName: string;
  coverImg: string;
}

const THEORY_DOCS: TheoryDocMeta[] = [
  {
    id: 'ch2',
    code: 'Chương 2',
    title:
      'Chủ đề 2: Nhiệt động hóa học – Cân bằng hóa học – Động hóa học & Ứng dụng trong Nha khoa',
    subtitle:
      'Tài liệu ôn thi tốc chiến đạt điểm tuyệt đối (50/50) · Bám sát 100% Phiếu bài tập số 2',
    pagesCount: 7,
    pdfUrl:
      '/assets/aistudio/On_Tap_Chu_De_2_Hoa_Hoc_Nha_Khoa__1__8c0b768b.pdf',
    downloadName: 'On_Tap_Chu_De_2_Hoa_Hoc_Nha_Khoa.pdf',
    coverImg: '/src/assets/images/illus_ch2_thermo_kinetics_1796918901678.jpg',
  },
  {
    id: 'ch3',
    code: 'Chương 3',
    title:
      'Chủ đề 3: Dung dịch điện ly – Cân bằng Acid–Base – Hệ đệm & Ứng dụng Nha khoa',
    subtitle:
      'Tài liệu ôn thi tốc chiến đạt điểm tuyệt đối (50/50) · Đóng khung 100% Phiếu bài tập số 3',
    pagesCount: 6,
    pdfUrl:
      '/assets/aistudio/On_Tap_Chu_De_3_Dien_Ly_He_Dem_Nha_Khoa_a1fb806a.pdf',
    downloadName: 'On_Tap_Chu_De_3_Dien_Ly_He_Dem_Nha_Khoa.pdf',
    coverImg: '/src/assets/images/illus_ch3_acidbase_dental_1796918902918.jpg',
  },
];

interface PdfPageCanvasProps {
  pdfDoc: PdfjsTypes.PDFDocumentProxy;
  pageNumber: number;
  totalPages: number;
  targetWidth: number;
  zoom: number;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdfDoc,
  pageNumber,
  totalPages,
  targetWidth,
  zoom,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let renderTask: PdfjsTypes.RenderTask | null = null;

    const renderPage = async () => {
      try {
        setRendering(true);
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitWidth = Math.max(280, Math.min(targetWidth, 880));
        const cssScale = (fitWidth / baseViewport.width) * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

        const cssViewport = page.getViewport({ scale: cssScale });
        const outputViewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(outputViewport.width);
        canvas.height = Math.floor(outputViewport.height);
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport: outputViewport,
        });

        await renderTask.promise;
        if (!cancelled) {
          setRendering(false);
        }
      } catch (err) {
        if (
          !cancelled &&
          err instanceof Error &&
          err.name !== 'RenderingCancelledException'
        ) {
          setRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore cancel errors
        }
      }
    };
  }, [pdfDoc, pageNumber, targetWidth, zoom]);

  return (
    <div
      id={`theory-page-${pageNumber}`}
      className="mx-auto flex w-fit flex-col items-center scroll-mt-36"
    >
      <div className="relative rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-700">
        {rendering && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/75">
            <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
          </div>
        )}
        <canvas ref={canvasRef} className="block rounded-lg" />
      </div>
      <span className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        Trang <span className="font-mono tabular-nums">{pageNumber}</span> /{' '}
        <span className="font-mono tabular-nums">{totalPages}</span>
      </span>
    </div>
  );
};

interface TheoryViewProps {
  resetSignal?: number;
}

export const TheoryView: React.FC<TheoryViewProps> = ({ resetSignal = 0 }) => {
  const [selectedId, setSelectedId] = useState<'ch2' | 'ch3' | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PdfjsTypes.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(860);
  const [imgErr, setImgErr] = useState<Record<string, boolean>>({});
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Return to chapter chooser when user re-clicks "Lý thuyết" in header
  useEffect(() => {
    if (resetSignal > 0) {
      setSelectedId(null);
    }
  }, [resetSignal]);

  const activeDoc = THEORY_DOCS.find((d) => d.id === selectedId) || null;

  // Measure document viewport width responsively
  useEffect(() => {
    if (!selectedId) return;
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(280, el.clientWidth - 24);
      setContainerWidth(next);
    };

    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [selectedId]);

  // Load the exact PDF file via pdf.js legacy build (compatible with mobile Safari & WebViews)
  useEffect(() => {
    if (!activeDoc) {
      setPdfDoc(null);
      setNumPages(0);
      setLoadError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let loadingTask: PdfjsTypes.PDFDocumentLoadingTask | null = null;

    setLoading(true);
    setLoadError(null);
    setPdfDoc(null);
    setNumPages(0);
    setZoom(1);

    loadPdfJs()
      .then((pdfjsLib) => {
        if (cancelled) return;
        loadingTask = pdfjsLib.getDocument({ url: activeDoc.pdfUrl });
        return loadingTask.promise;
      })
      .then((doc) => {
        if (!doc) return;
        if (cancelled) {
          if (loadingTask) void loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            'Không thể hiển thị trực tiếp tài liệu PDF trên trình duyệt này. Bạn có thể mở hoặc tải tệp PDF gốc bên dưới.'
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [activeDoc]);

  // MODE 1: CHAPTER CHOOSER
  if (!activeDoc) {
    return (
      <div
        className="no-copy-content space-y-6"
        onCopy={(e) => e.preventDefault()}
      >
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Tài liệu Lý thuyết gốc · Nguyên bản 100%
          </p>
          <h1 className="mt-1.5 text-2xl font-bold leading-snug tracking-normal text-slate-900 sm:text-3xl dark:text-slate-50">
            Chọn chương để xem lý thuyết nguyên bản
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Toàn bộ tài liệu ôn thi tốc chiến được giữ nguyên định dạng, bảng biểu, cảnh báo bẫy đề và liên hệ lâm sàng Nha khoa đúng như bản gốc bạn đã gửi.
          </p>
        </section>

        <section
          aria-label="Danh sách chương lý thuyết"
          className="grid gap-6 md:grid-cols-2"
        >
          {THEORY_DOCS.map((doc) => (
            <article
              key={doc.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-400"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-950">
                {!imgErr[doc.id] ? (
                  <img
                    src={doc.coverImg}
                    alt={`Minh họa lý thuyết ${doc.code}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgErr((prev) => ({ ...prev, [doc.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <BookOpen className="h-12 w-12 text-teal-600" />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="text-teal-700 dark:text-teal-400">
                      {doc.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <FileText className="h-3.5 w-3.5" />
                      <span>
                        <span className="font-mono tabular-nums">
                          {doc.pagesCount}
                        </span>{' '}
                        trang gốc
                      </span>
                    </span>
                  </div>

                  <h2 className="mt-2 text-lg font-bold leading-snug text-slate-900 dark:text-slate-50">
                    {doc.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {doc.subtitle}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(doc.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                  >
                    <span>Xem lý thuyết {doc.code}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <a
                    href={doc.pdfUrl}
                    download={doc.downloadName}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Tải PDF gốc</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  // MODE 2: EXACT ORIGINAL PDF VIEWER
  const pageNumbers = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div
      className="no-copy-content space-y-4"
      onCopy={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Toolbar for Chapter Switching, Page Jump & Zoom (sticky on desktop) */}
      <div className="rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-xs backdrop-blur-md md:sticky md:top-[64px] md:z-30 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back + Quick Chapter Switch */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Các chương</span>
            </button>

            <div
              role="tablist"
              aria-label="Chuyển nhanh chương lý thuyết"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
            >
              {THEORY_DOCS.map((doc) => {
                const isActive = doc.id === activeDoc.id;
                return (
                  <button
                    key={doc.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedId(doc.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Lý thuyết {doc.code}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Zoom Controls + Download */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                aria-label="Thu nhỏ tài liệu"
                disabled={zoom <= 0.75}
                onClick={() =>
                  setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))
                }
                className="rounded p-1 text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[44px] text-center font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Phóng to tài liệu"
                disabled={zoom >= 1.75}
                onClick={() =>
                  setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))
                }
                className="rounded p-1 text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {zoom !== 1 && (
                <button
                  type="button"
                  aria-label="Đặt lại vừa khung"
                  onClick={() => setZoom(1)}
                  className="rounded p-1 text-slate-500 hover:bg-white hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <a
              href={activeDoc.pdfUrl}
              download={activeDoc.downloadName}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải PDF gốc</span>
            </a>
          </div>
        </div>

        {/* Quick Page Jump Strip */}
        {numPages > 1 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Đi nhanh tới trang:
            </span>
            {pageNumbers.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  const target = document.getElementById(`theory-page-${p}`);
                  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="h-6 min-w-[26px] rounded-md border border-slate-200 bg-slate-50 px-1.5 font-mono text-xs font-semibold text-slate-700 tabular-nums transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-400"
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Exact Original Document Stage */}
      <div
        ref={stageRef}
        className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100/90 p-3 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70"
      >
        {loading && (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
            <p className="text-sm font-medium">
              Đang tải tài liệu nguyên bản {activeDoc.code}...
            </p>
          </div>
        )}

        {loadError && !loading && (
          <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-6 text-center dark:border-red-900 dark:bg-slate-950">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">
              {loadError}
            </p>
            <a
              href={activeDoc.pdfUrl}
              download={activeDoc.downloadName}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <Download className="h-4 w-4" />
              <span>Tải PDF gốc {activeDoc.code}</span>
            </a>
          </div>
        )}

        {pdfDoc && !loading && (
          <div className="space-y-6">
            {pageNumbers.map((pageNumber) => (
              <PdfPageCanvas
                key={`${activeDoc.id}-${pageNumber}`}
                pdfDoc={pdfDoc}
                pageNumber={pageNumber}
                totalPages={numPages}
                targetWidth={containerWidth}
                zoom={zoom}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
