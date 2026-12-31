-- WePill · teste de supabase/17-casa-copia.sql. Rodar depois de casa-cadastro.sql, no mesmo banco local:
-- psql -q -t -v ON_ERROR_STOP=1 -d casa_cad -f tests/casa-cadastro.sql -f tests/casa-copia.sql   (cron de mentira)
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
create schema if not exists cron;
create or replace function cron.schedule(a text, b text, c text) returns bigint language sql as $$ select 1::bigint $$;
\! sed 's/^create extension if not exists pg_cron;//' supabase/17-casa-copia.sql > /tmp/17-local.sql
\i /tmp/17-local.sql
\i /tmp/17-local.sql
insert into casa_doses(casa_id,id,dia,status) values (current_setting('t.c1')::uuid,'nova',current_date,'tomada'),(current_setting('t.c1')::uuid,'velha',current_date-60,'tomada');
insert into casa_equipe(casa_id,id,nome,login,user_id) values (current_setting('t.c1')::uuid,'e5','Bia','bia',gen_random_uuid());
insert into residentes(casa_id,id,nome) values (current_setting('t.c2')::uuid,'r1','Outra casa');
select pg_temp.ok(copia.fazer()=3 and (select count(*) from copia.casas)=3,'uma cópia por casa por dia');
select pg_temp.ok((select jsonb_array_length(dados->'casa_doses') from copia.casas where casa_id=current_setting('t.c1')::uuid)=1,'cópia diária leva as doses recentes');
-- erro humano: muda e apaga
update residentes set nome='ERRADO' where casa_id=current_setting('t.c1')::uuid;
insert into residentes(casa_id,id,nome) values (current_setting('t.c1')::uuid,'r2','Cadastrado depois');
select copia.repor(current_setting('t.c1')::uuid,(select max(dia) from copia.casas));
select pg_temp.ok((select nome from residentes where casa_id=current_setting('t.c1')::uuid and id='r1')='Maria' and exists(select 1 from residentes where id='r2'),'repor corrige o errado e mantém o que veio depois');
delete from casa_doses where id='velha'; delete from residentes where casa_id=current_setting('t.c1')::uuid;
select copia.desfazer(current_setting('t.c1')::uuid, now()-interval '1 hour');
select pg_temp.ok((select count(*) from residentes where casa_id=current_setting('t.c1')::uuid)=2 and exists(select 1 from casa_doses where id='velha'),'lixeira traz de volta o que foi apagado');
-- pior caso: a casa inteira apagada
delete from casas where id=current_setting('t.c1')::uuid;
select copia.repor(current_setting('t.c1')::uuid,(select max(dia) from copia.casas));
select pg_temp.ok((select count(*) from residentes where casa_id=current_setting('t.c1')::uuid)=1 and (select cnpj from casa_contratos where casa_id=current_setting('t.c1')::uuid)='11222333000181' and (select count(*) from casa_equipe where casa_id=current_setting('t.c1')::uuid)=2,'casa apagada volta inteira da cópia');
select pg_temp.ok((select nome from residentes where casa_id=current_setting('t.c2')::uuid)='Outra casa','a outra casa não é tocada');
select pg_temp.nega($$select copia.repor_arquivo('{"versao":1,"casas":[{"id":"00000000-0000-0000-0000-000000000001","nome":"zz"}],"residentes":[{"casa_id":"00000000-0000-0000-0000-000000000002","id":"x"}]}')$$,'outra casa','arquivo com registro de outra casa é recusado');
update copia.casas set dia=dia-40 where casa_id=current_setting('t.c2')::uuid; select copia.fazer();
select pg_temp.ok(not exists(select 1 from copia.casas where dia<current_date-31),'cópia com mais de 30 dias sai');
set role authenticated;
select pg_temp.como('b1','rita@um.com');
select pg_temp.nega($$select * from copia.casas$$,'permission denied','a casa não abre as cópias');
select pg_temp.nega($$select copia.fazer()$$,'permission denied','a casa não chama as funções de cópia');
select pg_temp.nega($$select wepill_copias()$$,'só do WePill','só o WePill vê a data da cópia');
delete from residentes where id='r1';
select pg_temp.ok(true,'a casa continua podendo apagar registro');
select pg_temp.como('a1','jack@wepill.com');
select pg_temp.ok((select count(*) from json_object_keys(wepill_copias()))=3,'WePill vê a data da última cópia');
\echo COPIA OK
