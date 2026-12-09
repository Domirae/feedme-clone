import { describe, expect, it } from "vitest";

import { buildSendText, MAX_PREFILL_URL_LENGTH, planOpen } from ".";

describe("보낼 텍스트 (AC 22)", () => {
  it("프롬프트가 있으면 프롬프트 + 빈 줄 + 문서다", () => {
    expect(buildSendText("요약해줘", "# T\n\nbody")).toBe("요약해줘\n\n# T\n\nbody");
  });

  it("프롬프트가 없으면 문서만이다", () => {
    expect(buildSendText("", "# T")).toBe("# T");
    expect(buildSendText("   ", "# T")).toBe("# T");
  });
});

describe("새 탭 열기 계획 (AC 23, 24)", () => {
  it("짧으면 ChatGPT ?q=에 전체 텍스트를 미리 채운다", () => {
    expect(planOpen("chatgpt", "요약해줘", "# T")).toEqual({
      kind: "prefill",
      url: "https://chatgpt.com/?q=" + encodeURIComponent("요약해줘\n\n# T"),
    });
  });

  it("짧으면 Claude /new?q=에 전체 텍스트를 미리 채운다", () => {
    expect(planOpen("claude", "", "# T")).toEqual({
      kind: "prefill",
      url: "https://claude.ai/new?q=" + encodeURIComponent("# T"),
    });
  });

  it("주소가 한도를 넘으면 본문을 클립보드로 넘기고 프롬프트만 채운다", () => {
    const longDoc = "가".repeat(2000);
    expect(planOpen("claude", "요약해줘", longDoc)).toEqual({
      kind: "clipboard",
      clipboardText: longDoc,
      url: "https://claude.ai/new?q=" + encodeURIComponent("요약해줘"),
    });
  });

  it("한도를 넘고 프롬프트가 없으면 빈 새 탭을 연다", () => {
    const longDoc = "a".repeat(MAX_PREFILL_URL_LENGTH);
    expect(planOpen("chatgpt", "", longDoc)).toEqual({
      kind: "clipboard",
      clipboardText: longDoc,
      url: "https://chatgpt.com/",
    });
  });

  it("인코딩된 주소 길이가 정확히 한도이면 미리 채운다", () => {
    const base = "https://chatgpt.com/?q=";
    const doc = "a".repeat(MAX_PREFILL_URL_LENGTH - base.length);
    expect(planOpen("chatgpt", "", doc).kind).toBe("prefill");
    expect(planOpen("chatgpt", "", doc + "a").kind).toBe("clipboard");
  });
});
