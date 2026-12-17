import { NextResponse } from "next/server";
import { ConfigurationError } from "@/lib/env";

export interface ApiErrorBody<TFieldErrors = Record<string, string>> {
  error: string;
  fieldErrors?: Partial<TFieldErrors>;
}

/** Builds a consistent JSON error response used by every API route. */
export function jsonError<TFieldErrors = Record<string, string>>(
  status: number,
  error: string,
  fieldErrors?: Partial<TFieldErrors>
) {
  const body: ApiErrorBody<TFieldErrors> = fieldErrors
    ? { error, fieldErrors }
    : { error };

  return NextResponse.json(body, { status });
}

/** Parses a JSON request body safely, returning a standardized 400 response on invalid JSON. */
export async function parseJsonBody(
  request: Request
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: jsonError(
        400,
        "Invalid request payload. Please send valid JSON."
      ),
    };
  }
}

/** Handles expected configuration errors vs unexpected server failures consistently. */
export function handleApiError(
  scope: string,
  error: unknown,
  fallbackMessage: string
): NextResponse {
  if (error instanceof ConfigurationError) {
    console.error(`[${scope}] Configuration error:`, error.message);
    return jsonError(
      503,
      "The service is not configured yet. Please try again later."
    );
  }

  console.error(`[${scope}] Unexpected error:`, error);
  return jsonError(500, fallbackMessage);
}
