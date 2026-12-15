-- =====================================================================
-- Tayvia — migration 001 : sécurité multi-entreprises + historique des envois
-- À exécuter UNE fois dans Supabase > SQL Editor (le script est rejouable).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Colonnes manquantes
-- ---------------------------------------------------------------------
alter table public.entreprises add column if not exists nom text;
alter table public.entreprises add column if not exists lien_google_avis text;
alter table public.entreprises add column if not exists plan text;
alter table public.entreprises add column if not exists subscription_status text;
alter table public.entreprises add column if not exists stripe_customer_id text;
alter table public.entreprises add column if not exists stripe_subscription_id text;
alter table public.entreprises add column if not exists trial_end timestamptz;

alter table public.clients add column if not exists avis_envoye_at timestamptz;
alter table public.clients add column if not exists desabonne boolean not null default false;

alter table public.retours_prives add column if not exists traite boolean not null default false;
alter table public.retours_prives add column if not exists created_at timestamptz not null default now();

-- Une seule entreprise par compte utilisateur
create unique index if not exists entreprises_user_id_unique on public.entreprises(user_id);

-- ---------------------------------------------------------------------
-- 2. Historique des demandes d'avis (1 ligne = 1 e-mail envoyé)
--    L'identifiant UUID sert aussi de lien public impossible à deviner.
--    Les types des clés étrangères sont détectés automatiquement.
-- ---------------------------------------------------------------------
do $$
declare
  t_ent text;
  t_cli text;
begin
  select format_type(atttypid, atttypmod) into t_ent
  from pg_attribute where attrelid = 'public.entreprises'::regclass and attname = 'id';

  select format_type(atttypid, atttypmod) into t_cli
  from pg_attribute where attrelid = 'public.clients'::regclass and attname = 'id';

  execute format($f$
    create table if not exists public.demandes_avis (
      id uuid primary key default gen_random_uuid(),
      entreprise_id %1$s not null references public.entreprises(id) on delete cascade,
      client_id %2$s references public.clients(id) on delete set null,
      email text not null,
      envoye_at timestamptz not null default now(),
      ouvert_at timestamptz,
      clic_google_at timestamptz,
      retour_prive_at timestamptz,
      resend_id text
    )$f$, t_ent, t_cli);

  -- Rattacher les retours privés à l'entreprise et à la demande
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'retours_prives' and column_name = 'entreprise_id') then
    execute format('alter table public.retours_prives add column entreprise_id %s references public.entreprises(id) on delete cascade', t_ent);
  end if;
end $$;

alter table public.retours_prives add column if not exists demande_id uuid references public.demandes_avis(id) on delete set null;

create index if not exists demandes_avis_entreprise_date on public.demandes_avis(entreprise_id, envoye_at desc);
create index if not exists demandes_avis_client on public.demandes_avis(client_id, envoye_at desc);
create index if not exists clients_entreprise on public.clients(entreprise_id);
create index if not exists retours_prives_entreprise on public.retours_prives(entreprise_id, created_at desc);

-- Récupérer l'entreprise des anciens retours privés via le client
update public.retours_prives r
set entreprise_id = c.entreprise_id
from public.clients c
where r.client_id = c.id and r.entreprise_id is null;

-- Reprendre l'historique : les envois déjà faits comptent dans le quota du mois
insert into public.demandes_avis (entreprise_id, client_id, email, envoye_at)
select c.entreprise_id, c.id, coalesce(c.email, ''), c.avis_envoye_at
from public.clients c
where c.avis_envoye_at is not null
  and c.entreprise_id is not null
  and not exists (select 1 from public.demandes_avis d where d.client_id = c.id);

-- ---------------------------------------------------------------------
-- 3. Création automatique de l'entreprise à l'inscription
-- ---------------------------------------------------------------------
create or replace function public.creer_entreprise_nouvel_utilisateur()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.entreprises (user_id, nom)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'nom_salon'), ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists tayvia_creer_entreprise on auth.users;
create trigger tayvia_creer_entreprise
  after insert on auth.users
  for each row execute function public.creer_entreprise_nouvel_utilisateur();

-- Comptes déjà existants sans entreprise
insert into public.entreprises (user_id)
select u.id from auth.users u
where not exists (select 1 from public.entreprises e where e.user_id = u.id);

-- ---------------------------------------------------------------------
-- 4. Sécurité (RLS) : chaque salon ne voit QUE ses données.
--    On supprime d'abord toutes les anciennes règles (souvent trop ouvertes).
-- ---------------------------------------------------------------------
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('entreprises', 'clients', 'retours_prives', 'demandes_avis')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.entreprises    enable row level security;
alter table public.clients        enable row level security;
alter table public.retours_prives enable row level security;
alter table public.demandes_avis  enable row level security;

-- Les visiteurs non connectés n'ont accès à rien (les pages publiques passent par le serveur)
revoke all on public.entreprises, public.clients, public.retours_prives, public.demandes_avis from anon;

-- ENTREPRISES : lecture de la sienne ; modification limitée au nom et au lien Google.
-- Impossible de s'attribuer un abonnement depuis le navigateur.
revoke insert, update, delete on public.entreprises from authenticated;
grant select on public.entreprises to authenticated;
grant update (nom, lien_google_avis) on public.entreprises to authenticated;

create policy "entreprise_lecture" on public.entreprises
  for select to authenticated using (user_id = auth.uid());
create policy "entreprise_modification" on public.entreprises
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- CLIENTS : tout, mais uniquement dans sa propre entreprise
grant select, insert, update, delete on public.clients to authenticated;

create policy "clients_lecture" on public.clients
  for select to authenticated
  using (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));
create policy "clients_ajout" on public.clients
  for insert to authenticated
  with check (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));
create policy "clients_modification" on public.clients
  for update to authenticated
  using (entreprise_id in (select id from public.entreprises where user_id = auth.uid()))
  with check (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));
create policy "clients_suppression" on public.clients
  for delete to authenticated
  using (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));

-- RETOURS PRIVÉS : lecture + « marquer comme traité ». L'ajout passe par le serveur.
revoke insert, update, delete on public.retours_prives from authenticated;
grant select on public.retours_prives to authenticated;
grant update (traite) on public.retours_prives to authenticated;

create policy "retours_lecture" on public.retours_prives
  for select to authenticated
  using (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));
create policy "retours_traitement" on public.retours_prives
  for update to authenticated
  using (entreprise_id in (select id from public.entreprises where user_id = auth.uid()))
  with check (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));

-- DEMANDES D'AVIS : lecture seule pour le salon ; écriture uniquement par le serveur
revoke insert, update, delete on public.demandes_avis from authenticated;
grant select on public.demandes_avis to authenticated;

create policy "demandes_lecture" on public.demandes_avis
  for select to authenticated
  using (entreprise_id in (select id from public.entreprises where user_id = auth.uid()));

-- Fin de la migration
