-- =====================================================================
-- Seguridad: funciones de rol + Row Level Security en TODAS las tablas.
-- Regla general: el equipo (owner/admin/editor) gestiona; cada pareja
-- solo lee lo suyo; el público solo lee contenido publicado.
-- Los formularios públicos (solicitudes, RSVP) se insertan desde el
-- servidor con la service_role tras validar, por eso no hay políticas
-- de insert para "anon".
-- =====================================================================

create or replace function current_role_name() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('owner', 'admin', 'editor'));
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('owner', 'admin'));
$$;

create or replace function is_couple_member(p_couple uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from couple_members m
    join couples c on c.id = m.couple_id
    where m.couple_id = p_couple and m.user_id = auth.uid() and c.portal_enabled
  );
$$;

-- Solo el owner puede cambiar roles (evita que alguien se auto-ascienda).
create or replace function protect_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and coalesce(current_role_name(), 'client') <> 'owner'
     and auth.uid() is not null then
    raise exception 'Solo el owner puede cambiar roles.';
  end if;
  return new;
end $$;
create trigger profiles_protect_role before update on profiles
  for each row execute function protect_role_change();

-- ---------------------------------------------------------------------
-- Activar RLS en todo
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','settings','couples','couple_members',
    'services','service_packages','service_addons','service_faqs','service_media',
    'portfolio_categories','portfolio_projects','portfolio_media','testimonials',
    'inquiries','inquiry_events','bookings','booking_items','quotes','payments',
    'meetings','blocked_dates','documents',
    'galleries','gallery_folders','media_assets','share_links','download_events',
    'invitation_templates','invitations','guests','rsvps',
    'notifications','audit_log'
  ] loop
    execute format('alter table %I enable row level security', t);
    -- Sin FORCE: el dueño de las tablas (SQL Editor y funciones internas) no queda bloqueado.
    -- La web siempre entra como anon/authenticated, así que RLS sigue aplicándose a todos.
    -- El equipo tiene acceso completo a cada tabla.
    execute format('create policy staff_all on %I for all to authenticated using (is_staff()) with check (is_staff())', t);
  end loop;
end $$;

-- Pagos, ajustes y auditoría: editores solo leen; owner/admin escriben.
drop policy staff_all on payments;
create policy staff_read on payments for select to authenticated using (is_staff());
create policy admin_write on payments for all to authenticated using (is_admin()) with check (is_admin());

drop policy staff_all on settings;
create policy staff_read on settings for select to authenticated using (is_staff());
create policy admin_write on settings for all to authenticated using (is_admin()) with check (is_admin());
create policy public_read on settings for select to anon, authenticated using (is_public);

drop policy staff_all on audit_log;
create policy admin_read on audit_log for select to authenticated using (is_admin());

-- ---------------------------------------------------------------------
-- Perfiles
-- ---------------------------------------------------------------------
create policy self_read on profiles for select to authenticated using (id = auth.uid());
create policy self_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------
-- Contenido público
-- ---------------------------------------------------------------------
create policy public_read on services for select to anon, authenticated using (is_active);
create policy public_read on service_packages for select to anon, authenticated
  using (is_active and exists (select 1 from services s where s.id = service_id and s.is_active));
create policy public_read on service_addons for select to anon, authenticated using (is_active);
create policy public_read on service_faqs for select to anon, authenticated
  using (exists (select 1 from services s where s.id = service_id and s.is_active));
create policy public_read on service_media for select to anon, authenticated
  using (exists (select 1 from services s where s.id = service_id and s.is_active));

create policy public_read on portfolio_categories for select to anon, authenticated using (true);
create policy public_read on portfolio_projects for select to anon, authenticated using (is_published);
create policy public_read on portfolio_media for select to anon, authenticated
  using (exists (select 1 from portfolio_projects p where p.id = project_id and p.is_published));
create policy public_read on testimonials for select to anon, authenticated using (is_published);

create policy public_read on invitation_templates for select to anon, authenticated using (is_active);
create policy public_read on invitations for select to anon, authenticated using (status = 'published');

-- ---------------------------------------------------------------------
-- Portal de la pareja (Fase 2+)
-- ---------------------------------------------------------------------
create policy member_read on couples for select to authenticated using (is_couple_member(id));
create policy member_read on couple_members for select to authenticated using (user_id = auth.uid());

create policy member_read on bookings for select to authenticated using (is_couple_member(couple_id));
create policy member_read on booking_items for select to authenticated
  using (exists (select 1 from bookings b where b.id = booking_id and is_couple_member(b.couple_id)));
create policy member_read on quotes for select to authenticated
  using (status <> 'draft' and exists (select 1 from bookings b where b.id = booking_id and is_couple_member(b.couple_id)));
create policy member_read on payments for select to authenticated
  using (exists (select 1 from bookings b where b.id = booking_id and is_couple_member(b.couple_id)));

create policy member_read on documents for select to authenticated
  using (visible_to_couple and is_couple_member(couple_id));
create policy member_upload on documents for insert to authenticated
  with check (is_couple_member(couple_id) and visible_to_couple and uploaded_by = auth.uid()
              and type in ('reference', 'briefing', 'other'));

create policy member_read on galleries for select to authenticated
  using (status in ('published', 'delivered') and is_couple_member(couple_id));
create policy member_read on gallery_folders for select to authenticated
  using (exists (select 1 from galleries g where g.id = gallery_id
                 and g.status in ('published', 'delivered') and is_couple_member(g.couple_id)));
create policy member_read on media_assets for select to authenticated
  using (upload_status = 'ready' and exists (
    select 1 from galleries g where g.id = gallery_id
    and g.status in ('published', 'delivered') and is_couple_member(g.couple_id)));
create policy member_manage on share_links for all to authenticated
  using (exists (select 1 from galleries g where g.id = gallery_id and is_couple_member(g.couple_id)))
  with check (created_by = auth.uid() and exists (
    select 1 from galleries g where g.id = gallery_id and g.status = 'delivered' and is_couple_member(g.couple_id)));

create policy member_read on invitations for select to authenticated using (is_couple_member(couple_id));
create policy member_manage on guests for all to authenticated
  using (exists (select 1 from invitations i where i.id = invitation_id and is_couple_member(i.couple_id)))
  with check (exists (select 1 from invitations i where i.id = invitation_id and is_couple_member(i.couple_id)));
create policy member_read on rsvps for select to authenticated
  using (exists (select 1 from invitations i where i.id = invitation_id and is_couple_member(i.couple_id)));

-- Las vistas heredan RLS por security_invoker; damos lectura explícita.
grant select on booking_balances to authenticated;
