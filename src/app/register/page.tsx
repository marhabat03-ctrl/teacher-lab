import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureSeeded } from "@/lib/supabase/bootstrap";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const maxDuration = 60;

export const metadata: Metadata = { title: "Тіркелу", alternates: { canonical: "/register" } };

export default async function RegisterPage() {
  await ensureSeeded();
  if (await getCurrentUser()) redirect("/dashboard");
  const groups = await db.select("groups", { order: { column: "name" } });
  const teachers = await db.select("profiles", { where: { id: [...new Set(groups.map((g) => g.teacher_id).filter((x): x is string => !!x))] } });
  const teacherName = (id: string | null) => teachers.find((t) => t.id === id)?.full_name;
  return (
    <AuthShell title="Тіркелу" subtitle="Білім алушы ретінде тобыңызды таңдаңыз, ал оқытушы email арқылы бірден тіркеледі.">
      <RegisterForm groups={groups.map((g) => ({ id: g.id, name: teacherName(g.teacher_id) ? `${g.name} — ${teacherName(g.teacher_id)}` : g.name }))} />
    </AuthShell>
  );
}
