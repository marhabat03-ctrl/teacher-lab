/** Orders Gemini model names: newest version first, Flash before Pro, stable before preview. */
export function rankGeminiModels(names: string[]): string[] {
  const score = (n: string) => {
    const v = Number(n.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0);
    return v * 100 + (/flash/.test(n) ? 20 : /pro/.test(n) ? 10 : 0) - (/lite/.test(n) ? 8 : 0) - (/preview|exp/.test(n) ? 5 : 0) + (/latest/.test(n) ? 1 : 0);
  };
  return names
    .map((n) => n.replace(/^models\//, ""))
    .filter((n) => /^gemini-/.test(n) && !/embed|image|tts|audio|live|native|vision|computer|robotics|thinking|learnlm|aqa/.test(n))
    .sort((a, b) => score(b) - score(a));
}
