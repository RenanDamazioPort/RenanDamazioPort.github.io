-- Sincronização do Career OS e da página de estudos.
-- Rodar uma vez no SQL Editor do Supabase, trocando EMAIL_DO_DONO pelo e-mail do Renan.
-- Tabelas próprias, separadas das do casamento. Ninguém lê nem grava direto nelas:
-- todo acesso passa pelas funções, que exigem aparelho conectado ou o login do dono.

create table if not exists public.estudo_dono (email text primary key);
create table if not exists public.estudo_dados (
  k text primary key, v jsonb not null, rev bigint not null default 1,
  atualizado timestamptz not null default now()
);
create table if not exists public.estudo_aparelhos (
  hash text primary key, criado timestamptz not null default now()
);
create table if not exists public.estudo_convites (
  hash text primary key, expira timestamptz not null
);

alter table public.estudo_dono      enable row level security;
alter table public.estudo_dados     enable row level security;
alter table public.estudo_aparelhos enable row level security;
alter table public.estudo_convites  enable row level security;
revoke all on public.estudo_dono, public.estudo_dados, public.estudo_aparelhos, public.estudo_convites from anon, authenticated;

insert into public.estudo_dono values (lower('EMAIL_DO_DONO')) on conflict do nothing;

create or replace function public.estudo_hash(t text) returns text
language sql immutable set search_path = pg_catalog as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex');
$$;

create or replace function public.estudo_checar(p_chave text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from estudo_aparelhos where hash = estudo_hash(coalesce(p_chave, ''))) then return; end if;
  if exists (select 1 from estudo_dono where email = lower(auth.jwt() ->> 'email')) then return; end if;
  raise exception 'aparelho nao conectado' using errcode = '42501';
end $$;

-- cria um convite de uso único, válido por 7 dias
create or replace function public.estudo_convidar(p_chave text default null) returns text
language plpgsql security definer set search_path = public as $$
declare c text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform estudo_checar(p_chave);
  delete from estudo_convites where expira < now();
  insert into estudo_convites values (estudo_hash(c), now() + interval '7 days');
  return c;
end $$;

-- troca o convite pela chave permanente do aparelho
create or replace function public.estudo_parear(p_convite text) returns text
language plpgsql security definer set search_path = public as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  delete from estudo_convites where hash = estudo_hash(p_convite) and expira > now();
  if not found then raise exception 'convite invalido' using errcode = '42501'; end if;
  insert into estudo_aparelhos (hash) values (estudo_hash(t));
  return t;
end $$;

create or replace function public.estudo_revs(p_chave text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform estudo_checar(p_chave);
  return (select coalesce(jsonb_object_agg(k, rev), '{}'::jsonb) from estudo_dados);
end $$;

create or replace function public.estudo_ler(p_chave text, p_k text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform estudo_checar(p_chave);
  return (select jsonb_build_object('v', v, 'rev', rev) from estudo_dados where k = p_k);
end $$;

-- grava só se ninguém gravou depois da versão que o aparelho conhece
create or replace function public.estudo_salvar(p_chave text, p_k text, p_v jsonb, p_rev bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r bigint;
begin
  perform estudo_checar(p_chave);
  if length(p_k) > 80 then raise exception 'nome invalido'; end if;
  if p_rev = 0 then
    insert into estudo_dados (k, v) values (p_k, p_v) on conflict do nothing returning rev into r;
  else
    update estudo_dados set v = p_v, rev = rev + 1, atualizado = now() where k = p_k and rev = p_rev returning rev into r;
  end if;
  return jsonb_build_object('ok', r is not null, 'rev', r);
end $$;

revoke all on function public.estudo_hash(text), public.estudo_checar(text), public.estudo_convidar(text),
  public.estudo_parear(text), public.estudo_revs(text), public.estudo_ler(text, text),
  public.estudo_salvar(text, text, jsonb, bigint) from public, anon, authenticated;
grant execute on function public.estudo_convidar(text), public.estudo_parear(text), public.estudo_revs(text),
  public.estudo_ler(text, text), public.estudo_salvar(text, text, jsonb, bigint) to anon, authenticated;
