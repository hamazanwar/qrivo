import { useEffect, useRef } from "react";
import QRCode from "qrcode";
export default function QRPreview({ value, settings, logo }) {
  const ref = useRef(null);
  useEffect(() => {
    let active = true;
    (async () => {
      if (!ref.current || !value) return;
      const canvas = document.createElement("canvas");
      await QRCode.toCanvas(canvas, value, {
        width: Number(settings.size),
        margin: 2,
        errorCorrectionLevel: settings.errorCorrectionLevel,
        color: { dark: settings.foreground, light: settings.background },
      });
      if (!active) return;
      const ctx = ref.current.getContext("2d");
      ref.current.width = canvas.width;
      ref.current.height = canvas.height;
      ctx.drawImage(canvas, 0, 0);
      if (logo) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (!active) return;
          const s = canvas.width * 0.2,
            x = (canvas.width - s) / 2,
            y = (canvas.height - s) / 2;
          ctx.fillStyle = settings.background;
          ctx.fillRect(x - 8, y - 8, s + 16, s + 16);
          ctx.drawImage(img, x, y, s, s);
        };
        img.src = logo;
      }
    })().catch(console.error);
    return () => {
      active = false;
    };
  }, [value, settings, logo]);
  return (
    <canvas ref={ref} className="qr-canvas" aria-label="Generated QR code" />
  );
}
