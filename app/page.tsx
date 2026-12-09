import { ThemeToggle } from "@/features/theme";

import { Converter } from "./_converter/converter";

function BrandMark() {
  return (
    <span className="grid size-[26px] place-items-center rounded-lg bg-primary text-primary-foreground">
      <svg viewBox="0 0 24 24" className="size-3.5 fill-none stroke-current stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden>
        <path d="M4 18V6l5 6 5-6v12M18 6v12m0 0-3-3m3 3 3-3" />
      </svg>
    </span>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-1 flex-col px-4 pb-4 text-[15px] [word-break:keep-all] sm:px-5">
      <header className="flex h-[52px] items-center justify-between">
        <div className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <BrandMark />
          Feedme
        </div>
        <ThemeToggle />
      </header>
      <main className="flex flex-col">
        <Converter />
      </main>
    </div>
  );
}
