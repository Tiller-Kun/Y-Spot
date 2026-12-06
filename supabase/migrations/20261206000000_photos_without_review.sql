-- Shared photos go live straight away, with no team review. Faces are blurred
-- on the phone before upload (src/services/photoBlur.ts), so the bucket can be
-- public. To take a photo down, set its spot_photos.status to 'rejected' in
-- the dashboard; only 'approved' photos are listed.

-- The bucket, public now (also created here in case photo_uploads wasn't run).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('spot-photos', 'spot-photos', true, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update set public = true;

-- Uploads go under spots/<spot id>/ instead of pending/.
drop policy if exists "Anyone can upload a pending photo" on storage.objects;
drop policy if exists "Anyone can upload a spot photo" on storage.objects;
create policy "Anyone can upload a spot photo" on storage.objects
  for insert to anon
  with check (bucket_id = 'spot-photos' and (storage.foldername(name))[1] = 'spots');

-- New photos are approved, so "Anyone can read approved photos" shows them at once.
alter table public.spot_photos alter column status set default 'approved';
drop policy if exists "Anyone can submit a pending photo" on public.spot_photos;
drop policy if exists "Anyone can share a photo" on public.spot_photos;
create policy "Anyone can share a photo" on public.spot_photos
  for insert with check (status = 'approved');
