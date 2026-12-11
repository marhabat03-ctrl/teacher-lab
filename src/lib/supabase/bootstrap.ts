import "server-only";
import { buildSeed, DEMO_PASSWORD, seedUsers } from "@/data/seed";
import { isSupabaseConfigured } from "@/lib/env";
import { db } from "@/lib/db";
import { A_IDS, GAME_ASSIGNMENT_IDS, SCENE_GAME_ASSIGNMENT_IDS, STATS_GAME_ASSIGNMENT_IDS } from "@/data/seed/assignments";
import { CONTENT_VERSION } from "@/data/seed/ids";
import { AGE_L } from "@/data/seed/age-psychology";
import { AGE_PSY_DESCRIPTION, AGE_PSY_TITLE, C, L, PEDAGOGY_DESCRIPTION } from "@/data/seed/lectures";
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

export { CONTENT_VERSION };

/** v2–v4: built-in games, only those introduced after the installed version (inserted once, by stable id). */
async function addGames(seed: ReturnType<typeof buildSeed>, current: number) {
  const keys = [...(current < 2 ? GAME_ASSIGNMENT_IDS : []), ...(current < 3 ? SCENE_GAME_ASSIGNMENT_IDS : []), ...(current < 4 ? STATS_GAME_ASSIGNMENT_IDS : [])];
  const ids = keys.map((k) => A_IDS[k]);
  if (!ids.length) return "+0 assignments";
  const existing = new Set((await db.select("assignments", { where: { id: ids } })).map((a) => a.id));
  const missing = ids.filter((id) => !existing.has(id));
  if (missing.length) {
    // author_id is cleared: the built-in demo authors may have been removed from this installation.
    await db.insert("assignments", seed.assignments.filter((a) => missing.includes(a.id as string)).map((a) => ({ ...a, author_id: null })) as never);
    await db.insert("assignment_questions", seed.assignment_questions.filter((q) => missing.includes(q.assignment_id as string)) as never);
  }
  return `+${missing.length} assignments`;
}

/**
 * v5: «Педагогиканың жалпы негіздері», «Дидактика», «Тәрбие теориясы» are merged into «Педагогика»
 * (their lectures, games and enrollments move over, then the empty courses are removed);
 * «Педагогикалық психология» becomes «Жас ерекшелік психологиясы» with 4 new lectures.
 */
async function mergeCourses(seed: ReturnType<typeof buildSeed>) {
  const notes: string[] = [];
  const pedagogy = await db.findOne("courses", { id: C.pedagogy });
  if (pedagogy) {
    const order = [L.pedagogySubject, L.teacherProfession, L.personality, L.upbringingMethods, L.didacticPrinciples, L.assessment];
    let pos = Math.max(0, ...(await db.select("lectures", { where: { course_id: C.pedagogy } })).map((l) => l.position));
    for (const oldId of [C.foundations, C.upbringing, C.didactics]) {
      const old = await db.findOne("courses", { id: oldId });
      if (!old) continue;
      const lectures = (await db.select("lectures", { where: { course_id: oldId }, order: { column: "position" } }))
        .sort((x, y) => (order.indexOf(x.id) + 1 || 99) - (order.indexOf(y.id) + 1 || 99) || x.position - y.position);
      for (const l of lectures) await db.update("lectures", { id: l.id }, { course_id: C.pedagogy, position: ++pos });
      await db.update("assignments", { course_id: oldId }, { course_id: C.pedagogy });
      const enrolled = new Set((await db.select("enrollments", { where: { course_id: C.pedagogy } })).map((e) => e.user_id));
      const toAdd = (await db.select("enrollments", { where: { course_id: oldId } })).filter((e) => !enrolled.has(e.user_id));
      if (toAdd.length) await db.insert("enrollments", toAdd.map((e) => ({ user_id: e.user_id, course_id: C.pedagogy })) as never);
      await db.remove("enrollments", { course_id: oldId });
      await db.remove("courses", { id: oldId });
      notes.push(`${old.title} → Педагогика (${lectures.length} лекция)`);
    }
    if (notes.length && pedagogy.description === "Педагогика ғылымының пәні, міндеттері, категориялары және бастауыш сынып мұғалімінің кәсіби қызметі.") {
      await db.update("courses", { id: C.pedagogy }, { description: PEDAGOGY_DESCRIPTION });
    }
  }
  const psy = await db.findOne("courses", { id: C.psychology });
  if (psy) {
    if (psy.title === "Педагогикалық психология") await db.update("courses", { id: C.psychology }, { title: AGE_PSY_TITLE, description: AGE_PSY_DESCRIPTION });
    const ids = Object.values(AGE_L);
    const have = new Set((await db.select("lectures", { where: { id: ids } })).map((l) => l.id));
    const add = seed.lectures.filter((l) => ids.includes(l.id as string) && !have.has(l.id as string));
    // Built-in demo authors may not exist in this installation.
    if (add.length) await db.insert("lectures", add.map((l) => ({ ...l, author_id: null })) as never);
    const child = await db.findOne("lectures", { id: L.childAge });
    if (child && child.course_id === C.psychology) await db.update("lectures", { id: L.childAge }, { position: 4 });
    notes.push(`+${add.length} lectures (age psychology)`);
  }
  return notes.join("; ");
}

/**
 * v6: the built-in subjects become shared (no owner): every group sees them and only an
 * administrator edits them, while each teacher's own subjects stay within that teacher's groups.
 */
async function shareBuiltInCourses(seed: ReturnType<typeof buildSeed>) {
  const ids = seed.courses.map((c) => c.id as string);
  const owned = (await db.select("courses", { where: { id: ids } })).filter((c) => c.owner_id);
  for (const c of owned) await db.update("courses", { id: c.id }, { owner_id: null });
  return `${owned.length} built-in courses shared`;
}

/**
 * Content updates for existing installations, applied once per version in order. They add built-in
 * content by stable id and never overwrite an instructor's edits.
 */
async function syncContent() {
  const row = await db.findOne("app_settings", { key: "content_version" });
  const current = Number(row?.value ?? 1);
  if (current >= CONTENT_VERSION) return;
  const seed = buildSeed();
  const log: string[] = [];
  if (current < 4) log.push(await addGames(seed, current));
  if (current < 5) log.push(await mergeCourses(seed));
  if (current < 6) log.push(await shareBuiltInCourses(seed));
  if (row) await db.update("app_settings", { key: "content_version" }, { value: CONTENT_VERSION });
  else await db.insert("app_settings", { key: "content_version", value: CONTENT_VERSION });
  console.log(`[bootstrap] content updated to v${CONTENT_VERSION}: ${log.join("; ")}`);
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
