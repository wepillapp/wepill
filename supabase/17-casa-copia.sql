-- WePill · 17 · Módulo Casa: cópia de segurança · 31/12/2026
-- Rode DEPOIS do 16, no banco das casas. Pode rodar mais de uma vez.
--  1. Todo dia às 3h (Brasília) guarda uma cópia de cada casa por 30 dias (doses: os últimos 35 dias).
--  2. Lixeira: qualquer registro apagado fica guardado por 90 dias.
--  3. copia.repor(casa, dia) traz de volta uma cópia; copia.desfazer(casa, desde) traz de volta o que foi apagado.
--     As duas só recolocam ou corrigem registros; nunca apagam nada. Só rodam pelo painel do Supabase.
-- Fica tudo no esquema "copia", que o site não acessa. Não protege se o projeto inteiro do Supabase for perdido:
-- para isso existe o botão "Baixar cópia" no Perfil da casa (arquivo no mesmo formato, volta com copia.repor_arquivo).

create extension if not exists pg_cron;
create schema if not exists copia;
revoke all on schema copia from public, anon, authenticated;

create table if not exists copia.casas (
  casa_id uuid not null, dia date not null, nome text not null default '', feita timestamptz not null default now(), dados jsonb not null,
  primary key (casa_id, dia));
create table if not exists copia.lixeira (
  id bigint generated always as identity primary key, casa_id uuid not null, tabela text not null, em timestamptz not null default now(), por uuid, linha jsonb not null);
create index if not exists lixeira_casa on copia.lixeira(casa_id, em);
alter table copia.casas enable row level security;
alter table copia.lixeira enable row level security;

create or replace function copia.tabelas() returns text[] language sql immutable as
$$ select array['casa_equipe','residentes','casa_avaliacoes','casa_itens','casa_consultas','casa_quartos','casa_doses'] $$;

create or replace function copia.montar(p_casa uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare d jsonb; t text; l jsonb;
begin
  select jsonb_build_object('versao', 1, 'casas', jsonb_agg(to_jsonb(c))) into d from casas c where id = p_casa;
  select coalesce(jsonb_agg(to_jsonb(k)), '[]') into l from casa_contratos k where casa_id = p_casa;
  d := d || jsonb_build_object('casa_contratos', l);
  foreach t in array copia.tabelas() loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x where casa_id = $1 %s', t,
      case when t = 'casa_doses' then 'and dia >= current_date - 35' else '' end) into l using p_casa;
    d := d || jsonb_build_object(t, l);
  end loop;
  return d;
end $$;

create or replace function copia.fazer() returns int
language plpgsql security definer set search_path = public as $$
declare n int; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  insert into copia.casas(casa_id, dia, nome, dados) select id, hoje, nome, copia.montar(id) from casas
    on conflict (casa_id, dia) do update set nome = excluded.nome, dados = excluded.dados, feita = now();
  get diagnostics n = row_count;
  delete from copia.casas where dia < hoje - 30;
  delete from copia.lixeira where em < now() - interval '90 days';
  return n;
end $$;

-- recoloca linhas de uma tabela: inclui as que faltam e corrige as que mudaram
create or replace function copia.por_linhas(p_tabela text, p_chave text, p_linhas jsonb) returns int
language plpgsql set search_path = public as $$
declare cols text; sets text; n int;
begin
  if coalesce(jsonb_array_length(p_linhas), 0) = 0 then return 0; end if;
  select string_agg(quote_ident(column_name), ','), string_agg(format('%1$I = excluded.%1$I', column_name), ',')
    into cols, sets from information_schema.columns
   where table_schema = 'public' and table_name = p_tabela and (p_linhas->0) ? column_name;
  execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict (%s) do update set %s',
    p_tabela, cols, cols, p_tabela, p_chave, sets) using p_linhas;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function copia.repor_arquivo(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare t text; r jsonb := '{}'; c jsonb := p->'casas';
begin
  if (p->>'versao') is distinct from '1' or jsonb_array_length(c) <> 1 then raise exception 'este arquivo não é uma cópia de casa'; end if;
  -- o dono pode não existir mais como usuário
  if not exists (select 1 from auth.users where id = (c->0->>'dono')::uuid) then c := jsonb_set(c, '{0,dono}', 'null'); end if;
  r := r || jsonb_build_object('casas', copia.por_linhas('casas', 'id', c));
  r := r || jsonb_build_object('casa_contratos', copia.por_linhas('casa_contratos', 'casa_id', p->'casa_contratos'));
  foreach t in array copia.tabelas() loop
    if exists (select 1 from jsonb_array_elements(coalesce(p->t,'[]')) x where x->>'casa_id' is distinct from c->0->>'id') then raise exception 'há registros de outra casa em %', t; end if;
    r := r || jsonb_build_object(t, copia.por_linhas(t, 'casa_id,id', p->t));
  end loop;
  return r::json;
end $$;

create or replace function copia.repor(p_casa uuid, p_dia date) returns json
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  select dados into d from copia.casas where casa_id = p_casa and dia = p_dia;
  if d is null then raise exception 'não há cópia desta casa nesse dia'; end if;
  return copia.repor_arquivo(d);
end $$;

-- traz de volta o que foi apagado desde a data; não mexe no que já existe de novo
create or replace function copia.desfazer(p_casa uuid, p_desde timestamptz) returns json
language plpgsql security definer set search_path = public as $$
declare t text; l jsonb; r jsonb := '{}';
begin
  foreach t in array copia.tabelas() loop
    execute format('select coalesce(jsonb_agg(linha), ''[]'') from (select distinct on (linha->>''id'') linha from copia.lixeira z
      where casa_id = $1 and tabela = $2 and em >= $3 and not exists (select 1 from public.%I v where v.casa_id = $1 and v.id = z.linha->>''id'')
      order by linha->>''id'', em desc) q', t) into l using p_casa, t, p_desde;
    r := r || jsonb_build_object(t, copia.por_linhas(t, 'casa_id,id', l));
  end loop;
  return r::json;
end $$;

create or replace function copia.guardar_apagado() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into copia.lixeira(casa_id, tabela, por, linha) values (old.casa_id, tg_table_name, auth.uid(), to_jsonb(old)); return old; end $$;
do $$ declare t text; begin
  foreach t in array copia.tabelas() loop
    execute format('drop trigger if exists casa_lixeira on public.%I', t);
    execute format('create trigger casa_lixeira after delete on public.%I for each row execute function copia.guardar_apagado()', t);
  end loop;
end $$;
revoke all on all functions in schema copia from public, anon, authenticated;
revoke all on all tables in schema copia from public, anon, authenticated;

-- a tela do WePill mostra quando foi a última cópia (só a data, não o conteúdo)
create or replace function public.wepill_copias() returns json
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.eh_wepill() then raise exception 'acesso só do WePill'; end if;
  return (select coalesce(json_object_agg(casa_id, f), '{}'::json) from (select casa_id, max(feita) f from copia.casas group by casa_id) x);
end $$;
revoke execute on function public.wepill_copias() from public, anon;
grant execute on function public.wepill_copias() to authenticated;

select cron.schedule('casa-copia-diaria', '0 6 * * *', 'select copia.fazer()');
select copia.fazer();
