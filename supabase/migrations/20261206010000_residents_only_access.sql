-- Dorm spaces (e.g. SK Global House) only open to residents with a key card.
alter table public.spots drop constraint if exists spots_access_check;
alter table public.spots
  add constraint spots_access_check check (access in ('open', 'student_id', 'reservation', 'residents_only'));
