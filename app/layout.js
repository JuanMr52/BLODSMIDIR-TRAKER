export const metadata = { title: "Bloodsmidir · Reclutamiento y actividad" };

const css = `
:root{--bg:#120708;--card:#1e0d0e;--line:#3d1619;--red:#d4202c;--tx:#f5ecea;--mut:#a58c8a}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.5 Georgia,serif}
main{max-width:980px;margin:auto;padding:16px}
h1{font-size:2rem;margin:.4em 0 0;letter-spacing:.02em} h1 small{display:block;font-size:.85rem;color:var(--mut);font-weight:400}
h2{margin:1.6em 0 .5em;padding-left:10px;border-left:4px solid var(--red)}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:14px;margin:10px 0}
form{display:flex;gap:8px} input{flex:1;min-width:0;padding:12px;border-radius:6px;border:1px solid var(--line);background:#0b0405;color:var(--tx);font-size:1rem}
button{padding:12px 18px;border:0;border-radius:6px;background:var(--red);color:#fff;font-weight:700;font-size:1rem}
.wrap{overflow-x:auto} table{width:100%;border-collapse:collapse}
th,td{padding:8px 10px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap}
th{color:var(--mut);font-weight:400}
.tag{display:inline-block;padding:2px 8px;border-radius:99px;background:#2d1214;border:1px solid var(--line);font-size:.8rem}
.bad{background:var(--red);border-color:var(--red);font-weight:700}
.w{width:34px;height:34px;vertical-align:middle} .mut{color:var(--mut)}
.row{display:flex;align-items:center;gap:10px;margin:8px 0} .row b{width:24px}
.bar{height:8px;background:var(--red);border-radius:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:10px 0}
.grid div{background:#0b0405;padding:8px;border-radius:6px} .grid b{display:block;font-size:1.1rem}
`;

export default function Layout({ children }) {
  return (
    <html lang="es">
      <head><style dangerouslySetInnerHTML={{ __html: css }} /></head>
      <body>{children}</body>
    </html>
  );
}
