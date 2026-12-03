import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Coffee, Copy, Download, ExternalLink, QrCode, X } from 'lucide-react';

const DEFAULT_PUBLIC_ORIGIN = 'https://goc-ca-phe-3d.onrender.com';

export function isLocalhostOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';
}

export function getPublicShareUrl(roomId: string): string {
  const configured = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.replace(
    /\/+$/,
    ''
  );
  const origin = isLocalhostOrigin()
    ? configured || DEFAULT_PUBLIC_ORIGIN
    : window.location.origin;
  return `${origin}/room/${roomId}`;
}

interface InviteQrModalProps {
  roomId: string;
  onClose: () => void;
  onCopied?: (msg: string) => void;
}

export function InviteQrModal({ roomId, onClose, onCopied }: InviteQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const onLocalhost = isLocalhostOrigin();
  const shareUrl = getPublicShareUrl(roomId);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#1d2e22',
        light: '#faf6ee',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onCopied?.('Đã sao chép link mời! Gửi cho bạn bè hoặc chia sẻ mã QR nhé ☕');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onCopied?.(`Link phòng: ${shareUrl}`);
    }
  };

  const handleDownloadPoster = async () => {
    if (!qrDataUrl) return;
    try {
      const canvas = document.createElement('canvas');
      const W = 680;
      const H = 860;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Moss-green background
      ctx.fillStyle = '#1b2a1f';
      ctx.fillRect(0, 0, W, H);

      // Subtle inner brass border
      ctx.strokeStyle = 'rgba(217, 179, 108, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      // Header text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f5d08a';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText('THUYỀN CÀ PHÊ 3D · HỘI THỦY THỦ', W / 2, 86);

      ctx.fillStyle = '#faf6ee';
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.fillText('Lên thuyền chill cùng mình nhé!', W / 2, 134);

      // QR image on cream card
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = qrDataUrl;
      });

      const cardSize = 460;
      const cardX = (W - cardSize) / 2;
      const cardY = 175;
      ctx.fillStyle = '#faf6ee';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardSize, cardSize, 28);
      ctx.fill();

      const qrPad = 24;
      ctx.drawImage(img, cardX + qrPad, cardY + qrPad, cardSize - qrPad * 2, cardSize - qrPad * 2);

      // Footer room badge & URL
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(`Phòng #${roomId}`, W / 2, 696);

      ctx.fillStyle = 'rgba(250, 246, 238, 0.72)';
      ctx.font = '500 18px system-ui, sans-serif';
      const displayUrl = shareUrl.length > 52 ? `${shareUrl.slice(0, 50)}…` : shareUrl;
      ctx.fillText(displayUrl, W / 2, 738);

      ctx.fillStyle = 'rgba(245, 208, 138, 0.7)';
      ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText('Giơ camera điện thoại quét mã để bước vào quán ngay', W / 2, 790);

      const link = document.createElement('a');
      link.download = `goc-ca-phe-3d-${roomId}-qr.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onCopied?.('Đã tải ảnh mã QR đẹp về máy! Bạn có thể gửi lên Zalo/Story ngay 📸');
    } catch {
      onCopied?.('Không thể tải ảnh QR, bạn hãy thử chụp màn hình mã nhé!');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-bubble-pop relative w-full max-w-sm rounded-3xl border border-emerald-200/25 bg-[#152018]/96 p-5 text-amber-50 shadow-2xl backdrop-blur-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-amber-50">Mã QR mời vào quán</h2>
              <p className="text-[11px] text-emerald-200/70">Phòng #{roomId}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-amber-200/65 transition hover:bg-white/10 hover:text-amber-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Crisp Cream QR Frame */}
        <div className="mx-auto mb-4 flex w-fit flex-col items-center rounded-2xl bg-[#faf6ee] p-3.5 shadow-inner ring-4 ring-emerald-400/20">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Mã QR vào phòng ${roomId}`}
              className="h-52 w-52 rounded-lg sm:h-56 sm:w-56"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center text-xs text-emerald-900/60">
              Đang tạo mã QR...
            </div>
          )}
          <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#223527]">
            <Coffee className="h-3.5 w-3.5 text-amber-700" />
            <span>Quét bằng Camera hoặc Zalo để vào bàn</span>
          </div>
        </div>

        {/* Shareable URL display */}
        <div className="mb-3 truncate rounded-xl border border-emerald-200/15 bg-black/35 px-3 py-2 text-center text-[11px] font-medium text-emerald-100/85">
          {shareUrl}
        </div>

        {onLocalhost && (
          <div className="mb-3 rounded-2xl border border-amber-300/35 bg-amber-500/15 p-2.5 text-[11px] leading-snug text-amber-100">
            <p className="mb-1.5">
              ⚠️ Bạn đang mở tab thử nội bộ (<code>localhost</code>). Mã QR trên đã tự động dùng{' '}
              <strong>link online</strong> để điện thoại quét vào được ngay!
            </p>
            <a
              href={shareUrl}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#1f130b] transition hover:bg-amber-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Chuyển tab này sang bản Online để ngồi cùng nhau</span>
            </a>
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-amber-300/30 bg-amber-500/20 py-2.5 text-xs font-bold text-amber-100 transition hover:bg-amber-500/35 active:scale-95"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Đã copy link' : 'Copy link'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPoster()}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2.5 text-xs font-bold text-[#0b1f14] shadow-md transition hover:brightness-110 active:scale-95"
          >
            <Download className="h-4 w-4" />
            <span>Tải ảnh QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
