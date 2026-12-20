-- WePill · teste das regras do Módulo Casa (supabase/15-casa.sql) num Postgres local, sem Supabase.
-- Rodar: createdb casa_teste && psql -q -t -v ON_ERROR_STOP=1 -d casa_teste -f tests/casa-rls.sql
-- Imita o auth do Supabase: auth.uid() e auth.jwt() leem a "sessão" de set_config.
create extension if not exists pgcrypto;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true),'')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('t.jwt', true),''),'{}')::jsonb $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;

\i supabase/15-casa.sql
\i supabase/15-casa.sql

grant select, insert, update, delete on all tables in schema public to authenticated;
insert into auth.users values
 ('00000000-0000-0000-0000-0000000000a1','rt@casa.com'),
 ('00000000-0000-0000-0000-0000000000b2','ana@casa.com'),
 ('00000000-0000-0000-0000-0000000000c3','estranho@x.com'),
 ('00000000-0000-0000-0000-0000000000d4','');

create or replace function pg_temp.como(u text, e text, anon boolean default false) returns void language plpgsql as $$ begin
  perform set_config('t.uid', u, false);
  perform set_config('t.jwt', json_build_object('email', e, 'is_anonymous', anon)::text, false);
end $$;
create or replace function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin
  if not coalesce(c,false) then raise exception 'FALHOU: %', m; end if; raise notice 'ok %', m;
end $$;

set role authenticated;
-- anônimo não cria casa
select pg_temp.como('00000000-0000-0000-0000-0000000000d4', '', true);
do $$ begin perform public.criar_casa('Casa X'); raise exception 'FALHOU: anônimo criou casa';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok anônimo não cria casa'; end $$;

-- RT cria a casa e vira admin
select pg_temp.como('00000000-0000-0000-0000-0000000000a1', 'RT@Casa.com');
select set_config('t.casa', public.criar_casa('Casa Sagrado Coração', 'Juliano', '{"reav":90}')::text, false);
select pg_temp.ok((select (minhas_casas()->0->>'admin')::boolean), 'quem criou é admin');
select pg_temp.ok((select count(*) from casas) = 1, 'RT vê a casa');
insert into casa_equipe(casa_id,id,nome,funcao,email) values (current_setting('t.casa')::uuid,'e2','Ana','Cuidador(a)',' Ana@Casa.com ');
insert into residentes(casa_id,id,nome,dados) values (current_setting('t.casa')::uuid,'r1','Maria','{"quarto":"3"}');
insert into casa_itens(casa_id,id,residente_id,dados) values (current_setting('t.casa')::uuid,'m1','r1','{"nome":"Losartana","dose":"50 mg","horas":["08:00"],"dias":[1,1,1,1,1,1,1]}');
select pg_temp.ok((select atualizado_por from residentes where id='r1') = auth.uid(), 'grava quem mexeu');

-- cuidadora entra pelo e-mail (sem convite) e grava doses, mas não mexe na equipe
select pg_temp.como('00000000-0000-0000-0000-0000000000b2', 'ana@casa.com');
select pg_temp.ok(json_array_length(minhas_casas()) = 1, 'cuidadora vê a casa pelo e-mail');
select pg_temp.ok((select count(*) from residentes) = 1, 'cuidadora vê residentes');
insert into casa_doses(casa_id,id,dia,item_id,hora,status,dado_por) values (current_setting('t.casa')::uuid,'2026-12-20|m1|08:00','2026-12-20','m1','08:00','tomada','Ana');
update casa_itens set dados = dados || '{"estoque":17}' where id='m1';
select pg_temp.ok((select dados->>'estoque' from casa_itens where id='m1') = '17', 'cuidadora baixa estoque');
update casa_equipe set admin = true where id = 'e2';
select pg_temp.ok((select not admin from casa_equipe where id='e2'), 'cuidadora não vira admin sozinha');
update casas set nome = 'Outra' ;
select pg_temp.ok((select nome from casas) = 'Casa Sagrado Coração', 'cuidadora não muda o perfil da casa');

-- estranho não vê nada e não grava
select pg_temp.como('00000000-0000-0000-0000-0000000000c3', 'estranho@x.com');
select pg_temp.ok((select count(*) from residentes) = 0 and (select count(*) from casa_itens) = 0 and (select count(*) from casas) = 0, 'estranho não vê nada');
do $$ begin insert into residentes(casa_id,id,nome) values (current_setting('t.casa')::uuid,'r9','X'); raise exception 'FALHOU: estranho gravou';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok estranho não grava'; end $$;

-- anônimo com e-mail falso no token também não
select pg_temp.como('00000000-0000-0000-0000-0000000000d4', 'ana@casa.com', true);
select pg_temp.ok((select count(*) from residentes) = 0, 'anônimo não vê nada');

-- admin tira a cuidadora: ela perde o acesso na hora
select pg_temp.como('00000000-0000-0000-0000-0000000000a1', 'rt@casa.com');
delete from casa_equipe where id = 'e2';
select pg_temp.como('00000000-0000-0000-0000-0000000000b2', 'ana@casa.com');
select pg_temp.ok((select count(*) from residentes) = 0, 'removida não vê mais');

-- o último admin não se tira
select pg_temp.como('00000000-0000-0000-0000-0000000000a1', 'rt@casa.com');
do $$ begin update casa_equipe set admin = false where email = 'rt@casa.com'; raise exception 'FALHOU: último admin saiu';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok último admin continua admin'; end $$;

-- apagar a casa (pelo painel) leva tudo junto
reset role;
delete from casas;
select pg_temp.ok((select count(*) from casa_equipe) = 0 and (select count(*) from residentes) = 0, 'apagar a casa limpa tudo');
\echo TODOS OS TESTES PASSARAM
