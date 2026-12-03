import { forwardRef, type ButtonHTMLAttributes } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger" | "outline" | "ivory";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-forest text-ivory shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_6px_16px_-8px_rgba(32,61,50,0.55)] hover:bg-forest-600 focus-visible:ring-forest/25",
  secondary: "bg-surface text-ink hover:bg-line focus-visible:ring-forest/15",
  ghost: "text-ink hover:bg-forest/[0.06] focus-visible:ring-forest/15",
  gold: "bg-gold text-white shadow-[0_6px_16px_-8px_rgba(182,154,99,0.8)] hover:bg-gold-600 focus-visible:ring-gold/30",
  danger: "bg-danger text-white hover:bg-danger-700 focus-visible:ring-danger/25",
  outline: "border border-line-strong bg-white text-ink hover:border-forest/40 hover:bg-ivory-50 focus-visible:ring-forest/15",
  ivory: "bg-ivory text-forest hover:bg-white focus-visible:ring-ivory/40",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[12.5px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-[13.5px] gap-2 rounded-xl",
  lg: "h-12 px-6 text-[14.5px] gap-2 rounded-xl",
  icon: "h-9 w-9 rounded-lg",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold tracking-[0.005em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]",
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
