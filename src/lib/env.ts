import "server-only";

/** Server-side environment helpers. Never import this file from client components. */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  storageBucket: process.env.SUPABASE_STORAGE_BUCKET || "teacher-lab-files",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
  sessionSecret: process.env.SESSION_SECRET ?? "",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey && env.supabaseServiceRoleKey);
}

export function isAIConfigured(): boolean {
  return Boolean(env.anthropicApiKey);
}

export function appMode(): { data: "supabase" | "demo"; ai: "claude" | "demo" } {
  return { data: isSupabaseConfigured() ? "supabase" : "demo", ai: isAIConfigured() ? "claude" : "demo" };
}
