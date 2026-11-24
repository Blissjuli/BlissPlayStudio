"use client";

import qrcode from "qrcode-generator";

interface Props {
  value: string;
  label?: string;
  size?: number;
}

/**
 * Client-side QR code. Nothing leaves the browser; the QR is drawn as
 * inline SVG so it stays sharp when printed or projected.
 */
export default function QrCode({ value, label = "QR code for this link", size = 168 }: Props) {
  let svg = "";
  let error = "";
  try {
    const qr = qrcode(0, "L");
    qr.addData(value);
    qr.make();
    svg = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch {
    error = "This link is too long for a QR code. Copy the link or use the .blissweb file instead.";
  }

  if (error) {
    return (
      <p className="text-xs text-fog" role="status">
        {error}
      </p>
    );
  }

  return (
    <div
      className="wb-qr"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
