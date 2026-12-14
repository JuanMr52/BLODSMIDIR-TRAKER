const HOSTS = {
  americas: "https://gameinfo.albiononline.com",
  europe: "https://gameinfo-ams.albiononline.com",
  asia: "https://gameinfo-sgp.albiononline.com",
};
const BASE = `${HOSTS[process.env.ALBION_REGION || "americas"]}/api/gameinfo`;
export const GUILD_NAME = process.env.GUILD_NAME || "BLODSMIDIR";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path) {
  const r = await fetch(BASE + path, { cache: "no-store" });
  if (!r.ok) throw new Error(`Albion ${r.status} ${path}`);
  return r.json();
}

export async function getGuildId(name = GUILD_NAME) {
    return "Kyes1ZmqSUGi-5ltIFyE-A";
  const res = await api(`/search?q=${encodeURIComponent(name)}`);
  const g = res.guilds.find((g) => g.Name.toLowerCase() === name.toLowerCase());
  if (!g) throw new Error(`Gremio "${name}" no encontrado`);
  return g.Id;
}

export function calcFame(p) {
  const ls = p.LifetimeStatistics || {};
  const pvp = p.KillFame || 0, pve = ls.PvE?.Total || 0;
  const gathering = ls.Gathering?.All?.Total || 0, crafting = ls.Crafting?.Total || 0;
  return { pvp, pve, gathering, crafting, total: pvp + pve + gathering + crafting };
}

// Orden importa: la primera coincidencia gana. Ajusta a tu gusto.
const ROLES = [
  ["Healer", /HOLYSTAFF|DIVINESTAFF|NATURESTAFF|WILDSTAFF/],
  ["Tanque", /MACE|HAMMER|FLAIL|RAM_KEEPER/],
  ["Soporte", /ARCANE|ENIGMATIC|LOCUS|SHADOWCALLER/],
  ["DPS Ranged", /BOW|FIRESTAFF|FROSTSTAFF|CURSEDSTAFF|SKULLORB/],
  ["DPS Melee", /SWORD|AXE|DAGGER|SPEAR|QUARTERSTAFF|DOUBLEBLADEDSTAFF|IRONCLADED|COMBATSTAFF|ROCKSTAFF|CLAYMORE|KNUCKLES|SHAPESHIFTER|SCYTHE|GLAIVE|HALBERD|CLEAVER|BATTLEPLAN/],
];
const classify = (t) => ROLES.find(([, re]) => re.test(t))?.[0] || null;

export async function getRecentGear(id, limit = 20) {
  const [kills, deaths] = await Promise.all([
    api(`/players/${id}/kills?limit=${limit}`),
    api(`/players/${id}/deaths?limit=${limit}`),
  ]);
  const out = [];
  for (const e of kills) {
    const me = e.Killer?.Id === id ? e.Killer : e.Participants?.find((p) => p.Id === id);
    if (me?.Equipment?.MainHand) out.push({ eq: me.Equipment, ip: me.AverageItemPower, kind: "kill" });
  }
  for (const e of deaths)
    if (e.Victim?.Equipment?.MainHand) out.push({ eq: e.Victim.Equipment, ip: e.Victim.AverageItemPower, kind: "death" });
  return out;
}

export function summarizeGear(builds) {
  const weapons = new Map(), roles = new Map();
  for (const b of builds) {
    const t = b.eq.MainHand.Type;
    weapons.set(t, (weapons.get(t) || 0) + 1);
    const r = classify(t.replace(/^T\d_/, "").replace(/@\d$/, ""));
    if (r) roles.set(r, (roles.get(r) || 0) + 1);
  }
  const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
  return {
    role: top(roles)[0]?.[0] || "Sin datos",
    weapons: top(weapons).slice(0, 5).map(([type, count]) => ({ type, count })),
  };
}

export async function scanPlayer(name) {
  const res = await api(`/search?q=${encodeURIComponent(name)}`);
  const hit = res.players.find((p) => p.Name.toLowerCase() === name.toLowerCase());
  if (!hit) return null;
  const [p, builds] = await Promise.all([api(`/players/${hit.Id}`), getRecentGear(hit.Id)]);
  return { id: p.Id, name: p.Name, guild: p.GuildName || "Sin gremio", fame: calcFame(p), ...summarizeGear(builds) };
}

export async function syncGuild(db) {
  const guildId = await getGuildId();
  const members = await api(`/guilds/${guildId}/members`);
  const now = new Date().toISOString();

  await db.from("members").upsert(
    members.map((m) => ({ id: m.Id, name: m.Name, guild_id: guildId, active: true, updated_at: now }))
  );
  await db.from("members").update({ active: false }).eq("guild_id", guildId)
    .not("id", "in", `(${members.map((m) => `"${m.Id}"`).join(",")})`);

  await db.from("fame_snapshots").insert(
    members.map((m) => {
      const f = calcFame(m);
      return { player_id: m.Id, captured_at: now, pvp_fame: f.pvp, pve_fame: f.pve,
               gathering_fame: f.gathering, crafting_fame: f.crafting, total_fame: f.total };
    })
  );

  // Roles/armas: hasta 20 miembros por ejecución, solo si nunca se calcularon o tienen +20 h
  const old = new Date(Date.now() - 20 * 36e5).toISOString();
  const { data: stale } = await db.from("members").select("id,name").eq("active", true)
    .or(`roles_updated_at.is.null,roles_updated_at.lt.${old}`).limit(20);
  for (const m of stale || []) {
    try {
      const { role, weapons } = summarizeGear(await getRecentGear(m.id));
      await db.from("members").update({ role, recent_weapons: weapons, roles_updated_at: now }).eq("id", m.id);
    } catch (e) { console.error("Rol falló:", m.name, e.message); }
    await sleep(500);
  }

  await db.from("fame_snapshots").delete().lt("captured_at", new Date(Date.now() - 30 * 864e5).toISOString());
  console.log(`OK: ${members.length} miembros sincronizados`);
}
