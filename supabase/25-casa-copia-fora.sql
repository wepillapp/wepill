-- WePill · 25 · Módulo Casa: cópia fora do servidor · 02/01/2027
-- Rode DEPOIS do 24, no banco das casas. Pode rodar mais de uma vez. A função "casa-copia" (supabase/functions/casa-copia) faz o envio.
--  • Toda noite, às 3h20 (Brasília), cada casa vira um arquivo COMPLETO (sem o corte de 35 dias), cifrado e enviado a outra empresa.
--  • O banco guarda só a chave pública, que tranca. A chave que abre fica com o WePill, fora da internet, e nunca passa por aqui.
--  • Trazer de volta: abrir o arquivo na tela do WePill (wepill.html) e rodar copia.repor_arquivo com o resultado.

create table if not exists copia.chave (
  id smallint primary key default 1 check (id = 1), publica text not null check (length(publica) between 300 and 2000),
  digital text not null check (digital ~ '^[0-9a-f]{16}$'), criada timestamptz not null default now(), por uuid);
create table if not exists copia.fora (
  id bigint generated always as identity primary key, casa_id uuid not null, em timestamptz not null default now(),
  arquivo text not null default '', bytes int not null default 0, digital text not null default '', erro text not null default '');
create index if not exists fora_casa on copia.fora(casa_id, em desc);
create table if not exists copia.passe (id smallint primary key default 1 check (id = 1), valor text not null);
alter table copia.chave enable row level security;
alter table copia.fora enable row level security;
alter table copia.passe enable row level security;
-- senha interna entre o relógio do banco e a função de envio: nasce aqui e ninguém precisa copiar
insert into copia.passe(valor) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;

-- tudo da casa, inclusive doses e registros antigos
create or replace function copia.montar_tudo(p_casa uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare d jsonb; t text; l jsonb;
begin
  select jsonb_build_object('versao', 1, 'feita', now(), 'casas', jsonb_agg(to_jsonb(c))) into d from casas c where id = p_casa;
  select coalesce(jsonb_agg(to_jsonb(k)), '[]') into l from casa_contratos k where casa_id = p_casa;
  d := d || jsonb_build_object('casa_contratos', l);
  foreach t in array copia.tabelas() || copia.registros() loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) order by x.id), ''[]'') from public.%I x where casa_id = $1', t) into l using p_casa;
    d := d || jsonb_build_object(t, l);
  end loop;
  return d;
end $$;

-- voltar uma cópia mantém a data e o autor de cada registro, em vez de carimbar a hora da volta.
-- Só vale sem login (painel do Supabase): ninguém do site consegue usar isto para mudar autor ou data.
create or replace function public.casa_toque() returns trigger
language plpgsql set search_path = public as $$ begin
  if auth.uid() is null and current_setting('copia.repondo', true) = '1' then
    new.atualizado := coalesce(new.atualizado, now()); return new;
  end if;
  new.atualizado := now();
  if tg_table_name <> 'casas' then new.atualizado_por := auth.uid(); end if;
  return new;
end $$;
create or replace function copia.por_linhas(p_tabela text, p_chave text, p_linhas jsonb) returns int
language plpgsql set search_path = public as $$
declare cols text; sets text; n int;
begin
  if coalesce(jsonb_array_length(p_linhas), 0) = 0 then return 0; end if;
  select string_agg(quote_ident(column_name), ','), string_agg(format('%1$I = excluded.%1$I', column_name), ',')
    into cols, sets from information_schema.columns
   where table_schema = 'public' and table_name = p_tabela and (p_linhas->0) ? column_name;
  perform set_config('copia.repondo', '1', true);
  execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict (%s) do update set %s',
    p_tabela, cols, cols, p_tabela, p_chave, sets) using p_linhas;
  get diagnostics n = row_count;
  perform set_config('copia.repondo', '', true);
  return n;
end $$;

-- usadas só pela função de envio
create or replace function public.copia_fora_inicio() returns json
language sql security definer set search_path = public as $$
  select json_build_object('chave', (select publica from copia.chave), 'digital', (select digital from copia.chave), 'casas', (select coalesce(json_agg(id order by id),'[]') from casas)) $$;
create or replace function public.copia_fora_passe(p_valor text) returns boolean
language sql security definer stable set search_path = public as $$ select exists (select 1 from copia.passe where valor = p_valor) $$;
create or replace function public.copia_fora_dados(p_casa uuid) returns jsonb
language sql security definer stable set search_path = public as $$ select copia.montar_tudo(p_casa) $$;
create or replace function public.copia_fora_anota(p_casa uuid, p_arquivo text, p_bytes int, p_digital text, p_erro text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into copia.fora(casa_id, arquivo, bytes, digital, erro) values (p_casa, left(p_arquivo,200), p_bytes, p_digital, left(p_erro,300));
  delete from copia.fora where em < now() - interval '120 days';
end $$;

-- tela do WePill: registrar a chave pública e ver o andamento
create or replace function public.wepill_chave(p_publica text, p_digital text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_wepill() then raise exception 'acesso só do WePill'; end if;
  if not public.casa_recente() then raise exception 'saia e entre de novo antes de trocar a chave'; end if;
  insert into copia.chave(publica, digital, por) values (p_publica, p_digital, auth.uid())
    on conflict (id) do update set publica = excluded.publica, digital = excluded.digital, criada = now(), por = excluded.por;
end $$;
create or replace function public.wepill_copias_fora() returns json
language plpgsql security definer stable set search_path = public as $$
begin
  if not public.eh_wepill() then raise exception 'acesso só do WePill'; end if;
  return json_build_object('digital', (select digital from copia.chave), 'criada', (select criada from copia.chave),
    'casas', (select coalesce(json_object_agg(c.id, json_build_object('ok', (select max(em) from copia.fora f where f.casa_id = c.id and f.erro = ''),
      'erro', (select erro from copia.fora f where f.casa_id = c.id order by em desc, id desc limit 1))), '{}') from casas c));
end $$;

do $$ declare f text; begin
  foreach f in array array['copia_fora_inicio()','copia_fora_passe(text)','copia_fora_dados(uuid)','copia_fora_anota(uuid,text,int,text,text)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
  foreach f in array array['wepill_chave(text,text)','wepill_copias_fora()'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
revoke all on all functions in schema copia from public, anon, authenticated;
revoke all on all tables in schema copia from public, anon, authenticated;

-- o relógio: chama a função de envio depois da cópia de dentro
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
    perform cron.schedule('casa-copia-fora', '20 6 * * *', $c$select net.http_post(url := 'https://tqitrquzeiotevlazpgl.supabase.co/functions/v1/casa-copia',
      headers := jsonb_build_object('content-type','application/json','x-passe',(select valor from copia.passe)), body := '{}'::jsonb, timeout_milliseconds := 60000)$c$);
  end if;
end $$;
