import { scanPlayer } from "../../../lib/albion.js";

export async function GET(req) {
  const name = new URL(req.url).searchParams.get("name")?.trim();
  if (!name) return Response.json({ error: "Escribe un nombre" }, { status: 400 });
  try {
    const r = await scanPlayer(name);
    return r ? Response.json(r) : Response.json({ error: "Jugador no encontrado. Revisa el nombre exacto." }, { status: 404 });
  } catch {
    return Response.json({ error: "Albion no respondió. Intenta de nuevo en un momento." }, { status: 502 });
  }
}
