import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm, type LoginNotice } from "@/components/auth/LoginForm";
import { getCurrentSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your account securely.",
};

interface LoginPageProps {
  searchParams: Promise<{
    expired?: string;
    loggedOut?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getCurrentSession();
  if (session) {
    redirect("/dashboard");
  }

  const params = await searchParams;

  let notice: LoginNotice | undefined;
  if (params.expired === "1") {
    notice = {
      variant: "error",
      title: "Session expired",
      message: "Your 30-second session has expired. Please sign in again.",
    };
  } else if (params.loggedOut === "1") {
    notice = {
      variant: "info",
      title: "Signed out",
      message: "Your session was ended securely.",
    };
  }

  return <LoginForm notice={notice} />;
}
