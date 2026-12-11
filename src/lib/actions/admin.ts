"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertUser, canManage, canManageCourse } from "@/lib/auth/guards";
import type { SessionUser } from "@/lib/auth/session";
import { ENTITIES, type FieldDef, type SubField } from "@/lib/content/entities";
import { ACTIVITY_LABELS, BOT_KIND_LABELS } from "@/lib/constants";
import { deleteFile } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import type { ContentStatus, TableName } from "@/types/db";

export interface SaveState { error?: string; ok?: boolean }

class FieldError extends Error {}

const ENUMS: Record<string, string[]> = {
  activityTypes: Object.keys(ACTIVITY_LABELS),
  botKinds: Object.keys(BOT_KIND_LABELS),
};
const OPTION_TABLES: Record<string, TableName> = { courses: "courses", lectures: "lectures", cases: "case_studies", bots: "simulation_bots" };

function parseScalar(f: { label: string; type: string; required?: boolean; maxLength?: number; min?: number; max?: number }, raw: unknown): unknown {
  const s = raw === null || raw === undefined ? "" : String(raw).trim();
  if (f.type === "number") {
    if (s === "") {
      if (f.required) throw new FieldError(`«${f.label}» өрісін толтырыңыз.`);
      return null;
    }
    const n = Number(s.replace(",", "."));
    if (!Number.isFinite(n)) throw new FieldError(`«${f.label}» сан болуы керек.`);
    if (f.min !== undefined && n < f.min) throw new FieldError(`«${f.label}» кемінде ${f.min} болуы керек.`);
    if (f.max !== undefined && n > f.max) throw new FieldError(`«${f.label}» ${f.max}-ден аспауы керек.`);
    return n;
  }
  if (f.type === "lines") {
    const arr = s.split("\n").map((x) => x.trim()).filter(Boolean);
    if (f.required && !arr.length) throw new FieldError(`«${f.label}» өрісін толтырыңыз.`);
    if (arr.length > 100) throw new FieldError(`«${f.label}»: тым көп жол.`);
    return arr.map((x) => x.slice(0, 500));
  }
  if (f.required && !s) throw new FieldError(`«${f.label}» өрісін толтырыңыз.`);
  if (f.maxLength && s.length > f.maxLength) throw new FieldError(`«${f.label}» ${f.maxLength} таңбадан аспауы керек.`);
  if (f.type === "url" && s && !/^https?:\/\/[^\s]+$/i.test(s)) throw new FieldError(`«${f.label}» дұрыс сілтеме болуы керек (https://...).`);
  return s === "" ? (f.required ? s : f.type === "url" || f.type === "select" ? null : "") : s;
}

function parseSub(f: SubField, raw: unknown): unknown {
  if (f.type === "lines") {
    const v = Array.isArray(raw) ? raw.join("\n") : raw;
    return parseScalar(f, v);
  }
  const v = parseScalar(f, raw);
  if (f.type === "select" && v && !f.options.some((o) => o.value === v)) throw new FieldError(`«${f.label}» мәні жарамсыз.`);
  // "correct" indexes are entered 1-based by instructors and stored 0-based.
  if (f.name === "correct" && typeof v === "number") return v - 1;
  return v;
}

async function parseField(f: FieldDef, formData: FormData): Promise<unknown> {
  if (f.type === "multiselect") {
    const ids = formData.getAll(f.name).map(String).filter(Boolean);
    const table = OPTION_TABLES[f.optionsFrom];
    if (table && ids.length) {
      const found = await db.select(table, { where: { id: ids } });
      if (found.length !== new Set(ids).size) throw new FieldError(`«${f.label}»: жарамсыз таңдау.`);
    }
    return [...new Set(ids)];
  }
  if (f.type === "objectList") {
    let list: unknown;
    try {
      list = JSON.parse(String(formData.get(f.name) ?? "[]"));
    } catch {
      throw new FieldError(`«${f.label}» деректері қате.`);
    }
    if (!Array.isArray(list)) throw new FieldError(`«${f.label}» деректері қате.`);
    if (f.min && list.length < f.min) throw new FieldError(`«${f.label}»: кемінде ${f.min} элемент қажет.`);
    if (list.length > 60) throw new FieldError(`«${f.label}»: элементтер тым көп.`);
    return list.map((item) => {
      const out: Record<string, unknown> = {};
      for (const sf of f.fields) out[sf.name] = parseSub(sf, (item as Record<string, unknown>)?.[sf.name]);
      return out;
    });
  }
  const v = parseScalar(f, formData.get(f.name));
  if (f.type === "select" && v) {
    if (f.options && !f.allowCustom && !f.options.some((o) => o.value === v)) throw new FieldError(`«${f.label}» мәні жарамсыз.`);
    if (f.optionsFrom && ENUMS[f.optionsFrom] && !ENUMS[f.optionsFrom].includes(String(v))) throw new FieldError(`«${f.label}» мәні жарамсыз.`);
    if (f.optionsFrom && OPTION_TABLES[f.optionsFrom] && !(await db.findOne(OPTION_TABLES[f.optionsFrom], { id: String(v) }))) throw new FieldError(`«${f.label}»: таңдалған элемент табылмады.`);
  }
  return v;
}

async function authorize(user: SessionUser, key: string, existing: Record<string, unknown> | null, row: Record<string, unknown>) {
  const def = ENTITIES[key];
  if (user.role !== "teacher" && user.role !== "admin") return false;
  if (existing && !canManage(user, (existing[def.ownerField] as string) ?? null)) return false;
  if (def.courseScoped && row.course_id && !(await canManageCourse(user, String(row.course_id)))) return false;
  return true;
}

function validateSpecial(key: string, row: Record<string, unknown>) {
  if (key === "lectures") {
    for (const q of (row.self_check as { options: string[]; correct: number }[]) ?? []) {
      if (q.options.length < 2) throw new FieldError("Өзін-өзі тексеру сұрағында кемінде 2 нұсқа болуы керек.");
      if (q.correct < 0 || q.correct >= q.options.length) throw new FieldError("Өзін-өзі тексеру: дұрыс жауап нөмірі нұсқалар санынан аспауы керек.");
    }
  }
  if (key === "diagnostics") {
    const ids = new Set<string>();
    for (const it of (row.items as { id: string; type: string; options: string[]; correct: number | null }[]) ?? []) {
      if (ids.has(it.id)) throw new FieldError(`Тапсырма идентификаторы қайталанады: ${it.id}`);
      ids.add(it.id);
      if (it.type !== "open" && (it.options?.length ?? 0) < 2) throw new FieldError("Таңдау/шкала тапсырмаларында кемінде 2 нұсқа болуы керек.");
      if (it.type === "choice" && (it.correct === null || it.correct < 0 || it.correct >= it.options.length)) throw new FieldError("Таңдау тапсырмасында дұрыс нұсқа нөмірін көрсетіңіз.");
    }
  }
  if (key === "classroom") {
    const ids = (row.pupils as { id: string }[]).map((p) => p.id);
    if (new Set(ids).size !== ids.length) throw new FieldError("Оқушы идентификаторлары бірегей болуы керек.");
  }
  if ((key === "courses" || key === "bots") && row[key === "courses" ? "color" : "avatar_color"] && !/^#[0-9a-fA-F]{6}$/.test(String(row[key === "courses" ? "color" : "avatar_color"]))) {
    throw new FieldError("Түс HEX форматында болуы керек (мысалы, #203D32).");
  }
}

export async function saveEntity(key: string, id: string | null, _prev: SaveState, formData: FormData): Promise<SaveState> {
  const user = await assertUser("teacher", "admin");
  const def = ENTITIES[key];
  if (!def) return { error: "Белгісіз мазмұн түрі." };
  const row: Record<string, unknown> = {};
  try {
    for (const f of def.fields) row[f.name] = await parseField(f, formData);
    validateSpecial(key, row);
  } catch (err) {
    if (err instanceof FieldError) return { error: err.message };
    throw err;
  }
  const status = String(formData.get("status") ?? "draft") as ContentStatus;
  if (def.hasStatus) row.status = ["draft", "published", "archived"].includes(status) ? status : "draft";
  if (key === "scenarios" && !(row.criteria as unknown[]).length) {
    const { DEFAULT_SIM_CRITERIA } = await import("@/lib/constants");
    row.criteria = DEFAULT_SIM_CRITERIA;
  }
  if (key === "classroom") row.pupils = (row.pupils as Record<string, unknown>[]).map((p) => ({ ...p, note: p.note ?? "" }));
  if (key === "diagnostics") row.items = (row.items as Record<string, unknown>[]).map((it) => ({ ...it, options: it.type === "open" ? undefined : it.options, correct: it.type === "choice" ? it.correct : undefined }));

  const existing = id ? ((await db.findOne(def.table, { id })) as Record<string, unknown> | null) : null;
  if (id && !existing) return { error: "Жазба табылмады." };
  if (!(await authorize(user, key, existing, row))) return { error: "Бұл мазмұнды өзгертуге рұқсатыңыз жоқ." };

  let savedId = id;
  if (existing) {
    await db.update(def.table, { id: id! }, row as never);
  } else {
    if (key === "courses") row.slug = `${slugify(String(row.title)) || "course"}-${Date.now().toString(36)}`;
    row[def.ownerField] = user.id;
    const [created] = await db.insert(def.table, row as never);
    savedId = (created as { id: string }).id;
  }
  revalidatePath("/", "layout");
  if (!existing) redirect(`${def.path}/${savedId}?created=1`);
  return { ok: true };
}

export async function setEntityStatus(key: string, id: string, status: ContentStatus) {
  const user = await assertUser("teacher", "admin");
  const def = ENTITIES[key];
  const existing = (await db.findOne(def.table, { id })) as Record<string, unknown> | null;
  if (!def || !existing || !canManage(user, (existing[def.ownerField] as string) ?? null)) return;
  await db.update(def.table, { id }, { status } as never);
  revalidatePath("/", "layout");
}

export async function deleteEntity(key: string, id: string) {
  const user = await assertUser("teacher", "admin");
  const def = ENTITIES[key];
  const existing = (await db.findOne(def.table, { id })) as Record<string, unknown> | null;
  if (!def || !existing || !canManage(user, (existing[def.ownerField] as string) ?? null)) return;
  // Clean dependent rows (in Supabase, ON DELETE CASCADE handles this as well).
  if (key === "lectures") {
    const atts = await db.select("lecture_attachments", { where: { lecture_id: id } });
    for (const a of atts) await deleteFile(a.file_path);
    await db.remove("lecture_attachments", { lecture_id: id });
    await db.remove("lecture_progress", { lecture_id: id });
    await db.update("assignments", { lecture_id: id }, { lecture_id: null });
  }
  if (key === "assignments") {
    await db.remove("assignment_questions", { assignment_id: id });
    await db.remove("assignment_attempts", { assignment_id: id });
    await db.remove("assignment_targets", { assignment_id: id });
  }
  if (key === "cases") await db.remove("case_submissions", { case_id: id });
  if (key === "resources") {
    await deleteFile(existing.file_path as string | null);
    await db.remove("resource_favorites", { resource_id: id });
  }
  if (key === "scenarios") {
    const sessions = await db.select("simulation_sessions", { where: { scenario_id: id } });
    if (sessions.length) {
      // Keep student history: archive instead of deleting.
      await db.update("simulation_scenarios", { id }, { status: "archived" });
      revalidatePath("/", "layout");
      redirect(`${def.path}?archived=1`);
    }
  }
  if (key === "bots" && (await db.count("simulation_scenarios", { bot_id: id }))) {
    await db.update("simulation_bots", { id }, { status: "archived" });
    revalidatePath("/", "layout");
    redirect(`${def.path}?archived=1`);
  }
  if (key === "courses" && (await db.count("lectures", { course_id: id }))) {
    await db.update("courses", { id }, { status: "archived" });
    revalidatePath("/", "layout");
    redirect(`${def.path}?archived=1`);
  }
  if (key === "diagnostics" && (await db.count("diagnostic_results", { diagnostic_id: id }))) {
    await db.update("diagnostics", { id }, { status: "archived" });
    revalidatePath("/", "layout");
    redirect(`${def.path}?archived=1`);
  }
  if (key === "classroom" && (await db.count("classroom_sessions", { scenario_id: id }))) {
    await db.update("classroom_scenarios", { id }, { status: "archived" });
    revalidatePath("/", "layout");
    redirect(`${def.path}?archived=1`);
  }
  await db.remove(def.table, { id });
  revalidatePath("/", "layout");
  redirect(`${def.path}?deleted=1`);
}

/**
 * «Шаблон ретінде алу»: copies a game assignment with all its questions into a new draft owned by the
 * current teacher, who can then edit and publish it. The original stays untouched.
 */
export async function duplicateAssignment(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const id = String(formData.get("id") ?? "");
  const source = await db.findOne("assignments", { id });
  // Any published game can be used as a template; drafts/archived only by those who manage them.
  if (!source || (source.status !== "published" && !canManage(user, source.author_id))) return;
  const courseId = source.course_id && (await canManageCourse(user, source.course_id)) ? source.course_id : null;
  const [copy] = await db.insert("assignments", {
    course_id: courseId, lecture_id: source.lecture_id, title: `${source.title} (көшірме)`.slice(0, 200),
    description: source.description, instructions: source.instructions, activity_type: source.activity_type,
    difficulty: source.difficulty, xp_reward: source.xp_reward, time_limit_seconds: source.time_limit_seconds,
    pass_threshold: source.pass_threshold, status: "draft", author_id: user.id,
  } as never);
  const questions = await db.select("assignment_questions", { where: { assignment_id: id }, order: { column: "position" } });
  if (questions.length) {
    await db.insert("assignment_questions", questions.map((q) => ({
      assignment_id: (copy as { id: string }).id, position: q.position, type: q.type, prompt: q.prompt,
      payload: q.payload, answer: q.answer, explanation: q.explanation, points: q.points,
    })) as never);
  }
  revalidatePath("/admin/content/assignments");
  redirect(`/admin/content/assignments/${(copy as { id: string }).id}?copied=1`);
}

/**
 * «Шаблон ретінде алу» for lectures: copies a lecture into one of the teacher's own subjects as a
 * draft. A teacher without a subject yet is sent to create one first.
 */
export async function duplicateLecture(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const id = String(formData.get("id") ?? "");
  const source = await db.findOne("lectures", { id });
  if (!source || (source.status !== "published" && !canManage(user, source.author_id))) return;
  const own = user.role === "admin" ? null : (await db.select("courses", { where: { owner_id: user.id }, order: { column: "position" } }))[0];
  if (user.role !== "admin" && !own) redirect("/admin/content/courses/new?needCourse=1");
  const [copy] = await db.insert("lectures", {
    course_id: own?.id ?? source.course_id, title: `${source.title} (көшірме)`.slice(0, 200), summary: source.summary,
    objectives: source.objectives, content: source.content, key_terms: source.key_terms, additional_reading: source.additional_reading,
    video_url: source.video_url, self_check: source.self_check, related_case_ids: source.related_case_ids,
    xp_reward: source.xp_reward, position: source.position, duration_minutes: source.duration_minutes, status: "draft", author_id: user.id,
  } as never);
  revalidatePath("/admin/content/lectures");
  redirect(`/admin/content/lectures/${(copy as { id: string }).id}?copied=1`);
}
