import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { env } from "@/lib/env";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 2, timeout: 90_000 });
  return client;
}

export class AIUnavailableError extends Error {}

type Effort = "low" | "medium" | "high";
type Msg = { role: "user" | "assistant"; content: string };

/** Ensures the conversation starts with a user turn and alternates roles. */
function normalizeMessages(messages: Msg[]): Msg[] {
  const out: Msg[] = [];
  for (const m of messages) {
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${m.content}`;
    else out.push({ ...m });
  }
  if (out[0]?.role !== "user") out.unshift({ role: "user", content: "[Сөйлесу басталды]" });
  return out;
}

function describeError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "Claude API кілті жарамсыз.";
  if (err instanceof Anthropic.RateLimitError) return "Claude API сұраныс шегіне жетті. Біраз уақыттан кейін қайталаңыз.";
  if (err instanceof Anthropic.APIConnectionError) return "Claude API-ге қосылу мүмкін болмады.";
  if (err instanceof Anthropic.APIError) return `Claude API қатесі (${err.status}).`;
  return err instanceof Error ? err.message : "Белгісіз қате.";
}

/** Structured (JSON-schema constrained) call. Server-side only. */
export async function structuredCall<S extends z.ZodType>(opts: {
  system: string;
  messages: Msg[];
  schema: S;
  effort?: Effort;
  maxTokens?: number;
}): Promise<z.infer<S>> {
  try {
    const res = await getClient().beta.messages.parse({
      model: env.anthropicModel,
      max_tokens: opts.maxTokens ?? 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: normalizeMessages(opts.messages),
      output_config: { effort: opts.effort ?? "low", format: betaZodOutputFormat(opts.schema) },
    });
    if (res.stop_reason === "refusal") throw new AIUnavailableError("AI бұл сұранысқа жауап беруден бас тартты.");
    if (!res.parsed_output) throw new AIUnavailableError("AI жауабын талдау мүмкін болмады.");
    return res.parsed_output as z.infer<S>;
  } catch (err) {
    if (err instanceof AIUnavailableError) throw err;
    console.error("[claude] structured call failed:", describeError(err));
    throw new AIUnavailableError(describeError(err));
  }
}

/** Free-text call. Server-side only. */
export async function textCall(opts: { system: string; messages: Msg[]; effort?: Effort; maxTokens?: number }): Promise<string> {
  try {
    const res = await getClient().beta.messages.create({
      model: env.anthropicModel,
      max_tokens: opts.maxTokens ?? 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: normalizeMessages(opts.messages),
      output_config: { effort: opts.effort ?? "medium" },
    });
    if (res.stop_reason === "refusal") throw new AIUnavailableError("AI бұл сұранысқа жауап беруден бас тартты.");
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    if (!text) throw new AIUnavailableError("AI бос жауап қайтарды.");
    return text;
  } catch (err) {
    if (err instanceof AIUnavailableError) throw err;
    console.error("[claude] text call failed:", describeError(err));
    throw new AIUnavailableError(describeError(err));
  }
}
