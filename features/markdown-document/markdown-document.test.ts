import { describe, expect, it } from "vitest";

import { buildMarkdownDocument, displayTitle, markdownFileName } from ".";

const page = {
  url: "https://stephango.com/saw",
  title: "Use the saw, fear the saw",
  author: "Steph Ango",
  domain: "stephango.com",
  favicon: "",
  markdown: "When I learned to use a table saw...",
};

describe("결과 Markdown 문서 (AC 17)", () => {
  it("제목, 저자, 원본 URL 헤더 다음에 본문이 온다", () => {
    expect(buildMarkdownDocument(page)).toBe(
      [
        "# Use the saw, fear the saw",
        "",
        "저자: Steph Ango",
        "원본: https://stephango.com/saw",
        "",
        "---",
        "",
        "When I learned to use a table saw...",
      ].join("\n"),
    );
  });

  it("저자가 없으면 저자 줄을 넣지 않는다", () => {
    expect(buildMarkdownDocument({ ...page, author: "" })).toBe(
      "# Use the saw, fear the saw\n\n원본: https://stephango.com/saw\n\n---\n\nWhen I learned to use a table saw...",
    );
  });

  it("제목이 비어 있으면 도메인을 제목으로 쓴다 (AC 11)", () => {
    expect(displayTitle({ ...page, title: "" })).toBe("stephango.com");
    expect(buildMarkdownDocument({ ...page, title: "" })).toMatch(/^# stephango\.com\n/);
  });
});

describe(".md 파일 이름 (AC 16)", () => {
  it("파일 이름에 쓸 수 없는 문자를 뺀다", () => {
    expect(markdownFileName('A/B: "C" <D>|E?*\F')).toBe("AB C DEF.md");
  });

  it("남는 글자가 없으면 page.md다", () => {
    expect(markdownFileName("")).toBe("page.md");
    expect(markdownFileName(' /:*?"<>| ')).toBe("page.md");
  });
});
