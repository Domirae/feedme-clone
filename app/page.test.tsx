import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { ThemeToggle } from "@/features/theme";

// The save button reads the session; the converter tests run signed out.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { getClaims: async () => ({ data: null }) } }),
}));

const PAGE = {
  url: "https://stephango.com/saw",
  title: "Use the saw, fear the saw",
  author: "Steph Ango",
  domain: "stephango.com",
  favicon: "https://stephango.com/favicon.ico",
  markdown: [
    "Intro paragraph with a [link](https://example.com/next).",
    "",
    "## Section heading",
    "",
    "> A quoted line.",
    "",
    "- first item",
    "- second item",
    "",
    "```js",
    "const saw = true;",
    "```",
    "",
    "![diagram](https://example.com/pic.png)",
  ].join("\n"),
};

const DOCUMENT =
  "# Use the saw, fear the saw\n\n저자: Steph Ango\n원본: https://stephango.com/saw\n\n---\n\n" +
  PAGE.markdown;

type ApiBody = Record<string, unknown>;

let fetchMock: ReturnType<typeof vi.fn>;
let writeText: ReturnType<typeof vi.fn>;
let openMock: ReturnType<typeof vi.fn>;

function respondWith(...bodies: ApiBody[]) {
  for (const body of bodies) {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body)));
  }
}

function pending() {
  let resolve!: (body: ApiBody) => void;
  fetchMock.mockReturnValueOnce(
    new Promise<Response>((r) => {
      resolve = (body) => r(new Response(JSON.stringify(body)));
    }),
  );
  return resolve;
}

const urlInput = () => screen.getByRole("textbox", { name: "웹 페이지 URL" });
const convertButton = () => screen.getByRole("button", { name: /변환/ });

function typeUrl(value: string) {
  fireEvent.change(urlInput(), { target: { value } });
}

async function convertTo(page: ApiBody = { status: "ok", page: PAGE }) {
  respondWith(page);
  typeUrl(PAGE.url);
  fireEvent.click(convertButton());
  await screen.findByRole("article");
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  openMock = vi.fn();
  vi.stubGlobal("open", openMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("입력", () => {
  it("처음에는 큰 제목, 설명, URL 입력칸, 3단계 안내가 보인다 (AC 1)", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("읽고 싶은 페이지를LLM에게 바로.");
    expect(screen.getByText(/본문만 Markdown으로 정리해 드려요/)).toBeInTheDocument();
    expect(urlInput()).toBeInTheDocument();
    const steps = within(screen.getByRole("list", { name: "사용 방법" })).getAllByRole("listitem");
    expect(steps.map((li) => li.querySelector("b")?.textContent)).toEqual(["붙여넣기", "본문만 추출", "보내기"]);
  });

  it("입력칸에 글자가 있을 때만 지우기 버튼이 보인다 (AC 2)", () => {
    render(<Home />);
    expect(screen.queryByRole("button", { name: "지우기" })).not.toBeInTheDocument();
    typeUrl("h");
    expect(screen.getByRole("button", { name: "지우기" })).toBeInTheDocument();
    typeUrl("");
    expect(screen.queryByRole("button", { name: "지우기" })).not.toBeInTheDocument();
  });

  it("http(s) 주소가 아니면 변환하지 않고 오류를 보이며, 고치면 사라진다 (AC 3)", () => {
    render(<Home />);
    for (const bad of ["example.com", "ftp://example.com", "https://"]) {
      typeUrl(bad);
      fireEvent.click(convertButton());
      expect(screen.getByRole("alert")).toHaveTextContent("http:// 또는 https://로 시작하는 주소를 입력해 주세요.");
      expect(urlInput()).toHaveAttribute("aria-invalid", "true");
    }
    expect(fetchMock).not.toHaveBeenCalled();
    typeUrl("https://example.com");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(urlInput()).not.toHaveAttribute("aria-invalid", "true");
  });

  it("입력칸에서 Enter는 변환 버튼과 같다 (AC 4)", async () => {
    render(<Home />);
    respondWith({ status: "ok", page: PAGE });
    typeUrl(PAGE.url);
    fireEvent.submit(urlInput().closest("form")!);
    await screen.findByRole("article");
    expect(fetchMock).toHaveBeenCalledWith("/api/convert", expect.objectContaining({ method: "POST", body: JSON.stringify({ url: PAGE.url }) }));
  });

  it("지우기를 누르면 URL, 결과, 프롬프트가 처음 상태로 돌아가고 입력칸에 포커스가 간다 (AC 5, 7, 20)", async () => {
    render(<Home />);
    await convertTo();
    fireEvent.click(screen.getByRole("radio", { name: "직접 입력" }));
    fireEvent.change(screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }), { target: { value: "비밀 프롬프트" } });
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    expect(urlInput()).toHaveValue("");
    expect(urlInput()).toHaveFocus();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    await convertTo();
    expect(screen.getByRole("radio", { name: "없음" })).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByDisplayValue("비밀 프롬프트")).not.toBeInTheDocument();
  });
});

describe("변환", () => {
  it("변환 중에는 버튼이 스피너·비활성, 입력은 읽기 전용, 안내와 skeleton이 보이고 제목이 접힌다 (AC 6, 7)", async () => {
    render(<Home />);
    const resolve = pending();
    typeUrl(PAGE.url);
    fireEvent.click(convertButton());
    expect(screen.getByRole("button", { name: "변환 중" })).toBeDisabled();
    expect(urlInput()).toHaveAttribute("readonly");
    expect(screen.getByText("본문을 정리하고 있어요…")).toBeInTheDocument();
    expect(document.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    await act(async () => resolve({ status: "ok", page: PAGE }));
    expect(await screen.findByRole("article")).toBeInTheDocument();
    expect(urlInput()).not.toHaveAttribute("readonly");
  });

  it("가져오기에 실패하면 안내와 다시 시도가 보이고, 다시 시도는 같은 URL로 변환한다 (AC 8)", async () => {
    render(<Home />);
    respondWith({ status: "fetch-failed" }, { status: "ok", page: PAGE });
    typeUrl(PAGE.url);
    fireEvent.click(convertButton());
    expect(await screen.findByText("페이지를 열 수 없어요")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await screen.findByRole("article");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1].body).toBe(JSON.stringify({ url: PAGE.url }));
  });

  it("서버에 닿지 못해도 가져오기 실패 화면이다 (AC 8)", async () => {
    render(<Home />);
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    typeUrl(PAGE.url);
    fireEvent.click(convertButton());
    expect(await screen.findByText("페이지를 열 수 없어요")).toBeInTheDocument();
  });

  it("본문이 없으면 본문 없음 화면이다 (AC 9)", async () => {
    render(<Home />);
    respondWith({ status: "no-content" });
    typeUrl(PAGE.url);
    fireEvent.click(convertButton());
    expect(await screen.findByText("본문을 찾지 못했어요")).toBeInTheDocument();
  });
});

describe("결과", () => {
  it("도메인, 제목, 저자 · 원본 보기가 차례로 보이고 원본은 새 탭에서 열린다 (AC 10, 12)", async () => {
    render(<Home />);
    await convertTo();
    const article = screen.getByRole("article");
    expect(article.textContent).toMatch(/stephango\.com.*Use the saw, fear the saw.*Steph Ango·원본 보기 ↗/);
    expect(screen.getByRole("heading", { level: 2, name: PAGE.title })).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "원본 보기 ↗" });
    expect(link).toHaveAttribute("href", PAGE.url);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("저자가 없으면 저자와 가운뎃점을 숨기고, 제목이 없으면 도메인을 제목으로 쓴다 (AC 11)", async () => {
    render(<Home />);
    await convertTo({ status: "ok", page: { ...PAGE, author: "", title: "" } });
    expect(screen.getByRole("heading", { level: 2, name: "stephango.com" })).toBeInTheDocument();
    expect(screen.getByRole("article").textContent).not.toContain("·");
  });

  it("본문은 렌더링된 Markdown으로 보인다 (AC 13)", async () => {
    render(<Home />);
    await convertTo();
    const body = screen.getByTestId("markdown-view");
    expect(within(body).getByRole("heading", { name: "Section heading" })).toBeInTheDocument();
    expect(body.querySelector("blockquote")).toHaveTextContent("A quoted line.");
    expect(within(body).getAllByRole("listitem")).toHaveLength(2);
    expect(body.querySelector("pre code")).toHaveTextContent("const saw = true;");
    expect(within(body).getByRole("link", { name: "link" })).toHaveAttribute("href", "https://example.com/next");
    expect(within(body).getByRole("img", { name: "diagram" })).toHaveAttribute("src", "https://example.com/pic.png");
    expect(body.textContent).not.toContain("## Section");
  });

  it("원본의 스크립트와 이벤트 핸들러는 결과 화면에 들어가지 않는다 (AC 14)", async () => {
    render(<Home />);
    const markdown = 'Safe text\n\n<script>window.pwned=1</script>\n\n<img src=x onerror="window.pwned=1">\n\n[click](javascript:window.pwned=1)';
    await convertTo({ status: "ok", page: { ...PAGE, markdown } });
    const body = screen.getByTestId("markdown-view");
    expect(body.querySelector("script")).toBeNull();
    expect(body.querySelector("[onerror]")).toBeNull();
    expect(body.querySelector('a[href^="javascript"]')).toBeNull();
  });
});

describe("복사·다운로드", () => {
  it("복사는 결과 Markdown을 클립보드에 넣고 약 2초 동안 복사됨을 보인다 (AC 15, 17)", async () => {
    render(<Home />);
    await convertTo();
    vi.useFakeTimers();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "복사" })));
    expect(writeText).toHaveBeenCalledWith(DOCUMENT);
    expect(screen.getByRole("button", { name: "복사됨" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("button", { name: "복사" })).toBeInTheDocument();
  });

  it(".md 다운로드는 같은 내용을 제목 이름의 파일로 내려받고 약 2초 동안 다운로드됨을 보인다 (AC 16, 17)", async () => {
    render(<Home />);
    await convertTo({ status: "ok", page: { ...PAGE, title: "Saw: a/b?" } });
    let blob: Blob | undefined;
    const createObjectURL = vi.fn((b: Blob) => ((blob = b), "blob:x"));
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    let downloaded = "";
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloaded = this.download;
    });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: ".md 다운로드" }));
    expect(downloaded).toBe("Saw ab.md");
    expect(await blob!.text()).toBe(DOCUMENT.replace("# Use the saw, fear the saw", "# Saw: a/b?"));
    expect(screen.getByRole("button", { name: "다운로드됨" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("button", { name: ".md 다운로드" })).toBeInTheDocument();
    click.mockRestore();
  });
});

describe("프롬프트", () => {
  it("다섯 항목 중 하나만 선택되는 그룹이고 처음엔 없음이다 (AC 18, 31)", async () => {
    render(<Home />);
    await convertTo();
    const group = screen.getByRole("radiogroup", { name: "프롬프트" });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.textContent)).toEqual(["없음", "요약해줘", "한국어로 번역해줘", "쉽게 설명해줘", "직접 입력"]);
    expect(radios.filter((r) => r.getAttribute("aria-checked") === "true").map((r) => r.textContent)).toEqual(["없음"]);
    fireEvent.click(radios[1]);
    expect(radios.filter((r) => r.getAttribute("aria-checked") === "true").map((r) => r.textContent)).toEqual(["요약해줘"]);
  });

  it("직접 입력은 입력칸을 열어 포커스하고, 다른 항목으로 바꾸면 내용이 버려진다 (AC 19)", async () => {
    render(<Home />);
    await convertTo();
    fireEvent.click(screen.getByRole("radio", { name: "직접 입력" }));
    const custom = screen.getByRole("textbox", { name: "직접 입력한 프롬프트" });
    await waitFor(() => expect(custom).toHaveFocus());
    fireEvent.change(custom, { target: { value: "핵심만" } });
    fireEvent.click(screen.getByRole("radio", { name: "요약해줘" }));
    expect(screen.queryByRole("textbox", { name: "직접 입력한 프롬프트" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "직접 입력" }));
    expect(screen.getByRole("textbox", { name: "직접 입력한 프롬프트" })).toHaveValue("");
  });

  it("새 변환 뒤에는 직접 입력 내용이 남지 않는다 (AC 20)", async () => {
    render(<Home />);
    await convertTo();
    fireEvent.click(screen.getByRole("radio", { name: "직접 입력" }));
    fireEvent.change(screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }), { target: { value: "핵심만" } });
    respondWith({ status: "ok", page: PAGE });
    fireEvent.click(convertButton());
    await screen.findByRole("article");
    expect(screen.getByRole("radio", { name: "없음" })).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByDisplayValue("핵심만")).not.toBeInTheDocument();
  });

  it("도크 상단에 보낼 내용을 미리 보여 준다 (AC 21)", async () => {
    render(<Home />);
    await convertTo();
    const dock = screen.getByRole("region", { name: "LLM으로 보내기" });
    expect(dock).toHaveTextContent("본문만 보내요");
    fireEvent.click(screen.getByRole("radio", { name: "요약해줘" }));
    expect(dock).toHaveTextContent("“요약해줘” + 본문을 보내요");
    fireEvent.click(screen.getByRole("radio", { name: "직접 입력" }));
    expect(dock).toHaveTextContent("본문만 보내요");
    fireEvent.change(screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }), { target: { value: "핵심 3개" } });
    expect(dock).toHaveTextContent("“핵심 3개” + 본문을 보내요");
  });
});

describe("ChatGPT·Claude로 열기", () => {
  it("짧으면 프롬프트 + 빈 줄 + 문서를 미리 채운 새 탭을 연다 (AC 22, 23)", async () => {
    render(<Home />);
    await convertTo();
    fireEvent.click(screen.getByRole("radio", { name: "요약해줘" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "ChatGPT로 열기" })));
    expect(openMock).toHaveBeenCalledWith(
      "https://chatgpt.com/?q=" + encodeURIComponent("요약해줘\n\n" + DOCUMENT),
      "_blank",
      "noopener,noreferrer",
    );
    expect(writeText).not.toHaveBeenCalled();
  });

  it("길면 본문을 클립보드에 복사하고 프롬프트만 채운 새 탭과 안내를 보이며, 프롬프트를 바꾸면 안내가 사라진다 (AC 24, 25)", async () => {
    render(<Home />);
    const longPage = { ...PAGE, markdown: "긴 글. ".repeat(3000) };
    await convertTo({ status: "ok", page: longPage });
    fireEvent.click(screen.getByRole("radio", { name: "요약해줘" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Claude로 열기" })));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(longPage.markdown));
    expect(writeText.mock.calls[0][0]).toMatch(/^# Use the saw/);
    expect(openMock).toHaveBeenCalledWith("https://claude.ai/new?q=" + encodeURIComponent("요약해줘"), "_blank", "noopener,noreferrer");
    const notice = screen.getByText(/클립보드에 복사됐어요/).closest('[role="status"]')!;
    expect(notice).toHaveTextContent("본문이 클립보드에 복사됐어요. 새 탭에 붙여넣으세요.");
    expect(notice).toHaveTextContent("글이 길어 주소에 다 담을 수 없어서, Claude 새 탭에는 프롬프트만 넣었어요.");
    fireEvent.click(screen.getByRole("radio", { name: "없음" }));
    expect(screen.queryByText(/클립보드에 복사됐어요/)).not.toBeInTheDocument();
  });

  it("길고 프롬프트가 없으면 빈 새 탭을 연다 (AC 24)", async () => {
    render(<Home />);
    await convertTo({ status: "ok", page: { ...PAGE, markdown: "긴 글. ".repeat(3000) } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "ChatGPT로 열기" })));
    expect(openMock).toHaveBeenCalledWith("https://chatgpt.com/", "_blank", "noopener,noreferrer");
    expect(screen.getByText(/ChatGPT 새 탭을 빈 채로 열었어요/)).toBeInTheDocument();
  });
});

describe("다크모드", () => {
  it("토글은 테마를 바꾸고 이 브라우저에 기억한다 (AC 28)", () => {
    render(<ThemeToggle />);
    const toggle = screen.getByRole("button", { name: "다크모드 전환" });
    fireEvent.click(toggle);
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    fireEvent.click(toggle);
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("light");
  });
});
