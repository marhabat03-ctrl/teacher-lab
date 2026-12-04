import "server-only";
import { z } from "zod";
import { env, type AIProviderId } from "@/lib/env";
import { AIUnavailableError } from "./claude";
import { rankGeminiModels } from "./gemini-models";

/**
 * Free / low-cost providers through their OpenAI-compatible chat endpoint:
 * Google Gemini, Groq and OpenRouter. Structured output is requested as JSON,
 * validated with the same zod schemas as the Claude path, and repaired once.
 */
type Compat = Exclude<AIProviderId, "claude">;
type Msg = { role: "user" | "assistant"; content: string };

const CONFIG: Record<Compat, { name: string; baseUrl: string; key: () => string; model: () => string }> = {
  gemini: { name: "Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", key: () => env.geminiApiKey, model: () => env.geminiModel },
  groq: { name: "Groq", baseUrl: "https://api.groq.com/openai/v1", key: () => env.groqApiKey, model: () => env.groqModel },
  openrouter: { name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", key: () => env.openrouterApiKey, model: () => env.openrouterModel },
};

const LANGUAGE_RULE = "Always write every human-readable text in correct, natural Kazakh (Cyrillic script) unless the instructions say otherwise.";

function describeStatus(name: string, status: number): string {
  if (status === 401 || status === 403) return `${name} API кілті жарамсыз.`;
  if (status === 429) return `${name} тегін сұраныс шегіне жетті. Біраз уақыттан кейін қайталаңыз.`;
  if (status >= 500) return `${name} сервері уақытша қолжетімсіз.`;
  return `${name} API қатесі (${status}).`;
}

/* ── Gemini model choice ──
 * Google retires model names (404) and the newest models are often busy on free keys
 * (429 / 503). So the site asks which models the key can use and walks down that list
 * until one answers, then keeps using the one that worked.
 */
const g = globalThis as unknown as { __tlGeminiModel?: string; __tlGeminiList?: string[]; __tlGeminiListAt?: number };
const RETRY_NEXT = new Set([404, 429, 500, 502, 503, 504]);

export async function listGeminiModels(force = false): Promise<{ status: number; models: string[] }> {
  if (!force && g.__tlGeminiList && Date.now() - (g.__tlGeminiListAt ?? 0) < 6 * 3600_000) return { status: 200, models: g.__tlGeminiList };
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
      headers: { "x-goog-api-key": env.geminiApiKey },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return { status: res.status, models: [] };
    const json = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
    const usable = (json.models ?? []).filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes("generateContent")).map((m) => m.name);
    g.__tlGeminiList = rankGeminiModels(usable);
    g.__tlGeminiListAt = Date.now();
    return { status: 200, models: g.__tlGeminiList };
  } catch {
    return { status: 0, models: [] };
  }
}

export function currentGeminiModel(): string {
  return g.__tlGeminiModel ?? env.geminiModel;
}

async function post(provider: Compat, model: string, body: Record<string, unknown>): Promise<Response> {
  const c = CONFIG[provider];
  const send = async (b: Record<string, unknown>) => {
    try {
      return await fetch(`${c.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${c.key()}`, ...(provider === "openrouter" ? { "X-Title": "TEACHER LAB" } : {}) },
        body: JSON.stringify({ model, ...b }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch {
      throw new AIUnavailableError(`${c.name} API-ге қосылу мүмкін болмады.`);
    }
  };
  let res = await send(body);
  // Some models reject response_format; retry once without it.
  if (res.status === 400 && body.response_format) {
    const { response_format: _drop, ...rest } = body;
    void _drop;
    res = await send(rest);
  }
  return res;
}

async function chat(provider: Compat, body: Record<string, unknown>): Promise<string> {
  const c = CONFIG[provider];
  let model = provider === "gemini" ? currentGeminiModel() : c.model();
  let res = await post(provider, model, body);
  if (provider === "gemini" && RETRY_NEXT.has(res.status)) {
    const tried = new Set([model]);
    const { models } = await listGeminiModels();
    for (const next of models) {
      if (tried.size >= 4) break;
      if (tried.has(next)) continue;
      tried.add(next);
      console.warn(`[gemini] "${model}" answered ${res.status}; trying "${next}"`);
      model = next;
      res = await post(provider, model, body);
      if (!RETRY_NEXT.has(res.status)) break;
    }
    if (res.ok) g.__tlGeminiModel = model;
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[${provider}] HTTP ${res.status}:`, detail.slice(0, 300));
    throw new AIUnavailableError(describeStatus(c.name, res.status));
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };
  const text = json.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new AIUnavailableError(`${c.name} бос жауап қайтарды.`);
  return text;
}

/** Administrator self-check for /api/health: which models the key sees and whether one answers. */
export async function geminiDiagnostics(): Promise<Record<string, unknown>> {
  const list = await listGeminiModels(true);
  const out: Record<string, unknown> = {
    models_status: list.status === 200 ? `ok, ${list.models.length} модель` : `ҚАТЕ: HTTP ${list.status}`,
    top_models: list.models.slice(0, 5),
  };
  const candidates = [currentGeminiModel(), ...list.models.filter((m) => m !== currentGeminiModel())].slice(0, 4);
  const results: string[] = [];
  for (const m of candidates) {
    const res = await post("gemini", m, { messages: [{ role: "user", content: "Say OK" }], max_tokens: 20 }).catch((e: Error) => ({ ok: false, status: 0, text: async () => e.message }) as unknown as Response);
    if (res.ok) {
      results.push(`${m}: жұмыс істейді`);
      g.__tlGeminiModel = m;
      break;
    }
    const detail = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 220);
    results.push(`${m}: HTTP ${res.status} ${detail}`);
  }
  out.test = results;
  out.active_model = currentGeminiModel();
  return out;
}

function toMessages(system: string, messages: Msg[]) {
  return [{ role: "system", content: `${system}\n\n${LANGUAGE_RULE}` }, ...messages.map((m) => ({ role: m.role, content: m.content }))];
}

/** Pulls the JSON object out of a reply that may be wrapped in ```json fences or prose. */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("JSON табылмады");
  return JSON.parse(raw.slice(start, end + 1));
}

/** Every number in our schemas is an integer score; models sometimes send 3.5 or "4". */
function roundNumbers(v: unknown): unknown {
  if (typeof v === "number") return Math.round(v);
  if (Array.isArray(v)) return v.map(roundNumbers);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, roundNumbers(x)]));
  return v;
}

export async function compatStructured<S extends z.ZodType>(provider: Compat, opts: { system: string; messages: Msg[]; schema: S; maxTokens?: number }): Promise<z.infer<S>> {
  const schemaText = JSON.stringify(z.toJSONSchema(opts.schema));
  const system = `${opts.system}\n\nOUTPUT FORMAT: reply with ONE JSON object only (no markdown, no comments) that matches this JSON Schema exactly:\n${schemaText}`;
  const messages = toMessages(system, opts.messages);
  const body = { messages, temperature: 0.7, max_tokens: opts.maxTokens ?? 8000, response_format: { type: "json_object" } };
  let text = await chat(provider, body);
  for (let attempt = 0; attempt < 2; attempt++) {
    let problem: string;
    try {
      const parsed = opts.schema.safeParse(roundNumbers(extractJson(text)));
      if (parsed.success) return parsed.data;
      problem = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      problem = e instanceof Error ? e.message : "JSON қатесі";
    }
    if (attempt === 1) break;
    text = await chat(provider, { ...body, messages: [...messages, { role: "assistant", content: text }, { role: "user", content: `The JSON did not match the schema (${problem}). Reply again with only the corrected JSON object.` }] });
  }
  throw new AIUnavailableError(`${CONFIG[provider].name} жауабын талдау мүмкін болмады.`);
}

export async function compatText(provider: Compat, opts: { system: string; messages: Msg[]; maxTokens?: number }): Promise<string> {
  return chat(provider, { messages: toMessages(opts.system, opts.messages), temperature: 0.7, max_tokens: opts.maxTokens ?? 8000 });
}
