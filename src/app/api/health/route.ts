import { NextResponse } from "next/server";
import { env, isAIConfigured, isSupabaseConfigured } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase/server";
import { ensureSeeded, lastBootstrapError } from "@/lib/supabase/bootstrap";
import { getCurrentUser } from "@/lib/auth/session";

export const maxDuration = 60;

export const dynamic = "force-dynamic";

/**
 * Configuration self-check (no secret values are returned). Open /api/health after
 * deploying to see whether Supabase is configured correctly.
 */
const keyKind = (k: string) =>
  !k ? "жоқ (бос)" : k.startsWith("sb_publishable_") ? "publishable" : k.startsWith("sb_secret_") ? "secret" : k.startsWith("eyJ") ? "legacy JWT" : "белгісіз формат";

export async function GET() {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const url = env.supabaseUrl;
  const checks: Record<string, unknown> = {
    data_mode: isSupabaseConfigured() ? "supabase" : "demo",
    ai_mode: isAIConfigured() ? "claude" : "demo",
    NEXT_PUBLIC_SUPABASE_URL: !raw ? "жоқ (бос)" : !url ? "ҚАТЕ ФОРМАТ — https://xxxx.supabase.co болуы керек" : /\.supabase\.co$/i.test(new URL(url).host) ? `дұрыс (${new URL(url).host})` : `күдікті мекенжай (${new URL(url).host})`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: keyKind(env.supabaseAnonKey.trim()),
    SUPABASE_SERVICE_ROLE_KEY: keyKind(env.supabaseServiceRoleKey.trim()),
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
  return new NextResponse(JSON.stringify(checks, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
