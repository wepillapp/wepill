-- WePill · teste de supabase/23-casa-suspender-motivo.sql, com dados inventados. Rodar depois de tests/casa-acessos.sql, na mesma chamada do psql.
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
\i supabase/23-casa-suspender-motivo.sql
\i supabase/23-casa-suspender-motivo.sql
select pg_temp.ok((select count(*) from pg_proc where proname='item_suspender')=1,'só existe a versão com motivo');
update auth.sessions set created_at=now() where id=pg_temp.u(2);
update casa_itens set dados=dados-'suspenso' where casa_id=current_setting('t.a')::uuid and id='i1';
delete from casa_avisos;
set role authenticated; select pg_temp.eu(2);
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1')->>'erro' like 'escreva o motivo%' and item_suspender(current_setting('t.a')::uuid,'i1','  ')->>'erro' like 'escreva o motivo%','sem motivo não suspende');
reset role; update auth.sessions set created_at=now()-interval '4 minutes' where id=pg_temp.u(2); set role authenticated;
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1','Alergia')->>'erro' like 'confirme%','login de 4 minutos pede a senha de novo');
select pg_temp.ok(casa_recente(),'as outras ações continuam com 10 minutos');
select pg_temp.ok((select not dados ? 'suspenso' from casa_itens where casa_id=current_setting('t.a')::uuid and id='i1'),'recusas não suspendem');
reset role; update auth.sessions set created_at=now() where id=pg_temp.u(2); set role authenticated;
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1','Alergia na pele')->>'ok'='true','com motivo e senha suspende');
select pg_temp.eu(1);
select pg_temp.ok((select dados->'suspenso'->>'motivo' from casa_itens where casa_id=current_setting('t.a')::uuid and id='i1')='Alergia na pele' and (select motivo from casa_avisos where tipo='suspenso')='Alergia na pele' and (select count(*) from casa_historico where texto like 'Suspendeu o remédio Losartana%motivo: Alergia na pele')=1,'motivo fica no remédio, no aviso e no histórico');
\echo SUSPENDER OK
