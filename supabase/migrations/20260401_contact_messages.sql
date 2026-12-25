-- BizPilot incremental migration
-- Run this in Supabase SQL Editor if your database was created before contact_messages was added.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created_at on public.contact_messages(created_at);

alter table public.contact_messages enable row level security;

-- Allow website visitors (anon) and signed-in users to submit the contact form.
drop policy if exists "contact_messages_insert_public" on public.contact_messages;
create policy "contact_messages_insert_public" on public.contact_messages
  for insert
  to anon, authenticated
  with check (length(trim(name)) >= 2 and length(trim(email)) >= 3 and length(trim(message)) >= 10);

-- No public select/update/delete policies. Reads/writes for admin should use SQL editor or a service-role backend.
