begin;
alter table public.unknown_records
  add column if not exists media_paths text[] not null default '{}'
    check (cardinality(media_paths) <= 7),
  add column if not exists links text[] not null default '{}'
    check (cardinality(links) <= 10);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('unknown-media', 'unknown-media', true, 31457280,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

drop policy if exists unknown_media_insert on storage.objects;
drop policy if exists unknown_media_select on storage.objects;
drop policy if exists unknown_media_delete on storage.objects;

create policy unknown_media_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'unknown-media' and
  (select auth.uid()) = 'c13fe782-329e-4fcf-ae48-a2fe5ee4ade1'::uuid);

create policy unknown_media_select on storage.objects
for select to authenticated
using (bucket_id = 'unknown-media' and
  (select auth.uid()) = 'c13fe782-329e-4fcf-ae48-a2fe5ee4ade1'::uuid);

create policy unknown_media_delete on storage.objects
for delete to authenticated
using (bucket_id = 'unknown-media' and
  (select auth.uid()) = 'c13fe782-329e-4fcf-ae48-a2fe5ee4ade1'::uuid);
commit;
notify pgrst, 'reload schema';
