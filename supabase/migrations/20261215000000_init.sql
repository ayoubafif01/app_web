-- Schéma de l'app d'alertes de prix.
-- À coller dans Supabase > SQL Editor, puis « Run ».

-- 1. Profils (un par compte)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  stripe_customer_id text unique,
  created_at timestamptz not null default now()
);

-- Crée le profil automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Produits suivis (partagés entre utilisateurs)
create table if not exists public.products (
  id bigint generated always as identity primary key,
  marketplace text not null default 'www.amazon.fr',
  asin text not null,
  title text,
  image_url text,
  current_price numeric(10, 2),
  currency text default 'EUR',
  available boolean not null default true,
  lowest_price numeric(10, 2),
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (marketplace, asin)
);

-- 3. Alertes : « préviens-moi quand ce produit passe sous X € »
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete cascade,
  target_price numeric(10, 2) not null check (target_price > 0),
  active boolean not null default true,
  last_notified_at timestamptz,
  last_notified_price numeric(10, 2),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index if not exists alerts_product_active_idx on public.alerts (product_id) where active;

-- 4. Historique des prix
create table if not exists public.price_history (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  price numeric(10, 2) not null,
  checked_at timestamptz not null default now()
);
create index if not exists price_history_product_idx on public.price_history (product_id, checked_at desc);

-- 5. Sécurité : chaque utilisateur ne voit que ses données.
-- Les écritures passent par le serveur (clé secrète), après vérification.
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.alerts enable row level security;
alter table public.price_history enable row level security;

drop policy if exists "profil : lecture du sien" on public.profiles;
create policy "profil : lecture du sien" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "alertes : lecture des siennes" on public.alerts;
create policy "alertes : lecture des siennes" on public.alerts
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "produits : lecture" on public.products;
create policy "produits : lecture" on public.products
  for select to authenticated using (true);

drop policy if exists "historique : lecture" on public.price_history;
create policy "historique : lecture" on public.price_history
  for select to authenticated using (true);
