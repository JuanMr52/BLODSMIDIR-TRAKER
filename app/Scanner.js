"use client";
import { useState } from "react";

const ico = (t) => `https://render.albiononline.com/v1/item/${t}.png?size=64`;
const n = (v) => Number(v || 0).toLocaleString("es");

export default function Scanner() {
  const [q, setQ] = useState("");
  const [r, setR] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function go(e) {
    e.preventDefault();
    setBusy(true); setErr(""); setR(null);
    const res = await fetch(`/api/scan?name=${encodeURIComponent(q)}`);
    const data = await res.json();
    res.ok ? setR(data) : setErr(data.error);
    setBusy(false);
  }

  return (
    <div>
      <form onSubmit={go}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre exacto del aspirante" />
        <button disabled={busy || !q.trim()}>{busy ? "Buscando…" : "Evaluar"}</button>
      </form>
      {err && <p className="mut">{err}</p>}
      {r && (
        <div className="card">
          <h3 style={{ margin: 0 }}>{r.name} <span className="tag">{r.role}</span></h3>
          <div className="mut" style={{ fontSize: ".8rem", wordBreak: "break-all" }}>ID {r.id} · Gremio: {r.guild}</div>
          <div className="grid">
            <div>PvP<b>{n(r.fame.pvp)}</b></div>
            <div>PvE<b>{n(r.fame.pve)}</b></div>
            <div>Recolección<b>{n(r.fame.gathering)}</b></div>
            <div>Crafteo<b>{n(r.fame.crafting)}</b></div>
            <div>Total<b>{n(r.fame.total)}</b></div>
          </div>
          {r.weapons.length ? r.weapons.map((w) => (
            <span key={w.type} style={{ marginRight: 12 }}><img className="w" src={ico(w.type)} alt={w.type} /> ×{w.count}</span>
          )) : <span className="mut">Sin kills ni muertes recientes.</span>}
        </div>
      )}
    </div>
  );
}
