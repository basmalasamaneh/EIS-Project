-- Supabase Storage setup for user photos and incident media.
-- Run this in Supabase SQL Editor after 001_init.sql.

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = excluded.public;

do $$
begin
  create policy "Public read media"
  on storage.objects for select
  using (bucket_id = 'media');
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Service role can upload media"
  on storage.objects for insert
  with check (bucket_id = 'media');
exception when duplicate_object then null;
end $$;

create index if not exists idx_reports_status_created_at
on reports (status, created_at desc);

create index if not exists idx_reports_source_created_at
on reports (source, created_at desc);

create index if not exists idx_reports_user_id_created_at
on reports (user_id, created_at desc);
