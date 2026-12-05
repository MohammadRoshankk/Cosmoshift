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
