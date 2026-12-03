-- Anti-pause : à coller dans Supabase → SQL Editor → Run (une seule fois)
-- Fonction sans aucune donnée, appelée chaque jour pour que le projet gratuit reste actif.
create or replace function public.ping() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

grant execute on function public.ping() to anon;
