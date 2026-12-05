-- Contenido para wedding planners: cada boda indica para quién se hizo el contenido,
-- más etiquetas de video para montaje, ceremonia, bouquet, etc.

alter table portfolio_projects
  add column if not exists client_type text not null default 'couple' check (client_type in ('couple', 'planner')),
  add column if not exists client_name text;

alter table portfolio_media drop constraint if exists portfolio_media_tag_check;
alter table portfolio_media add constraint portfolio_media_tag_check check (tag in (
  'recap', 'behind_the_scenes', 'montaje', 'getting_ready', 'ceremonia', 'bouquet', 'recepcion',
  'trend', 'moment', 'detail'
));

-- Servicio para planners (sin precios: se cotiza). Se edita desde /admin/servicios.
insert into services (slug, name, tagline, description, includes, show_prices, is_active, sort_order)
values (
  'wedding-planners',
  'Content para Wedding Planners',
  'Tu trabajo, contado desde adentro.',
  'Creamos contenido vertical para wedding planners y decoradores: el montaje, los detalles y los momentos clave de la boda, listos para sus redes y su portafolio.',
  array[
    'Behind the scenes del montaje y la decoración',
    'La ceremonia desde la mirada del equipo',
    'Momentos clave: entrega del bouquet, primera vista, salida',
    'Detalles de mesas, flores y ambientación',
    'Videos cortos listos para Instagram y TikTok',
    'Entrega rápida para publicar el mismo fin de semana'
  ],
  false, true, 2
)
on conflict (slug) do nothing;

-- Pamela & Luis fue contenido para su planner, Perla Marie.
update portfolio_projects set client_type = 'planner', client_name = 'Perla Marie' where slug = 'pamela-y-luis';

notify pgrst, 'reload schema';
