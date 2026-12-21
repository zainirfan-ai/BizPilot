-- BizPilot Demo Seed Script
-- Run this in the Supabase SQL Editor AFTER signing up your user account.
-- Replace 'REPLACE_WITH_MY_EMAIL' with your signup email (or leave as-is to seed the first user).

do $$
declare
  v_uid uuid;
  v_p_ids uuid[];
  v_c_ids uuid[];
  v_o_id uuid;
  v_idx int;
  v_prod_idx int;
  v_cust_idx int;
  v_qty int;
  v_price numeric;
  v_total numeric;
  v_status text;
  v_created timestamptz;
  v_statuses text[] := array['delivered','delivered','delivered','paid','shipped','pending','cancelled'];
begin
  select id into v_uid from auth.users where email = 'REPLACE_WITH_MY_EMAIL' limit 1;
  if v_uid is null then
    select id into v_uid from auth.users order by created_at asc limit 1;
  end if;

  if v_uid is null then
    raise exception 'No user found in auth.users. Sign up first, then run seed.sql.';
  end if;

  -- Insert 15 realistic products across 4 categories (including low and out-of-stock)
  with inserted_products as (
    insert into public.products (user_id, name, sku, category, description, price, cost, stock, low_stock_threshold, is_active)
    values
      (v_uid, 'Oud Royal Eau de Parfum 100ml', 'PRF-001', 'Perfumes', 'Long-lasting woody oud fragrance', 4500, 2600, 24, 5, true),
      (v_uid, 'Rose Musk Attar 12ml', 'PRF-002', 'Perfumes', 'Alcohol-free concentrated floral attar', 1800, 900, 3, 5, true),
      (v_uid, 'Amber Breeze Mist 150ml', 'PRF-003', 'Perfumes', 'Light everyday body mist', 1450, 750, 0, 5, true),
      (v_uid, 'Citrus Bloom EDT 50ml', 'PRF-004', 'Perfumes', 'Fresh bergamot and jasmine', 2900, 1650, 18, 5, true),
      (v_uid, 'Peshawari Classic Chappal', 'SND-001', 'Sandals', 'Handcrafted leather sole sandal', 3800, 2200, 14, 4, true),
      (v_uid, 'Summer Strappy Flat Sandals', 'SND-002', 'Sandals', 'Soft cushioned everyday wear', 2200, 1200, 2, 5, true),
      (v_uid, 'Velvet Kolhapuri Slip-On', 'SND-003', 'Sandals', 'Festive embroidered flats', 2650, 1450, 19, 5, true),
      (v_uid, 'Quilted Crossbody Tote', 'BAG-001', 'Bags', 'Faux leather shoulder bag with zip', 4200, 2400, 11, 4, true),
      (v_uid, 'Canvas Everyday Backpack', 'BAG-002', 'Bags', 'Water-resistant commuter backpack', 3400, 1950, 4, 5, true),
      (v_uid, 'Evening Pearl Clutch', 'BAG-003', 'Bags', 'Formal wedding clutch with chain', 2800, 1500, 16, 4, true),
      (v_uid, 'Mini Cardholder Wallet', 'BAG-004', 'Bags', 'Slim 6-slot pocket wallet', 1200, 600, 32, 6, true),
      (v_uid, 'Silk Floral Hijab Scarf', 'ACC-001', 'Accessories', 'Breathable printed chiffon-silk', 1350, 680, 28, 6, true),
      (v_uid, 'Gold-Plated Hoop Earrings', 'ACC-002', 'Accessories', 'Hypoallergenic everyday hoops', 950, 400, 0, 5, true),
      (v_uid, 'Classic Tortoise Sunglasses', 'ACC-003', 'Accessories', 'UV400 polarized lenses', 1900, 950, 15, 5, true),
      (v_uid, 'Braided Leather Belt', 'ACC-004', 'Accessories', 'Adjustable casual belt', 1600, 820, 4, 5, true)
    returning id
  )
  select array_agg(id) into v_p_ids from inserted_products;

  -- Insert 10 Pakistani-style customers
  with inserted_customers as (
    insert into public.customers (user_id, name, phone, email, address, notes)
    values
      (v_uid, 'Ayesha Siddiqui', '+92 300 4128901', 'ayesha.s@example.com', 'Gulberg III, Lahore', 'Prefers floral perfumes'),
      (v_uid, 'Bilal Ahmed', '+92 321 9845120', 'bilal.ahmed@example.com', 'DHA Phase 5, Karachi', 'Repeat gift buyer'),
      (v_uid, 'Fatima Tariq', '+92 333 5512340', 'fatima.t@example.com', 'F-10 Markaz, Islamabad', 'Size 38 sandals'),
      (v_uid, 'Usman Farooq', '+92 345 7781234', null, 'Model Town, Lahore', 'Cash on delivery'),
      (v_uid, 'Zainab Raza', '+92 301 6623490', 'zainab.raza@example.com', 'Clifton Block 4, Karachi', 'VIP customer'),
      (v_uid, 'Hamza Malik', '+92 312 4490876', null, 'Bahria Town, Rawalpindi', null),
      (v_uid, 'Sana Javed', '+92 334 8812093', 'sana.j@example.com', 'Johar Town, Lahore', 'Likes neutral bags'),
      (v_uid, 'Omar Qureshi', '+92 302 1198345', null, 'Cantt, Multan', null),
      (v_uid, 'Hira Mansoor', '+92 322 7734129', 'hira.m@example.com', 'PECHS, Karachi', 'Orders monthly'),
      (v_uid, 'Saad Mahmood', '+92 315 9901234', null, 'Satellite Town, Gujranwala', null)
    returning id
  )
  select array_agg(id) into v_c_ids from inserted_customers;

  -- Insert 25 orders spread over the last 45 days with consistent totals
  for v_idx in 1..25 loop
    v_cust_idx := ((v_idx - 1) % array_length(v_c_ids, 1)) + 1;
    v_status := v_statuses[((v_idx - 1) % array_length(v_statuses, 1)) + 1];
    v_created := now() - ((v_idx * 1.7)::int || ' days')::interval;

    insert into public.orders (user_id, customer_id, status, total, notes, created_at)
    values (v_uid, v_c_ids[v_cust_idx], v_status, 0, 'Demo order #' || v_idx, v_created)
    returning id into v_o_id;

    v_total := 0;

    -- Item 1
    v_prod_idx := ((v_idx - 1) % array_length(v_p_ids, 1)) + 1;
    v_qty := ((v_idx % 3) + 1);
    select price into v_price from public.products where id = v_p_ids[v_prod_idx];
    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
    select v_o_id, id, name, v_qty, price from public.products where id = v_p_ids[v_prod_idx];
    v_total := v_total + (v_price * v_qty);

    -- Item 2 on even orders
    if v_idx % 2 = 0 then
      v_prod_idx := ((v_idx + 4) % array_length(v_p_ids, 1)) + 1;
      v_qty := 1;
      select price into v_price from public.products where id = v_p_ids[v_prod_idx];
      insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
      select v_o_id, id, name, v_qty, price from public.products where id = v_p_ids[v_prod_idx];
      v_total := v_total + (v_price * v_qty);
    end if;

    update public.orders set total = v_total where id = v_o_id;
  end loop;
end $$;
