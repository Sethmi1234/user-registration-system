"use client";

import {
  extractLoginFieldErrors,
  type LoginFieldErrors,
  type LoginFieldName,
  type LoginInput,
  loginSchema,
} from "@/lib/validations/auth";
import type { PublicUser } from "@/types/user";
import { useAuthForm } from "./useAuthForm";

const INITIAL_VALUES: LoginInput = {
  email: "",
  password: "",
};

const LOGIN_FIELDS: readonly LoginFieldName[] = ["email", "password"];

interface LoginSuccessData {
  message: string;
  user: PublicUser;
}

interface LoginApiResponse {
  message?: string;
  error?: string;
  fieldErrors?: LoginFieldErrors;
  user?: PublicUser;
}

/** Encapsulates sign-in form state and submission via shared useAuthForm. */
export function useLoginForm() {
  return useAuthForm<
    LoginInput,
    LoginFieldName,
    LoginSuccessData,
    LoginApiResponse
  >({
    initialValues: INITIAL_VALUES,
    fields: LOGIN_FIELDS,
    schema: loginSchema,
    extractErrors: extractLoginFieldErrors,
    endpoint: "/api/auth/login",
    fallbackErrorMessage: "Invalid email or password.",
    parseSuccess: (data) =>
      data.user
        ? {
            message: data.message ?? "Signed in successfully.",
            user: data.user,
          }
        : null,
  });
}
