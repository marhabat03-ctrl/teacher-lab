"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser, canManageCourse } from "@/lib/auth/guards";
import { claimUpload, deleteFile, readUploadRefs, UploadError } from "@/lib/storage";
import { generateQuestions } from "@/lib/ai";
import { slugify } from "@/lib/utils";
import { isAIConfigured } from "@/lib/env";

export interface SubjectFormState { error?: string }

const COLORS = ["#203D32", "#542C36", "#976E2E", "#2D4157", "#3E5E52", "#6B4A2E"];

const subjectSchema = z.object({
  title: z.string().trim().min(3, "Пән атауы кемінде 3 таңбадан тұруы керек.").max(150, "Пән атауы тым ұзын."),
  description: z.string().trim().max(600, "Сипаттама 600 таңбадан аспауы керек."),
});

/** «Пән қосу»: a teacher's own subject (visible to that teacher's groups); an administrator's is shared with everyone. */
export async function createSubject(_p: SubjectFormState, formData: FormData): Promise<SubjectFormState> {
  const user = await assertUser("teacher", "admin");
  const parsed = subjectSchema.safeParse({ title: formData.get("title") ?? "", description: formData.get("description") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Деректер қате." };
  const all = await db.select("courses");
  const [course] = await db.insert("courses", {
    title: parsed.data.title,
    description: parsed.data.description,
    slug: `${slugify(parsed.data.title) || "course"}-${Date.now().toString(36)}`,
    color: COLORS[all.length % COLORS.length],
    position: all.reduce((m, c) => Math.max(m, c.position), 0) + 1,
    owner_id: user.role === "admin" ? null : user.id,
    status: "published",
  });
  revalidatePath("/lectures");
  redirect(`/lectures/course/${course.id}?created=1`);
}

const topicSchema = z.object({
  title: z.string().trim().min(3, "Тақырып атауы кемінде 3 таңбадан тұруы керек.").max(200, "Тақырып атауы тым ұзын."),
  summary: z.string().trim().max(500, "Қысқаша сипаттама 500 таңбадан аспауы керек."),
  content: z.string().max(60_000, "Мәтін тым ұзын (60 000 таңбаға дейін)."),
});

/** «Тақырып қосу»: title, optional text and uploaded materials; optional automatic self-check questions. */
export async function createTopic(courseId: string, _p: SubjectFormState, formData: FormData): Promise<SubjectFormState> {
  const user = await assertUser("teacher", "admin");
  const course = await db.findOne("courses", { id: courseId });
  if (!course || !(await canManageCourse(user, courseId))) return { error: "Бұл пәнге тақырып қосуға рұқсатыңыз жоқ." };
  const parsed = topicSchema.safeParse({ title: formData.get("title") ?? "", summary: formData.get("summary") ?? "", content: String(formData.get("content") ?? "") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Деректер қате." };
  const files = readUploadRefs(formData, 10);
  const content = parsed.data.content.trim();
  if (!content && files.length === 0) return { error: "Тақырып мәтінін жазыңыз немесе кемінде бір материал жүктеңіз." };

  // the browser has already uploaded the files; verify them before creating the topic
  const saved: Awaited<ReturnType<typeof claimUpload>>[] = [];
  try {
    for (const f of files) saved.push(await claimUpload("lectures", user.id, f));
  } catch (err) {
    await Promise.all(files.map((f) => deleteFile(f.key.startsWith("lectures/") ? f.key : null).catch(() => undefined)));
    return { error: err instanceof UploadError ? err.message : "Файлды жүктеу сәтсіз аяқталды." };
  }

  let selfCheck: { question: string; options: string[]; correct: number }[] = [];
  const wantQuiz = formData.get("autoQuiz") === "on";
  const quizNote = !wantQuiz ? "off" : content.length < 200 ? "short" : !isAIConfigured() ? "noai" : "failed";
  if (wantQuiz && content.length >= 200 && isAIConfigured()) {
    try {
      const { data } = await generateQuestions({ title: parsed.data.title, content, terms: [] }, 5);
      selfCheck = data.questions.map((q) => ({ question: q.question, options: q.options, correct: q.correct }));
    } catch {
      selfCheck = [];
    }
  }

  const lectures = await db.select("lectures", { where: { course_id: courseId } });
  const words = content.split(/\s+/).filter(Boolean).length;
  const [lecture] = await db.insert("lectures", {
    course_id: courseId,
    title: parsed.data.title,
    summary: parsed.data.summary || autoSummary(content),
    objectives: [],
    content,
    key_terms: [],
    additional_reading: [],
    video_url: null,
    self_check: selfCheck,
    related_case_ids: [],
    xp_reward: 20,
    position: lectures.reduce((m, l) => Math.max(m, l.position), 0) + 1,
    duration_minutes: Math.max(5, Math.round(words / 120)),
    status: "published",
    author_id: user.id,
  });
  for (const f of saved) {
    await db.insert("lecture_attachments", { lecture_id: lecture.id, file_name: f.name, file_path: f.path, mime_type: f.type, size_bytes: f.size });
  }
  revalidatePath("/lectures");
  revalidatePath(`/lectures/course/${courseId}`);
  redirect(`/lectures/${lecture.id}?created=1&quiz=${selfCheck.length}${selfCheck.length ? "" : `&why=${quizNote}`}`);
}

/** First ~200 characters of the text without headings or markup, cut at a word boundary. */
function autoSummary(content: string): string {
  const plain = content.split("\n").filter((l) => !/^\s*#/.test(l)).join(" ").replace(/[*_>`]/g, "").replace(/\s+/g, " ").trim();
  if (plain.length <= 200) return plain;
  const cut = plain.slice(0, 200);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 120))}…`;
}
