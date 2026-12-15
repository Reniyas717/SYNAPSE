create table public.duels (
 id uuid primary key default gen_random_uuid(),
 host uuid not null default auth.uid() references auth.users on delete cascade,
 guest uuid references auth.users on delete cascade,
 challenge text not null,
 winner uuid,
 created_at timestamptz default now()
);
alter table public.duels enable row level security;
revoke all on public.duels from anon, authenticated;
grant select,insert(challenge) on public.duels to authenticated;
create policy participants on public.duels for select to authenticated using ((select auth.uid()) in (host,guest));
create policy host_room on public.duels for insert to authenticated with check ((select auth.uid())=host);