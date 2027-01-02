-- WePill · teste de supabase/20-casa-liberacao.sql, com dados inventados. Rodar depois de tests/casa-seguranca.sql, no mesmo banco local e na mesma chamada do psql.
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
\i supabase/20-casa-liberacao.sql
\i supabase/20-casa-liberacao.sql
select pg_temp.ok((select count(*) from casa_equipe where conselho<>'')=0,'ninguém é mudado ao rodar');
insert into auth.sessions select pg_temp.u(n), pg_temp.u(n) from generate_series(1,9) n on conflict (id) do update set created_at=now(), user_id=excluded.user_id;
update casa_itens set dados='{"nome":"Losartana","qtd":1,"estoque":9,"horas":["08:00","21:00"]}' where casa_id=current_setting('t.a')::uuid and id='i1';
update residentes set dados=dados-'arquivado' where casa_id=current_setting('t.a')::uuid;
set role authenticated;
select pg_temp.eu(1); update casa_equipe set funcao='Enfermeiro(a) RT' where id='adm';
select pg_temp.ok(not casa_pode(current_setting('t.a')::uuid,'prescricao') and not casa_pode(current_setting('t.a')::uuid,'dose') and casa_pode(current_setting('t.a')::uuid,'arquivar'),'administrador com função de saúde sem registro não mexe em remédio');
select pg_temp.nega($$update casa_equipe set conselho='COREN' where id='adm'$$,'formato_conselho','registro sem número é recusado');
select pg_temp.nega($$update casa_equipe set conselho='<img src=1 2 3>' where id='adm'$$,'formato_conselho','registro com código é recusado');
update casa_equipe set conselho='COREN-PR 123456' where id='adm';
select pg_temp.ok(casa_pode(current_setting('t.a')::uuid,'prescricao') and casa_pode(current_setting('t.a')::uuid,'dose'),'com o registro, o próprio administrador se libera');
select pg_temp.ok((select count(*) from casa_historico where equipe_id='adm' and texto like '%função: de Responsável para Enfermeiro(a) RT%')=1 and (select count(*) from casa_historico where equipe_id='adm' and texto like '%registro: COREN-PR 123456%')=1,'o histórico guarda a função e o número');
insert into casa_equipe(casa_id,id,nome,funcao,conselho) values (current_setting('t.a')::uuid,'nov','Nova Enf','Enfermeiro(a)','COREN-PR 777888');
select pg_temp.ok((select count(*) from casa_historico where texto like '%Nova Enf · Enfermeiro(a) · registro: COREN-PR 777888')=1,'cadastrar profissional guarda função e registro');
select pg_temp.eu(2); select pg_temp.ok(casa_pode(current_setting('t.a')::uuid,'prescricao'),'quem não administra continua liberado pela função');
select pg_temp.ok(pg_temp.n('update casa_equipe set conselho=''COREN-PR 999999''')=0,'só o administrador muda registros');
-- senha de novo
select pg_temp.ok(casa_recente(),'login novo conta como recente');
reset role; update auth.sessions set created_at=now()-interval '11 minutes' where id=pg_temp.u(2) or id=pg_temp.u(1); set role authenticated;
select pg_temp.ok(not casa_recente() and item_suspender(current_setting('t.a')::uuid,'i1')->>'erro' like 'confirme%' and not (select dados ? 'suspenso' from casa_itens where casa_id=current_setting('t.a')::uuid and id='i1'),'login de 11 minutos não suspende remédio');
select pg_temp.eu(1); select pg_temp.ok(residente_arquivar(current_setting('t.a')::uuid,'r1')->>'erro' like 'confirme%','login de 11 minutos não arquiva residente');
select pg_temp.eu(4); select set_config('t.r', pg_temp.reg('21:00')::text, false);
reset role; update auth.sessions set created_at=now()-interval '11 minutes' where id=pg_temp.u(4); set role authenticated;
select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('21:00'))->>'ok'='true','quem marcou agora há pouco desfaz sem digitar a senha');
select set_config('t.r', pg_temp.reg('21:00')::text, false);
select pg_temp.eu(2); select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('21:00'),'engano')->>'erro' like 'confirme%','desfazer a dose de outra pessoa pede a senha');
reset role; update auth.sessions set created_at=now() where id=pg_temp.u(2); set role authenticated;
select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('21:00'),'engano')->>'ok'='true' and item_suspender(current_setting('t.a')::uuid,'i1')->>'ok'='true','depois de confirmar, desfaz e suspende');
-- cópia antiga, de antes da coluna nova, continua voltando
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
select copia.repor_arquivo((select jsonb_set(dados,'{casa_equipe}',(select jsonb_agg(x-'conselho') from jsonb_array_elements(dados->'casa_equipe') x)) from copia.casas where casa_id=current_setting('t.a')::uuid order by dia desc limit 1));
select pg_temp.ok((select count(*) from casa_equipe where casa_id=current_setting('t.a')::uuid)>=7,'cópia de antes do registro continua voltando');
\echo LIBERACAO OK
