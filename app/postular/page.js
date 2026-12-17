"use client";
import { useState, useEffect, useRef } from "react";

const ico = (t) => `https://render.albiononline.com/v1/item/${t}.png?size=64`;
const n = (v) => Number(v || 0).toLocaleString("es");
const CONTENIDOS = ["Small Scale", "ZvZ", "Ganking", "Hellgates", "Mists", "PvE", "Grupales", "Estáticas"];
const NIVELES = ["Principiante", "Intermedio", "Avanzado"];
const NAME = "BLODSMIDIR";
// "Tink" metálico limpio: parciales inarmónicos de barra de metal + clic de impacto + golpe grave suave
function tink(ctx, i = 0) {
  const t = ctx.currentTime;
  const comp = ctx.createDynamicsCompressor();
  const master = ctx.createGain();
  master.gain.value = 0.2;
  master.connect(comp); comp.connect(ctx.destination);
  const base = 1150 + (i % 3) * 70;
  [[1, 1], [2.76, 0.5], [5.4, 0.26], [8.93, 0.12]].forEach(([r, a], k) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = base * r;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(a, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6 / (1 + k * 0.7));
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.7);
  });
  const len = Math.floor(ctx.sampleRate * 0.025);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / len);
  const nz = ctx.createBufferSource(); nz.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
  const ng = ctx.createGain(); ng.gain.value = 0.45;
  nz.connect(hp); hp.connect(ng); ng.connect(master); nz.start(t);
  const th = ctx.createOscillator(), tg = ctx.createGain();
  th.type = "sine"; th.frequency.setValueAtTime(190, t); th.frequency.exponentialRampToValueAtTime(90, t + 0.09);
  tg.gain.setValueAtTime(0.35, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  th.connect(tg); tg.connect(master); th.start(t); th.stop(t + 0.12);
}
const SP = [[-46,-30],[-30,-44],[-12,-52],[8,-48],[26,-40],[44,-26],[-54,-8],[54,-10]];

export default function Postular() {
  const [q, setQ] = useState("");
  const [p, setP] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ contenidos: [] });
  const [ficha, setFicha] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // Pantalla de forja: 10 martillazos, uno por letra
  const [intro, setIntro] = useState("on"); // on | out | off
  const [strikes, setStrikes] = useState(0);
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(false);
  const ac = useRef(null);
  const soundRef = useRef(false);
  const toggleSound = () => {
    if (sound) { soundRef.current = false; setSound(false); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!ac.current) ac.current = new Ctx();
    ac.current.resume().then(() => { soundRef.current = true; setSound(true); tink(ac.current); });
  };
  useEffect(() => {
    if (intro !== "on") return;
    setStarted(true);
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !ac.current) ac.current = new Ctx();
      if (ac.current && ac.current.state === "running") { soundRef.current = true; setSound(true); }
    } catch {}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStrikes(NAME.length);
      const t = setTimeout(() => setIntro("out"), 1000);
      return () => clearTimeout(t);
    }
    let i = 0, iv, fin;
    const tick = () => {
      i++; setStrikes(i);
      if (soundRef.current && ac.current) tink(ac.current, i);
      if (i >= NAME.length) { clearInterval(iv); fin = setTimeout(() => setIntro("out"), 1200); }
    };
    const t0 = setTimeout(() => { tick(); iv = setInterval(tick, 600); }, 420);
    return () => { clearTimeout(t0); clearInterval(iv); clearTimeout(fin); };
  }, [intro]);
  useEffect(() => {
    if (intro !== "out") return;
    const t = setTimeout(() => setIntro("off"), 600);
    return () => clearTimeout(t);
  }, [intro]);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const tog = (c) => set("contenidos", f.contenidos.includes(c) ? f.contenidos.filter((x) => x !== c) : [...f.contenidos, c]);

  async function buscar(e) {
    e.preventDefault();
    setBusy(true); setErr(""); setP(null); setFicha(false);
    const res = await fetch(`/api/scan?name=${encodeURIComponent(q)}`);
    const data = await res.json();
    res.ok ? setP(data) : setErr(data.error);
    setBusy(false);
  }

  const T = (k, label, long) => (
    <label key={k}>{label}
      {long
        ? <textarea rows={3} value={f[k] || ""} onChange={(e) => set(k, e.target.value)} />
        : <input value={f[k] || ""} onChange={(e) => set(k, e.target.value)} />}
    </label>
  );

  const c = (v) => new Intl.NumberFormat("es", { notation: "compact", maximumFractionDigits: 1 }).format(v || 0);
  const filas = p && [
    ["Quién te reclutó", f.reclutador],
    ["Horario de juego", f.horario],
    ["Tiempo en Albion", f.tiempo],
    ["Gremios anteriores", f.anteriores],
    ["Experiencia PvP", f.nivel],
    ["Micrófono", f.mic],
    ["Principal PvE", f.pveP],
    ["Principal PvP", f.pvpP],
    ["Contenidos jugados", f.contenidos.join(", "), true],
    ["Le interesa jugar", f.interes, true],
    ["Espera de BLODSMIDIR", f.espera, true],
  ];

  const texto = () => p && `INFORMACION RECLUTAMIENTO:
-Quien te reclutó / como conociste el gremio: ${f.reclutador || "-"}

INFORMACIÓN GENERAL
Nombre en Albion: ${p.name}
-Fama total: ${n(p.fame.total)}
-Horario habitual de juego: ${f.horario || "-"}

EXPERIENCIA
-Tiempo jugando Albion: ${f.tiempo || "-"}
-Gremios anteriores: ${f.anteriores || "-"}
Experiencia en PvP: ${f.nivel || "-"}
-Contenidos que has jugado: ${f.contenidos.join(" / ") || "-"}

ESPECIALIZACIÓN
Rol y arma principal:
-PvE: ${f.pveP || "-"}
-PvP: ${f.pvpP || "-"}

DISPONIBILIDAD Y OBJETIVOS
¿Qué contenido te interesa jugar? ${f.interes || "-"}
¿Tienes micrófono? ${f.mic || "-"}
¿Qué esperas encontrar en BLODSMIDIR? ${f.espera || "-"}`;

  async function copiar() {
    await navigator.clipboard.writeText(texto());
    setCopiado(true); setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <main className="f">
      <style>{`.f{--red:#8f2a2e;--card:#171010;--line:#34191b;--mut:#9a8683}.f label{display:block;margin:12px 0 4px;color:var(--mut)}
.f input,.f textarea{display:block;width:100%;margin-top:4px;padding:10px;border-radius:6px;border:1px solid var(--line);background:#0b0405;color:var(--tx);font:inherit}
.f form{display:block}.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.chip{padding:6px 12px;border-radius:99px;border:1px solid var(--line);background:#0b0405;color:var(--tx);font-weight:400}
.chip.on{background:var(--red);border-color:var(--red)}
.ficha dt{color:var(--mut);font-size:.8rem;margin-top:10px}.ficha dd{margin:0}
.btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.btns .sec{background:#2d1214}
.intro{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;background:radial-gradient(ellipse at 50% 72%,#2a1110 0%,#0a0606 65%);transition:opacity .6s}
.intro.out{opacity:0;pointer-events:none}
.word{display:flex;gap:.1em;font:700 clamp(1.7rem,9vw,3.4rem) Georgia,serif;letter-spacing:.05em}
.word span{opacity:0;color:#9b2d30}
.word span.on{animation:forge 1.3s ease-out forwards}
@keyframes forge{0%{opacity:0;transform:scale(1.5) translateY(-10px);color:#f0b9a0;text-shadow:0 0 22px #d8745a}25%{opacity:1;transform:scale(1);color:#e0846a;text-shadow:0 0 16px #b8473a}100%{opacity:1;color:#9b2d30;text-shadow:0 0 6px rgba(155,45,48,.35)}}
.hammer{transform-origin:250px 110px;transform:rotate(52deg)}
.hammer.go{animation:swing .6s infinite}
@keyframes swing{0%{transform:rotate(52deg);animation-timing-function:cubic-bezier(.55,0,.9,.45)}70%{transform:rotate(0deg);animation-timing-function:ease-out}85%{transform:rotate(7deg)}100%{transform:rotate(52deg)}}
.glow{opacity:0;animation:flash .45s ease-out}
@keyframes flash{0%{opacity:.9}100%{opacity:0}}
.sparks circle{fill:#d8845f;opacity:0;animation:spark .5s ease-out forwards}
@keyframes spark{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.skip.snd{border-color:#8f2a2e;color:var(--tx)}
.skip{background:none;border:1px solid #4a2a2b;color:var(--mut);font-weight:400;padding:8px 16px}
.ficha{max-width:520px;margin:12px auto;padding:14px;border-color:#4a2224;background:linear-gradient(180deg,#1b0f0f,#120a0a)}
.fh{display:flex;justify-content:space-between;align-items:center;gap:8px}
.fh b{font-size:1.25rem}.fh small{color:var(--mut);font-size:.68rem;text-align:right}
.fid{color:var(--mut);font-size:.62rem;word-break:break-all;margin:2px 0 10px}
.fs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.fs div{background:#0b0505;border-radius:6px;padding:6px 8px;font-size:.66rem;color:var(--mut)}
.fs div b{display:block;color:var(--tx);font-size:.95rem;margin-top:2px}
.fs .t{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;font-size:.8rem}
.fs .t b{font-size:1.2rem;margin:0}
.fw{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px;font-size:.7rem;color:var(--mut)}
.fw img{width:30px;height:30px;vertical-align:middle;margin-right:2px}
.fa{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;border-top:1px solid var(--line);padding-top:10px}
.cell small{display:block;color:var(--mut);font-size:.64rem}
.cell b{font-size:.82rem;font-weight:600;word-break:break-word}
.cell.wide{grid-column:1/-1}
@media (prefers-reduced-motion:reduce){.hammer.go{animation:none}.sparks circle{display:none}}`}</style>

      {intro !== "off" && (
        <div className={"intro" + (intro === "out" ? " out" : "")}>
          <div className="word" aria-label={NAME}>
            {[...NAME].map((c, i) => <span key={i} className={i < strikes ? "on" : ""}>{c}</span>)}
          </div>
          <svg viewBox="0 0 300 200" width="300" style={{ maxWidth: "80vw", overflow: "visible" }} aria-hidden="true">
            <path d="M60 136H220V152H196L186 168H114L104 152H60Q40 150 28 140L28 136Z" fill="#241a19" />
            <rect x="100" y="168" width="100" height="14" rx="3" fill="#1a1211" />
            <rect x="60" y="134" width="160" height="3" fill="#6b5551" />
            {strikes > 0 && <ellipse key={"g" + strikes} className="glow" cx="140" cy="134" rx="34" ry="6" fill="#d8745a" />}
            <g className={"hammer" + (started ? " go" : "")}>
              <rect x="160" y="106" width="90" height="8" rx="3" fill="#3a2a26" />
              <rect x="118" y="88" width="44" height="46" rx="4" fill="#5a4b48" />
              <rect x="118" y="88" width="44" height="6" rx="3" fill="#7a6a66" />
            </g>
            {strikes > 0 && (
              <g key={"s" + strikes} className="sparks">
                {SP.map(([dx, dy], i) => <circle key={i} cx="140" cy="132" r="2.2" style={{ "--dx": dx + "px", "--dy": dy + "px" }} />)}
              </g>
            )}
          </svg>
          <div style={{ display: "flex", gap: 10 }}>
            <button className={"skip" + (sound ? "" : " snd")} onClick={toggleSound}>{sound ? "Sonido activado" : "Activar sonido"}</button>
            <button className="skip" onClick={() => setIntro("out")}>Saltar</button>
          </div>
        </div>
      )}

      {!ficha && (<>
      <h1>Postularme a Bloodsmidir<small>Busca tu nombre, completa tus datos y sube la captura de tu ficha al canal de postulaciones</small></h1>

      <h2>1. Tu personaje</h2>
      <form onSubmit={buscar} style={{ display: "flex", gap: 8 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tu nombre exacto en Albion" />
        <button disabled={busy || !q.trim()}>{busy ? "Buscando…" : "Buscar"}</button>
      </form>
      {err && <p className="mut">{err}</p>}
      </>)}

      {p && !ficha && (
        <>
          <div className="card">
            <b>{p.name}</b> <span className="tag">{p.role}</span>
            <div className="mut">Fama total {n(p.fame.total)} · PvP {n(p.fame.pvp)} · PvE {n(p.fame.pve)} · Recolección {n(p.fame.gathering)} · Crafteo {n(p.fame.crafting)}</div>
            <div>{p.weapons.map((w) => <img key={w.type} className="w" src={ico(w.type)} alt="" />)}</div>
          </div>

          <h2>2. Tus datos</h2>
          {T("reclutador", "Quién te reclutó / cómo conociste el gremio")}
          {T("horario", "Horario habitual de juego (con tu zona horaria)")}
          {T("tiempo", "Tiempo jugando Albion")}
          {T("anteriores", "Gremios anteriores")}
          <label>Experiencia en PvP
            <div className="chips">{NIVELES.map((x) => <button type="button" key={x} className={"chip" + (f.nivel === x ? " on" : "")} onClick={() => set("nivel", x)}>{x}</button>)}</div>
          </label>
          <label>Contenidos que has jugado
            <div className="chips">{CONTENIDOS.map((x) => <button type="button" key={x} className={"chip" + (f.contenidos.includes(x) ? " on" : "")} onClick={() => tog(x)}>{x}</button>)}</div>
          </label>
          <h2>3. Especialización</h2>
          {T("pveP", "Rol y arma principal · PvE")}
          {T("pvpP", "Rol y arma principal · PvP")}
          <h2>4. Disponibilidad y objetivos</h2>
          {T("interes", "¿Qué contenido te interesa jugar?")}
          {T("mic", "¿Tienes micrófono?")}
          {T("espera", "¿Qué esperas encontrar en BLODSMIDIR?", true)}
          <div className="btns"><button onClick={() => { setFicha(true); window.scrollTo(0, 0); }}>Generar mi ficha</button></div>
        </>
      )}

      {p && ficha && (
        <>
          <div className="card ficha">
            <div className="fh">
              <div><b>{p.name}</b> <span className="tag">Detectado: {p.role}</span></div>
              <small>BLODSMIDIR · Solicitud</small>
            </div>
            <div className="fid">ID {p.id} · Verificado en Albion el {new Date().toLocaleDateString("es")}</div>
            <div className="fs">
              <div className="t"><span>Fama total</span><b>{n(p.fame.total)}</b></div>
              <div>PvP<b>{c(p.fame.pvp)}</b></div>
              <div>PvE<b>{c(p.fame.pve)}</b></div>
              <div>Recolección<b>{c(p.fame.gathering)}</b></div>
              <div>Crafteo<b>{c(p.fame.crafting)}</b></div>
            </div>
            <div className="fw">{p.weapons.map((w) => <span key={w.type}><img src={ico(w.type)} alt="" />×{w.count}</span>)}</div>
            <div className="fa">
              {filas.map(([k, v, wide]) => (
                <div key={k} className={"cell" + (wide ? " wide" : "")}><small>{k}</small><b>{v || "-"}</b></div>
              ))}
            </div>
          </div>
          <p className="mut" style={{ textAlign: "center", fontSize: ".85rem" }}>Toma captura de la ficha y súbela al canal de postulaciones.</p>
          <div className="btns" style={{ justifyContent: "center" }}>
            <button className="sec" onClick={() => setFicha(false)}>Editar</button>
            <button onClick={copiar}>{copiado ? "Copiado" : "Copiar como texto"}</button>
          </div>
        </>
      )}
    </main>
  );
}
