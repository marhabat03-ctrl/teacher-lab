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

/** Google's 404 text names the replacement ("Please update your code to use models/X"). */
function suggestedModel(detail: string): string | undefined {
  return detail.match(/use\s+models\/([a-z0-9.\-]+)/i)?.[1];
}

/** Retired (404) models are skipped for the life of the server instance. */
const dead = ((globalThis as unknown as { __tlGeminiDead?: Set<string> }).__tlGeminiDead ??= new Set<string>());

/**
 * Fallback order for a free key: Google's suggested replacement first, then Flash-Lite
 * (largest free quota), then Flash, then the rest — newest version first within each group.
 */
function fallbackOrder(models: string[], suggested: string[]): string[] {
  const group = (m: string) => (/flash-lite/.test(m) ? 0 : /flash/.test(m) ? 1 : 2);
  const rest = [...models].sort((a, b) => group(a) - group(b)); // stable: keeps version order inside a group
  return [...new Set([...suggested, ...rest])].filter((m) => !dead.has(m));
}

/** Sends to Gemini, walking through models until one answers. Returns the response and a log of failures. */
async function geminiPost(body: Record<string, unknown>, maxTries = 8): Promise<{ res: Response; model: string; log: string[] }> {
  const log: string[] = [];
  const suggested: string[] = [];
  const tried = new Set<string>();
  let queue = [currentGeminiModel()].filter((m) => !dead.has(m));
  let listed = false;
  let last: { res: Response; model: string } | undefined;
  while (tried.size < maxTries) {
    if (!queue.length) {
      if (listed) break;
      listed = true;
      queue = fallbackOrder((await listGeminiModels()).models, suggested).filter((m) => !tried.has(m));
      continue;
    }
    const model = queue.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);
    const res = await post("gemini", model, body);
    if (res.ok || !RETRY_NEXT.has(res.status)) {
      if (res.ok) g.__tlGeminiModel = model;
      return { res, model, log };
    }
    const detail = (await res.text().catch(() => "")).replace(/\s+/g, " ");
    log.push(`${model}: HTTP ${res.status} ${detail.slice(0, 160)}`);
    console.warn(`[gemini] "${model}" answered ${res.status}`);
    if (res.status === 404) {
      dead.add(model);
      const s = suggestedModel(detail);
      if (s && !tried.has(s) && !dead.has(s)) {
        suggested.push(s);
        queue.unshift(s);
      }
    }
    last = { res: new Response(detail, { status: res.status }), model };
  }
  if (last) return { ...last, log };
  return { res: new Response("no models", { status: 503 }), model: currentGeminiModel(), log };
}

async function chat(provider: Compat, body: Record<string, unknown>): Promise<string> {
  const c = CONFIG[provider];
  const res = provider === "gemini" ? (await geminiPost(body)).res : await post(provider, c.model(), body);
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
    top_models: fallbackOrder(list.models, []).slice(0, 6),
  };
  const { res, model, log } = await geminiPost({ messages: [{ role: "user", content: "Say OK" }], max_tokens: 20 }, 10);
  out.test = [...log.map((l) => l.slice(0, 220)), res.ok ? `${model}: жұмыс істейді` : `ҚАТЕ: ешбір модель жауап бермеді (соңғысы HTTP ${res.status})`];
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
