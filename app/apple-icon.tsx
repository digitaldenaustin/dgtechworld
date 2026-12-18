import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    (<div style={{ width:"100%", height:"100%", display:"flex", alignItems:"flex-end",
      justifyContent:"center", background:"#101828", position:"relative" }}>
      <div style={{ width:84, height:118, background:"#fff", marginBottom:34,
        borderTopLeftRadius:42, borderTopRightRadius:42, display:"flex",
        alignItems:"flex-end", justifyContent:"center" }}>
        <div style={{ width:36, height:82, background:"#101828",
          borderTopLeftRadius:18, borderTopRightRadius:18 }} />
      </div>
      <div style={{ position:"absolute", bottom:52, width:16, height:16,
        borderRadius:8, background:"#f59e0b" }} />
    </div>), { ...size });
}
