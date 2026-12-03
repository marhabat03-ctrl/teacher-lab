import "server-only";
import { buildSeed, DEMO_PASSWORD, seedUsers } from "@/data/seed";
import { isSupabaseConfigured } from "@/lib/env";
import { db } from "@/lib/db";
import { A_IDS, GAME_ASSIGNMENT_IDS, SCENE_GAME_ASSIGNMENT_IDS, STATS_GAME_ASSIGNMENT_IDS } from "@/data/seed/assignments";
import { getServiceClient } from "./server";

/**
 * First-launch bootstrap for Supabase mode: if the database is empty (no courses),
 * creates the demo accounts and loads the demo content. Runs at most once per
 * server instance; disable with SEED_DEMO_DATA=false.
 */
export const SEED_ORDER = [
  "groups", "profiles", "user_roles", "courses", "enrollments", "case_studies", "lectures", "assignments", "assignment_questions",
  "assignment_targets", "achievements", "simulation_bots", "simulation_scenarios", "methodology_resources", "heritage_materials",
  "diagnostics", "classroom_scenarios", "app_settings", "lecture_progress", "assignment_attempts", "student_xp", "student_achievements",
  "simulation_sessions", "simulation_messages", "simulation_evaluations", "case_submissions", "diagnostic_results", "notifications",
] as const;

const g = globalThis as unknown as { __tlBootstrap?: Promise<void>; __tlBootstrapError?: string };

export function lastBootstrapError(): string | null {
  return g.__tlBootstrapError ?? null;
}

async function run() {
  const supabase = getServiceClient();
  const { count, error } = await supabase.from("courses").select("id", { count: "exact" }).limit(1);
  if (error) {
    g.__tlBootstrapError = `courses: ${error.message || error.code || "белгісіз қате"}`;
    console.error("[bootstrap] Supabase is not ready (was the migration applied?):", error.message);
    throw new Error(g.__tlBootstrapError);
  }
  if ((count ?? 0) > 0) return;

  console.log("[bootstrap] Empty database: loading TEACHER LAB demo data...");
  for (const u of seedUsers) {
    const { error: e } = await supabase.auth.admin.createUser({ id: u.id, email: u.email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: u.full_name } });
    if (e && !/already|exists|registered/i.test(e.message)) throw new Error(`${u.email}: ${e.message}`);
  }
  const seed = buildSeed() as unknown as Record<string, Record<string, unknown>[]>;
  for (const table of SEED_ORDER) {
    const rows = seed[table] ?? [];
    for (let i = 0; i < rows.length; i += 200) {
      const { error: e } = await supabase.from(table).upsert(rows.slice(i, i + 200), { onConflict: table === "app_settings" ? "key" : "id" });
      if (e) throw new Error(`${table}: ${e.message}`);
    }
  }
  console.log("[bootstrap] Demo data loaded.");
}

export const CONTENT_VERSION = 4;

/**
 * Additive content updates for existing installations: inserts new built-in
 * content (by stable id) exactly once per version, never overwriting edits and
 * never re-creating items an instructor deleted after the update.
 */
async function syncContent() {
  const row = await db.findOne("app_settings", { key: "content_version" });
  const current = Number(row?.value ?? 1);
  if (current >= CONTENT_VERSION) return;
  const seed = buildSeed();
  // Only the items introduced after the installed version are added.
  const keys = [...(current < 2 ? GAME_ASSIGNMENT_IDS : []), ...(current < 3 ? SCENE_GAME_ASSIGNMENT_IDS : []), ...(current < 4 ? STATS_GAME_ASSIGNMENT_IDS : [])];
  const ids = keys.map((k) => A_IDS[k]);
  const existing = new Set((await db.select("assignments", { where: { id: ids } })).map((a) => a.id));
  const missing = ids.filter((id) => !existing.has(id));
  if (missing.length) {
    // author_id is cleared: the built-in demo authors may have been removed from this installation.
    await db.insert("assignments", seed.assignments.filter((a) => missing.includes(a.id as string)).map((a) => ({ ...a, author_id: null })) as never);
    await db.insert("assignment_questions", seed.assignment_questions.filter((q) => missing.includes(q.assignment_id as string)) as never);
  }
  if (row) await db.update("app_settings", { key: "content_version" }, { value: CONTENT_VERSION });
  else await db.insert("app_settings", { key: "content_version", value: CONTENT_VERSION });
  console.log(`[bootstrap] content updated to v${CONTENT_VERSION} (+${missing.length} assignments)`);
}

export function ensureSeeded(): Promise<void> {
  if (process.env.SEED_DEMO_DATA === "false") return Promise.resolve();
  if (!isSupabaseConfigured()) {
    g.__tlBootstrap ??= syncContent().catch((err) => {
      console.error("[bootstrap] content sync failed:", err);
      g.__tlBootstrap = undefined;
    });
    return g.__tlBootstrap;
  }
  g.__tlBootstrap ??= run().then(syncContent).then(() => { g.__tlBootstrapError = undefined; }).catch((err) => {
    g.__tlBootstrapError = err instanceof Error ? err.message : String(err);
    console.error("[bootstrap] failed:", err);
    g.__tlBootstrap = undefined; // retry on the next request
  });
  return g.__tlBootstrap;
}
