"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser, canManage, canManageCourse, managedGroupIds, managedStudentIds } from "@/lib/auth/guards";
import { claimUpload, deleteFile, readUploadRefs, UploadError } from "@/lib/storage";
import { firstError } from "@/lib/validations";
import { DEFAULT_LEVELS } from "@/lib/scoring/levels";
import type { AssignmentQuestion, Role } from "@/types/db";

export interface ActionState { error?: string; ok?: string }

/* ───────── Files ───────── */

export async function uploadLectureAttachment(lectureId: string, _p: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const lecture = await db.findOne("lectures", { id: lectureId });
  if (!lecture || !canManage(user, lecture.author_id) || !(await canManageCourse(user, lecture.course_id))) return { error: "Рұқсат жоқ." };
  try {
    const [ref] = readUploadRefs(formData, 1);
    if (!ref) return { error: "Файл таңдалмаған." };
    const f = await claimUpload("lectures", user.id, ref);
    await db.insert("lecture_attachments", { lecture_id: lectureId, file_name: f.name, file_path: f.path, mime_type: f.type, size_bytes: f.size });
  } catch (err) {
    return { error: err instanceof UploadError ? err.message : "Файлды жүктеу сәтсіз аяқталды." };
  }
  revalidatePath(`/admin/content/lectures/${lectureId}`);
  revalidatePath(`/lectures/${lectureId}`);
  return { ok: "Файл жүктелді." };
}

export async function deleteLectureAttachment(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const att = await db.findOne("lecture_attachments", { id: String(formData.get("id")) });
  if (!att) return;
  const lecture = await db.findOne("lectures", { id: att.lecture_id });
  if (!lecture || !canManage(user, lecture.author_id)) return;
  await deleteFile(att.file_path);
  await db.remove("lecture_attachments", { id: att.id });
  revalidatePath(`/admin/content/lectures/${att.lecture_id}`);
}

export async function uploadResourceFile(resourceId: string, _p: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const res = await db.findOne("methodology_resources", { id: resourceId });
  if (!res || !canManage(user, res.author_id)) return { error: "Рұқсат жоқ." };
  try {
    const [ref] = readUploadRefs(formData, 1);
    if (!ref) return { error: "Файл таңдалмаған." };
    const f = await claimUpload("resources", user.id, ref);
    await deleteFile(res.file_path);
    await db.update("methodology_resources", { id: resourceId }, { file_path: f.path, file_name: f.name, file_size: f.size });
  } catch (err) {
    return { error: err instanceof UploadError ? err.message : "Файлды жүктеу сәтсіз аяқталды." };
  }
  revalidatePath(`/admin/content/resources/${resourceId}`);
  revalidatePath("/methodology");
  return { ok: "Файл жүктелді." };
}

export async function removeResourceFile(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const res = await db.findOne("methodology_resources", { id: String(formData.get("id")) });
  if (!res || !canManage(user, res.author_id)) return;
  await deleteFile(res.file_path);
  await db.update("methodology_resources", { id: res.id }, { file_path: null, file_name: null, file_size: null });
  revalidatePath(`/admin/content/resources/${res.id}`);
}

/* ───────── Assignment questions ───────── */

const str = z.string().trim().min(1).max(1000);
const strArr = (min: number) => z.array(str).min(min).max(30);
const base = { prompt: z.string().trim().min(3, "Сұрақ мәтіні тым қысқа.").max(2000), explanation: z.string().max(2000).default(""), points: z.coerce.number().int().min(1).max(20).default(1) };

const questionSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("single_choice"), payload: z.object({ options: strArr(2), game: z.enum(["arqan", "asyq", "altybakan", "aksuiek"]).optional() }), answer: z.object({ correct: z.number().int().min(0) }) }),
  z.object({ ...base, type: z.literal("scenario_choice"), payload: z.object({ options: strArr(2), feedback: z.array(z.string().max(1000)).max(30).default([]), game: z.enum(["arqan", "asyq", "altybakan", "aksuiek"]).optional() }), answer: z.object({ correct: z.number().int().min(0) }) }),
  z.object({ ...base, type: z.literal("multi_choice"), payload: z.object({ options: strArr(2) }), answer: z.object({ correct: z.array(z.number().int().min(0)).min(1) }) }),
  z.object({ ...base, type: z.literal("matching"), payload: z.object({ left: strArr(2), right: strArr(2), mode: z.enum(["memory", "categories"]).optional() }), answer: z.object({}).default({}) }),
  z.object({ ...base, type: z.literal("ordering"), payload: z.object({ items: strArr(2) }), answer: z.object({}).default({}) }),
  z.object({ ...base, type: z.literal("lesson_builder"), payload: z.object({ stages: strArr(2), options: strArr(2), distractors: z.array(str).max(10).default([]) }), answer: z.object({}).default({}) }),
  z.object({ ...base, type: z.literal("find_mistake"), payload: z.object({ segments: strArr(2) }), answer: z.object({ indices: z.array(z.number().int().min(0)).min(1) }) }),
  z.object({ ...base, type: z.literal("fill_blank"), payload: z.object({ text: z.string().min(5).max(3000), bank: z.array(str).max(30).nullable().default(null), mode: z.enum(["word"]).optional() }), answer: z.object({ blanks: z.array(z.array(str).min(1)).min(1) }) }),
  z.object({ ...base, type: z.literal("crossword"), payload: z.object({ rows: z.number().int().min(3).max(20), cols: z.number().int().min(3).max(20), entries: z.array(z.object({ clue: str, row: z.number().int().min(0), col: z.number().int().min(0), direction: z.enum(["across", "down"]), length: z.number().int().min(2).max(20) })).min(1) }), answer: z.object({ words: strArr(1) }) }),
  z.object({ ...base, type: z.literal("reflection"), payload: z.object({ min_words: z.number().int().min(10).max(1000), guiding: z.array(str).max(10).default([]) }), answer: z.object({ keywords: z.array(str).max(20).default([]) }) }),
]);

function semanticCheck(q: z.infer<typeof questionSchema>, i: number): string | null {
  const n = `${i + 1}-сұрақ`;
  switch (q.type) {
    case "single_choice":
    case "scenario_choice":
      return q.answer.correct < q.payload.options.length ? null : `${n}: дұрыс жауап нөмірі қате.`;
    case "multi_choice":
      return q.answer.correct.every((c) => c < q.payload.options.length) ? null : `${n}: дұрыс жауап нөмірлері қате.`;
    case "matching":
      return q.payload.left.length === q.payload.right.length ? null : `${n}: сол және оң бағандардағы элементтер саны тең болуы керек.`;
    case "lesson_builder":
      return q.payload.stages.length === q.payload.options.length ? null : `${n}: әр кезеңге бір дұрыс әрекет болуы керек.`;
    case "find_mistake":
      return q.answer.indices.every((c) => c < q.payload.segments.length) ? null : `${n}: қате фрагмент нөмірі жарамсыз.`;
    case "fill_blank": {
      if (q.payload.mode === "word") return q.answer.blanks.length === 1 && /^[^\s]{2,14}$/.test(q.answer.blanks[0][0]) ? null : `${n}: «Сөз құрастыр» үшін бір сөз (2–14 әріп, бос орынсыз) жазыңыз.`;
      const blanks = (q.payload.text.match(/\{\{\d+\}\}/g) ?? []).length;
      return blanks === q.answer.blanks.length ? null : `${n}: мәтіндегі {{1}}, {{2}}... белгілер саны (${blanks}) жауаптар санына тең болуы керек.`;
    }
    case "crossword": {
      if (q.answer.words.length !== q.payload.entries.length) return `${n}: сөздер саны анықтамалар санына тең болуы керек.`;
      const grid = new Map<string, string>();
      for (let k = 0; k < q.payload.entries.length; k++) {
        const e = q.payload.entries[k];
        const w = q.answer.words[k].toLocaleUpperCase("kk-KZ");
        if (w.length !== e.length) return `${n}: «${w}» сөзінің ұзындығы ${e.length} болуы керек.`;
        for (let j = 0; j < e.length; j++) {
          const r = e.direction === "across" ? e.row : e.row + j;
          const c = e.direction === "across" ? e.col + j : e.col;
          if (r >= q.payload.rows || c >= q.payload.cols) return `${n}: «${w}» тордан шығып кетеді.`;
          const prev = grid.get(`${r}:${c}`);
          if (prev && prev !== w[j]) return `${n}: сөздер (${r + 1}; ${c + 1}) ұяшығында қиылысқанда әріптер сәйкес келмейді.`;
          grid.set(`${r}:${c}`, w[j]);
        }
      }
      return null;
    }
    default:
      return null;
  }
}

export async function saveQuestions(assignmentId: string, json: string): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const a = await db.findOne("assignments", { id: assignmentId });
  if (!a || !canManage(user, a.author_id) || !(await canManageCourse(user, a.course_id))) return { error: "Рұқсат жоқ." };
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { return { error: "Деректер форматы қате." }; }
  const parsed = z.array(questionSchema).min(1, "Кемінде бір сұрақ қосыңыз.").max(50).safeParse(raw);
  if (!parsed.success) return { error: firstError(parsed.error) };
  for (let i = 0; i < parsed.data.length; i++) {
    const err = semanticCheck(parsed.data[i], i);
    if (err) return { error: err };
  }
  await db.remove("assignment_questions", { assignment_id: assignmentId });
  await db.insert("assignment_questions", parsed.data.map((q, i) => ({
    assignment_id: assignmentId, position: i + 1, type: q.type, prompt: q.prompt, explanation: q.explanation, points: q.points,
    payload: q.payload as AssignmentQuestion["payload"], answer: q.answer as AssignmentQuestion["answer"],
  })));
  revalidatePath(`/admin/content/assignments/${assignmentId}`);
  revalidatePath(`/gamification/${assignmentId}`);
  return { ok: `${parsed.data.length} сұрақ сақталды.` };
}

/* ───────── Assigning, feedback ───────── */

export async function assignToGroup(assignmentId: string, _p: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const groupId = String(formData.get("groupId") ?? "");
  const due = String(formData.get("dueDate") ?? "");
  if (!(await managedGroupIds(user)).includes(groupId)) return { error: "Бұл топқа тапсырма беруге рұқсатыңыз жоқ." };
  const a = await db.findOne("assignments", { id: assignmentId, status: "published" });
  if (!a) return { error: "Тек жарияланған тапсырманы тағайындауға болады." };
  if (due && Number.isNaN(Date.parse(due))) return { error: "Мерзім форматы қате." };
  if (await db.findOne("assignment_targets", { assignment_id: assignmentId, group_id: groupId })) return { error: "Бұл топқа тапсырма бұрын тағайындалған." };
  await db.insert("assignment_targets", { assignment_id: assignmentId, group_id: groupId, due_date: due ? new Date(due).toISOString() : null, assigned_by: user.id });
  const students = await db.select("profiles", { where: { group_id: groupId } });
  if (students.length) {
    await db.insert("notifications", students.map((s) => ({ user_id: s.id, title: "Жаңа тапсырма", body: `Оқытушы «${a.title}» тапсырмасын тағайындады.`, link: `/gamification/${a.id}`, read_at: null })));
  }
  revalidatePath(`/admin/content/assignments/${assignmentId}`);
  return { ok: "Тапсырма топқа тағайындалды, студенттерге хабарлама жіберілді." };
}

export async function removeTarget(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const t = await db.findOne("assignment_targets", { id: String(formData.get("id")) });
  if (!t || !(await managedGroupIds(user)).includes(t.group_id)) return;
  await db.remove("assignment_targets", { id: t.id });
  revalidatePath(`/admin/content/assignments/${t.assignment_id}`);
}

const feedbackSchema = z.string().trim().min(2, "Пікір тым қысқа.").max(2000, "Пікір тым ұзын.");

export async function attemptFeedback(_p: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const attempt = await db.findOne("assignment_attempts", { id: String(formData.get("id")) });
  if (!attempt || !(await managedStudentIds(user)).includes(attempt.user_id)) return { error: "Рұқсат жоқ." };
  const fb = feedbackSchema.safeParse(formData.get("feedback"));
  if (!fb.success) return { error: firstError(fb.error) };
  await db.update("assignment_attempts", { id: attempt.id }, { teacher_feedback: fb.data });
  const a = await db.findOne("assignments", { id: attempt.assignment_id });
  await db.insert("notifications", { user_id: attempt.user_id, title: "Оқытушы пікірі", body: `«${a?.title}» тапсырмасына пікір қалдырылды.`, link: `/gamification/${attempt.assignment_id}`, read_at: null });
  revalidatePath(`/admin/students/${attempt.user_id}`);
  return { ok: "Пікір сақталды." };
}

export async function caseFeedback(_p: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const sub = await db.findOne("case_submissions", { id: String(formData.get("id")) });
  if (!sub || !(await managedStudentIds(user)).includes(sub.user_id)) return { error: "Рұқсат жоқ." };
  const fb = feedbackSchema.safeParse(formData.get("feedback"));
  if (!fb.success) return { error: firstError(fb.error) };
  await db.update("case_submissions", { id: sub.id }, { teacher_feedback: fb.data });
  await db.insert("notifications", { user_id: sub.user_id, title: "Оқытушы пікірі", body: "Педагогикалық жағдаятқа берген жауабыңызға пікір қалдырылды.", link: `/case-studies/${sub.case_id}?sub=${sub.id}`, read_at: null });
  revalidatePath(`/admin/students/${sub.user_id}`);
  return { ok: "Пікір сақталды." };
}

/* ───────── Groups, users, settings ───────── */

export async function createGroup(_p: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser("teacher", "admin");
  const parsed = z.object({ name: z.string().trim().min(2, "Топ атауы тым қысқа.").max(60), year: z.coerce.number().int().min(1).max(6) }).safeParse({ name: formData.get("name"), year: formData.get("year") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (await db.findOne("groups", { name: parsed.data.name })) return { error: "Мұндай топ бар." };
  await db.insert("groups", { name: parsed.data.name, year: parsed.data.year, teacher_id: user.role === "teacher" ? user.id : (String(formData.get("teacherId") || "") || user.id) });
  revalidatePath("/admin/students");
  return { ok: "Топ құрылды." };
}

export async function setStudentGroup(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const studentId = String(formData.get("studentId"));
  const groupId = String(formData.get("groupId") || "");
  const groups = await managedGroupIds(user);
  if (groupId && !groups.includes(groupId)) return;
  const student = await db.findOne("profiles", { id: studentId });
  if (!student) return;
  // Teachers may move students between their own groups or adopt unassigned students.
  if (user.role !== "admin" && student.group_id && !groups.includes(student.group_id)) return;
  await db.update("profiles", { id: studentId }, { group_id: groupId || null });
  revalidatePath("/admin/students");
}

export async function setUserRole(formData: FormData) {
  const user = await assertUser("admin");
  const target = String(formData.get("userId"));
  const role = String(formData.get("role")) as Role;
  if (!["student", "teacher", "admin"].includes(role) || target === user.id) return;
  await db.remove("user_roles", { user_id: target });
  await db.insert("user_roles", { user_id: target, role });
  revalidatePath("/admin/users");
}

const levelsSchema = z.array(z.object({ level: z.number().int(), title: z.string().trim().min(2).max(60), min_xp: z.number().int().min(0).max(1_000_000), description: z.string().trim().max(300) })).min(2).max(10);
const missionsSchema = z.array(z.object({
  id: z.string().trim().min(1).max(40), title: z.string().trim().min(2).max(80), description: z.string().trim().max(300),
  metric: z.enum(["assignments_passed", "lectures_completed", "simulations_completed", "cases_submitted", "classroom_completed"]),
  target: z.number().int().min(1).max(50), xp: z.number().int().min(0).max(500),
})).max(10);

export async function saveSettings(_p: ActionState, formData: FormData): Promise<ActionState> {
  await assertUser("admin");
  let levels: unknown, missions: unknown;
  try {
    levels = JSON.parse(String(formData.get("levels")));
    missions = JSON.parse(String(formData.get("missions")));
  } catch { return { error: "JSON форматы қате." }; }
  const l = levelsSchema.safeParse(levels);
  if (!l.success) return { error: `Деңгейлер: ${firstError(l.error)}` };
  const sorted = [...l.data].sort((a, b) => a.min_xp - b.min_xp).map((x, i) => ({ ...x, level: i + 1 }));
  if (sorted[0].min_xp !== 0) return { error: "Бірінші деңгей 0 XP-ден басталуы керек." };
  const m = missionsSchema.safeParse(missions);
  if (!m.success) return { error: `Миссиялар: ${firstError(m.error)}` };
  for (const [key, value] of [["levels", sorted], ["weekly_missions", m.data]] as const) {
    if (await db.findOne("app_settings", { key })) await db.update("app_settings", { key }, { value });
    else await db.insert("app_settings", { key, value });
  }
  revalidatePath("/", "layout");
  return { ok: "Баптаулар сақталды." };
}

export async function resetLevels() {
  await assertUser("admin");
  await db.update("app_settings", { key: "levels" }, { value: DEFAULT_LEVELS });
  revalidatePath("/", "layout");
}

/* ───────── Main menu (labels, order, visibility) ───────── */

const navSchema = z.object({
  items: z.record(z.string(), z.object({
    label: z.string().trim().max(40, "Мәзір атауы 40 таңбадан аспауы керек.").optional(),
    short: z.string().trim().max(12, "Телефондағы қысқа атау 12 таңбадан аспауы керек.").optional(),
    hidden: z.boolean().optional(),
    position: z.number().int().min(1).max(99).optional(),
  })),
  groups: z.record(z.string(), z.string().trim().max(30, "Топ атауы 30 таңбадан аспауы керек.")),
});

export async function saveNavSettings(_p: ActionState, formData: FormData): Promise<ActionState> {
  await assertUser("admin");
  const { NAV_ITEMS, NAV_GROUP_LABELS } = await import("@/components/navigation/nav-items");
  const { NAV_LOCKED } = await import("@/lib/nav-config");
  const items: Record<string, unknown> = {};
  for (const item of NAV_ITEMS) {
    const label = String(formData.get(`label:${item.href}`) ?? "").trim();
    const short = String(formData.get(`short:${item.href}`) ?? "").trim();
    const position = Number(formData.get(`position:${item.href}`));
    items[item.href] = {
      ...(label && label !== item.label ? { label } : {}),
      ...(short && short !== item.short ? { short } : {}),
      ...(!NAV_LOCKED.includes(item.href) && formData.get(`hidden:${item.href}`) === "on" ? { hidden: true } : {}),
      ...(Number.isInteger(position) && position > 0 ? { position } : {}),
    };
  }
  const groups: Record<string, string> = {};
  for (const [g, def] of Object.entries(NAV_GROUP_LABELS)) {
    const v = String(formData.get(`group:${g}`) ?? "").trim();
    if (v && v !== def) groups[g] = v;
  }
  const parsed = navSchema.safeParse({ items, groups });
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (await db.findOne("app_settings", { key: "nav" })) await db.update("app_settings", { key: "nav" }, { value: parsed.data });
  else await db.insert("app_settings", { key: "nav", value: parsed.data });
  revalidatePath("/", "layout");
  return { ok: "Мәзір сақталды." };
}

export async function resetNavSettings() {
  await assertUser("admin");
  if (await db.findOne("app_settings", { key: "nav" })) await db.update("app_settings", { key: "nav" }, { value: { items: {}, groups: {} } });
  revalidatePath("/", "layout");
}
