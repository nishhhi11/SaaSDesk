-- ============================================================================
-- SaaSDesk Initial PostgreSQL Schema & Row Level Security (RLS)
-- Phase 2: Supabase Project Setup & Database Design
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Enums
do $$ begin
  create type public.user_role as enum ('customer', 'support_agent', 'support_head', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.user_status as enum ('active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_priority as enum ('Critical', 'High', 'Medium', 'Low');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum (
    'New',
    'Open',
    'Assigned',
    'In progress',
    'Pending customer',
    'Resolved',
    'Closed',
    'Reopened'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_source as enum ('web', 'email');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sla_state as enum ('On track', 'At risk', 'Breached', 'Met');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.article_status as enum ('Draft', 'Published');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.automation_delivery_status as enum ('Sent', 'Skipped', 'Failed');
exception when duplicate_object then null; end $$;

-- 2. Tables
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  company text not null,
  plan text not null default 'Starter',
  status text not null default 'Active',
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.user_role not null default 'customer',
  status public.user_status not null default 'active',
  customer_id uuid references public.customers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.priority_configs (
  id uuid primary key default gen_random_uuid(),
  name public.ticket_priority not null unique,
  first_response_minutes integer not null check (first_response_minutes > 0),
  resolution_minutes integer not null check (resolution_minutes > 0),
  description text not null,
  updated_at timestamptz not null default now()
);

create sequence if not exists public.ticket_code_seq start with 1043;

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  subject text not null,
  description text not null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  company text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  assigned_to uuid references public.profiles(id) on delete set null,
  assignee_name text not null default 'Unassigned',
  priority public.ticket_priority not null default 'Medium',
  status public.ticket_status not null default 'Open',
  source public.ticket_source not null default 'web',
  external_message_id text unique,
  sla_state public.sla_state not null default 'On track',
  sla_started_at timestamptz not null default now(),
  first_response_due_at timestamptz not null,
  resolution_due_at timestamptz not null,
  first_responded_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tickets_status on public.tickets(status);
create index if not exists idx_tickets_priority on public.tickets(priority);
create index if not exists idx_tickets_customer_id on public.tickets(customer_id);
create index if not exists idx_tickets_assigned_to on public.tickets(assigned_to);
create index if not exists idx_tickets_sla_state on public.tickets(sla_state);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_role text not null,
  body text not null,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_ticket_messages_ticket_id on public.ticket_messages(ticket_id);

create table if not exists public.kb_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  category text not null,
  description text not null,
  content text not null default '',
  status public.article_status not null default 'Draft',
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default 'Support Team',
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_kb_articles_status on public.kb_articles(status);

create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  daily_report_time text not null default '09:00',
  notifications_mode text not null default 'Demonstration — in-app only',
  sla_clock_mode text not null default 'Calendar time',
  default_email_priority public.ticket_priority not null default 'Medium',
  updated_at timestamptz not null default now()
);

create table if not exists public.automation_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  ticket_id uuid references public.tickets(id) on delete set null,
  ticket_code text,
  payload jsonb not null default '{}'::jsonb,
  delivery_status public.automation_delivery_status not null default 'Skipped',
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_automation_events_created_at on public.automation_events(created_at desc);

-- 3. Triggers & Helper Functions
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_priority_configs_updated_at on public.priority_configs;
create trigger trg_priority_configs_updated_at
  before update on public.priority_configs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tickets_updated_at on public.tickets;
create trigger trg_tickets_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_kb_articles_updated_at on public.kb_articles;
create trigger trg_kb_articles_updated_at
  before update on public.kb_articles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_app_settings_updated_at on public.app_settings;
create trigger trg_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

create or replace function public.assign_ticket_code()
returns trigger
language plpgsql
as $$
begin
  if new.ticket_code is null or new.ticket_code = '' then
    new.ticket_code := 'SD-' || nextval('public.ticket_code_seq')::text;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tickets_assign_code on public.tickets;
create trigger trg_tickets_assign_code
  before insert on public.tickets
  for each row execute function public.assign_ticket_code();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  matched_customer_id uuid;
begin
  select id into matched_customer_id
  from public.customers
  where lower(email) = lower(new.email)
  limit 1;

  insert into public.profiles (id, full_name, email, role, customer_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    'customer',
    matched_customer_id
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_customer_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select customer_id from public.profiles where id = auth.uid();
$$;

-- 4. Row Level Security (RLS)
alter table public.customers enable row level security;
alter table public.profiles enable row level security;
alter table public.priority_configs enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.kb_articles enable row level security;
alter table public.app_settings enable row level security;
alter table public.automation_events enable row level security;

-- Customers policies
create policy "Staff and admins can view customers"
  on public.customers for select
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

create policy "Customers can view own company record"
  on public.customers for select
  using (id = public.current_user_customer_id());

create policy "Admins can manage customers"
  on public.customers for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "Staff heads and admins can view all profiles"
  on public.profiles for select
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_user_role());

create policy "Admins can manage all profiles"
  on public.profiles for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Priority configs policies
create policy "Authenticated users can view priority configs"
  on public.priority_configs for select
  using (auth.uid() is not null);

create policy "Admins can manage priority configs"
  on public.priority_configs for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Tickets policies
create policy "Customers can view own tickets"
  on public.tickets for select
  using (
    public.current_user_role() = 'customer'
    and (created_by = auth.uid() or customer_id = public.current_user_customer_id())
  );

create policy "Customers can create own tickets"
  on public.tickets for insert
  with check (
    public.current_user_role() = 'customer'
    and created_by = auth.uid()
  );

create policy "Support staff and admins can view all tickets"
  on public.tickets for select
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

create policy "Support staff and admins can insert and update tickets"
  on public.tickets for insert
  with check (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

create policy "Support staff and admins can update tickets"
  on public.tickets for update
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'))
  with check (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

-- Ticket messages policies
create policy "Customers can view non-internal messages on own tickets"
  on public.ticket_messages for select
  using (
    public.current_user_role() = 'customer'
    and is_internal = false
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id
        and (t.created_by = auth.uid() or t.customer_id = public.current_user_customer_id())
    )
  );

create policy "Customers can reply to own tickets"
  on public.ticket_messages for insert
  with check (
    public.current_user_role() = 'customer'
    and is_internal = false
    and sender_id = auth.uid()
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id
        and (t.created_by = auth.uid() or t.customer_id = public.current_user_customer_id())
    )
  );

create policy "Support staff and admins can manage ticket messages"
  on public.ticket_messages for all
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'))
  with check (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

-- Knowledge base policies
create policy "Authenticated users can read published KB articles"
  on public.kb_articles for select
  using (status = 'Published' and auth.uid() is not null);

create policy "Support staff and admins can manage KB articles"
  on public.kb_articles for all
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'))
  with check (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

-- App settings policies
create policy "Staff and admins can view app settings"
  on public.app_settings for select
  using (public.current_user_role() in ('support_agent', 'support_head', 'admin'));

create policy "Admins can update app settings"
  on public.app_settings for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Automation events policies
create policy "Support head and admins can view automation events"
  on public.automation_events for select
  using (public.current_user_role() in ('support_head', 'admin'));

create policy "Admins can manage automation events"
  on public.automation_events for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
