-- Disponibilidad pública: el sitio muestra qué días ya tienen boda y cuáles están libres.
-- Solo expone fecha + estado. Nunca nombres, motivos ni cantidades exactas.
--   booked   → la fecha llegó a su capacidad (pre-reserva vigente, confirmada o completada)
--   limited  → ya hay una boda pero queda cupo (solo si max_weddings_per_day > 1)
--   blocked  → fecha bloqueada por el equipo (vacaciones, compromisos)
-- Los días que no aparecen están disponibles. Una solicitud sin pre-reserva no ocupa la fecha.

create or replace function public_availability(p_from date, p_to date)
returns table (day date, state text)
language sql stable security definer set search_path = public as $$
  with range as (
    select p_from as f, least(p_to, p_from + 800) as t
  ),
  cap as (
    select greatest(setting_int('max_weddings_per_day', 1), 1) as c
  ),
  occ as (
    select b.event_date as d, count(*)::int as n
    from bookings b, range r
    where b.event_date between r.f and r.t
      and (b.status in ('confirmed', 'completed')
           or (b.status = 'pre_reserved' and b.hold_expires_at > now()))
    group by b.event_date
  ),
  blk as (
    select bd.date as d from blocked_dates bd, range r where bd.date between r.f and r.t
  )
  select d, 'blocked'::text from blk
  union all
  select o.d, case when o.n >= (select c from cap) then 'booked' else 'limited' end
  from occ o where o.d not in (select d from blk)
  order by 1;
$$;

revoke all on function public_availability(date, date) from public;
grant execute on function public_availability(date, date) to anon, authenticated;
