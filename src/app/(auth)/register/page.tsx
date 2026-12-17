import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getCurrentSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Register a new account securely.",
};

export default async function RegisterPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect("/dashboard");
  }

  return <RegisterForm />;
}
