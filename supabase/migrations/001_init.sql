-- ============================================================
-- Signage Control Panel — Database Schema
-- Jalankan SQL ini di Supabase SQL Editor atau via CLI migration
-- ============================================================

-- Tabel wajib: devices
create table if not exists devices (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  lokasi text not null,
  status text not null default 'offline' check (status in ('online', 'offline')),
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

-- Tabel wajib: contents
create table if not exists contents (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  tipe text not null check (tipe in ('image', 'video', 'text')),
  payload_url text not null,
  created_at timestamptz not null default now()
);

-- Tabel pendukung auth: admins (bonus — JWT)
create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Tabel pendukung playlist: playlists (bonus)
create table if not exists playlists (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references devices(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Tabel pendukung playlist: playlist_items (bonus)
create table if not exists playlist_items (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  content_id uuid not null references contents(id) on delete cascade,
  urutan integer not null default 0,
  durasi_detik integer not null default 10
);

-- Ensure column exists if table was created previously
alter table playlist_items add column if not exists durasi_detik integer not null default 10;

-- Index untuk performa query
create index if not exists idx_playlists_device_id on playlists(device_id);
create index if not exists idx_playlist_items_playlist_id on playlist_items(playlist_id);
create index if not exists idx_playlist_items_content_id on playlist_items(content_id);
create index if not exists idx_devices_status on devices(status);

-- Seed admin account
-- Password: admin123 (bcrypt hash)
-- GANTI PASSWORD INI DI PRODUCTION!
insert into admins (email, password_hash) values (
  'admin@signage.local',
  '$2b$10$8KzaNdKIMyOkASCekDOzUuTMU0bKMqyxm4/QwRW4MKVZGh0VCfGXa'
) on conflict (email) do nothing;

-- Buat bucket storage untuk content files
-- Jalankan di Supabase Dashboard → Storage → Create Bucket:
--   Nama: content-files
--   Public: true (untuk public read access)
-- Atau gunakan SQL berikut (hanya berfungsi jika extension storage aktif):
-- insert into storage.buckets (id, name, public) values ('content-files', 'content-files', true);
