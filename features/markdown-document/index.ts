export type DocumentSource = {
  url: string;
  title: string;
  author: string;
  domain: string;
  markdown: string;
};

/** Page title, falling back to the domain when the page has none. */
export function displayTitle(page: DocumentSource): string {
  return page.title || page.domain;
}

/** The markdown that copy, download, and send all share. */
export function buildMarkdownDocument(page: DocumentSource): string {
  const header = [`# ${displayTitle(page)}`, ""];
  if (page.author) header.push(`저자: ${page.author}`);
  header.push(`원본: ${page.url}`, "", "---", "");
  return [...header, page.markdown].join("\n");
}

// Characters Windows, macOS, or Linux refuse in a file name, plus control chars.
const INVALID_FILE_CHARS = /[\/:*?"<>|\u0000-\u001f]/g;

export function markdownFileName(title: string): string {
  const base = title.replace(INVALID_FILE_CHARS, "").replace(/\s+/g, " ").trim();
  return `${base || "page"}.md`;
}
