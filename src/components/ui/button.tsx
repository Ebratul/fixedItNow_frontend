import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "light" | "soft" | "outline-light";
export type ButtonSize = "sm" | "md" | "lg" | "xl";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-700 text-white shadow-card hover:bg-brand-800 hover:shadow-lift active:bg-brand-900",
  /** The main call to action: orange with navy text (6.6:1 contrast). */
  accent:
    "bg-accent-500 text-brand-950 shadow-glow hover:bg-accent-400 active:bg-accent-500",
  secondary:
    "border border-line-strong bg-canvas text-ink hover:border-brand-300 hover:bg-brand-50",
  ghost: "text-ink-muted hover:bg-surface-strong hover:text-ink",
  /** White button for dark or strongly coloured backgrounds. */
  light:
    "bg-white text-brand-900 shadow-lift hover:bg-brand-50 active:bg-brand-100",
  /** Quiet tinted button for actions inside cards. */
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100 active:bg-brand-200",
  /** Outlined button for dark backgrounds such as the hero. */
  "outline-light":
    "border border-white/40 bg-white/5 text-white backdrop-blur hover:border-white/70 hover:bg-white/10",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-6 text-base",
  xl: "min-h-14 px-7 text-base",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

type ButtonProps = CommonProps &
  Omit<ComponentProps<"button">, "children"> & { loading?: boolean };

/** Standard button. `loading` disables it and shows a spinner. */
export function Button({
  variant,
  size,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, size, className)}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

type LinkButtonProps = CommonProps &
  Omit<ComponentProps<typeof Link>, "children">;

/** A navigation link styled as a button. */
export function LinkButton({
  variant,
  size,
  className,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

type IconButtonProps = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  /** Required: icon-only controls need an accessible name. */
  label: string;
  children: ReactNode;
};

export function IconButton({
  label,
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-strong hover:text-ink disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
