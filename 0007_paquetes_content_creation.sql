-- Paquetes reales de Wedding Content Creation (precios en US$ indicados por el equipo).
-- Se pueden editar después desde /admin/servicios.

update services set is_active = true, show_prices = true
where slug = 'wedding-content-creation';

insert into service_packages (service_id, name, hours, price_usd_cents, includes, sort_order)
select s.id, p.name, p.hours, p.usd, p.includes, p.ord
from services s,
(values
  ('I DO', 6.0, 30000, array['6 horas de cobertura', '2 videos resumen del evento', '3 videos cortos (15–30 segundos)', 'Todo el material captado en crudo'], 1),
  ('Forever & ever', 8.0, 45000, array['8 horas de cobertura', '2 videos resumen del evento', '5 videos cortos (15–30 segundos)', 'Todo el material captado en crudo'], 2),
  ('To the moon and back', 10.0, 55000, array['10 horas de cobertura', '2 videos resumen del evento', '7 videos cortos (15–30 segundos)', 'Todo el material captado en crudo'], 3)
) as p(name, hours, usd, includes, ord)
where s.slug = 'wedding-content-creation'
  and not exists (select 1 from service_packages sp where sp.service_id = s.id and sp.name = p.name);
