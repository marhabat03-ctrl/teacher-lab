import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureSeeded } from "@/lib/supabase/bootstrap";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const maxDuration = 60;

export const metadata: Metadata = { title: "Тіркелу" };

export default async function RegisterPage() {
  await ensureSeeded();
  if (await getCurrentUser()) redirect("/dashboard");
  const groups = await db.select("groups", { order: { column: "name" } });
  return (
    <AuthShell title="Тіркелу" subtitle="Студент аккаунтын жасаңыз. Оқытушы рөлін әкімші береді.">
      <RegisterForm groups={groups.map((g) => ({ id: g.id, name: g.name }))} />
    </AuthShell>
  );
}
