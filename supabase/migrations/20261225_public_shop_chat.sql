create or replace function public.get_public_shop_chat_data(p_shop_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
  select jsonb_build_object(
    'id', profile.id,
    'businessName', coalesce(left(nullif(btrim(profile.business_name), ''), 120), 'Shop'),
    'currency', profile.currency,
    'products', coalesce(
      (
        select jsonb_agg(catalog.product_data order by catalog.product_name)
        from (
          select
            product.name as product_name,
            jsonb_build_object(
              'name', left(product.name, 150),
              'category', left(product.category, 80),
              'description', left(coalesce(product.description, ''), 400),
              'price', product.price
            ) as product_data
          from public.products as product
          where product.user_id = profile.id
            and product.is_active = true
          order by product.name
          limit 100
        ) as catalog
      ),
      '[]'::jsonb
    )
  )
  from public.profiles as profile
  where profile.id = p_shop_id;
$function$;

revoke all on function public.get_public_shop_chat_data(uuid) from public;
grant execute on function public.get_public_shop_chat_data(uuid) to anon, authenticated;
