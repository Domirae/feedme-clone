// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { convertUrl } from ".";
import { isPrivateAddress } from "./fetch-page";

// Public IP literals skip DNS, so only fetch (the network boundary) is faked.
const PUBLIC = "http://93.184.216.34";

const ARTICLE = `<!doctype html><html><head>
<title>Use the saw, fear the saw</title>
<meta name="author" content="Steph Ango">
</head><body><nav>Home About</nav><article>
<h1>Use the saw, fear the saw</h1>
<p>When I learned to use a table saw, my teacher impressed upon me that the machine wants to cut fingers. Fear the saw! Powerful tools can do powerful things.</p>
<p>If you want to make handmade wooden furniture you must cut wood. The saw is a means to an end, and the end is what matters to the person using it every day.</p>
<script>window.hacked = true</script>
</article></body></html>`;

function mockFetch(...responses: Response[]) {
  const fn = vi.fn<typeof fetch>();
  for (const r of responses) fn.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("convertUrl", () => {
  it("본문을 Markdown으로, 제목과 저자를 메타데이터로 돌려준다 (AC 10)", async () => {
    mockFetch(new Response(ARTICLE, { headers: { "content-type": "text/html" } }));
    const result = await convertUrl(`${PUBLIC}/saw`);
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.page.title).toBe("Use the saw, fear the saw");
    expect(result.page.author).toBe("Steph Ango");
    expect(result.page.domain).toBe("93.184.216.34");
    expect(result.page.markdown).toContain("When I learned to use a table saw");
    expect(result.page.markdown).not.toContain("window.hacked");
  });

  it("오류 응답이면 가져오기 실패다 (AC 8)", async () => {
    mockFetch(new Response("nope", { status: 500 }));
    expect(await convertUrl(`${PUBLIC}/x`)).toEqual({ status: "fetch-failed" });
  });

  it("응답이 없으면(네트워크 오류) 가져오기 실패다 (AC 8)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect(await convertUrl(`${PUBLIC}/x`)).toEqual({ status: "fetch-failed" });
  });

  it("내부망 주소는 요청하지 않고 가져오기 실패다 (AC 8)", async () => {
    const fn = mockFetch();
    for (const url of ["http://localhost:3000/", "http://127.0.0.1/", "http://10.0.0.5/", "http://[::1]/", "ftp://93.184.216.34/"]) {
      expect(await convertUrl(url)).toEqual({ status: "fetch-failed" });
    }
    expect(fn).not.toHaveBeenCalled();
  });

  it("리다이렉트가 내부망으로 가면 따라가지 않는다 (AC 8)", async () => {
    const fn = mockFetch(new Response(null, { status: 302, headers: { location: "http://192.168.0.1/admin" } }));
    expect(await convertUrl(`${PUBLIC}/r`)).toEqual({ status: "fetch-failed" });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("공개 주소로의 리다이렉트는 따라가고 최종 주소를 원본으로 쓴다", async () => {
    mockFetch(
      new Response(null, { status: 301, headers: { location: "/saw" } }),
      new Response(ARTICLE, { headers: { "content-type": "text/html" } }),
    );
    const result = await convertUrl(`${PUBLIC}/old`);
    expect(result.status === "ok" && result.page.url).toBe(`${PUBLIC}/saw`);
  });

  it("본문이 비어 있으면 본문 없음이다 (AC 9)", async () => {
    mockFetch(new Response("<html><head><title>App</title></head><body><div id=root></div></body></html>"));
    expect(await convertUrl(`${PUBLIC}/app`)).toEqual({ status: "no-content" });
  });

  it("상대 경로 favicon을 원본 기준 절대 주소로 바꾼다 (AC 10)", async () => {
    mockFetch(new Response(ARTICLE.replace("<title>", '<link rel="icon" href="/fav.png"><title>')));
    const result = await convertUrl(`${PUBLIC}/saw`);
    expect(result.status === "ok" && result.page.favicon).toBe(`${PUBLIC}/fav.png`);
  });
});

describe("isPrivateAddress", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "%s는 내부망이다",
    (ip) => expect(isPrivateAddress(ip)).toBe(true),
  );
  it.each(["93.184.216.34", "8.8.8.8", "2606:4700::1111"])("%s는 공개 주소다", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});
