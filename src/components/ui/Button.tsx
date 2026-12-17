import type { ButtonHTMLAttributes } from "react";
import { SpinnerIcon } from "./icons";

export type ButtonVariant = "primary" | "secondary";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
  variant?: ButtonVariant;
}

const BASE_CLASSES =
  "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-70 disabled:shadow-none";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/30 hover:-translate-y-px hover:from-sky-400 hover:to-blue-500 hover:shadow-xl hover:shadow-sky-500/40 active:translate-y-0 focus-visible:ring-sky-500/40",
  secondary:
    "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-400/40",
};

/** Returns shared button utility classes so <Link> CTAs match <Button> styles. */
export function getButtonClasses(
  variant: ButtonVariant = "primary",
  className = ""
): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className}`.trim();
}

export function Button({
  children,
  className = "",
  disabled,
  isLoading = false,
  loadingText,
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={getButtonClasses(variant, className)}
      {...props}
    >
      {isLoading ? (
        <>
          <SpinnerIcon />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
