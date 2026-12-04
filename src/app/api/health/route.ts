import { NextResponse } from "next/server";
import { aiProviderLabel, env, isAIConfigured, isSupabaseConfigured } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase/server";
import { ensureSeeded, lastBootstrapError } from "@/lib/supabase/bootstrap";
import { getCurrentUser } from "@/lib/auth/session";
import { geminiDiagnostics } from "@/lib/ai/openai-compat";

export const maxDuration = 60;

export const dynamic = "force-dynamic";

/**
 * Configuration self-check (no secret values are returned). Open /api/health after
 * deploying to see whether Supabase is configured correctly.
 */
const keyKind = (k: string) =>
  !k ? "жоқ (бос)" : k.startsWith("sb_publishable_") ? "publishable" : k.startsWith("sb_secret_") ? "secret" : k.startsWith("eyJ") ? "legacy JWT" : "белгісіз формат";

/** Non-secret hints about a key value: length, first 3 chars, suspicious characters. */
function keyHint(raw: string | undefined) {
  const v = raw ?? "";
  const issues: string[] = [];
  if (v !== v.trim()) issues.push("басында/соңында бос орын бар");
  if (/[•·*]/.test(v)) issues.push("ішінде нүктелер (•) бар — кілт жасырын күйде көшірілген");
  if (/\s/.test(v.trim())) issues.push("ішінде бос орын бар");
  if (v.trim().length > 0 && v.trim().length < 30) issues.push("тым қысқа — кілттің атауы көшірілген болуы мүмкін");
  return { length: v.trim().length, starts_with: v.trim().slice(0, 3), issues: issues.length ? issues : ["жоқ"] };
}

export async function GET() {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const url = env.supabaseUrl;
  const checks: Record<string, unknown> = {
    data_mode: isSupabaseConfigured() ? "supabase" : "demo",
    ai_mode: isAIConfigured() ? aiProviderLabel() : "demo",
    NEXT_PUBLIC_SUPABASE_URL: !raw ? "жоқ (бос)" : !url ? "ҚАТЕ ФОРМАТ — https://xxxx.supabase.co болуы керек" : /\.supabase\.co$/i.test(new URL(url).host) ? `дұрыс (${new URL(url).host})` : `күдікті мекенжай (${new URL(url).host})`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: keyKind(env.supabaseAnonKey.trim()),
    SUPABASE_SERVICE_ROLE_KEY: keyKind(env.supabaseServiceRoleKey.trim()),
    service_key_hint: keyHint(process.env.SUPABASE_SERVICE_ROLE_KEY),
    deployed_at: process.env.VERCEL_GIT_COMMIT_SHA ? `commit ${process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7)}` : "local",
  };
  if (env.supabaseAnonKey.trim().startsWith("sb_secret_")) checks.warning = "ANON_KEY орнына secret кілт қойылған — publishable кілт керек";
  if (env.supabaseServiceRoleKey.trim().startsWith("sb_publishable_")) checks.warning = "SERVICE_ROLE_KEY орнына publishable кілт қойылған — secret кілт керек";

  if (isSupabaseConfigured()) {
    try {
      const sb = getServiceClient();
      const { count, error } = await sb.from("courses").select("id", { count: "exact" }).limit(1);
      checks.database = error ? `ҚАТЕ: ${[error.code, error.message, error.hint].filter(Boolean).join(" | ") || "белгісіз"}` : `қосылды, courses: ${count ?? 0}`;
      const users = await sb.auth.admin.listUsers({ page: 1, perPage: 1 });
      checks.auth_admin = users.error ? `ҚАТЕ: ${users.error.message}` : "жұмыс істейді";
      // Run (or wait for) the first-launch demo data load and report its outcome.
      await ensureSeeded();
      const after = await sb.from("courses").select("id", { count: "exact" }).limit(1);
      checks.demo_data = lastBootstrapError() ? `ҚАТЕ: ${lastBootstrapError()}` : `courses: ${after.count ?? 0}`;
      try {
        await getCurrentUser();
        checks.session = "жұмыс істейді";
      } catch (err) {
        checks.session = `ҚАТЕ: ${err instanceof Error ? err.message : String(err)}`;
      }
    } catch (err) {
      checks.database = `ҚАТЕ: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
  // Details are visible to administrators only; everyone else gets a simple status.
  const viewer = await getCurrentUser().catch(() => null);
  if (viewer?.role === "admin" && env.geminiApiKey) checks.gemini = await geminiDiagnostics().catch((e: Error) => `ҚАТЕ: ${e.message}`);
  const healthy = !Object.values(checks).some((v) => typeof v === "string" && v.startsWith("ҚАТЕ"));
  const body = viewer?.role === "admin" ? checks : { status: healthy ? "ok" : "error", details: "Толық ақпаратты тек әкімші көреді." };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
