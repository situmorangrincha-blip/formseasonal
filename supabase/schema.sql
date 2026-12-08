-- Jalankan sekali di Supabase > SQL Editor
create table if not exists public.seasonal_answers (
  salesman_id text not null,
  customer_id text not null,
  answer      text not null check (answer in ('bisa', 'tidak')),
  updated_at  timestamptz not null default now(),
  primary key (salesman_id, customer_id)
);

-- Akses hanya lewat server (service role). Tanpa policy = anon key tidak bisa baca/tulis.
alter table public.seasonal_answers enable row level security;
