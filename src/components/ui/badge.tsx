import { cn } from "@/lib/utils";

type Tone = "neutral" | "green" | "gold" | "sage" | "red" | "outline" | "dark";
const tones: Record<Tone, string> = {
  neutral: "bg-surface text-ink",
  green: "bg-forest-50 text-forest ring-1 ring-inset ring-forest/10",
  gold: "bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold/25",
  sage: "bg-sage-100 text-forest",
  red: "bg-danger-50 text-danger ring-1 ring-inset ring-danger/15",
  outline: "border border-line-strong bg-white/60 text-ink-muted",
  dark: "bg-forest text-ivory",
};

export function Badge({ tone = "neutral", className, ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold leading-tight", tones[tone], className)} {...p} />;
}
