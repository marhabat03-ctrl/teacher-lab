/**
 * Stored colours (course stripes, avatar colours) were saved as hex values of
 * the earlier green/gold palette. Map those onto the current themed palette so
 * old rows follow the burgundy design and the day/night mode; any other
 * colour a teacher chose is shown as-is.
 */
const LEGACY: Record<string, string> = {
  "#203D32": "forest", "#1B342A": "forest-800", "#2A4C3F": "forest-600", "#18302A": "forest-800", "#10211A": "forest-900",
  "#5E7B68": "sage", "#4C6655": "sage-600",
  "#B69A63": "gold", "#977D4C": "gold-600", "#76613A": "gold-700",
};

export function themed(color: string | null | undefined, fallback = "sage"): string {
  if (!color) return `rgb(var(--c-${fallback}))`;
  const token = LEGACY[color.toUpperCase()];
  return token ? `rgb(var(--c-${token}))` : color;
}
