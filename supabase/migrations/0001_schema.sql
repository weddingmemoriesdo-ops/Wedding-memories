-- =====================================================================
-- Wedding Memories — esquema completo (Fases 1 a 4)
-- Ejecutar en orden: 0001_schema.sql → 0002_security.sql → 0003_storage.sql
-- Montos: siempre en centavos (bigint) + código de moneda.
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type app_role        as enum ('owner', 'admin', 'editor', 'client');
create type currency_code   as enum ('DOP', 'USD');
create type inquiry_status  as enum ('new', 'contacted', 'call_scheduled', 'quoted', 'won', 'lost', 'spam');
create type booking_status  as enum ('requested', 'in_review', 'quoted', 'pre_reserved', 'confirmed', 'completed', 'cancelled', 'rejected');
create type quote_status    as enum ('draft', 'sent', 'accepted', 'expired', 'cancelled');
create type payment_kind    as enum ('deposit', 'balance', 'other');
create type payment_method  as enum ('transfer', 'cash', 'card_azul', 'card_cardnet', 'paypal', 'other');
create type payment_status  as enum ('pending', 'received', 'refunded', 'failed');
create type meeting_status  as enum ('scheduled', 'rescheduled', 'cancelled', 'completed');
create type document_type   as enum ('contract', 'quote', 'invoice', 'briefing', 'timeline', 'reference', 'other');
create type gallery_status  as enum ('draft', 'published', 'delivered', 'archived');
create type media_kind      as enum ('photo', 'video');
create type upload_status   as enum ('pending', 'uploaded', 'processing', 'ready', 'failed');
create type invitation_status as enum ('draft', 'preview', 'published', 'archived');
create type rsvp_response   as enum ('attending', 'declined');

-- updated_at automático
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Usuarios y ajustes
-- ---------------------------------------------------------------------
create table profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        app_role not null default 'client',
  full_name   text,
  email       citext,
  phone       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated before update on profiles for each row execute function set_updated_at();

-- Cada usuario nuevo de Supabase Auth obtiene un perfil con rol "client".
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', null))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create table settings (
  key         text primary key,
  value       jsonb,
  is_public   boolean not null default false,
  updated_at  timestamptz not null default now()
);
create trigger settings_updated before update on settings for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Clientes (parejas)
-- ---------------------------------------------------------------------
create table couples (
  id                  uuid primary key default gen_random_uuid(),
  slug                citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  partner_one_name    text not null,
  partner_two_name    text not null,
  email               citext not null,
  whatsapp            text,
  wedding_date        date,
  venue               text,
  city                text,
  country             text default 'República Dominicana',
  cover_image_path    text,
  preferred_currency  currency_code not null default 'USD',
  internal_notes      text,
  portal_enabled      boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index couples_wedding_date_idx on couples (wedding_date);
create trigger couples_updated before update on couples for each row execute function set_updated_at();

create table couple_members (
  couple_id   uuid not null references couples (id) on delete cascade,
  user_id     uuid not null references profiles (id) on delete cascade,
  member_role text not null default 'couple' check (member_role in ('couple', 'planner', 'family')),
  created_at  timestamptz not null default now(),
  primary key (couple_id, user_id)
);
create index couple_members_user_idx on couple_members (user_id);

-- ---------------------------------------------------------------------
-- Catálogo de servicios
-- ---------------------------------------------------------------------
create table services (
  id              uuid primary key default gen_random_uuid(),
  slug            citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null,
  tagline         text,
  description     text,
  includes        text[] not null default '{}',
  hero_media_path text,
  hero_media_kind media_kind,
  show_prices     boolean not null default false,
  is_active       boolean not null default false,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger services_updated before update on services for each row execute function set_updated_at();

create table service_packages (
  id              uuid primary key default gen_random_uuid(),
  service_id      uuid not null references services (id) on delete cascade,
  name            text not null,
  description     text,
  includes        text[] not null default '{}',
  hours           numeric(4,1),
  price_dop_cents bigint check (price_dop_cents >= 0),
  price_usd_cents bigint check (price_usd_cents >= 0),
  is_featured     boolean not null default false,
  is_active       boolean not null default true,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index service_packages_service_idx on service_packages (service_id);
create trigger service_packages_updated before update on service_packages for each row execute function set_updated_at();

create table service_addons (
  id              uuid primary key default gen_random_uuid(),
  service_id      uuid references services (id) on delete cascade, -- null = disponible para todos
  name            text not null,
  description     text,
  unit            text not null default 'flat' check (unit in ('flat', 'per_hour', 'per_unit')),
  price_dop_cents bigint check (price_dop_cents >= 0),
  price_usd_cents bigint check (price_usd_cents >= 0),
  is_active       boolean not null default true,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger service_addons_updated before update on service_addons for each row execute function set_updated_at();

create table service_faqs (
  id          uuid primary key default gen_random_uuid(),
  service_id  uuid not null references services (id) on delete cascade,
  question    text not null,
  answer      text not null,
  sort_order  int not null default 0
);

create table service_media (
  id            uuid primary key default gen_random_uuid(),
  service_id    uuid not null references services (id) on delete cascade,
  storage_path  text not null,
  kind          media_kind not null,
  alt           text,
  sort_order    int not null default 0
);

-- ---------------------------------------------------------------------
-- Portfolio
-- ---------------------------------------------------------------------
create table portfolio_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        citext not null unique,
  name        text not null,
  sort_order  int not null default 0
);

create table portfolio_projects (
  id            uuid primary key default gen_random_uuid(),
  slug          citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null,
  couple_names  text,
  location      text,
  event_date    date,
  summary       text,
  body          text,
  cover_path    text,
  category_id   uuid references portfolio_categories (id) on delete set null,
  is_published  boolean not null default false,
  is_featured   boolean not null default false,
  published_at  timestamptz,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger portfolio_projects_updated before update on portfolio_projects for each row execute function set_updated_at();

create table portfolio_media (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references portfolio_projects (id) on delete cascade,
  storage_path  text not null,
  kind          media_kind not null,
  tag           text check (tag in ('recap', 'behind_the_scenes', 'trend', 'moment', 'detail')),
  poster_path   text,
  width         int,
  height        int,
  alt           text,
  caption       text,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);
create index portfolio_media_project_idx on portfolio_media (project_id, sort_order);

create table testimonials (
  id            uuid primary key default gen_random_uuid(),
  couple_names  text not null,
  quote         text not null,
  project_id    uuid references portfolio_projects (id) on delete set null,
  is_published  boolean not null default false,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Leads (solicitudes del formulario)
-- ---------------------------------------------------------------------
create table inquiries (
  id                  uuid primary key default gen_random_uuid(),
  public_token        text not null unique default encode(gen_random_bytes(24), 'hex'),
  partner_one_name    text not null,
  partner_two_name    text not null,
  email               citext not null,
  whatsapp            text not null,
  wedding_date        date not null,
  venue               text,
  city                text,
  country             text,
  event_type          text not null default 'wedding',
  service_id          uuid references services (id) on delete set null,
  package_id          uuid references service_packages (id) on delete set null,
  addon_ids           uuid[] not null default '{}',
  coverage_start      time,
  coverage_end        time,
  estimated_hours     numeric(4,1),
  budget_range        text,
  preferred_currency  currency_code not null default 'USD',
  message             text,
  wants_call          boolean not null default false,
  consent             boolean not null check (consent),
  status              inquiry_status not null default 'new',
  assigned_to         uuid references profiles (id) on delete set null,
  couple_id           uuid references couples (id) on delete set null,
  source              text,
  ip_hash             text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index inquiries_status_idx on inquiries (status, created_at desc);
create index inquiries_ip_idx on inquiries (ip_hash, created_at desc);
create trigger inquiries_updated before update on inquiries for each row execute function set_updated_at();

create table inquiry_events (
  id          uuid primary key default gen_random_uuid(),
  inquiry_id  uuid not null references inquiries (id) on delete cascade,
  author_id   uuid references profiles (id) on delete set null,
  kind        text not null check (kind in ('note', 'status_change', 'email', 'call')),
  body        text not null,
  created_at  timestamptz not null default now()
);
create index inquiry_events_inquiry_idx on inquiry_events (inquiry_id, created_at);

-- ---------------------------------------------------------------------
-- Reservas, cotizaciones y pagos
-- ---------------------------------------------------------------------
create table bookings (
  id               uuid primary key default gen_random_uuid(),
  couple_id        uuid not null references couples (id) on delete restrict,
  inquiry_id       uuid references inquiries (id) on delete set null,
  service_id       uuid references services (id) on delete set null,
  package_id       uuid references service_packages (id) on delete set null,
  event_date       date not null,
  status           booking_status not null default 'requested',
  hold_expires_at  timestamptz,
  currency         currency_code not null default 'USD',
  notes            text,
  status_reason    text,
  confirmed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index bookings_date_idx on bookings (event_date, status);
create index bookings_couple_idx on bookings (couple_id);
create trigger bookings_updated before update on bookings for each row execute function set_updated_at();

create table booking_items (
  id                uuid primary key default gen_random_uuid(),
  booking_id        uuid not null references bookings (id) on delete cascade,
  description       text not null,
  quantity          numeric(8,2) not null default 1 check (quantity > 0),
  unit_price_cents  bigint not null check (unit_price_cents >= 0),
  total_cents       bigint generated always as ((quantity * unit_price_cents)::bigint) stored,
  source_package_id uuid references service_packages (id) on delete set null,
  source_addon_id   uuid references service_addons (id) on delete set null,
  sort_order        int not null default 0
);
create index booking_items_booking_idx on booking_items (booking_id);

create sequence quote_number_seq start 1001;
create table quotes (
  id               uuid primary key default gen_random_uuid(),
  booking_id       uuid not null references bookings (id) on delete cascade,
  number           text not null unique default ('WM-' || nextval('quote_number_seq')),
  currency         currency_code not null,
  subtotal_cents   bigint not null default 0,
  discount_cents   bigint not null default 0 check (discount_cents >= 0),
  total_cents      bigint generated always as (subtotal_cents - discount_cents) stored,
  deposit_cents    bigint not null default 0 check (deposit_cents >= 0),
  exchange_rate    numeric(12,4),
  valid_until      date,
  status           quote_status not null default 'draft',
  notes            text,
  document_path    text,
  sent_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger quotes_updated before update on quotes for each row execute function set_updated_at();

create table payments (
  id                uuid primary key default gen_random_uuid(),
  booking_id        uuid not null references bookings (id) on delete restrict,
  quote_id          uuid references quotes (id) on delete set null,
  kind              payment_kind not null,
  method            payment_method not null,
  status            payment_status not null default 'received',
  amount_cents      bigint not null check (amount_cents > 0),
  currency          currency_code not null,
  exchange_rate     numeric(12,4), -- si la moneda difiere de la de la reserva
  reference         text,
  receipt_path      text,
  paid_at           timestamptz not null default now(),
  recorded_by       uuid references profiles (id) on delete set null,
  provider_payload  jsonb,
  created_at        timestamptz not null default now()
);
create index payments_booking_idx on payments (booking_id);

-- Saldo por reserva, en la moneda de la reserva.
create view booking_balances with (security_invoker = true) as
select
  b.id as booking_id,
  b.currency,
  coalesce((select sum(i.total_cents) from booking_items i where i.booking_id = b.id), 0) as total_cents,
  coalesce((
    select sum(case when p.currency = b.currency then p.amount_cents
                    else round(p.amount_cents * coalesce(p.exchange_rate, 0))::bigint end)
    from payments p where p.booking_id = b.id and p.status = 'received'), 0) as paid_cents
from bookings b;

-- ---------------------------------------------------------------------
-- Agenda
-- ---------------------------------------------------------------------
create table meetings (
  id              uuid primary key default gen_random_uuid(),
  provider        text not null default 'calcom',
  external_uid    text not null unique,
  start_at        timestamptz not null,
  end_at          timestamptz not null,
  attendee_name   text,
  attendee_email  citext,
  reason          text,
  meeting_url     text,
  status          meeting_status not null default 'scheduled',
  inquiry_id      uuid references inquiries (id) on delete set null,
  raw             jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index meetings_start_idx on meetings (start_at);
create trigger meetings_updated before update on meetings for each row execute function set_updated_at();

create table blocked_dates (
  date        date primary key,
  reason      text,
  created_by  uuid references profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Documentos (Fase 2)
-- ---------------------------------------------------------------------
create table documents (
  id                 uuid primary key default gen_random_uuid(),
  couple_id          uuid not null references couples (id) on delete cascade,
  booking_id         uuid references bookings (id) on delete set null,
  type               document_type not null default 'other',
  title              text not null,
  storage_path       text not null unique, -- bucket "documents": {couple_id}/...
  mime               text,
  size_bytes         bigint,
  visible_to_couple  boolean not null default true,
  uploaded_by        uuid references profiles (id) on delete set null,
  created_at         timestamptz not null default now()
);
create index documents_couple_idx on documents (couple_id);

-- ---------------------------------------------------------------------
-- Entrega de contenido (Fase 2). Los archivos viven en Cloudflare R2.
-- ---------------------------------------------------------------------
create table galleries (
  id              uuid primary key default gen_random_uuid(),
  couple_id       uuid not null references couples (id) on delete cascade,
  slug            citext not null,
  title           text not null,
  description     text,
  cover_asset_id  uuid,
  status          gallery_status not null default 'draft',
  delivered_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (couple_id, slug)
);
create trigger galleries_updated before update on galleries for each row execute function set_updated_at();

create table gallery_folders (
  id          uuid primary key default gen_random_uuid(),
  gallery_id  uuid not null references galleries (id) on delete cascade,
  name        text not null,
  slug        citext not null,
  sort_order  int not null default 0,
  unique (gallery_id, slug)
);

create table media_assets (
  id                 uuid primary key default gen_random_uuid(),
  gallery_id         uuid not null references galleries (id) on delete cascade,
  folder_id          uuid references gallery_folders (id) on delete set null,
  r2_key             text not null unique,
  original_filename  text not null,
  kind               media_kind not null,
  mime               text not null,
  size_bytes         bigint not null,
  width              int,
  height             int,
  duration_seconds   numeric(8,2),
  orientation        text generated always as (
                       case when width is null or height is null then null
                            when height > width then 'vertical'
                            when width > height then 'horizontal'
                            else 'square' end) stored,
  variants           jsonb not null default '{}', -- {"thumb": "key", "web": "key", "poster": "key"}
  upload_status      upload_status not null default 'pending',
  sort_order         int not null default 0,
  created_by         uuid references profiles (id) on delete set null,
  created_at         timestamptz not null default now()
);
create index media_assets_gallery_idx on media_assets (gallery_id, folder_id, sort_order);
alter table galleries add constraint galleries_cover_fk
  foreign key (cover_asset_id) references media_assets (id) on delete set null;

create table share_links (
  id             uuid primary key default gen_random_uuid(),
  gallery_id     uuid not null references galleries (id) on delete cascade,
  folder_id      uuid references gallery_folders (id) on delete cascade,
  token_hash     text not null unique, -- sha256 del token; el token en claro nunca se guarda
  label          text,
  expires_at     timestamptz,
  allow_download boolean not null default true,
  password_hash  text,
  revoked_at     timestamptz,
  view_count     int not null default 0,
  created_by     uuid references profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

create table download_events (
  id             bigint generated always as identity primary key,
  asset_id       uuid references media_assets (id) on delete set null,
  gallery_id     uuid references galleries (id) on delete cascade,
  share_link_id  uuid references share_links (id) on delete set null,
  user_id        uuid references auth.users (id) on delete set null,
  is_zip         boolean not null default false,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Invitaciones digitales (Fase 3)
-- ---------------------------------------------------------------------
create table invitation_templates (
  id                  uuid primary key default gen_random_uuid(),
  slug                citext not null unique,
  name                text not null,
  style               text not null check (style in ('minimalista', 'romantica', 'editorial', 'moderna', 'clasica', 'destination')),
  description         text,
  preview_image_path  text,
  config              jsonb not null default '{}', -- tema + secciones por defecto
  schema_version      int not null default 1,
  is_active           boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger invitation_templates_updated before update on invitation_templates for each row execute function set_updated_at();

create table invitations (
  id            uuid primary key default gen_random_uuid(),
  couple_id     uuid not null references couples (id) on delete cascade,
  template_id   uuid references invitation_templates (id) on delete set null,
  slug          citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  config        jsonb not null default '{}',
  status        invitation_status not null default 'draft',
  preview_token text not null default encode(gen_random_bytes(16), 'hex'),
  rsvp_deadline date,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger invitations_updated before update on invitations for each row execute function set_updated_at();

create table guests (
  id              uuid primary key default gen_random_uuid(),
  invitation_id   uuid not null references invitations (id) on delete cascade,
  name            text not null,
  email           citext,
  phone           text,
  group_name      text,
  max_companions  int not null default 0 check (max_companions >= 0),
  invite_code     text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at      timestamptz not null default now()
);
create index guests_invitation_idx on guests (invitation_id);

create table rsvps (
  id             uuid primary key default gen_random_uuid(),
  invitation_id  uuid not null references invitations (id) on delete cascade,
  guest_id       uuid references guests (id) on delete set null,
  name           text not null,
  email          citext,
  response       rsvp_response not null,
  companions     int not null default 0 check (companions >= 0),
  dietary        text,
  answers        jsonb not null default '{}',
  message        text,
  created_at     timestamptz not null default now()
);
create index rsvps_invitation_idx on rsvps (invitation_id, created_at desc);

-- ---------------------------------------------------------------------
-- Sistema
-- ---------------------------------------------------------------------
create table notifications (
  id             uuid primary key default gen_random_uuid(),
  channel        text not null check (channel in ('email', 'whatsapp')),
  template       text not null,
  recipient      text not null,
  subject        text,
  related_table  text,
  related_id     uuid,
  status         text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  error          text,
  sent_at        timestamptz,
  created_at     timestamptz not null default now()
);
create index notifications_related_idx on notifications (related_table, related_id);

create table audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references profiles (id) on delete set null,
  action      text not null,
  table_name  text not null,
  record_id   uuid,
  diff        jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_record_idx on audit_log (table_name, record_id);

-- ---------------------------------------------------------------------
-- Reglas de negocio de reservas
-- ---------------------------------------------------------------------
-- Una solicitud NO reserva la fecha. Ocupan cupo:
--   * pre-reservas con hold vigente
--   * reservas confirmadas o completadas
create or replace function bookings_occupying(p_date date, p_exclude uuid)
returns int language sql stable as $$
  select count(*)::int from bookings
  where event_date = p_date
    and id <> coalesce(p_exclude, '00000000-0000-0000-0000-000000000000'::uuid)
    and (status in ('confirmed', 'completed')
         or (status = 'pre_reserved' and hold_expires_at > now()));
$$;

create or replace function setting_int(p_key text, p_default int)
returns int language sql stable as $$
  select coalesce((select (value #>> '{}')::int from settings where key = p_key), p_default);
$$;

create or replace function enforce_booking_rules() returns trigger
language plpgsql as $$
declare
  v_capacity int := setting_int('max_weddings_per_day', 1);
  v_hold_days int := setting_int('hold_days', 7);
  v_deposit_paid bigint;
begin
  if new.status in ('pre_reserved', 'confirmed')
     and (tg_op = 'INSERT' or old.status is distinct from new.status or old.event_date <> new.event_date) then

    if exists (select 1 from blocked_dates where date = new.event_date) then
      raise exception 'La fecha % está bloqueada en el calendario.', new.event_date using errcode = 'P0001';
    end if;

    if bookings_occupying(new.event_date, new.id) >= v_capacity then
      raise exception 'La fecha % ya alcanzó su capacidad (% boda(s) por día).', new.event_date, v_capacity
        using errcode = 'P0001';
    end if;
  end if;

  if new.status = 'pre_reserved' and new.hold_expires_at is null then
    new.hold_expires_at := now() + make_interval(days => v_hold_days);
  end if;

  if new.status = 'confirmed' and (tg_op = 'INSERT' or old.status <> 'confirmed') then
    select coalesce(sum(amount_cents), 0) into v_deposit_paid
      from payments where booking_id = new.id and status = 'received';
    if v_deposit_paid = 0 then
      raise exception 'Para confirmar la reserva primero registra el anticipo recibido.' using errcode = 'P0001';
    end if;
    new.confirmed_at := now();
    new.hold_expires_at := null;
  end if;

  return new;
end $$;

create trigger bookings_rules before insert or update on bookings
  for each row execute function enforce_booking_rules();

-- Libera pre-reservas vencidas. Programar con pg_cron (ver README).
create or replace function expire_booking_holds() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update bookings set status = 'quoted', status_reason = 'Pre-reserva vencida sin anticipo'
  where status = 'pre_reserved' and hold_expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- Ajustes iniciales (valores operativos, no contenido)
-- ---------------------------------------------------------------------
insert into settings (key, value, is_public) values
  ('max_weddings_per_day', '1', false),
  ('hold_days', '7', false),
  ('deposit_percent', '30', false),
  ('contact_email', 'null', true),
  ('contact_whatsapp', 'null', true),
  ('instagram_url', 'null', true),
  ('tiktok_url', 'null', true),
  ('hero_media_path', 'null', true),
  ('hero_media_kind', '"video"', true),
  ('calcom_link', 'null', true);
