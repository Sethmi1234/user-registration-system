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
    <div className="relative flex min-h-dvh items-center justify-center overflow-x-clip overflow-y-auto bg-gradient-to-br from-[#081536] via-[#0d2260] to-[#0a1a4a] px-3.5 py-5 sm:px-6 sm:py-8 lg:py-12">
      <SkyBackdrop />

      <div className="relative z-10 grid w-full max-w-md animate-fade-in-up overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(2,6,23,0.7)] ring-1 ring-white/10 sm:max-w-lg sm:rounded-3xl md:max-w-3xl md:grid-cols-[0.92fr_1.08fr] lg:max-w-5xl lg:grid-cols-[1fr_1.05fr]">
        <IllustrationPanel />

        <section className="flex flex-col px-5 pb-7 pt-5 sm:px-8 sm:pb-8 sm:pt-7 md:px-8 lg:px-12 lg:pb-10">
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <BrandMark />
            <AuthTabs />
          </div>

          <div className="mt-6 flex flex-1 flex-col justify-center sm:mt-8 lg:mt-10">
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
    <div className="relative h-44 overflow-hidden bg-[#0d1b4a] sm:h-52 md:h-auto md:min-h-[580px] lg:min-h-[640px]">
      <Image
        src={authIllustration}
        alt="Two birds resting on a branch in front of a glowing full moon"
        fill
        priority
        placeholder="blur"
        sizes="(min-width: 1024px) 480px, (min-width: 768px) 360px, 100vw"
        className="object-cover object-[center_26%] md:object-[center_30%]"
      />

      {/* Fade the bottom of the image into the panel colour for readable text */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0d1b4a] via-[#0d1b4a]/40 to-transparent" />

      {/* Compact banner copy for mobile and narrow screens */}
      <div className="absolute inset-x-0 bottom-0 px-5 pb-4 text-left md:hidden">
        <h2 className="text-xl font-semibold tracking-tight text-white">
          Welcome aboard
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-sky-100/85">
          Protected with industry-standard security from the first step.
        </p>
      </div>

      {/* Full showcase copy for tablet and desktop split view */}
      <div className="absolute inset-x-0 bottom-0 hidden p-7 text-center md:block lg:p-10">
        <h2 className="text-2xl font-semibold tracking-tight text-white lg:text-3xl">
          Welcome aboard
        </h2>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-sky-100/80">
          Create your account in seconds. Your data is protected with
          industry-standard security from the very first step.
        </p>

        <div className="mt-7 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-sky-200/60 lg:mt-8">
          <span className="h-px flex-1 bg-sky-200/20" />
          Built for security
          <span className="h-px flex-1 bg-sky-200/20" />
        </div>

        <ul className="mt-5 flex flex-wrap justify-center gap-2">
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
