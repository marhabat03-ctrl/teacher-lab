import { forwardRef, type ButtonHTMLAttributes } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger" | "outline" | "ivory";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-forest text-onpri shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_6px_16px_-8px_rgb(var(--c-shadow)/0.5)] hover:shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_10px_22px_-10px_rgb(var(--c-shadow)/0.6)] hover:bg-forest-600 focus-visible:ring-forest/25",
  secondary: "bg-surface text-ink hover:bg-line focus-visible:ring-forest/15",
  ghost: "text-ink hover:bg-forest/[0.06] focus-visible:ring-forest/15",
  gold: "bg-gold text-forest-900 shadow-[0_6px_16px_-8px_rgb(var(--c-gold)/0.8)] hover:bg-gold-300 focus-visible:ring-gold/30",
  danger: "bg-danger text-white hover:bg-danger-700 focus-visible:ring-danger/25",
  outline: "border border-line-strong bg-card text-ink hover:border-forest/40 hover:bg-ivory-50 focus-visible:ring-forest/15",
  ivory: "bg-ivory text-brand hover:bg-card focus-visible:ring-onpri/40",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-xl",
  md: "h-10 px-4 text-[14px] gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-xl",
  icon: "h-10 w-10 rounded-xl",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold tracking-[0.005em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]",
    variants[variant], sizes[size], className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ variant, size, className, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...props} />
));
Button.displayName = "Button";

export function LinkButton({ href, variant, size, className, children }: { href: string; variant?: Variant; size?: Size; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={buttonClass(variant, size, className)}>{children}</Link>;
}
