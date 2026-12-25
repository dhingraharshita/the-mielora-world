-- Run this in the Supabase SQL Editor before connecting the website.
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), name text not null, category text not null,
 subcategory text, price numeric, description text, colours text, sizes text,
 image_url text, featured boolean default false, bestseller boolean default false,
 available boolean default true, created_at timestamptz default now()
);
create table if not exists public.enquiries (
 id text primary key, type text default 'Order', customer jsonb not null,
 items jsonb default '[]'::jsonb, total numeric default 0,
 status text default 'New Enquiry', notes text, created_at timestamptz default now()
);
create table if not exists public.reviews (
 id uuid primary key default gen_random_uuid(), name text not null,
 text text not null, created_at timestamptz default now()
);
create table if not exists public.site_settings (
 key text primary key, value jsonb not null
);
-- Enable RLS. Public visitors may read available products; only authenticated admins should write.
alter table public.products enable row level security;
alter table public.enquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.site_settings enable row level security;
create policy "Public can view available products" on public.products for select using (available = true);
create policy "Public can submit enquiries" on public.enquiries for insert with check (true);
create policy "Authenticated admins can view enquiries" on public.enquiries for select to authenticated using (true);
create policy "Authenticated admins can update enquiries" on public.enquiries for update to authenticated using (true) with check (true);
create policy "Public can view reviews" on public.reviews for select using (true);
create policy "Authenticated admins manage products" on public.products for all to authenticated using (true) with check (true);
create policy "Authenticated admins manage reviews" on public.reviews for all to authenticated using (true) with check (true);
create policy "Authenticated admins manage settings" on public.site_settings for all to authenticated using (true) with check (true);
-- Create a Storage bucket named product-images in Supabase. Keep it private or public according to your deployment needs.
