"use client";

import {
  extractRegisterFieldErrors,
  type RegisterFieldErrors,
  type RegisterFieldName,
  type RegisterInput,
  registerSchema,
} from "@/lib/validations/auth";
import { useAuthForm } from "./useAuthForm";

const INITIAL_VALUES: RegisterInput = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

const REGISTER_FIELDS: readonly RegisterFieldName[] = [
  "fullName",
  "email",
  "password",
  "confirmPassword",
  "acceptTerms",
];

interface RegisterSuccessData {
  message: string;
  fullName: string;
  email: string;
}

interface RegisterApiResponse {
  message?: string;
  error?: string;
  fieldErrors?: RegisterFieldErrors;
}

/** Encapsulates registration form state and submission via shared useAuthForm. */
export function useRegisterForm() {
  return useAuthForm<
    RegisterInput,
    RegisterFieldName,
    RegisterSuccessData,
    RegisterApiResponse
  >({
    initialValues: INITIAL_VALUES,
    fields: REGISTER_FIELDS,
    schema: registerSchema,
    extractErrors: extractRegisterFieldErrors,
    endpoint: "/api/auth/register",
    fallbackErrorMessage: "Registration failed. Please try again.",
    getDependentFields: (field) =>
      field === "password" ? ["confirmPassword"] : [],
    parseSuccess: (data, submitted) => ({
      message:
        data.message ?? "Account created successfully. You can now sign in.",
      fullName: submitted.fullName,
      email: submitted.email,
    }),
  });
}
