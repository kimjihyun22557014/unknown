-- Run in the unknown project's SQL Editor. Existing records and RLS are preserved.
begin;
alter table public.unknown_records
  add column if not exists span integer not null default 1
    check (span between 1 and 24),
  add column if not exists parent_slot text
    references public.unknown_records(slot) on delete set null;
create index if not exists unknown_records_parent_idx
  on public.unknown_records(parent_slot);
commit;
notify pgrst, 'reload schema';
