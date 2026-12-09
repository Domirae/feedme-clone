import { convertUrl } from "@/features/extraction";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  if (!body || typeof body.url !== "string") {
    return Response.json({ status: "fetch-failed" }, { status: 400 });
  }
  return Response.json(await convertUrl(body.url));
}
