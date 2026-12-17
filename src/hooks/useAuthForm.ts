"use client";

import { type ChangeEvent, type FormEvent, useState } from "react";
import type { z } from "zod";

export type AuthFormStatus<TSuccess> =
  | { type: "idle" }
  | { type: "submitting" }
  | { type: "success"; data: TSuccess }
  | { type: "error"; message: string };

interface ApiErrorPayload<TField extends string> {
  error?: string;
  fieldErrors?: Partial<Record<TField, string>>;
}

interface UseAuthFormOptions<
  TValues extends Record<TField, unknown>,
  TField extends string & keyof TValues,
  TSuccess,
  TResponse extends ApiErrorPayload<TField>,
> {
  initialValues: TValues;
  fields: readonly TField[];
  schema: z.ZodType<TValues, unknown>;
  extractErrors: (error: z.ZodError) => Partial<Record<TField, string>>;
  endpoint: string;
  fallbackErrorMessage: string;
  getDependentFields?: (field: TField) => readonly TField[];
  parseSuccess: (data: TResponse, submitted: TValues) => TSuccess | null;
}

/**
 * Shared state machine for auth forms: handles validation, touched tracking,
 * dependent field revalidation, loading/double-submit protection, and API calls.
 */
export function useAuthForm<
  TValues extends Record<TField, unknown>,
  TField extends string & keyof TValues,
  TSuccess,
  TResponse extends ApiErrorPayload<TField>,
>({
  initialValues,
  fields,
  schema,
  extractErrors,
  endpoint,
  fallbackErrorMessage,
  getDependentFields,
  parseSuccess,
}: UseAuthFormOptions<TValues, TField, TSuccess, TResponse>) {
  const [values, setValues] = useState<TValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<TField, string>>
  >({});
  const [touched, setTouched] = useState<Partial<Record<TField, boolean>>>({});
  const [status, setStatus] = useState<AuthFormStatus<TSuccess>>({
    type: "idle",
  });

  function revalidate(targetFields: readonly TField[], nextValues: TValues) {
    const result = schema.safeParse(nextValues);
    const errors: Partial<Record<TField, string>> = result.success
      ? {}
      : extractErrors(result.error);

    setFieldErrors((prev) => {
      const next: Partial<Record<TField, string>> = { ...prev };
      for (const field of targetFields) {
        next[field] = errors[field];
      }
      return next;
    });
  }

  function handleChange(field: TField) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const isCheckbox = event.target.type === "checkbox";
      const nextValue = isCheckbox ? event.target.checked : event.target.value;
      const nextValues = { ...values, [field]: nextValue } as TValues;
      setValues(nextValues);

      if (status.type === "error" || status.type === "success") {
        setStatus({ type: "idle" });
      }

      if (isCheckbox) {
        setTouched((prev) => ({ ...prev, [field]: true }));
      }

      const fieldsToCheck: TField[] =
        isCheckbox || touched[field] ? [field] : [];

      if (getDependentFields) {
        for (const dependent of getDependentFields(field)) {
          if (touched[dependent]) {
            fieldsToCheck.push(dependent);
          }
        }
      }

      if (fieldsToCheck.length > 0) {
        revalidate(fieldsToCheck, nextValues);
      }
    };
  }

  function handleBlur(field: TField) {
    return () => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      revalidate([field], values);
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.type === "submitting") return;

    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const allTouched: Partial<Record<TField, boolean>> = {};
      for (const field of fields) {
        allTouched[field] = true;
      }
      setTouched(allTouched);
      setFieldErrors(extractErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setStatus({ type: "submitting" });

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => ({}))) as TResponse;

      if (!response.ok) {
        setFieldErrors(data.fieldErrors ?? {});
        setStatus({
          type: "error",
          message: data.error ?? fallbackErrorMessage,
        });
        return;
      }

      const successData = parseSuccess(data, parsed.data);
      if (!successData) {
        setStatus({
          type: "error",
          message: data.error ?? fallbackErrorMessage,
        });
        return;
      }

      setValues(initialValues);
      setTouched({});
      setStatus({ type: "success", data: successData });
    } catch {
      setStatus({
        type: "error",
        message:
          "Unable to reach the server. Check your connection and try again.",
      });
    }
  }

  function isFieldValid(field: TField): boolean {
    return Boolean(touched[field] && values[field] && !fieldErrors[field]);
  }

  function reset() {
    setValues(initialValues);
    setTouched({});
    setFieldErrors({});
    setStatus({ type: "idle" });
  }

  return {
    values,
    fieldErrors,
    status,
    isSubmitting: status.type === "submitting",
    isFieldValid,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
  };
}
