"use client";

import { ArrowUpRightIcon, CircleXIcon, ClipboardIcon, FileTextIcon, FileXIcon, LinkIcon, TriangleAlertIcon } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { ConvertResult, ExtractedPage } from "@/features/extraction";
import { SaveButton } from "@/features/saved-articles";
import { cn } from "@/lib/utils";

import { ResultView } from "./result-view";

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "fetch-failed" }
  | { kind: "no-content" }
  | { kind: "result"; page: ExtractedPage; id: number };

function isWebUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

async function requestConvert(url: string): Promise<ConvertResult> {
  try {
    const res = await fetch("/api/convert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url }),
    });
    return (await res.json()) as ConvertResult;
  } catch {
    return { status: "fetch-failed" };
  }
}

const STEPS = [
  { icon: ClipboardIcon, title: "붙여넣기", sub: "기사·블로그·문서 주소" },
  { icon: FileTextIcon, title: "본문만 추출", sub: "깔끔한 Markdown으로" },
  { icon: ArrowUpRightIcon, title: "보내기", sub: "ChatGPT·Claude로 바로" },
];

export function Converter() {
  const [url, setUrl] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const lastUrl = useRef("");
  const runId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const loading = phase.kind === "loading";

  async function convert(target: string) {
    const id = ++runId.current;
    lastUrl.current = target;
    setPhase({ kind: "loading" });
    const result = await requestConvert(target);
    if (id !== runId.current) return;
    setPhase(result.status === "ok" ? { kind: "result", page: result.page, id } : { kind: result.status });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = url.trim();
    if (!isWebUrl(value)) {
      setInvalid(true);
      inputRef.current?.focus();
      return;
    }
    setUrl(value);
    void convert(value);
  }

  function clear() {
    runId.current++;
    setUrl("");
    setInvalid(false);
    setPhase({ kind: "idle" });
    inputRef.current?.focus();
  }

  return (
    <div className={cn("flex flex-col", phase.kind !== "idle" && "pt-2")}>
      {phase.kind === "idle" && (
        <div className="pt-7 pb-7 text-center sm:pt-14">
          <h1 className="text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-balance sm:text-[40px]">
            읽고 싶은 페이지를
            <br />
            LLM에게 바로.
          </h1>
          <p className="mx-auto mt-3 max-w-[30em] text-[15px] leading-snug text-balance text-muted-foreground sm:text-[17px]">
            URL을 붙여넣으면 광고와 메뉴는 걷어내고 본문만 Markdown으로 정리해 드려요.
          </p>
        </div>
      )}

      <form noValidate onSubmit={submit}>
        <InputGroup
          className={cn(
            "h-14 rounded-full border-transparent bg-muted pr-1.5 pl-2 shadow-none transition-colors focus-within:bg-background dark:bg-muted",
            "has-[[data-slot=input-group-control]:focus-visible]:border-border",
            invalid && "bg-background",
          )}
        >
          <InputGroupAddon>
            <LinkIcon className="size-[18px]" />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            type="url"
            inputMode="url"
            enterKeyHint="go"
            placeholder="웹 페이지 주소 붙여넣기"
            aria-label="웹 페이지 URL"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "url-error" : undefined}
            autoComplete="off"
            spellCheck={false}
            readOnly={loading}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setInvalid(false);
            }}
            className="h-full text-base"
          />
          <InputGroupAddon align="inline-end" className="gap-1">
            {url && !loading && (
              <InputGroupButton size="icon-sm" className="rounded-full text-muted-foreground" aria-label="지우기" title="지우기" onClick={clear}>
                <CircleXIcon />
              </InputGroupButton>
            )}
            <Button type="submit" disabled={loading} className="h-11 min-w-[72px] rounded-full px-5 text-[15px]">
              {loading ? <Spinner aria-label="변환 중" role={undefined} /> : "변환"}
            </Button>
          </InputGroupAddon>
        </InputGroup>
        {invalid && (
          <p id="url-error" role="alert" className="mt-2.5 ml-5 text-[13px] text-destructive">
            http:// 또는 https://로 시작하는 주소를 입력해 주세요.
          </p>
        )}
      </form>

      {phase.kind === "idle" && (
        <ol aria-label="사용 방법" className="mt-7 grid grid-cols-1 gap-2 sm:mt-10 sm:grid-cols-3 sm:gap-3">
          {STEPS.map(({ icon: Icon, title, sub }) => (
            <li key={title} className="flex items-center gap-2.5 rounded-2xl bg-muted p-3.5 sm:flex-col sm:items-start sm:px-4 sm:py-4.5">
              <span className="grid size-8 place-items-center rounded-[10px] bg-background">
                <Icon className="size-4" />
              </span>
              <div>
                <b className="block text-sm font-semibold">{title}</b>
                <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{sub}</span>
              </div>
            </li>
          ))}
        </ol>
      )}

      {loading && (
        <div aria-busy="true">
          <p className="mt-7 text-center text-sm text-muted-foreground">본문을 정리하고 있어요…</p>
          <div className="mt-9 flex flex-col gap-3">
            <Skeleton className="h-3.5 w-[30%]" />
            <Skeleton className="h-[30px] w-[85%]" />
            <Skeleton className="h-[30px] w-[55%]" />
            <Skeleton className="mt-5 h-4 w-full" />
            <Skeleton className="h-4 w-[96%]" />
            <Skeleton className="h-4 w-[90%]" />
          </div>
        </div>
      )}

      {phase.kind === "fetch-failed" && (
        <Empty role="alert" className="mt-10 px-4 py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-[52px] rounded-full bg-destructive/10 text-destructive">
              <TriangleAlertIcon />
            </EmptyMedia>
            <EmptyTitle className="text-xl font-semibold">페이지를 열 수 없어요</EmptyTitle>
            <EmptyDescription>사이트가 응답하지 않거나 외부 접근을 막고 있어요. 주소를 확인한 뒤 다시 시도해 주세요.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="secondary" className="h-10 rounded-full px-[18px] text-[15px]" onClick={() => convert(lastUrl.current)}>
              다시 시도
            </Button>
          </EmptyContent>
        </Empty>
      )}

      {phase.kind === "no-content" && (
        <Empty role="alert" className="mt-10 px-4 py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-[52px] rounded-full">
              <FileXIcon />
            </EmptyMedia>
            <EmptyTitle className="text-xl font-semibold">본문을 찾지 못했어요</EmptyTitle>
            <EmptyDescription>로그인이 필요하거나 스크립트로만 그려지는 페이지일 수 있어요. 다른 주소로 시도해 보세요.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {phase.kind === "result" && <ResultView key={phase.id} page={phase.page} action={<SaveButton page={phase.page} />} />}
    </div>
  );
}
