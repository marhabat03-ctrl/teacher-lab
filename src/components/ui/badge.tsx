import { cn } from "@/lib/utils";

type Tone = "neutral" | "green" | "gold" | "sage" | "red" | "outline";
const tones: Record<Tone, string> = {
  neutral: "bg-surface text-ink",
  green: "bg-forest-50 text-forest",
  gold: "bg-gold-50 text-gold-700",
  sage: "bg-sage-50 text-sage-600",
  red: "bg-[#f6e7e4] text-[#9b3b2f]",
  outline: "border border-[#e0dacb] text-ink-muted",
};

export function Badge({ tone = "neutral", className, ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tones[tone], className)} {...p} />;
}
