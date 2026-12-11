import React, { useEffect, useState } from 'react';
import { Copy, Download, RotateCcw, Upload, X } from 'lucide-react';
import type { StudyState } from '../types';
import { decodeSaveCode, encodeSaveCode } from '../utils/studyLogic';
import { sanitizeStudyState } from '../utils/storage';

interface BackupModalProps {
  open: boolean;
  state: StudyState;
  storageOk: boolean;
  onClose: () => void;
  onRestore: (restored: Partial<StudyState>) => void;
  onResetAll: () => void;
  onToast: (msg: string, type?: 'ok' | 'err' | 'warn') => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  state,
  storageOk,
  onClose,
  onRestore,
  onResetAll,
  onToast,
}) => {
  const [restoreCode, setRestoreCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  let saveCode = '';
  try {
    saveCode = encodeSaveCode(state);
  } catch {
    saveCode = '';
  }

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChemDent_Progress_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Đã tải xuống file sao lưu tiến độ.', 'ok');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as unknown;
        const clean = sanitizeStudyState(parsed);
        onRestore(clean);
        onClose();
      } catch {
        onToast('File JSON không đúng định dạng tiến độ.', 'err');
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(saveCode);
      onToast('Đã sao chép mã tiến độ.', 'ok');
    } catch {
      onToast('Không thể sao chép tự động, hãy bôi đen và copy thủ công.', 'warn');
    }
  };

  const handleRestoreCode = () => {
    if (!restoreCode.trim()) {
      onToast('Vui lòng dán mã tiến độ trước khi khôi phục.', 'warn');
      return;
    }
    try {
      const parsed = decodeSaveCode(restoreCode);
      const clean = sanitizeStudyState(parsed);
      onRestore(clean);
      setRestoreCode('');
      onClose();
    } catch {
      onToast('Mã tiến độ không hợp lệ.', 'err');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="backup-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Lưu &amp; Đồng bộ tiến độ
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại lưu tiến độ"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              1. Tự động lưu trên trình duyệt
            </div>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              {storageOk
                ? 'Trạng thái: Đang tự động lưu mọi câu đã làm, sổ sai, đánh dấu và ghi chú vào bộ nhớ cục bộ.'
                : 'Trình duyệt hiện hạn chế lưu cục bộ. Hãy xuất file JSON hoặc copy mã tiến độ bên dưới.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              2. Sao lưu bằng file JSON
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
              >
                <Download className="h-3.5 w-3.5" />
                Tải file tiến độ (.json)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Upload className="h-3.5 w-3.5" />
                Khôi phục từ file
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              3. Mã chuyển thiết bị nhanh (Save Code)
            </div>
            <label htmlFor="save-code-out" className="sr-only">
              Mã tiến độ hiện tại
            </label>
            <textarea
              id="save-code-out"
              readOnly
              rows={2}
              value={saveCode}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            />
            <button
              type="button"
              onClick={handleCopyCode}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" />
              Sao chép mã
            </button>

            <label htmlFor="restore-code-in" className="mt-3 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Dán mã cũ để khôi phục:
            </label>
            <textarea
              id="restore-code-in"
              rows={2}
              value={restoreCode}
              onChange={(e) => setRestoreCode(e.target.value)}
              placeholder="Dán mã tiến độ vào đây..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-xs text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleRestoreCode}
              className="mt-2 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Khôi phục từ mã
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 dark:text-red-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Đặt lại toàn bộ tiến độ
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Xác nhận xóa hết?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Đặt lại
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Hủy
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
