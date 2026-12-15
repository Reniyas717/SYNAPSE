create table public.sessions (
 id uuid primary key,
 student uuid not null default auth.uid() references auth.users on delete cascade,
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 created_at timestamptz not null default now()
);
create index student_recent on public.sessions(student, created_at desc);
alter table public.sessions enable row level security;
revoke all on public.sessions from anon, authenticated;
grant select,insert,update,delete on public.sessions to authenticated;
create policy owned on public.sessions for all to authenticated
using ((select auth.uid())=student) with check ((select auth.uid())=student);