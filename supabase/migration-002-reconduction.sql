-- Reconduction automatique + suivi de l'alerte Google : à coller dans Supabase → SQL Editor → Run
-- (à exécuter UNE fois, avant de publier la nouvelle version de l'app)

alter table public.contracts
  add column renewal text not null default 'aucune'
    check (renewal in ('aucune', 'mensuelle', 'annuelle')),   -- reconduction tacite
  add column alert_date date;                                 -- date pour laquelle l'alerte Google a été créée

-- Contrats déjà synchronisés : l'alerte existante est posée à la date limite actuelle
update public.contracts
set alert_date = end_date - notice_days
where cal_event_id is not null and end_date is not null;
