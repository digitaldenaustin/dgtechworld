import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    (<div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center",
      justifyContent:"center", background:"#101828", color:"#fff",
      fontSize:104, fontWeight:800, position:"relative" }}>
      D
      <div style={{ position:"absolute", right:34, top:44, width:20, height:20,
        borderRadius:10, background:"#f59e0b" }} />
      <div style={{ position:"absolute", left:52, top:34, width:16, height:16,
        borderRadius:8, background:"#f59e0b" }} />
    </div>), { ...size });
}
