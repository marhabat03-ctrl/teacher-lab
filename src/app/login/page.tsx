import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureSeeded } from "@/lib/supabase/bootstrap";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const maxDuration = 60;

export const metadata: Metadata = { title: "Кіру", alternates: { canonical: "/login" } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await ensureSeeded();
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  const demo = !isSupabaseConfigured() || process.env.SHOW_DEMO_ACCOUNTS === "true"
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
