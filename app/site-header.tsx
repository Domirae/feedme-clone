import Link from "next/link";

import { AuthStatus } from "@/features/auth";
import { ThemeToggle } from "@/features/theme";

function BrandMark() {
  return (
    <span className="grid size-[26px] place-items-center rounded-lg bg-primary text-primary-foreground">
      <svg viewBox="0 0 24 24" className="size-3.5 fill-none stroke-current stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden>
        <path d="M4 18V6l5 6 5-6v12M18 6v12m0 0-3-3m3 3 3-3" />
      </svg>
    </span>
  );
}

/** Shared header: composes brand, auth state, and theme toggle. */
export function SiteHeader() {
  return (
    <header className="mx-auto flex h-[52px] w-full max-w-[680px] items-center justify-between px-4 sm:px-5">
      <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
        <BrandMark />
        Feedme
      </Link>
      <div className="flex items-center gap-1">
        <AuthStatus />
        <ThemeToggle />
      </div>
    </header>
  );
}
