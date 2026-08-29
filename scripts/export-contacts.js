/**
 * Gets the guest data back out — the reason any of it was captured.
 *
 * Reads whichever store is live (Supabase if configured, the local JSON file
 * otherwise) and writes CSV you can open in Numbers or hand to whoever runs
 * follow-up.
 *
 *   npm run export:contacts              # → exports/*.csv
 *   npm run export:contacts -- --stdout  # → terminal
 */
require("dotenv").config({ path: ".env.local" });

const fs = require("node:fs");
const path = require("node:path");
const { createClient } = require("@supabase/supabase-js");

const toStdout = process.argv.includes("--stdout");

/** RFC 4180: quote everything, double interior quotes. Names contain commas. */
function csv(rows, columns) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [
    columns.join(","),
    ...rows.map((r) => columns.map((c) => esc(r[c])).join(",")),
  ].join("\n");
}

async function load() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (url && key) {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const out = { source: `Supabase (${new URL(url).hostname})` };
    for (const t of ["rsvps", "members", "arrivals"]) {
      const { data, error } = await db.from(t).select("*").order("created_at");
      if (error) throw new Error(`${t}: ${error.message}`);
      out[t] = data ?? [];
    }
    return out;
  }

  const raw = JSON.parse(fs.readFileSync(".data/day-camp.json", "utf8"));
  return {
    source: ".data/day-camp.json (local file)",
    // Normalise the file store's camelCase onto the database's snake_case so
    // the CSV columns are identical whichever store produced them.
    rsvps: (raw.rsvps ?? []).map((r) => ({
      ...r, guest_count: r.guestCount, created_at: r.createdAt,
    })),
    members: (raw.members ?? []).map((m) => ({ ...m, created_at: m.createdAt })),
    arrivals: [],
  };
}

const SHEETS = {
  rsvps: ["name", "email", "mobile", "social", "discipline", "guest_count", "status", "source", "created_at"],
  members: ["name", "email", "note", "created_at"],
  arrivals: ["guest_name", "guest_phone", "status", "source", "arrived_at"],
};

(async () => {
  const data = await load();
  console.error(`source: ${data.source}\n`);

  if (toStdout) {
    for (const [name, cols] of Object.entries(SHEETS)) {
      if (!data[name]?.length) continue;
      console.log(`\n--- ${name.toUpperCase()} (${data[name].length}) ---`);
      console.log(csv(data[name], cols));
    }
    return;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const dir = path.join("exports", stamp);
  fs.mkdirSync(dir, { recursive: true });

  for (const [name, cols] of Object.entries(SHEETS)) {
    const rows = data[name] ?? [];
    const file = path.join(dir, `${name}.csv`);
    fs.writeFileSync(file, csv(rows, cols), "utf8");
    console.error(`  ${String(rows.length).padStart(4)}  ${file}`);
  }
  console.error("\nContains personal data. Do not commit — exports/ is gitignored.");
})().catch((e) => {
  console.error("export failed —", e.message);
  process.exit(1);
});
