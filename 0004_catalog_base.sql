-- Estructura inicial del catálogo, tomada del brief de Wedding Memories.
-- Los servicios se crean INACTIVOS y sin precios: el equipo completa
-- descripciones, paquetes y precios desde /admin/servicios y los activa.

insert into services (slug, name, sort_order, is_active) values
  ('wedding-content-creation', 'Wedding Content Creation', 1, false),
  ('wedding-branding', 'Wedding Branding', 2, false),
  ('digital-wedding-invitations', 'Digital Wedding Invitations', 3, false),
  ('guest-experiences', 'Wedding Guest Experiences', 4, false)
on conflict (slug) do nothing;

insert into portfolio_categories (slug, name, sort_order) values
  ('recaps', 'Recaps', 1),
  ('behind-the-scenes', 'Behind the Scenes', 2),
  ('trends', 'Wedding Trends', 3),
  ('momentos', 'Momentos especiales', 4)
on conflict (slug) do nothing;
