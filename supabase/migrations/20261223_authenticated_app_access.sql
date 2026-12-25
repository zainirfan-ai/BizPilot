-- Grant the authenticated API role access to BizPilot's tables and order RPCs.
-- Existing row-level security policies continue to enforce per-user access.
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

-- Backfill profiles for users created before the signup trigger was installed.
insert into public.profiles (id, full_name, business_name)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'business_name', '')
from auth.users u
on conflict (id) do nothing;
