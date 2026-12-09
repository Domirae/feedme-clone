import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

export type ExtractedPage = {
  url: string;
  title: string;
  author: string;
  domain: string;
  favicon: string;
  markdown: string;
};

function absoluteUrl(href: string | undefined, base: string): string {
  if (!href) return "";
  try {
    return new URL(href, base).toString();
  } catch {
    return "";
  }
}

/** Runs defuddle over raw HTML and returns markdown plus metadata. */
export async function extractPage(html: string, url: string): Promise<ExtractedPage> {
  const { document } = parseHTML(html);
  const result = await Defuddle(document as unknown as Document, url, { markdown: true });
  const domain = result.domain || new URL(url).hostname;
  return {
    url,
    title: (result.title ?? "").trim(),
    author: (result.author ?? "").trim(),
    domain,
    favicon: absoluteUrl(result.favicon, url),
    markdown: (result.content ?? "").trim(),
  };
}
