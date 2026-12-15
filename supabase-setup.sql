-- Create your writer in Authentication > Users first, then replace the UUID below.
begin;
create table if not exists public.unknown_records (
 slot text primary key check (slot ~ '^-?[0-9]{1,2}:-?[0-9]{1,2}$'),
 title text not null check (char_length(btrim(title)) between 1 and 80),
 body text not null check (char_length(btrim(body)) between 1 and 20000),
 topic text not null default '' check (char_length(topic)<=80),
 updated_at timestamptz not null default now()
);
alter table public.unknown_records enable row level security;
revoke all on table public.unknown_records from public, anon, authenticated;
grant select on table public.unknown_records to anon, authenticated;
grant insert,update,delete on table public.unknown_records to authenticated;
drop policy if exists unknown_public_read on public.unknown_records;
create policy unknown_public_read on public.unknown_records for select to anon,authenticated using (true);
drop policy if exists unknown_owner_write on public.unknown_records;
create policy unknown_owner_write on public.unknown_records for all to authenticated
 using ((select auth.uid())='REPLACE_WITH_OWNER_UUID'::uuid)
 with check ((select auth.uid())='REPLACE_WITH_OWNER_UUID'::uuid);
commit;
