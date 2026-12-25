alter table public.products add column if not exists is_demo boolean not null default false;
alter table public.customers add column if not exists is_demo boolean not null default false;
alter table public.orders add column if not exists is_demo boolean not null default false;

create or replace function public.load_demo_data()
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_product_notebook uuid;
  v_product_bottle uuid;
  v_product_tote uuid;
  v_customer_one uuid;
  v_customer_two uuid;
  v_customer_three uuid;
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  perform 1 from public.profiles where id = v_user_id for update;
  if not found then
    raise exception 'User profile not found';
  end if;

  if exists (
    select 1 from public.products
    where user_id = v_user_id and is_demo
  ) then
    return false;
  end if;

  insert into public.products (
    user_id, name, sku, category, description, price, cost, stock,
    low_stock_threshold, is_active, is_demo
  ) values (
    v_user_id, 'Demo: Everyday notebook', 'DEMO-NOTEBOOK', 'Stationery',
    'Sample lined notebook', 12, 5, 10, 3, true, true
  ) returning id into v_product_notebook;

  insert into public.products (
    user_id, name, sku, category, description, price, cost, stock,
    low_stock_threshold, is_active, is_demo
  ) values (
    v_user_id, 'Demo: Stainless water bottle', 'DEMO-BOTTLE', 'Drinkware',
    'Sample insulated bottle', 24, 10, 8, 2, true, true
  ) returning id into v_product_bottle;

  insert into public.products (
    user_id, name, sku, category, description, price, cost, stock,
    low_stock_threshold, is_active, is_demo
  ) values (
    v_user_id, 'Demo: Canvas tote bag', 'DEMO-TOTE', 'Bags',
    'Sample everyday tote bag', 18, 7, 2, 3, true, true
  ) returning id into v_product_tote;

  insert into public.customers (user_id, name, email, is_demo)
  values (v_user_id, 'Demo Customer One', 'demo-one@example.com', true)
  returning id into v_customer_one;

  insert into public.customers (user_id, name, email, is_demo)
  values (v_user_id, 'Demo Customer Two', 'demo-two@example.com', true)
  returning id into v_customer_two;

  insert into public.customers (user_id, name, email, is_demo)
  values (v_user_id, 'Demo Customer Three', 'demo-three@example.com', true)
  returning id into v_customer_three;

  v_order_id := public.create_order(
    v_customer_one,
    'Demo order',
    jsonb_build_array(jsonb_build_object('product_id', v_product_notebook, 'quantity', 2))
  );
  update public.orders set is_demo = true, status = 'delivered' where id = v_order_id;

  v_order_id := public.create_order(
    v_customer_two,
    'Demo order',
    jsonb_build_array(jsonb_build_object('product_id', v_product_bottle, 'quantity', 1))
  );
  update public.orders set is_demo = true, status = 'paid' where id = v_order_id;

  v_order_id := public.create_order(
    v_customer_three,
    'Demo order',
    jsonb_build_array(jsonb_build_object('product_id', v_product_tote, 'quantity', 1))
  );
  update public.orders set is_demo = true, status = 'shipped' where id = v_order_id;

  v_order_id := public.create_order(
    v_customer_one,
    'Demo order',
    jsonb_build_array(jsonb_build_object('product_id', v_product_bottle, 'quantity', 1))
  );
  update public.orders set is_demo = true, status = 'pending' where id = v_order_id;

  return true;
end;
$$;

create or replace function public.remove_demo_data()
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_orders_removed integer;
  v_customers_removed integer;
  v_products_removed integer;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.orders where user_id = v_user_id and is_demo;
  get diagnostics v_orders_removed = row_count;

  delete from public.customers where user_id = v_user_id and is_demo;
  get diagnostics v_customers_removed = row_count;

  delete from public.products where user_id = v_user_id and is_demo;
  get diagnostics v_products_removed = row_count;

  return jsonb_build_object(
    'orders', v_orders_removed,
    'customers', v_customers_removed,
    'products', v_products_removed
  );
end;
$$;

revoke all on function public.load_demo_data() from public, anon;
revoke all on function public.remove_demo_data() from public, anon;
grant execute on function public.load_demo_data() to authenticated;
grant execute on function public.remove_demo_data() to authenticated;
