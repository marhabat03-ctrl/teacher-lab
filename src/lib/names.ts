/** Surname / patronymic endings (Kazakh and Russian forms). */
const FAMILY = /(ова|ева|ёва|ов|ев|ёв|ина|ин|ына|ын|ская|ский|цкая|цкий|ұлы|қызы|улы|кызы|вна|вич|ична|ьич)$/i;

/**
 * Given name from a full name. Kazakh order is «Тегі Аты Әкесінің аты»
 * (Төлешова Мархабат Ержанқызы → Мархабат); «Аты Тегі» is also recognised.
 */
export function givenName(fullName: string): string {
  const w = fullName.trim().split(/\s+/).filter(Boolean);
  if (w.length <= 1) return w[0] ?? "";
  if (w.length >= 3) return w[1];
  // two words: pick the one that does not look like a surname / patronymic
  if (FAMILY.test(w[0]) && !FAMILY.test(w[1])) return w[1];
  if (FAMILY.test(w[1]) && !FAMILY.test(w[0])) return w[0];
  return w[1];
}
