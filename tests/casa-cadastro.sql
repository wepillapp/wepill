-- WePill · teste de supabase/16-casa-cadastro.sql num Postgres local, sem Supabase (mesmo jeito de casa-rls.sql).
-- Rodar: createdb casa_cad && psql -q -t -v ON_ERROR_STOP=1 -d casa_cad -f tests/casa-cadastro.sql
create extension if not exists pgcrypto;
do $$ declare r text; begin foreach r in array array['anon','authenticated','service_role'] loop
  if not exists (select 1 from pg_roles where rolname=r) then execute format('create role %I nologin', r); end if; end loop; end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true),'')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('t.jwt', true),''),'{}')::jsonb $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
\i supabase/15-casa.sql
grant all on all tables in schema public to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-0000000000f0','antigo@x.com');
insert into casas(nome,dono) values ('Casa antiga','00000000-0000-0000-0000-0000000000f0');
\i supabase/16-casa-cadastro.sql
\i supabase/16-casa-cadastro.sql
insert into casa_wepill values ('jack@wepill.com');
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','jack@wepill.com'),('00000000-0000-0000-0000-0000000000b1','rita@um.com'),
 ('00000000-0000-0000-0000-0000000000b2','davi@dois.com'),('00000000-0000-0000-0000-0000000000c1','ana.x@equipe.casa.wepill.com.br');

create function pg_temp.como(u text, e text) returns void language plpgsql as $$ begin
  perform set_config('t.uid', '00000000-0000-0000-0000-0000000000'||u, false); perform set_config('t.jwt', json_build_object('email', e)::text, false); end $$;
create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin
  if not coalesce(c,false) then raise exception 'FALHOU: %', m; end if; raise notice 'ok %', m; end $$;
create function pg_temp.nega(q text, parte text, m text) returns void language plpgsql as $$ begin
  begin execute q; exception when others then if sqlerrm not ilike '%'||parte||'%' then raise exception 'FALHOU: % (%)', m, sqlerrm; end if; raise notice 'ok %', m; return; end;
  raise exception 'FALHOU: % (passou)', m; end $$;

select pg_temp.ok(cnpj_ok('11.222.333/0001-81') and cnpj_ok('12.ABC.345/01DE-35') and not cnpj_ok('11.222.333/0001-82') and not cnpj_ok('00000000000000'), 'confere CNPJ com números e com letras');
select pg_temp.ok((select situacao='ativa' and teste from casa_contratos), 'casa que já existia segue ativa, como teste');

set role authenticated;
select pg_temp.como('b1','rita@um.com');
select pg_temp.nega($$select criar_casa('Pirata')$$,'permission denied','ninguém cria casa sozinho');
select pg_temp.nega($$select wepill_liberar('{}')$$,'só do WePill','responsável não libera casa');
select pg_temp.nega($$select wepill_casas()$$,'só do WePill','responsável não lista as casas');
select pg_temp.nega($$select * from casa_contratos$$,'permission denied','contrato não abre direto');
select pg_temp.nega($$insert into casa_wepill values('rita@um.com')$$,'permission denied','ninguém se põe como WePill');

select pg_temp.como('a1','jack@wepill.com');
select pg_temp.nega($$select wepill_liberar('{"nome":"Um","responsavel":"Rita","email":"rita@um.com"}')$$,'CNPJ','sem CNPJ não libera');
select set_config('t.c1', wepill_liberar('{"nome":"Casa Um","responsavel":"Rita","email":" Rita@Um.com ","cnpj":"11.222.333/0001-81","capacidade":"20"}')->>'id', false);
select pg_temp.nega($$select wepill_liberar('{"nome":"Outra","responsavel":"X","email":"x@x.com","cnpj":"11222333000181"}')$$,'já está cadastrado: Casa Um','CNPJ repetido avisa qual casa');
select set_config('t.c2', wepill_liberar('{"nome":"Casa Um","responsavel":"Davi","email":"errado@dois.com","teste":true}')->>'id', false);
select wepill_contrato(current_setting('t.c2')::uuid,'{"email":"davi@dois.com"}');
select pg_temp.ok(json_array_length(wepill_casas())=3,'WePill vê todas as casas');
select pg_temp.ok((select count(*) from residentes)=0 and (select count(*) from casas)=0,'WePill não abre os dados das casas');

select pg_temp.como('b1','rita@um.com');
select pg_temp.ok(minhas_casas()->0->>'situacao'='aguardando' and json_array_length(minhas_casas())=1 and minhas_casas()->0->>'codigo' ~ '^[A-Z2-9]{6}$','responsável vê só a casa dele, com código');
select casa_ativar(current_setting('t.c1')::uuid);
select pg_temp.ok(minhas_casas()->0->>'situacao'='ativa','primeiro acesso ativa a casa');
select pg_temp.nega($$select casa_ativar(current_setting('t.c2')::uuid)$$,'só o responsável','não ativa a casa dos outros');
select pg_temp.nega($$update casas set codigo='AAAAAA'$$,'permission denied','casa não muda o próprio código');
insert into casa_equipe(casa_id,id,nome) values (current_setting('t.c1')::uuid,'e2','Ana');
select pg_temp.nega($$update casa_equipe set user_id=auth.uid()$$,'permission denied','tela não liga usuário a profissional');
insert into residentes(casa_id,id,nome) values (current_setting('t.c1')::uuid,'r1','Maria');
select pg_temp.nega($$insert into residentes(casa_id,id,nome) values (current_setting('t.c2')::uuid,'r1','X')$$,'row-level security','casa um não grava na casa dois');
reset role;
update casa_equipe set user_id='00000000-0000-0000-0000-0000000000c1', login='ana', senha_provisoria=true where id='e2';
set role authenticated;

select pg_temp.como('c1','ana.x@equipe.casa.wepill.com.br');
select pg_temp.ok((select count(*) from residentes)=1 and (minhas_casas()->0->>'senha_provisoria')::boolean and minhas_casas()->0->>'capacidade' is null,'profissional sem e-mail entra e é avisado para trocar a senha');
select casa_senha_trocada();
select pg_temp.ok(not (minhas_casas()->0->>'senha_provisoria')::boolean,'senha trocada');
select pg_temp.nega($$insert into casa_equipe(casa_id,id,nome,admin) values (current_setting('t.c1')::uuid,'e9','Z',true)$$,'row-level security','profissional não mexe na equipe');
select pg_temp.nega($$select casa_uid_do_email('rita@um.com')$$,'permission denied','ninguém procura usuário por e-mail');

select pg_temp.como('b2','davi@dois.com');
select pg_temp.ok(json_array_length(minhas_casas())=1 and (select count(*) from residentes)=0 and (select count(*) from casa_equipe)=1,'e-mail corrigido entra; casa dois não vê a casa um');

select pg_temp.como('a1','jack@wepill.com');
select pg_temp.nega($$select wepill_contrato(current_setting('t.c1')::uuid,'{"email":"novo@um.com"}')$$,'já foi ativada','WePill não troca o responsável de casa ativa');
select wepill_contrato(current_setting('t.c1')::uuid,'{"situacao":"encerrada"}');
select pg_temp.como('b1','rita@um.com');
select pg_temp.ok(json_array_length(minhas_casas())=0 and (select count(*) from residentes)=0,'casa encerrada não abre');
select pg_temp.como('a1','jack@wepill.com');
select wepill_contrato(current_setting('t.c1')::uuid,'{"situacao":"reabrir"}');
select pg_temp.como('b1','rita@um.com');
select pg_temp.ok((select count(*) from residentes)=1,'reabrir traz tudo de volta');
delete from casa_equipe where id='e2';
reset role;
select pg_temp.ok(not exists(select 1 from auth.users where email like 'ana.x@%') and exists(select 1 from auth.users where email='rita@um.com'),'excluir o profissional apaga só o acesso dele');
\echo TODOS OS TESTES PASSARAM
