import { afterEach, describe, expect, it, vi } from "vitest";

import { themeInitScript } from ".";

function runWith(saved: string | null, systemDark: boolean) {
  if (saved) localStorage.setItem("theme", saved);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: systemDark && q.includes("dark") }));
  new Function(themeInitScript)();
  return document.documentElement.classList.contains("dark");
}

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  document.documentElement.classList.remove("dark");
});

describe("첫 화면 테마 (AC 27, 28)", () => {
  it("저장된 선택이 없으면 시스템 설정을 따른다", () => {
    expect(runWith(null, true)).toBe(true);
    document.documentElement.classList.remove("dark");
    expect(runWith(null, false)).toBe(false);
  });

  it("저장된 선택이 시스템 설정보다 우선한다", () => {
    expect(runWith("light", true)).toBe(false);
    expect(runWith("dark", false)).toBe(true);
  });
});
