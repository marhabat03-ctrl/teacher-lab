/**
 * Seeds a Supabase project with TEACHER LAB demo content and demo accounts.
 * Usage: npm run seed:supabase   (requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY,
 * and the migration in supabase/migrations to be applied first). Safe to re-run (upserts).
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { buildSeed, DEMO_PASSWORD, seedUsers } from "../src/data/seed";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL және SUPABASE_SERVICE_ROLE_KEY орнатылуы керек.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

const ORDER = [
  "groups", "profiles", "user_roles", "courses", "enrollments", "case_studies", "lectures", "assignments", "assignment_questions",
  "assignment_targets", "achievements", "simulation_bots", "simulation_scenarios", "methodology_resources", "heritage_materials",
  "diagnostics", "classroom_scenarios", "app_settings", "lecture_progress", "assignment_attempts", "student_xp", "student_achievements",
  "simulation_sessions", "simulation_messages", "simulation_evaluations", "case_submissions", "diagnostic_results", "notifications",
] as const;

async function main() {
  const seed = buildSeed() as unknown as Record<string, Record<string, unknown>[]>;

  console.log("→ Демо аккаунттар...");
  for (const u of seedUsers) {
    const { error } = await supabase.auth.admin.createUser({ id: u.id, email: u.email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: u.full_name } });
    if (error && !/already|exists|registered/i.test(error.message)) throw new Error(`${u.email}: ${error.message}`);
  }

  // Groups reference teachers, profiles reference groups: insert groups without teacher first.
  for (const table of ORDER) {
    const rows = seed[table] ?? [];
    if (!rows.length) continue;
    const conflict = table === "app_settings" ? "key" : "id";
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await supabase.from(table).upsert(rows.slice(i, i + 200), { onConflict: conflict });
      if (error) throw new Error(`${table}: ${error.message}`);
    }
    console.log(`✓ ${table}: ${rows.length}`);
  }
  console.log(`\nДайын! Демо аккаунттардың құпиясөзі: ${DEMO_PASSWORD}`);
}

main().catch((e) => {
  console.error("Қате:", e.message);
  process.exit(1);
});
