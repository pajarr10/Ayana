-- Jalankan di Supabase: Dashboard > SQL Editor > New query > paste semua ini > Run
-- Aman dijalankan ulang (pakai "if not exists"), jadi kalau kamu sudah pernah
-- menjalankan versi sebelumnya, tinggal jalankan file ini lagi untuk update.

create table if not exists public.settings (
  id int primary key default 1,
  site_name text not null default 'Ayana Market',
  theme text not null default 'pink',
  glass_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint single_row check (id = 1)
);

alter table public.settings add column if not exists glass_enabled boolean not null default false;

-- Kategori custom yang diketik admin sendiri (bukan dari pilihan bawaan),
-- disimpan di sini biar kesimpen permanen dan tetap ada di semua perangkat
-- yang login, bukan cuma di satu browser.
alter table public.settings add column if not exists custom_categories jsonb not null default '[]'::jsonb;

insert into public.settings (id, site_name, theme)
values (1, 'Ayana Market', 'pink')
on conflict (id) do nothing;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  app_name text not null,
  price numeric not null default 0,
  purchase_date date not null,
  duration_days int not null default 30,
  category text not null default 'normal',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Kolom tambahan: logo aplikasi dan screenshot login (disimpan sebagai data URL,
-- jadi tidak perlu bikin bucket storage terpisah untuk demo/pemakaian ringan).
alter table public.subscriptions add column if not exists icon_data_url text;
alter table public.subscriptions add column if not exists ss_login_url text;

-- Jam pas langganan dianggap habis (bukan cuma tanggalnya), format "HH:MM".
-- Default jam 23:59 biar langganan lama (belum punya kolom ini) tetap
-- dianggap habis di akhir hari seperti biasa.
alter table public.subscriptions add column if not exists expire_time text not null default '23:59';

-- Kolom lama "ss_login" (boolean toggle) sudah tidak dipakai lagi, digantikan
-- ss_login_url (ada isinya = sudah upload). Baris ini aman walau kolomnya
-- sudah tidak ada.
alter table public.subscriptions drop column if exists ss_login;

alter table public.settings enable row level security;
alter table public.subscriptions enable row level security;

-- Baca settings dibuka buat siapa aja (termasuk yang belum login), karena
-- halaman login perlu nampilin nama toko/tema/glass sebelum admin masuk.
-- Isinya cuma nama toko & pilihan tampilan, bukan data sensitif, jadi aman.
drop policy if exists "authenticated read settings" on public.settings;
drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings
  for select using (true);

drop policy if exists "authenticated write settings" on public.settings;
create policy "authenticated write settings" on public.settings
  for update using (auth.role() = 'authenticated');

drop policy if exists "authenticated all subscriptions" on public.subscriptions;
create policy "authenticated all subscriptions" on public.subscriptions
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
