-- Deliberately no free-form columns for code, file names, prompts or topic names.
create table public.studio_metrics (
  student uuid not null default auth.uid() references auth.users on delete cascade,
  id uuid not null,
  day date not null,
  mode text not null check (mode in ('build','learn','research','ghost')),
  seconds integer not null check (seconds >= 0),
  edits integer not null check (edits >= 0),
  topics integer not null check (topics >= 0),
  score smallint check (score between 0 and 100),
  primary key (student, id)
);
create index studio_recent on public.studio_metrics(student, day desc, id);
alter table public.studio_metrics enable row level security;
revoke all on public.studio_metrics from public, anon, authenticated;
grant select, insert, update, delete on public.studio_metrics to authenticated;
create policy studio_own_metrics on public.studio_metrics
  for all to authenticated
  using ((select auth.uid()) = student)
  with check ((select auth.uid()) = student);
