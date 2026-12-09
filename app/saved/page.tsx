import { BookmarkIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { displayTitle } from "@/features/markdown-document";
import { DeleteSavedArticleButton, SAVED_ARTICLE_COLUMNS, type SavedArticle } from "@/features/saved-articles";
import { createClient } from "@/lib/supabase/server";

const savedDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

export default async function SavedArticlesPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/auth/login?next=/saved");

  const { data: articles, error } = await supabase
    .from("saved_articles")
    .select(SAVED_ARTICLE_COLUMNS)
    .order("created_at", { ascending: false })
    .returns<SavedArticle[]>();

  return (
    <div className="mx-auto w-full max-w-[680px] px-4 pb-10 text-[15px] [word-break:keep-all] sm:px-5">
      <main>
        <h1 className="pt-6 text-2xl font-bold tracking-tight">저장한 글</h1>
        {error ? (
          <p role="alert" className="mt-6 text-sm text-destructive">
            저장한 글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
        ) : !articles?.length ? (
          <Empty className="mt-10 px-4 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-[52px] rounded-full">
                <BookmarkIcon />
              </EmptyMedia>
              <EmptyTitle className="text-xl font-semibold">아직 저장한 글이 없어요</EmptyTitle>
              <EmptyDescription>페이지를 변환한 뒤 저장하면 여기에서 다시 볼 수 있어요.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="secondary" className="h-10 rounded-full px-[18px] text-[15px]" render={<Link href="/" />} nativeButton={false}>
                페이지 변환하러 가기
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="mt-4 flex flex-col divide-y">
            {articles.map((article) => (
              <li key={article.id} className="flex items-center gap-2 py-3.5">
                <Link href={`/saved/${article.id}`} className="min-w-0 flex-1 rounded-md hover:underline underline-offset-[3px]">
                  <span className="block truncate font-semibold">{displayTitle(article)}</span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">
                    {article.domain} · {savedDate.format(new Date(article.created_at))}
                  </span>
                </Link>
                <DeleteSavedArticleButton id={article.id} title={displayTitle(article)} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
