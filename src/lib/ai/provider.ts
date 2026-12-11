import "server-only";
import type { z } from "zod";
import { aiProviders } from "@/lib/env";
import { AIUnavailableError, structuredCall as claudeStructured, textCall as claudeText } from "./claude";
import { compatStructured, compatText } from "./openai-compat";

type Effort = "low" | "medium" | "high";
type Msg = { role: "user" | "assistant"; content: string };

/** Tries each configured provider in order; the first that answers wins. */
async function tryEach<T>(attempt: (id: ReturnType<typeof aiProviders>[number]) => Promise<T>): Promise<T> {
  const ids = aiProviders();
  if (!ids.length) throw new AIUnavailableError("AI кілті орнатылмаған.");
  let last: unknown;
  for (const id of ids) {
    try {
      return await attempt(id);
    } catch (err) {
      last = err;
      console.error(`[ai] ${id} failed:`, err instanceof Error ? err.message : err);
    }
  }
  throw last instanceof AIUnavailableError ? last : new AIUnavailableError("AI қызметі қолжетімсіз.");
}

export function structuredCall<S extends z.ZodType>(opts: { system: string; messages: Msg[]; schema: S; effort?: Effort; maxTokens?: number }): Promise<z.infer<S>> {
  return tryEach((id) => (id === "claude" ? claudeStructured(opts) : compatStructured(id, opts)));
}

export function textCall(opts: { system: string; messages: Msg[]; effort?: Effort; maxTokens?: number }): Promise<string> {
  return tryEach((id) => (id === "claude" ? claudeText(opts) : compatText(id, opts)));
}

export { AIUnavailableError };
