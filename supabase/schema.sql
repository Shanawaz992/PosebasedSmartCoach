create table if not exists public.training_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise text not null,
  original_filename text not null,
  storage_path text not null unique,
  content_type text not null,
  file_size bigint not null check (file_size > 0),
  created_at timestamptz not null default now()
);

create index if not exists training_videos_user_created_idx
  on public.training_videos (user_id, created_at desc);

alter table public.training_videos enable row level security;
grant select, insert, delete on public.training_videos to authenticated;

drop policy if exists "Users can read their training video records" on public.training_videos;
create policy "Users can read their training video records"
  on public.training_videos for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their training video records" on public.training_videos;
create policy "Users can add their training video records"
  on public.training_videos for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their training video records" on public.training_videos;
create policy "Users can delete their training video records"
  on public.training_videos for delete to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'training-videos',
  'training-videos',
  false,
  104857600,
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska']
)
on conflict (id) do update
set public = false,
    file_size_limit = 104857600,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload their training videos" on storage.objects;
create policy "Users can upload their training videos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'training-videos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can read their training videos" on storage.objects;
create policy "Users can read their training videos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'training-videos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can delete their training videos" on storage.objects;
create policy "Users can delete their training videos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'training-videos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
