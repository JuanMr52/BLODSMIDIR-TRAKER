import { createClient } from "@supabase/supabase-js";
import { syncGuild } from "../lib/albion.js";

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

const test = await db.from("members").upsert({ id: "prueba", name: "prueba", guild_id: "prueba" });
console.log("RESULTADO PRUEBA:", JSON.stringify(test));

await syncGuild(db);
