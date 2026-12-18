import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center",
      justifyContent: "center", color: "#fff", fontSize: 112, fontWeight: 700,
      background: "linear-gradient(145deg,#2563eb,#1e40af)" }}>D</div>),
    { ...size });
}
