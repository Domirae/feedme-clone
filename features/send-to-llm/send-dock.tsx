"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { ClipboardCheckIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { LLM_SERVICES, planOpen, type LlmService } from "./plan";

const NONE = "none";
const CUSTOM = "custom";
const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"];
const CHOICES = [
  { value: NONE, label: "없음" },
  ...PRESETS.map((p) => ({ value: p, label: p })),
  { value: CUSTOM, label: "직접 입력" },
];

type ClipboardNotice = { service: LlmService; withPrompt: boolean };

/**
 * Floating dock that sends the result markdown to ChatGPT or Claude.
 * Prompt state lives here only, so unmounting the dock discards it.
 */
export function SendDock({ document }: { document: string }) {
  const [choice, setChoice] = useState(NONE);
  const [custom, setCustom] = useState("");
  const [notice, setNotice] = useState<ClipboardNotice | null>(null);

  const prompt = choice === NONE ? "" : choice === CUSTOM ? custom.trim() : choice;

  function choose(value: string) {
    setChoice(value);
    setCustom("");
    setNotice(null);
  }

  async function open(service: LlmService) {
    const plan = planOpen(service, prompt, document);
    if (plan.kind === "clipboard") {
      // Copy first: opening a tab moves focus and the clipboard needs it.
      await navigator.clipboard.writeText(plan.clipboardText);
      window.open(plan.url, "_blank", "noopener,noreferrer");
      setNotice({ service, withPrompt: Boolean(prompt) });
      return;
    }
    window.open(plan.url, "_blank", "noopener,noreferrer");
    setNotice(null);
    toast.success(`${LLM_SERVICES[service].name}에서 열었어요`);
  }

  return (
    <section
      aria-label="LLM으로 보내기"
      className="sticky bottom-0 z-10 mt-2 flex flex-col gap-3 rounded-3xl border bg-popover/95 p-3.5 shadow-xl backdrop-blur-xl motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 sm:bottom-4"
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <b className="shrink-0 text-[13px] font-semibold">LLM으로 보내기</b>
        <span className="ml-3 min-w-0 truncate text-xs text-muted-foreground">
          {prompt ? (
            <>
              <b className="font-medium text-foreground">“{prompt}”</b> + 본문을 보내요
            </>
          ) : (
            "본문만 보내요"
          )}
        </span>
      </div>

      <RadioGroup
        aria-label="프롬프트"
        value={choice}
        onValueChange={(value) => choose(String(value))}
        className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CHOICES.map((c) => (
          <Radio.Root
            key={c.value}
            value={c.value}
            nativeButton
            render={<button type="button" />}
            className={cn(
              "h-[34px] shrink-0 cursor-pointer rounded-full bg-secondary px-3.5 text-sm font-medium text-secondary-foreground transition-colors outline-none hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_6%)] focus-visible:ring-3 focus-visible:ring-ring/50",
              "data-checked:bg-primary data-checked:text-primary-foreground",
            )}
          >
            {c.label}
          </Radio.Root>
        ))}
      </RadioGroup>

      {choice === CUSTOM && (
        <Input
          autoFocus
          aria-label="직접 입력한 프롬프트"
          placeholder="예: 핵심 주장 3가지와 반론을 정리해줘"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          className="h-11 rounded-xl bg-background px-4 text-[15px]"
        />
      )}

      {notice && (
        <Alert role="status" className="rounded-2xl border-0 bg-secondary motion-safe:animate-in motion-safe:fade-in">
          <ClipboardCheckIcon />
          <AlertTitle>본문이 클립보드에 복사됐어요. 새 탭에 붙여넣으세요.</AlertTitle>
          <AlertDescription>
            {notice.withPrompt
              ? `글이 길어 주소에 다 담을 수 없어서, ${LLM_SERVICES[notice.service].name} 새 탭에는 프롬프트만 넣었어요.`
              : `글이 길어 주소에 다 담을 수 없어서, ${LLM_SERVICES[notice.service].name} 새 탭을 빈 채로 열었어요.`}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(LLM_SERVICES) as LlmService[]).map((service) => (
          <Button
            key={service}
            className="h-11 rounded-full text-[15px] font-semibold"
            onClick={() => open(service)}
          >
            {LLM_SERVICES[service].name}로 열기
          </Button>
        ))}
      </div>
    </section>
  );
}
