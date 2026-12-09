"use client";

import { MoonIcon, SunIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      // Storage may be unavailable (private mode); the switch still applies.
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      className="rounded-full"
      aria-label="다크모드 전환"
      title="다크모드 전환"
      onClick={toggle}
    >
      <MoonIcon className="dark:hidden" />
      <SunIcon className="hidden dark:block" />
    </Button>
  );
}
