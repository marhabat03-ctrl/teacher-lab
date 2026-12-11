import { test } from "node:test";
import assert from "node:assert/strict";
import { rankGeminiModels } from "@/lib/ai/gemini-models";

test("picks the newest stable Flash model and skips special-purpose ones", () => {
  const ranked = rankGeminiModels([
    "models/gemini-2.5-flash", "models/gemini-3.0-flash", "models/gemini-3.0-flash-lite", "models/gemini-3.0-pro-preview",
    "models/gemini-3.0-flash-image", "models/text-embedding-004", "models/gemini-3.0-flash-preview-tts", "models/gemma-3-27b-it",
  ]);
  assert.equal(ranked[0], "gemini-3.0-flash");
  assert.ok(!ranked.some((n) => /image|tts|embed|gemma/.test(n)));
});
