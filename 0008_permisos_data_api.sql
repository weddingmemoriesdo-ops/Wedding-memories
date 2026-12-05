-- Proyectos nuevos de Supabase pueden venir sin "exponer tablas automáticamente".
-- Sin estos permisos la web no puede leer nada (aunque las reglas RLS estén bien).
-- Las reglas de seguridad por fila (RLS) siguen limitando qué ve cada persona.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
