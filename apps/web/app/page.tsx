const metrics = [
  ["Companies", "0", "Registered tenants"],
  ["Gateway devices", "0", "Paired Android apps"],
  ["Active calls", "0", "Live media sessions"],
  ["Agents online", "0", "Connected support users"],
];
const nav = ["Command Center","Companies","Gateways","Live Calls","Agents & Teams","Routing","Audio Control","Quality & Reports","API & Webhooks","Security & Audit"];
export default function Home() {
  return <main className="shell">
    <header className="top"><div className="brand"><div className="logo">CT</div><div><div className="eyebrow">Global Telecom Operations</div><h1 className="h1">Cloud Telecom</h1><div className="muted">Multi-tenant contact center control plane</div></div></div><div className="pill">Environment · Development</div></header>
    <nav className="nav">{nav.map((n,i)=><span className={i===0?"active":""} key={n}>{n}</span>)}</nav>
    <section className="grid">{metrics.map(([label,value,sub])=><article className="card" key={label}><div className="metric-label">{label}</div><div className="metric">{value}</div><div className="muted">{sub}</div></article>)}</section>
    <section className="section split"><article className="card"><h2 className="section-title">Platform services</h2>{[["Control API","Not configured"],["Database","Awaiting Neon connection"],["Realtime signaling","Not configured"],["SIP / media engine","Not configured"]].map(([n,s])=><div className="row" key={n}><span>{n}</span><span className="status warning">{s}</span></div>)}</article><article className="card"><h2 className="section-title">Launch readiness</h2><div className="row"><span>Tenant isolation schema</span><span className="status success">Included</span></div><div className="row"><span>Android app source</span><span className="status warning">Build pending</span></div><div className="row"><span>SIM audio bridge</span><span className="status danger">Not available</span></div><div className="row"><span>Production call routing</span><span className="status warning">Disabled</span></div></article></section>
    <div className="notice"><strong>Telephony readiness notice:</strong> A regular Android app cannot access raw two-way audio from an active cellular SIM call. The platform keeps SIM-to-VoIP routing disabled until an approved OEM/carrier audio integration is installed and verified. This dashboard does not report simulated calls as real calls.</div>
    <section className="section card"><h2 className="section-title">Architecture</h2><p className="muted">Vercel control plane · Neon PostgreSQL · Railway realtime control service · Android Gateway · Android Support · SIP/RTP media plane (separate deployment required)</p></section>
  </main>;
}
