-- =====================================================================
-- Nidu OS · preparazione del database Supabase
-- Da incollare UNA volta in Supabase → SQL Editor → New query → Run.
-- Si può rieseguire senza danni (non cancella dati).
--
-- Struttura: ogni scheda di Nidu OS (attività, immobili, obiettivi…) è una riga
-- della tabella `docs`, con il nome della collezione, il suo id e i suoi campi in `data`.
-- È la stessa struttura del database di Claude: nessun campo cambia.
-- =====================================================================

-- 1. Chi può usare l'app: solo gli indirizzi email in questa tabella.
create table if not exists public.members (
  email text primary key,
  who   text check (who in ('T','G')),
  added_at timestamptz not null default now()
);
-- ⚠️ Sostituisci con l'email dell'accesso unico di Nidu (la stessa dell'utente creato in Authentication → Users).
--    Teo e Gimmi usano lo stesso accesso e si distinguono col selettore dentro l'app.
insert into public.members(email) values ('EMAIL-DI-NIDU@esempio.it')
on conflict (email) do nothing;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.members m where lower(m.email) = lower(coalesce(auth.jwt()->>'email','')));
$$;

-- 2. I dati
create table if not exists public.docs (
  collection text not null,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists docs_collection_idx on public.docs(collection);
alter table public.docs replica identity full;   -- i messaggi in tempo reale portano anche i dati eliminati

alter table public.docs    enable row level security;
alter table public.members enable row level security;

drop policy if exists docs_members_all on public.docs;
create policy docs_members_all on public.docs for all to authenticated
  using (public.is_member()) with check (public.is_member());

drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated using (public.is_member());

-- 3. Modifica parziale di una scheda: unisce i campi cambiati a quelli esistenti
--    (come «update» del database di Claude). Errore «not found» se la scheda non esiste più.
create or replace function public.doc_update(p_collection text, p_id text, p_patch jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update public.docs set data = data || p_patch, updated_at = now()
   where collection = p_collection and id = p_id;
  if not found then raise exception 'not found: %/%', p_collection, p_id using errcode = 'P0002'; end if;
end $$;

-- Permessi espliciti per l'API (il progetto non li concede in automatico alle tabelle nuove).
-- Le regole di sicurezza qui sopra decidono comunque CHI può leggere e scrivere.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select on public.members to authenticated;
grant execute on function public.doc_update(text, text, jsonb) to authenticated;
grant execute on function public.is_member() to authenticated;
revoke all on public.docs from anon;
revoke all on public.members from anon;

-- 4. Sincronizzazione in tempo reale
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='docs') then
    alter publication supabase_realtime add table public.docs;
  end if;
end $$;

-- 5. Archivio privato per i documenti degli adempimenti (PDF, foto…)
insert into storage.buckets (id, name, public) values ('attachments','attachments', false)
on conflict (id) do nothing;

drop policy if exists att_members_read on storage.objects;
create policy att_members_read on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and public.is_member());
drop policy if exists att_members_write on storage.objects;
create policy att_members_write on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and public.is_member());
drop policy if exists att_members_delete on storage.objects;
create policy att_members_delete on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and public.is_member());
