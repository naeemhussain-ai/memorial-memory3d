import { QRCodeSVG } from "qrcode.react";

interface Props { url: string; name: string; size?: number; }

export function QRCodeDisplay({ url, name, size = 200 }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <div style={{ padding: 16, background: "#fff", borderRadius: 12, border: "1px solid #e4e6ea", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <QRCodeSVG value={url} size={size} level="M" />
      </div>
      <p style={{ fontSize: 13, color: "#65676b", textAlign: "center", maxWidth: 220 }}>
        Scan to visit <strong>{name}</strong>'s memorial
      </p>
    </div>
  );
}
