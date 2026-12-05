-- =====================================================================
-- Supabase Storage: buckets y permisos.
--   site       público  → hero, imágenes de la marca
--   portfolio  público  → fotos y videos publicados del portfolio
--   services   público  → medios de referencia de cada servicio
--   documents  privado  → contratos, cotizaciones, facturas. Ruta: {couple_id}/...
-- Las galerías de entrega NO usan Supabase Storage: van a Cloudflare R2.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('site',      'site',      true,  52428800,  array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm']),
  ('portfolio', 'portfolio', true,  52428800,  array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm']),
  ('services',  'services',  true,  52428800,  array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm']),
  ('documents', 'documents', false, 26214400,  array['application/pdf','image/jpeg','image/png','image/webp',
     'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
     'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do nothing;

-- Lectura pública de los buckets públicos
create policy "public buckets read" on storage.objects for select to anon, authenticated
  using (bucket_id in ('site', 'portfolio', 'services'));

-- El equipo sube, cambia y borra en todos los buckets
create policy "staff write" on storage.objects for insert to authenticated
  with check (public.is_staff());
create policy "staff update" on storage.objects for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff delete" on storage.objects for delete to authenticated
  using (public.is_staff());
create policy "staff read documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_staff());

-- Parejas: leen documentos de su carpeta y suben solo a {couple_id}/client-uploads/
create policy "member read documents" on storage.objects for select to authenticated
  using (
    bucket_id = 'documents'
    and public.is_couple_member(((storage.foldername(name))[1])::uuid)
  );
create policy "member upload documents" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[2] = 'client-uploads'
    and public.is_couple_member(((storage.foldername(name))[1])::uuid)
  );
