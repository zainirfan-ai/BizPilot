-- BizPilot Database Schema (Supabase PostgreSQL)
-- Paste this entire file into the Supabase SQL Editor and run once.

create extension if not exists pgcrypto;

-- ============================================================
-- 1. TABLES
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  business_name text,
  currency text not null default 'PKR',
  theme text not null default 'creamy',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  sku text,
  category text,
  description text,
  price numeric(12,2) not null check (price >= 0),
  cost numeric(12,2) not null default 0 check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  order_number bigint generated always as identity,
  status text not null default 'pending' check (status in ('pending','paid','shipped','delivered','cancelled')),
  total numeric(12,2) not null default 0,
  notes text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.products add column if not exists is_demo boolean not null default false;
alter table public.customers add column if not exists is_demo boolean not null default false;
alter table public.orders add column if not exists is_demo boolean not null default false;

-- ============================================================
-- 2. INDEXES
-- ============================================================

create index if not exists idx_products_user_id on public.products(user_id);
create index if not exists idx_customers_user_id on public.customers(user_id);
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_created_at on public.orders(created_at);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_chat_conversations_user_id on public.chat_conversations(user_id);
create index if not exists idx_chat_messages_user_id on public.chat_messages(user_id);
create index if not exists idx_chat_messages_conv_created on public.chat_messages(conversation_id, created_at);
create index if not exists idx_contact_messages_created_at on public.contact_messages(created_at);

-- ============================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Products policies
drop policy if exists "products_select_own" on public.products;
create policy "products_select_own" on public.products
  for select using (user_id = auth.uid());

drop policy if exists "products_insert_own" on public.products;
create policy "products_insert_own" on public.products
  for insert with check (user_id = auth.uid());

drop policy if exists "products_update_own" on public.products;
create policy "products_update_own" on public.products
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "products_delete_own" on public.products;
create policy "products_delete_own" on public.products
  for delete using (user_id = auth.uid());

-- Customers policies
drop policy if exists "customers_select_own" on public.customers;
create policy "customers_select_own" on public.customers
  for select using (user_id = auth.uid());

drop policy if exists "customers_insert_own" on public.customers;
create policy "customers_insert_own" on public.customers
  for insert with check (user_id = auth.uid());

drop policy if exists "customers_update_own" on public.customers;
create policy "customers_update_own" on public.customers
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "customers_delete_own" on public.customers;
create policy "customers_delete_own" on public.customers
  for delete using (user_id = auth.uid());

-- Orders policies
drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own" on public.orders
  for select using (user_id = auth.uid());

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own" on public.orders
  for insert with check (user_id = auth.uid());

drop policy if exists "orders_update_own" on public.orders;
create policy "orders_update_own" on public.orders
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "orders_delete_own" on public.orders;
create policy "orders_delete_own" on public.orders
  for delete using (user_id = auth.uid());

-- Order items policies (scoped via parent order)
drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "order_items_insert_own" on public.order_items;
create policy "order_items_insert_own" on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "order_items_update_own" on public.order_items;
create policy "order_items_update_own" on public.order_items
  for update using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "order_items_delete_own" on public.order_items;
create policy "order_items_delete_own" on public.order_items
  for delete using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

-- Chat conversations policies
drop policy if exists "chat_conversations_select_own" on public.chat_conversations;
create policy "chat_conversations_select_own" on public.chat_conversations
  for select using (user_id = auth.uid());

drop policy if exists "chat_conversations_insert_own" on public.chat_conversations;
create policy "chat_conversations_insert_own" on public.chat_conversations
  for insert with check (user_id = auth.uid());

drop policy if exists "chat_conversations_update_own" on public.chat_conversations;
create policy "chat_conversations_update_own" on public.chat_conversations
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "chat_conversations_delete_own" on public.chat_conversations;
create policy "chat_conversations_delete_own" on public.chat_conversations
  for delete using (user_id = auth.uid());


-- Chat messages policies
drop policy if exists "chat_messages_select_own" on public.chat_messages;
create policy "chat_messages_select_own" on public.chat_messages
  for select using (user_id = auth.uid());

drop policy if exists "chat_messages_insert_own" on public.chat_messages;
create policy "chat_messages_insert_own" on public.chat_messages
  for insert with check (user_id = auth.uid());

drop policy if exists "chat_messages_update_own" on public.chat_messages;
create policy "chat_messages_update_own" on public.chat_messages
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "chat_messages_delete_own" on public.chat_messages;
create policy "chat_messages_delete_own" on public.chat_messages
  for delete using (user_id = auth.uid());

-- Contact messages policies (public contact form insert only)
drop policy if exists "contact_messages_insert_public" on public.contact_messages;
create policy "contact_messages_insert_public" on public.contact_messages
  for insert
  to anon, authenticated
  with check (length(trim(name)) >= 2 and length(trim(email)) >= 3 and length(trim(message)) >= 10);

-- ============================================================
-- 4. TRIGGER: CREATE PROFILE ON SIGNUP
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, business_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'business_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, business_name)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'business_name', '')
from auth.users u
on conflict (id) do nothing;

-- ============================================================
-- 5. RPC: TRANSACTIONAL ORDER CREATION & CANCELLATION
-- ============================================================

create or replace function public.create_order(
  p_customer_id uuid,
  p_notes text,
  p_items jsonb
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_order_id uuid;
  v_total numeric := 0;
  v_item jsonb;
  v_product record;
  v_qty integer;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  if p_customer_id is not null then
    perform 1 from public.customers
    where id = p_customer_id and user_id = auth.uid();
    if not found then
      raise exception 'Customer not found';
    end if;
  end if;

  insert into public.orders (user_id, customer_id, notes, status, total)
  values (auth.uid(), p_customer_id, p_notes, 'pending', 0)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantity must be greater than zero';
    end if;

    select * into v_product
      from public.products
      where id = (v_item->>'product_id')::uuid and user_id = auth.uid()
      for update;

    if not found then
      raise exception 'Product not found';
    end if;

    if v_product.stock < v_qty then
      raise exception 'Not enough stock for %', v_product.name;
    end if;

    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
    values (v_order_id, v_product.id, v_product.name, v_qty, v_product.price);

    update public.products
      set stock = stock - v_qty, updated_at = now()
      where id = v_product.id;

    v_total := v_total + v_product.price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

create or replace function public.cancel_order(
  p_order_id uuid
) returns void
language plpgsql
security invoker
as $$
declare
  v_order record;
  v_item record;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_order
    from public.orders
    where id = p_order_id and user_id = auth.uid()
    for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Order is already cancelled';
  end if;

  update public.orders
    set status = 'cancelled'
    where id = p_order_id;

  for v_item in
    select product_id, quantity
    from public.order_items
    where order_id = p_order_id and product_id is not null
  loop
    update public.products
      set stock = stock + v_item.quantity, updated_at = now()
      where id = v_item.product_id and user_id = auth.uid();
  end loop;
end;
$$;

-- Explicit API grants; row-level security continues to control authenticated access.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.profiles,
  public.products,
  public.customers,
  public.orders,
  public.order_items,
  public.chat_conversations,
  public.chat_messages
to authenticated;
grant usage, select on sequence public.orders_order_number_seq to authenticated;
grant insert on table public.contact_messages to anon, authenticated;
grant execute on function public.create_order(uuid, text, jsonb) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
