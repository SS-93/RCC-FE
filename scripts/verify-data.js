/**
 * Answers one question: where is guest data actually landing right now?
 *
 * The failure this exists to catch is silent. `lib/store.ts` falls back to a
 * local JSON file whenever SUPABASE_SERVICE_ROLE_KEY is missing, and on Vercel
 * that filesystem is ephemeral — so a misconfigured production deploy accepts
 * every RSVP, returns 200, and loses all of them on the next redeploy. Nothing
 * in the UI would look wrong.
 *
 *   npm run verify:data                    # inspect config + count rows
 *   npm run verify:data -- --write         # also round-trip a real write
 */
require("dotenv").config({ path: ".env.local" });

const { createClient } = require("@supabase/supabase-js");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const doWrite = process.argv.includes("--write");

const TABLES = ["rsvps", "members", "tracks", "arrivals"];

(async () => {
  console.log("RCC // DATA PATH\n");

  if (!url || !key) {
    console.log("  STORE:     local JSON file (.data/day-camp.json)");
    console.log(`  URL:       ${url ? "set" : "MISSING"}`);
    console.log(`  KEY:       ${key ? "set" : "MISSING SUPABASE_SERVICE_ROLE_KEY"}`);
    console.log("\n  ⚠  Durable on a laptop. NOT durable on Vercel —");
    console.log("     every contact is lost on redeploy.\n");

    try {
      const db = require("node:fs").readFileSync(".data/day-camp.json", "utf8");
      const parsed = JSON.parse(db);
      for (const t of ["rsvps", "members", "tracks"]) {
        console.log(`  ${t.padEnd(10)} ${(parsed[t] ?? []).length}`);
      }
    } catch {
      console.log("  (no local store file yet)");
    }
    process.exit(1);
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`  STORE:     Supabase (${new URL(url).hostname})`);

  let failed = false;
  for (const table of TABLES) {
    // A `head: true` count against a MISSING table returns {count: null,
    // error: null} — no error to check. This script existed to catch silent
    // misconfiguration and briefly had exactly that bug, reporting "live and
    // durable" against a database with no tables in it. So: issue a real
    // read, and treat a null count as failure even when error is null.
    const { data, count, error } = await supabase
      .from(table)
      .select("id", { count: "exact" })
      .limit(1);
    if (error || count === null || data === null) {
      // The overwhelmingly likely cause is that the migration hasn't run.
      console.log(`  ${table.padEnd(10)} ✗  ${error?.message ?? "table not found (no rows, no count)"}`);
      failed = true;
    } else {
      console.log(`  ${table.padEnd(10)} ${count ?? 0} rows`);
    }
  }

  if (failed) {
    console.log("\n  ⚠  A table is unreachable. Run:");
    console.log("     supabase/migrations/0001_rcc_arrival.sql\n");
    process.exit(1);
  }

  if (doWrite) {
    // A read succeeding proves the table exists; only a write proves the
    // service_role key actually has the access the app needs at runtime.
    const probe = `verify-${Date.now()}@rcc.invalid`;
    const { data, error } = await supabase
      .from("members")
      .insert({ name: "verify-data probe", email: probe })
      .select()
      .single();

    if (error) {
      console.log(`\n  ✗ WRITE FAILED: ${error.message}\n`);
      process.exit(1);
    }
    await supabase.from("members").delete().eq("id", data.id);
    console.log("\n  ✓ write + delete round-trip OK");
  }

  console.log("\n  ✓ data path is live and durable\n");
})().catch((e) => {
  console.error("verify:data failed —", e.message);
  process.exit(1);
});
