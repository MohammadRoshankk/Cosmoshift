-- Cosmoshift AI Automation Dubai — Supabase Database Schema
-- Run this in your Supabase SQL Editor to create the leads and bookings tables.

create extension if not exists pgcrypto;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text not null,
  company text not null,
  message text,
  consent boolean not null default false,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  gclid text,
  fbclid text,
  fbp text,
  fbc text,
  event_id text,
  landing_page text,
  page_title text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  company text not null,
  notes text,
  booking_date date not null,
  time_slot text not null,
  timezone text not null default 'Asia/Dubai',
  gclid text,
  fbclid text,
  fbp text,
  fbc text,
  event_id text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  status text not null default 'confirmed',
  created_at timestamptz not null default now(),
  constraint bookings_unique_slot unique (booking_date, time_slot)
);

-- Add Meta Ads attribution columns idempotently for existing deployments
alter table public.leads add column if not exists fbclid text;
alter table public.leads add column if not exists fbp text;
alter table public.leads add column if not exists fbc text;
alter table public.leads add column if not exists event_id text;

alter table public.bookings add column if not exists fbclid text;
alter table public.bookings add column if not exists fbp text;
alter table public.bookings add column if not exists fbc text;
alter table public.bookings add column if not exists event_id text;

-- Enable Row Level Security (API routes use SUPABASE_SERVICE_ROLE_KEY on the server)
alter table public.leads enable row level security;
alter table public.bookings enable row level security;

-- Indexes for fast slot availability lookups & newest leads
create index if not exists idx_bookings_date on public.bookings (booking_date);
create index if not exists idx_leads_created_at on public.leads (created_at desc);


-- Distributed API Rate Limiting (atomic Postgres sliding window)
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 1,
  window_start timestamptz not null default now()
);

alter table public.rate_limits enable row level security;

create index if not exists idx_rate_limits_window_start
  on public.rate_limits (window_start);

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table(allowed boolean, remaining integer, reset_in integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_window_start timestamptz;
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(p_window_seconds, 1));
begin
  if random() < 0.02 then
    delete from public.rate_limits
    where window_start < v_now - interval '1 day';
  end if;

  insert into public.rate_limits as rl (key, count, window_start)
  values (p_key, 1, v_now)
  on conflict (key) do update
  set
    count = case
      when rl.window_start + v_window <= v_now then 1
      else rl.count + 1
    end,
    window_start = case
      when rl.window_start + v_window <= v_now then v_now
      else rl.window_start
    end
  returning rl.count, rl.window_start into v_count, v_window_start;

  allowed := v_count <= p_limit;
  remaining := greatest(p_limit - v_count, 0);
  reset_in := greatest(ceil(extract(epoch from (v_window_start + v_window - v_now)))::integer, 1);
  return next;
end;
$$;
