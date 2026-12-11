"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { addDemoCredential, demoCredentials } from "@/lib/db/memory";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthClient } from "@/lib/supabase/server";
import { loginSchema, registerSchema, firstError } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { hashPassword, verifyPassword } from "./password";
import { createSessionToken, DEMO_SESSION_COOKIE } from "./token";

export interface FormState {
  error?: string;
  success?: string;
  /** Non-secret values echoed back so a failed submit does not clear the form. */
  values?: Record<string, string>;
}

const AVATAR_COLORS = ["#203D32", "#5E7B68", "#B69A63", "#76613A", "#2A4C3F", "#4C6655"];

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { email, password } = parsed.data;
  // Brute-force protection: at most 8 attempts per email per 15 minutes (per server instance).
  if (!rateLimit(`login:${email.toLowerCase()}`, 8, 15 * 60_000)) return { error: "Тым көп сәтсіз әрекет. 15 минуттан кейін қайталаңыз." };

  if (isSupabaseConfigured()) {
    const supabase = await getAuthClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: "Email немесе құпиясөз қате." };
  } else {
    const cred = demoCredentials().find((c) => c.email === email.toLowerCase());
    if (!cred || !verifyPassword(password, cred.password_hash)) return { error: "Email немесе құпиясөз қате." };
    const { token, maxAge } = createSessionToken(cred.id);
    (await cookies()).set(DEMO_SESSION_COOKIE, token, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge,
    });
  }
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function registerAction(prev: FormState, formData: FormData): Promise<FormState> {
  const values = Object.fromEntries(["fullName", "email", "groupId", "role"].map((k) => [k, String(formData.get(k) ?? "")]));
  const res = await register(formData);
  return res.error ? { ...res, values } : res;
}

async function register(formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { fullName, email, password, role } = parsed.data;
  // Teachers sign up with just their email; students pick their group.
  const groupId = role === "student" ? parsed.data.groupId || "" : "";
  if (role === "student" && !groupId && (await db.count("groups", {})) > 0) return { error: "Оқу тобыңызды таңдаңыз." };
  if (!rateLimit(`register:${email.toLowerCase()}`, 5, 15 * 60_000)) return { error: "Тым көп әрекет. Кейінірек қайталаңыз." };
  const normalizedEmail = email.toLowerCase();

  if (groupId && !(await db.findOne("groups", { id: groupId }))) return { error: "Топ табылмады." };
  if (await db.findOne("profiles", { email: normalizedEmail })) return { error: "Бұл email бойынша аккаунт бар." };

  let userId: string;
  if (isSupabaseConfigured()) {
    const supabase = await getAuthClient();
    const { data, error } = await supabase.auth.signUp({ email: normalizedEmail, password, options: { data: { full_name: fullName } } });
    if (error || !data.user) return { error: error?.message ?? "Тіркелу сәтсіз аяқталды." };
    userId = data.user.id;
  } else {
    userId = randomUUID();
    addDemoCredential({ id: userId, email: normalizedEmail, password_hash: hashPassword(password) });
  }

  await db.insert("profiles", {
    id: userId, full_name: fullName, email: normalizedEmail, group_id: groupId || null,
    avatar_color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)], bio: null,
  });
  // Self-service roles are student or teacher only; administrators are appointed.
  await db.insert("user_roles", { user_id: userId, role });
  if (role === "student") {
    const courses = await db.select("courses", { where: { status: "published" } });
    if (courses.length) await db.insert("enrollments", courses.map((c) => ({ user_id: userId, course_id: c.id })));
  }
  await db.insert("notifications", role === "teacher"
    ? { user_id: userId, title: "TEACHER LAB-қа қош келдіңіз!", body: "Алдымен өз тобыңызды құрыңыз, содан кейін пәндеріңіз бен лекцияларыңызды қосыңыз — олар тек сіздің топтарыңызға көрінеді.", link: "/admin/students", read_at: null }
    : { user_id: userId, title: "TEACHER LAB-қа қош келдіңіз!", body: "Алдымен бастапқы педагогикалық диагностикадан өтіп, өз деңгейіңізді анықтаңыз.", link: "/diagnostics", read_at: null });

  if (isSupabaseConfigured()) {
    const { data } = await (await getAuthClient()).auth.getUser();
    if (!data.user) return { success: "Тіркелу сәтті! Email-ге жіберілген сілтеме арқылы аккаунтты растаңыз, содан кейін кіріңіз." };
  } else {
    const { token, maxAge } = createSessionToken(userId);
    (await cookies()).set(DEMO_SESSION_COOKIE, token, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge,
    });
  }
  redirect(role === "teacher" ? "/admin/students?welcome=1" : "/dashboard");
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    await (await getAuthClient()).auth.signOut();
  } else {
    (await cookies()).delete(DEMO_SESSION_COOKIE);
  }
  redirect("/login");
}
