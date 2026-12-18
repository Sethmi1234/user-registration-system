import type { InputHTMLAttributes, ReactNode } from "react";
import { CheckIcon } from "./icons";

export interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Shows a success check when the value has been validated. */
  isValid?: boolean;
  leadingIcon?: ReactNode;
  trailingElement?: ReactNode;
}

function getInputStateClasses(error?: string, isValid?: boolean) {
  if (error) {
    return "border-red-300 bg-red-50/40 focus:border-red-500 focus:bg-white focus:ring-red-500/15";
  }
  if (isValid) {
    return "border-emerald-300 bg-emerald-50/20 focus:border-emerald-500 focus:bg-white focus:ring-emerald-500/15";
  }
  return "border-slate-300/90 bg-slate-50/70 hover:border-slate-400 focus:border-sky-500 focus:bg-white focus:ring-sky-500/15";
}

function getIconClasses(error?: string, isValid?: boolean) {
  if (error) return "text-red-500";
  if (isValid) return "text-emerald-600";
  return "text-slate-400 group-focus-within:text-sky-600";
}

/**
 * Accessible labelled input with properly padded leading icon, placeholder,
 * and trailing controls (password visibility toggle or valid check).
 */
export function FormField({
  id,
  label,
  error,
  hint,
  isValid = false,
  leadingIcon,
  trailingElement,
  className = "",
  ...inputProps
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;
  const showValidCheck = isValid && !error && !trailingElement;
  const hasTrailing = Boolean(trailingElement) || showValidCheck;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold tracking-wide text-slate-700"
      >
        {label}
      </label>

      <div className="group relative flex items-center">
        {leadingIcon ? (
          <span
            className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 transition-colors ${getIconClasses(error, isValid)}`}
          >
            {leadingIcon}
          </span>
        ) : null}

        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`block h-11 w-full rounded-xl border text-base font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
            leadingIcon ? "pl-11" : "pl-3.5"
          } ${hasTrailing ? "pr-12" : "pr-3.5"} ${getInputStateClasses(error, isValid)} ${className}`}
          {...inputProps}
        />

        {trailingElement ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">
            {trailingElement}
          </div>
        ) : null}

        {showValidCheck ? (
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5">
            <span className="flex h-5 w-5 animate-scale-in items-center justify-center rounded-full bg-emerald-500 text-white">
              <CheckIcon className="h-3 w-3" />
            </span>
          </span>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
