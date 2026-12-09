/**
 * Longest new-tab address we prefill. Both services accepted ~60,000 chars
 * server-side (414 from 80,000); this leaves room for cookies and app limits.
 */
export const MAX_PREFILL_URL_LENGTH = 8000;

export type LlmService = "chatgpt" | "claude";

export const LLM_SERVICES: Record<LlmService, { name: string; home: string; prefill: string }> = {
  chatgpt: { name: "ChatGPT", home: "https://chatgpt.com/", prefill: "https://chatgpt.com/?q=" },
  claude: { name: "Claude", home: "https://claude.ai/new", prefill: "https://claude.ai/new?q=" },
};

export type OpenPlan =
  | { kind: "prefill"; url: string }
  | { kind: "clipboard"; url: string; clipboardText: string };

export function buildSendText(prompt: string, document: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${document}` : document;
}

/** Decides whether the whole text fits in the new-tab address. */
export function planOpen(service: LlmService, prompt: string, document: string): OpenPlan {
  const { home, prefill } = LLM_SERVICES[service];
  const full = prefill + encodeURIComponent(buildSendText(prompt, document));
  if (full.length <= MAX_PREFILL_URL_LENGTH) return { kind: "prefill", url: full };
  const p = prompt.trim();
  return {
    kind: "clipboard",
    clipboardText: document,
    url: p ? prefill + encodeURIComponent(p) : home,
  };
}
