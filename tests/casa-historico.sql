-- WePill · teste de supabase/18-casa-historico.sql. Rodar depois dos outros dois, no mesmo banco local:
-- psql -q -t -v ON_ERROR_STOP=1 -d casa_cad -f tests/casa-cadastro.sql -f tests/casa-copia.sql -f tests/casa-historico.sql
reset role;
\i supabase/18-casa-historico.sql
\i supabase/18-casa-historico.sql
insert into auth.users values ('00000000-0000-0000-0000-0000000000d1','leo.x@equipe.casa.wepill.com.br');
set role authenticated; select pg_temp.como('b1','rita@um.com');
insert into casa_equipe(casa_id,id,nome) values (current_setting('t.c1')::uuid,'leo','Leo Dias');
insert into residentes(casa_id,id,nome) values (current_setting('t.c1')::uuid,'h1','Dona Helena');
insert into casa_itens(casa_id,id,residente_id,dados) values (current_setting('t.c1')::uuid,'i1','h1','{"nome":"Losartana","dose":"50 mg","estoque":10}');
reset role; update casa_equipe set user_id='00000000-0000-0000-0000-0000000000d1', login='leo' where id='leo'; set role authenticated;
select pg_temp.como('d1','leo.x@equipe.casa.wepill.com.br');
insert into casa_doses(casa_id,id,dia,item_id,hora,status) values (current_setting('t.c1')::uuid,'d1','2027-01-02','i1','08:00','tomada');
update casa_itens set dados = dados || '{"estoque":9}' where id='i1';
insert into casa_doses(casa_id,id,dia,item_id,hora,status,motivo) values (current_setting('t.c1')::uuid,'d2','2027-01-02','i1','20:00','pulada','Recusou');
select pg_temp.ok((select count(*) from casa_historico)=0,'profissional não lê o histórico');
select pg_temp.nega($$select casa_ex_equipe(current_setting('t.c1')::uuid)$$,'só o responsável','profissional não lista quem saiu');
select pg_temp.como('b1','rita@um.com');
select pg_temp.ok((select array_agg(texto order by id) from casa_historico where equipe_id='leo')=array['Deu Losartana 50 mg das 08:00 de 02/01 · Dona Helena','Não deu Losartana 50 mg das 20:00 de 02/01 · Dona Helena · Recusou'],'anota as doses com a frase certa, sem repetir a baixa de estoque');
select pg_temp.nega($$delete from casa_historico$$,'permission denied','nem o administrador apaga o histórico');
update casa_equipe set ativo=false where id='leo';
select pg_temp.como('d1','leo.x@equipe.casa.wepill.com.br');
select pg_temp.ok(json_array_length(minhas_casas())=0 and (select count(*) from residentes)=0,'bloqueado perde o acesso na hora');
select pg_temp.nega($$insert into casa_doses(casa_id,id,dia,status) values (current_setting('t.c1')::uuid,'d9','2027-01-02','tomada')$$,'row-level security','bloqueado não grava');
select pg_temp.como('b1','rita@um.com');
update casa_equipe set ativo=true where id='leo';
select pg_temp.como('d1','leo.x@equipe.casa.wepill.com.br'); select pg_temp.ok(json_array_length(minhas_casas())=1,'liberado volta com a mesma senha');
select pg_temp.como('b1','rita@um.com');
delete from casa_equipe where id='leo';
select pg_temp.ok((select count(*) from casa_historico where equipe_id='leo')=2 and (casa_ex_equipe(current_setting('t.c1')::uuid)->0->>'nome')='Leo Dias','excluído continua no histórico');
select pg_temp.ok((select array_agg(texto order by id) from casa_historico where texto like '%Leo%')=array['Cadastrou o profissional Leo Dias','Bloqueou o acesso de Leo Dias','Liberou o acesso de Leo Dias','Excluiu o profissional Leo Dias'],'anota bloqueio, liberação e exclusão');
select pg_temp.como('b2','davi@dois.com');
select pg_temp.ok((select count(*) from casa_historico)=0,'outra casa não vê o histórico');
reset role;
select pg_temp.ok(not exists(select 1 from auth.users where email like 'leo.x@%'),'excluir apaga o login');
delete from casas where id=current_setting('t.c1')::uuid;
select pg_temp.ok(true,'apagar a casa continua funcionando');
\echo HISTORICO OK
