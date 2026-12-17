import Image from "next/image";
import type { ReactNode } from "react";
import { AuthTabs } from "@/components/auth/AuthTabs";
import { BrandMark } from "@/components/brand/BrandMark";
import { Starfield } from "@/components/effects/Starfield";
import { ClockIcon, KeyIcon, ShieldCheckIcon } from "@/components/ui/icons";
import authIllustration from "@/assets/auth-illustration.jpg";

const HIGHLIGHTS = [
  { icon: ShieldCheckIcon, label: "Encrypted passwords" },
  { icon: ClockIcon, label: "Secure sessions" },
  { icon: KeyIcon, label: "Role-based access" },
] as const;

/**
 * Shared layout for the register and login pages:
 * an animated night-sky backdrop with a centred two-panel card.
 */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#081536] via-[#0d2260] to-[#0a1a4a] px-4 py-8 sm:px-6 lg:py-12">
      <SkyBackdrop />

      <div className="relative z-10 grid w-full max-w-5xl animate-fade-in-up overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_-20px_rgba(2,6,23,0.7)] ring-1 ring-white/10 lg:grid-cols-[1fr_1.05fr]">
        <IllustrationPanel />

        <section className="flex flex-col px-6 pb-8 pt-6 sm:px-10 lg:px-12 lg:pb-10">
          <div className="flex items-center justify-between gap-4">
            <BrandMark />
            <AuthTabs />
          </div>

          <div className="mt-8 flex flex-1 flex-col justify-center lg:mt-10">
            {children}
          </div>
        </section>
      </div>
    </div>
  );
}

function SkyBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* Bright glow, like light from a rising moon */}
      <div className="absolute -bottom-48 -right-32 h-[40rem] w-[40rem] rounded-full bg-sky-400/40 blur-[140px]" />
      <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-blue-600/30 blur-[140px]" />
      <Starfield className="absolute inset-0" />
    </div>
  );
}

function IllustrationPanel() {
  return (
    <div className="relative h-56 overflow-hidden bg-[#0d1b4a] sm:h-64 lg:h-auto lg:min-h-[640px]">
      <Image
        src={authIllustration}
        alt="Two birds resting on a branch in front of a glowing full moon"
        fill
        priority
        placeholder="blur"
        sizes="(min-width: 1024px) 480px, 100vw"
        className="object-cover object-[center_30%]"
      />

      {/* Fade the bottom of the image into the panel colour for readable text */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0d1b4a] via-[#0d1b4a]/40 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 hidden p-10 text-center lg:block">
        <h2 className="text-3xl font-semibold tracking-tight text-white">
          Welcome aboard
        </h2>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-sky-100/80">
          Create your account in seconds. Your data is protected with
          industry-standard security from the very first step.
        </p>

        <div className="mt-8 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-sky-200/60">
          <span className="h-px flex-1 bg-sky-200/20" />
          Built for security
          <span className="h-px flex-1 bg-sky-200/20" />
        </div>

        <ul className="mt-5 flex justify-center gap-2">
          {HIGHLIGHTS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md"
            >
              <Icon className="h-3.5 w-3.5 text-sky-300" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
