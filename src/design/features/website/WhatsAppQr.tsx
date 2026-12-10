import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { WHATSAPP_URL } from './config';

/** A scannable code that opens the EasyEats chat on WhatsApp, for people on a computer. */
export default function WhatsAppQr({ size = 132, className = '' }: { size?: number; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(WHATSAPP_URL, { margin: 1, width: size * 3, errorCorrectionLevel: 'M' }).then(
      (u) => alive && setSrc(u),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [size]);
  if (!src) return null;
  return <img src={src} width={size} height={size} alt="QR code that opens EasyEats on WhatsApp" className={`rounded-md bg-white p-1.5 ${className}`} />;
}
