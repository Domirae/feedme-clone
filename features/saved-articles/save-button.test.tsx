import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SaveButton } from "./save-button";

const push = vi.fn();
const toastError = vi.fn();
let signedIn = true;
let existingId: string | null = null;
let insertResult: { data: { id: string } | null; error: { code: string } | null };
const insert = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
vi.mock("sonner", () => ({ toast: { error: (msg: string) => toastError(msg) } }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getClaims: async () => ({ data: signedIn ? { claims: { sub: "u1" } } : null }) },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: existingId ? { id: existingId } : null }) }) }),
      insert: (row: unknown) => {
        insert(row);
        return { select: () => ({ single: async () => insertResult }) };
      },
    }),
  }),
}));

const PAGE = {
  url: "https://stephango.com/saw",
  title: "Use the saw",
  author: "Steph Ango",
  domain: "stephango.com",
  favicon: "",
  markdown: "body",
};

beforeEach(() => {
  push.mockReset();
  toastError.mockReset();
  insert.mockReset();
  signedIn = true;
  existingId = null;
  insertResult = { data: { id: "a1" }, error: null };
});

describe("저장 버튼", () => {
  it("로그인한 사용자가 누르면 변환 결과를 그대로 저장하고 저장됨이 된다 (AC 1)", async () => {
    render(<SaveButton page={PAGE} />);
    fireEvent.click(await screen.findByRole("button", { name: "저장" }));
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
    expect(insert).toHaveBeenCalledWith(PAGE);
  });

  it("로그인하지 않았으면 로그인 화면으로 보내고 돌아올 경로를 넘긴다 (AC 2)", async () => {
    signedIn = false;
    render(<SaveButton page={PAGE} />);
    fireEvent.click(await screen.findByRole("button", { name: "저장" }));
    expect(push).toHaveBeenCalledWith("/auth/login?next=%2F");
    expect(insert).not.toHaveBeenCalled();
  });

  it("이미 저장한 주소면 처음부터 저장됨이고, 누르면 새로 만들지 않고 그 글을 연다 (AC 3)", async () => {
    existingId = "old";
    render(<SaveButton page={PAGE} />);
    fireEvent.click(await screen.findByRole("button", { name: "저장됨" }));
    expect(push).toHaveBeenCalledWith("/saved/old");
    expect(insert).not.toHaveBeenCalled();
  });

  it("저장이 실패하면 오류를 알리고 다시 저장할 수 있는 상태로 둔다 (AC 10)", async () => {
    insertResult = { data: null, error: { code: "500" } };
    render(<SaveButton page={PAGE} />);
    fireEvent.click(await screen.findByRole("button", { name: "저장" }));
    expect(await screen.findByRole("button", { name: "저장" })).toBeEnabled();
    expect(toastError).toHaveBeenCalled();
  });
});
