export const metadata = { title: "Offline", robots: { index: false, follow: false } };
export default function Offline() {
  return (<div className="container" style={{paddingTop:80,paddingBottom:80}}>
    <div className="card" style={{maxWidth:480,marginInline:"auto",padding:32,textAlign:"center"}}>
      <h1 style={{fontSize:26,fontWeight:700,letterSpacing:"-.02em"}}>You&apos;re offline</h1>
      <p className="muted" style={{marginTop:10}}>
        Digital Den needs a connection to load live inventory. Reconnect and try again.</p>
    </div></div>);
}
