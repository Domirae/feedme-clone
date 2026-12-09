import { extractPage, type ExtractedPage } from "./extract";
import { fetchPage, FetchPageError } from "./fetch-page";

export type { ExtractedPage };

export type ConvertResult =
  | { status: "ok"; page: ExtractedPage }
  | { status: "fetch-failed" }
  | { status: "no-content" };

/** Fetches a URL on the server and extracts its article as markdown. */
export async function convertUrl(url: string): Promise<ConvertResult> {
  let fetched;
  try {
    fetched = await fetchPage(url);
  } catch (error) {
    if (error instanceof FetchPageError) return { status: "fetch-failed" };
    throw error;
  }
  const page = await extractPage(fetched.html, fetched.finalUrl);
  if (!page.markdown) return { status: "no-content" };
  return { status: "ok", page };
}
