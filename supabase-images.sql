begin;
alter table public.unknown_records
  add column if not exists image_paths text[] not null default '{}'
  check (cardinality(image_paths) <= 5);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('unknown-images', 'unknown-images', true, 5242880,
  array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists unknown_images_owner_insert on storage.objects;
drop policy if exists unknown_images_owner_select on storage.objects;
drop policy if exists unknown_images_owner_delete on storage.objects;

create policy unknown_images_owner_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'unknown-images' and
  (select auth.uid()) = 'c13fe782-329e-4fcf-ae48-a2fe5ee4ade1'::uuid);

create policy unknown_images_owner_select on storage.objects
for select to authenticated
using (bucket_id = 'unknown-images' and
  (select auth.uid()) = 'c13fe782-329e-4fcf-ae48-a2fe5ee4ade1'::uuid);

create policy unknown_images_owner_delete on storage.objects
for delete to authenticated
using (bucket_id = 'unknown-images' and
  (select auth.uid()) = 'c13fe782-329e-4fcf-ae48-a2fe5ee4ade1'::uuid);
commit;
notify pgrst, 'reload schema';
