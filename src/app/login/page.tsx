import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Кіру" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  const demo = !isSupabaseConfigured()
    ? [
        { email: "student@teacherlab.kz", label: "студент" },
        { email: "teacher@teacherlab.kz", label: "оқытушы" },
        { email: "admin@teacherlab.kz", label: "әкімші" },
      ]
    : undefined;
  return (
    <AuthShell title="Қайта қош келдіңіз" subtitle="Зертханаға кіру үшін деректеріңізді енгізіңіз.">
      <LoginForm next={next} demoAccounts={demo} />
    </AuthShell>
  );
}
