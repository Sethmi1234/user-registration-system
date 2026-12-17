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

function getUnderlineClasses(error?: string, isValid?: boolean) {
  if (error) return "border-red-300 focus:border-red-500";
  if (isValid) return "border-emerald-400 focus:border-emerald-500";
  return "border-slate-200 hover:border-slate-300 focus:border-sky-500";
}

function getIconClasses(error?: string, isValid?: boolean) {
  if (error) return "text-red-400";
  if (isValid) return "text-emerald-500";
  return "text-slate-400 group-focus-within:text-sky-500";
}

/**
 * Accessible labelled input with a minimal underline style.
 * Wires up aria-invalid / aria-describedby so screen readers
 * announce validation errors.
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
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500"
      >
        {label}
      </label>

      <div className="group relative">
        {leadingIcon ? (
          <span
            className={`pointer-events-none absolute inset-y-0 left-0 flex items-center transition-colors ${getIconClasses(error, isValid)}`}
          >
            {leadingIcon}
          </span>
        ) : null}

        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`peer block h-11 w-full rounded-none border-0 border-b-2 bg-transparent text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[15px] ${
            leadingIcon ? "pl-7" : "pl-0"
          } ${hasTrailing ? "pr-10" : "pr-0"} ${getUnderlineClasses(error, isValid)} ${className}`}
          {...inputProps}
        />

        {/* Animated accent line that grows from the centre on focus */}
        {!error ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-0.5 w-0 bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-300 peer-focus:w-full"
          />
        ) : null}

        {trailingElement ? (
          <div className="absolute inset-y-0 right-0 flex items-center">
            {trailingElement}
          </div>
        ) : null}

        {showValidCheck ? (
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center">
            <span className="flex h-5 w-5 animate-scale-in items-center justify-center rounded-full bg-emerald-500 text-white">
              <CheckIcon className="h-3 w-3" />
            </span>
          </span>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="pt-0.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="pt-0.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
