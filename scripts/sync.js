import { createClient } from "@supabase/supabase-js";
import { syncGuild } from "../lib/albion.js";

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
await syncGuild(db);
