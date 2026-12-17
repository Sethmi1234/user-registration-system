import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AuthPortal",
    template: "%s · AuthPortal",
  },
  description:
    "Secure user registration and authentication built with Next.js, TypeScript and MongoDB.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen selection:bg-sky-100 selection:text-sky-900">
        {children}
      </body>
    </html>
  );
}
