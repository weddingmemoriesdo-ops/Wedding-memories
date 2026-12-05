-- Música de ambiente del sitio: se sube en /admin/ajustes al bucket público "site".
update storage.buckets
set allowed_mime_types = array_cat(allowed_mime_types, array['audio/mpeg','audio/mp4','audio/aac','audio/ogg'])
where id = 'site' and not ('audio/mpeg' = any(allowed_mime_types));

insert into settings (key, value, is_public) values
  ('site_music_path', 'null', true),
  ('site_music_credit', 'null', true)
on conflict (key) do nothing;
