"use client";

export interface ApiFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

/**
 * Shared client fetch helper for protected dashboard APIs.
 * Automatically handles expired sessions (401 -> /login?expired=1) and
 * surfaces clear 403/400/500 messages.
 */
export async function workspaceFetch<T>(
  url: string,
  options: RequestInit = {},
  onUnauthorized?: () => void
): Promise<ApiFetchResult<T>> {
  try {
    const response = await fetch(url, {
      ...options,
      cache: "no-store",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers ?? {}),
      },
    });

    const payload = (await response.json().catch(() => null)) as
      | (T & { error?: string })
      | null;

    if (response.status === 401) {
      if (onUnauthorized) {
        onUnauthorized();
      } else {
        window.location.replace("/login?expired=1");
      }
      return {
        ok: false,
        status: 401,
        data: null,
        error: payload?.error ?? "Your session has expired. Please sign in again.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data: payload,
        error: payload?.error ?? "Request failed. Please try again.",
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload,
      error: null,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "Unable to reach the server. Check your connection.",
    };
  }
}
