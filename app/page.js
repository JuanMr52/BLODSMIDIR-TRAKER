import { createClient } from "@supabase/supabase-js";
import Scanner from "./Scanner";

export const revalidate = 60;
const DIAS_INACTIVO = 3;
const n = (v) => Number(v || 0).toLocaleString("es");
const ico = (t) => `https://render.albiononline.com/v1/item/${t}.png?size=64`;

export default async function Home() {
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const { data: last } = await db.from("fame_snapshots").select("captured_at").order("captured_at", { ascending: false }).limit(1);
  const [snaps, mem, top, idle] = await Promise.all([
    db.from("fame_snapshots").select("player_id,total_fame").eq("captured_at", last?.[0]?.captured_at ?? "1970-01-01"),
    db.from("members").select("*").eq("active", true),
    db.from("leaderboard_24h").select("*").limit(10),
    db.rpc("inactive_members", { days: DIAS_INACTIVO }),
  ]);
  const fame = Object.fromEntries((snaps.data || []).map((s) => [s.player_id, s.total_fame]));
  const inactive = new Set((idle.data || []).map((i) => i.id));
  const rows = (mem.data || []).sort((a, b) => (fame[b.id] || 0) - (fame[a.id] || 0));
  const board = top.data || [];
  const max = Math.max(1, board[0]?.fame_24h || 1);

  return (
    <main>
      <h1>Bloodsmidir<small>Reclutamiento y actividad · actualiza cada 15 min</small></h1>

      <h2>Evaluar aspirante</h2>
      <Scanner />

      <h2>Miembros ({rows.length})</h2>
      <div className="card wrap">
        <table>
          <thead><tr><th>Jugador</th><th>Fama total</th><th>Rol</th><th>Armas</th><th>Estado</th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{n(fame[m.id])}</td>
                <td><span className="tag">{m.role}</span></td>
                <td>{(m.recent_weapons || []).slice(0, 3).map((w) => <img key={w.type} className="w" src={ico(w.type)} alt="" />)}</td>
                <td>{inactive.has(m.id) ? <span className="tag bad">Inactivo {DIAS_INACTIVO}d+</span> : <span className="mut">Activo</span>}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="5" className="mut">Aún no hay datos. Ejecuta el workflow “sync” en GitHub Actions.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2>Más activos en 24 horas</h2>
      <div className="card">
        {board.map((p, i) => (
          <div className="row" key={p.id}>
            <b>{i + 1}</b>
            <div style={{ flex: 1 }}>
              <div>{p.name} <span className="mut">· +{n(p.fame_24h)}</span></div>
              <div className="bar" style={{ width: `${Math.max(2, (p.fame_24h / max) * 100)}%` }} />
            </div>
          </div>
        ))}
        {!board.length && <span className="mut">El ranking aparece tras 24 h de datos.</span>}
      </div>
    </main>
  );
}
