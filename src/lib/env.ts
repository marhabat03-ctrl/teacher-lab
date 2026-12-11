import "server-only";

/** Accepts "xxxx.supabase.co", "https://xxxx.supabase.co/" etc. and returns a clean https URL. */
export function normalizeUrl(v: string | undefined): string {
  let u = (v ?? "").trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
  if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
  try {
    return u ? new URL(u).origin : "";
  } catch {
    return "";
  }
}

/** Server-side environment helpers. Never import this file from client components. */
export const env = {
  supabaseUrl: normalizeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim(),
  storageBucket: process.env.SUPABASE_STORAGE_BUCKET || "teacher-lab-files",
  anthropicApiKey: (process.env.ANTHROPIC_API_KEY ?? "").trim(),
  anthropicModel: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
  /** Optional: "claude" | "gemini" | "groq" | "openrouter" — which configured provider to try first. */
  aiProvider: (process.env.AI_PROVIDER ?? "").trim().toLowerCase(),
  geminiApiKey: (process.env.GEMINI_API_KEY ?? "").trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? "").trim() || "gemini-3.5-flash-lite",
  groqApiKey: (process.env.GROQ_API_KEY ?? "").trim(),
  groqModel: (process.env.GROQ_MODEL ?? "").trim() || "llama-3.3-70b-versatile",
  openrouterApiKey: (process.env.OPENROUTER_API_KEY ?? "").trim(),
  openrouterModel: (process.env.OPENROUTER_MODEL ?? "").trim() || "meta-llama/llama-3.3-70b-instruct:free",
  sessionSecret: process.env.SESSION_SECRET ?? "",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey && env.supabaseServiceRoleKey);
}

export type AIProviderId = "claude" | "gemini" | "groq" | "openrouter";

/** Providers that have a key, in the order they are tried (AI_PROVIDER first). */
export function aiProviders(): AIProviderId[] {
  const all: [AIProviderId, string][] = [["claude", env.anthropicApiKey.trim()], ["gemini", env.geminiApiKey], ["groq", env.groqApiKey], ["openrouter", env.openrouterApiKey]];
  const ids = all.filter(([, key]) => key).map(([id]) => id);
  const first = ids.find((id) => id === env.aiProvider);
  return first ? [first, ...ids.filter((id) => id !== first)] : ids;
}

export function isAIConfigured(): boolean {
  return aiProviders().length > 0;
}

const PROVIDER_LABEL: Record<AIProviderId, () => string> = {
  claude: () => `Claude · ${env.anthropicModel}`,
  gemini: () => `Google Gemini · ${env.geminiModel}`,
  groq: () => `Groq · ${env.groqModel}`,
  openrouter: () => `OpenRouter · ${env.openrouterModel}`,
};

export function aiProviderLabel(): string {
  return aiProviders().map((id) => PROVIDER_LABEL[id]()).join(" → ") || "демо";
}

export function appMode(): { data: "supabase" | "demo"; ai: "ai" | "demo" } {
  return { data: isSupabaseConfigured() ? "supabase" : "demo", ai: isAIConfigured() ? "ai" : "demo" };
}
