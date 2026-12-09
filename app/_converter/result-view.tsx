"use client";

import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { ExtractedPage } from "@/features/extraction";
import { buildMarkdownDocument, displayTitle, markdownFileName } from "@/features/markdown-document";
import { SendDock } from "@/features/send-to-llm";

import { MarkdownView } from "./markdown-view";
import { useFlash } from "./use-flash";

function SiteIcon({ page }: { page: ExtractedPage }) {
  const [broken, setBroken] = useState(false);
  if (page.favicon && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- external favicon of the source page
      <img src={page.favicon} alt="" className="size-[18px] rounded-[5px]" onError={() => setBroken(true)} />
    );
  }
  return (
    <span aria-hidden className="grid size-[18px] place-items-center rounded-[5px] bg-muted text-[10px] font-bold text-foreground">
      {page.domain.charAt(0).toUpperCase()}
    </span>
  );
}

export function ResultView({ page, action }: { page: ExtractedPage; action?: ReactNode }) {
  const document = buildMarkdownDocument(page);
  const [copied, flashCopied] = useFlash();
  const [downloaded, flashDownloaded] = useFlash();

  async function copy() {
    await navigator.clipboard.writeText(document);
    flashCopied();
  }

  function download() {
    const href = URL.createObjectURL(new Blob([document], { type: "text/markdown;charset=utf-8" }));
    const a = window.document.createElement("a");
    a.href = href;
    a.download = markdownFileName(page.title);
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    flashDownloaded();
  }

  return (
    <article className="mt-9 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
      <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        <SiteIcon page={page} />
        <span>{page.domain}</span>
      </div>
      <h2 className="mt-3 text-[26px] leading-tight font-bold tracking-tight text-balance [overflow-wrap:anywhere] sm:text-3xl">
        {displayTitle(page)}
      </h2>
      <div className="mt-2.5 flex flex-wrap gap-x-2 gap-y-1 text-[15px] text-muted-foreground">
        {page.author && (
          <>
            <span>{page.author}</span>
            <span aria-hidden>·</span>
          </>
        )}
        <a
          href={page.url}
          target="_blank"
          rel="noopener noreferrer"
          title="원본 페이지 열기"
          className="[overflow-wrap:anywhere] underline-offset-[3px] hover:underline"
        >
          원본 보기 ↗
        </a>
      </div>
      <div className="mt-4.5 flex gap-2 border-b pb-6">
        <Button variant="secondary" size="sm" className="rounded-full px-3.5" onClick={copy}>
          {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
          {copied ? "복사됨" : "복사"}
        </Button>
        <Button variant="secondary" size="sm" className="rounded-full px-3.5" onClick={download}>
          {downloaded ? <CheckIcon data-icon="inline-start" /> : <DownloadIcon data-icon="inline-start" />}
          {downloaded ? "다운로드됨" : ".md 다운로드"}
        </Button>
        {action}
      </div>

      <MarkdownView markdown={page.markdown} />

      <SendDock document={document} />
    </article>
  );
}
