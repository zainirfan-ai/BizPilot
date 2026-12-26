create index if not exists idx_products_user_created_at
  on public.products (user_id, created_at desc);

create or replace function public.get_product_page(
  p_q text default '',
  p_category text default 'all',
  p_stock_filter text default 'all',
  p_sort text default 'newest',
  p_page integer default 1,
  p_page_size integer default 10
)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public
as $function$
  with settings as (
    select
      lower(btrim(coalesce(p_q, ''))) as q,
      coalesce(nullif(p_category, ''), 'all') as category,
      coalesce(p_stock_filter, 'all') as stock_filter,
      coalesce(p_sort, 'newest') as sort,
      greatest(coalesce(p_page, 1), 1) as requested_page,
      least(greatest(coalesce(p_page_size, 10), 1), 100) as page_size
  ),
  filtered as (
    select product.*
    from public.products as product
    cross join settings
    where product.user_id = auth.uid()
      and (settings.category = 'all' or product.category = settings.category)
      and (
        settings.q = ''
        or position(settings.q in lower(product.name)) > 0
        or position(settings.q in lower(coalesce(product.sku, ''))) > 0
        or position(settings.q in lower(coalesce(product.category, ''))) > 0
      )
      and case settings.stock_filter
        when 'in' then product.stock > product.low_stock_threshold
        when 'low' then product.stock > 0 and product.stock <= product.low_stock_threshold
        when 'out' then product.stock = 0
        else true
      end
  ),
  totals as (
    select count(*)::integer as total from filtered
  ),
  pagination as (
    select
      totals.total,
      settings.page_size,
      least(
        settings.requested_page,
        greatest(1, ceil(totals.total::numeric / settings.page_size)::integer)
      ) as page,
      greatest(1, ceil(totals.total::numeric / settings.page_size)::integer) as total_pages
    from totals
    cross join settings
  )
  select jsonb_build_object(
    'items',
    coalesce(
      (
        select jsonb_agg(to_jsonb(page_rows))
        from (
          select filtered.*
          from filtered
          cross join settings
          order by
            case when settings.sort = 'name' then filtered.name end asc nulls last,
            case when settings.sort = 'price_asc' then filtered.price end asc nulls last,
            case when settings.sort = 'price_desc' then filtered.price end desc nulls last,
            case when settings.sort = 'stock_asc' then filtered.stock end asc nulls last,
            filtered.created_at desc,
            filtered.id asc
          limit (select page_size from pagination)
          offset (
            (select page - 1 from pagination) *
            (select page_size from pagination)
          )
        ) as page_rows
      ),
      '[]'::jsonb
    ),
    'categories',
    coalesce(
      (
        select jsonb_agg(category_rows.category order by category_rows.category)
        from (
          select distinct product.category
          from public.products as product
          where product.user_id = auth.uid()
            and product.category is not null
            and btrim(product.category) <> ''
        ) as category_rows
      ),
      '[]'::jsonb
    ),
    'total', pagination.total,
    'page', pagination.page,
    'pageSize', pagination.page_size,
    'totalPages', pagination.total_pages
  )
  from pagination;
$function$;

revoke all on function public.get_product_page(text, text, text, text, integer, integer)
  from public, anon;
grant execute on function public.get_product_page(text, text, text, text, integer, integer)
  to authenticated;
