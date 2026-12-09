-- Saved articles: a snapshot of one conversion result, owned by one user.
create table public.saved_articles (
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  title text not null default '',
  author text not null default '',
  domain text not null,
  favicon text not null default '',
  markdown text not null,
  created_at timestamptz not null default now(),
  -- One saved article per source URL per user.
  unique (user_id, url)
);

create index saved_articles_user_created_idx on public.saved_articles (user_id, created_at desc);

alter table public.saved_articles enable row level security;

grant select, insert, delete on public.saved_articles to authenticated;

create policy "Owners can read their saved articles"
  on public.saved_articles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Owners can save articles"
  on public.saved_articles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Owners can delete their saved articles"
  on public.saved_articles for delete
  to authenticated
  using ((select auth.uid()) = user_id);
