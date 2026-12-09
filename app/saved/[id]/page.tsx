import { notFound, redirect } from "next/navigation";

import { SAVED_ARTICLE_COLUMNS, type SavedArticle } from "@/features/saved-articles";
import { createClient } from "@/lib/supabase/server";

import { ResultView } from "../../_converter/result-view";

export default async function SavedArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect(`/auth/login?next=/saved/${encodeURIComponent(id)}`);

  // RLS hides other users' rows, so someone else's id reads as not found.
  const { data: article } = await supabase
    .from("saved_articles")
    .select(SAVED_ARTICLE_COLUMNS)
    .eq("id", id)
    .maybeSingle<SavedArticle>();
  if (!article) notFound();

  return (
    <div className="mx-auto w-full max-w-[680px] px-4 pb-4 text-[15px] [word-break:keep-all] sm:px-5">
      <main className="pt-2">
        <ResultView page={article} />
      </main>
    </div>
  );
}
