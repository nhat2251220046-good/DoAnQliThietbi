'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, X } from 'lucide-react';

interface QrScannerButtonProps {
  onScan: (text: string) => void;
  className?: string;
}

/** Nút mở camera quét mã QR; quét xong trả chuỗi về onScan và tự đóng. */
export function QrScannerButton({ onScan, className }: QrScannerButtonProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scannerRef = useRef<any>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError('');

    (async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;
        const scanner = new Html5Qrcode('qr-scanner-region', {
          verbose: false,
          useBarCodeDetectorIfSupported: true,
        } as any);
        scannerRef.current = scanner;
        const config = {
          fps: 10,
          qrbox: (w: number, h: number) => {
            const size = Math.floor(Math.min(w, h) * 0.8);
            return { width: size, height: size };
          },
        };
        const onDecoded = (decoded: string) => {
          onScanRef.current(decoded);
          setOpen(false);
        };
        try {
          await scanner.start({ facingMode: 'environment' }, config, onDecoded, () => {});
        } catch {
          // Máy tính/webcam không có camera sau: dùng camera đầu tiên tìm thấy
          const cams = await Html5Qrcode.getCameras();
          if (!cams || cams.length === 0) throw new Error('NO_CAMERA');
          await scanner.start(cams[cams.length - 1].id, config, onDecoded, () => {});
        }
      } catch (err: any) {
        const msg = String(err?.message || err || '');
        if (msg.includes('NO_CAMERA') || msg.includes('NotFound')) {
          setError('Không tìm thấy camera trên thiết bị này.');
        } else if (msg.includes('Permission') || msg.includes('NotAllowed')) {
          setError('Bạn chưa cấp quyền camera. Bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép.');
        } else if (msg.includes('NotReadable') || msg.includes('in use')) {
          setError('Camera đang được ứng dụng khác sử dụng, hãy đóng ứng dụng đó rồi thử lại.');
        } else {
          setError('Không mở được camera (cần localhost hoặc https). Chi tiết: ' + msg);
        }
      }
    })();

    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setReading(true);
    try {
      // Không thể quét file khi camera đang chạy
      const running = scannerRef.current;
      if (running) {
        try {
          await running.stop();
          running.clear();
        } catch {
          // bỏ qua
        }
        scannerRef.current = null;
      }
      const { Html5Qrcode } = await import('html5-qrcode');
      const fileScanner = new Html5Qrcode('qr-file-region', { verbose: false } as any);
      const text = await fileScanner.scanFile(file, false);
      try {
        fileScanner.clear();
      } catch {
        // bỏ qua
      }
      onScanRef.current(text);
      setOpen(false);
    } catch {
      setError('Không đọc được mã QR trong ảnh này. Hãy chọn ảnh rõ nét, mã QR không bị cắt hoặc mờ.');
    } finally {
      setReading(false);
    }
  };

  return () => {
      cancelled = true;
      const s = scannerRef.current;
      scannerRef.current = null;
      if (s) {
        s.stop()
          .then(() => s.clear())
          .catch(() => {});
      }
    };
  }, [open]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setReading(true);
    try {
      // Không thể quét file khi camera đang chạy
      const running = scannerRef.current;
      if (running) {
        try {
          await running.stop();
          running.clear();
        } catch {
          // bỏ qua
        }
        scannerRef.current = null;
      }
      const { Html5Qrcode } = await import('html5-qrcode');
      const fileScanner = new Html5Qrcode('qr-file-region', { verbose: false } as any);
      const text = await fileScanner.scanFile(file, false);
      try {
        fileScanner.clear();
      } catch {
        // bỏ qua
      }
      onScanRef.current(text);
      setOpen(false);
    } catch {
      setError('Không đọc được mã QR trong ảnh này. Hãy chọn ảnh rõ nét, mã QR không bị cắt hoặc mờ.');
    } finally {
      setReading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Quét mã QR bằng camera"
        className={
          className ||
          'flex items-center gap-1.5 rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-[12px] font-semibold text-[#344054] hover:bg-[#f8fafc]'
        }
      >
        <Camera className="size-4 text-[#1e5a99]" /> Quét camera
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[14px] font-bold">Quét mã QR thiết bị</h3>
              <button type="button" onClick={() => setOpen(false)}>
                <X className="size-5 text-[#98a2b3]" />
              </button>
            </div>
            <div id="qr-scanner-region" className="overflow-hidden rounded-xl bg-black/5" />
            <div id="qr-file-region" className="hidden" />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
            <button
              type="button"
              disabled={reading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-[12px] font-semibold text-[#344054] hover:bg-[#f8fafc] disabled:opacity-60"
            >
              <ImageIcon className="size-4 text-[#1e5a99]" />
              {reading ? 'Đang đọc ảnh...' : 'Hoặc chọn ảnh mã QR từ máy'}
            </button>
            {error ? (
              <p className="mt-3 rounded-lg bg-[#fdf0f1] p-3 text-[12px] text-[#b42318]">{error}</p>
            ) : (
              <p className="mt-3 text-center text-[11px] text-[#667085]">
                Đưa tem QR vào khung hình, hệ thống sẽ tự nhận.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

