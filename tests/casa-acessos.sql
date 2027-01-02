-- WePill · teste de supabase/22-casa-acessos.sql, com dados inventados. Rodar depois de tests/casa-dose-cedo.sql, na mesma chamada do psql.
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
\i supabase/22-casa-acessos.sql
\i supabase/22-casa-acessos.sql
insert into auth.sessions select pg_temp.u(n), pg_temp.u(n) from generate_series(1,9) n on conflict (id) do update set created_at=now(), user_id=excluded.user_id;
update casa_itens set dados='{"nome":"Losartana","qtd":1,"estoque":9,"horas":["00:00"]}' where casa_id=current_setting('t.a')::uuid and id='i1';
update residentes set dados=dados-'arquivado' where casa_id=current_setting('t.a')::uuid;
delete from casa_doses where casa_id=current_setting('t.a')::uuid;
update casa_equipe set funcao='Cuidador(a)' where casa_id=current_setting('t.a')::uuid and id='cui';
create function pg_temp.ac(q text default 'true') returns bigint language plpgsql security definer as $$ declare n bigint; begin execute 'select count(*) from public.casa_acessos where casa_id=current_setting(''t.a'')::uuid and '||q into n; return n; end $$;
set role authenticated; select pg_temp.eu(4);
select casa_abriu(current_setting('t.a')::uuid,'entrada'), casa_abriu(current_setting('t.a')::uuid,'ficha','r1'), casa_abriu(current_setting('t.a')::uuid,'ficha','r1'), casa_abriu(current_setting('t.a')::uuid,'ficha','nao-existe'), casa_abriu(current_setting('t.a')::uuid,'outro');
select pg_temp.ok(pg_temp.ac()=2 and pg_temp.ac($$tipo='ficha' and residente_id='r1' and equipe_id<>'' and nome<>'' and texto like 'Abriu a ficha de _%'$$)=1,'entrada e ficha ficam guardadas uma vez, com nome');
select pg_temp.ok((select count(*) from casa_acessos)=0,'quem não administra não lê os acessos');
select pg_temp.nega($$insert into casa_acessos(casa_id,tipo,texto) values (current_setting('t.a')::uuid,'ficha','x')$$,'permission denied','ninguém escreve direto nos acessos');
select pg_temp.nega($$select casa_recusa(current_setting('t.a')::uuid,'sua função x')$$,'permission denied','ninguém chama a recusa direto');
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1')->>'erro' like 'só a enfermagem%' and pg_temp.ac($$tipo='negado' and texto like 'Tentativa recusada: só a enfermagem%' and equipe_id<>''$$)=1,'suspender sem permissão é recusado e fica guardado');
select pg_temp.ok(pg_temp.reg('00:00')->>'ok'='true' and pg_temp.reg('00:00')->>'ja'='true' and pg_temp.reg('03:33')->>'erro' like 'a prescrição mudou%','dose continua funcionando igual');
select pg_temp.eu(7); select pg_temp.ok(pg_temp.reg('00:00')->>'erro' like 'sua função%' and pg_temp.ac($$equipe_id='' and nome='Alguém de fora da casa'$$)=1,'tentativa de outra casa fica guardada');
select casa_abriu(current_setting('t.a')::uuid,'ficha','r1'); select pg_temp.ok(pg_temp.ac()=4,'outra casa não registra abertura aqui');
select pg_temp.eu(1);
select pg_temp.ok((select count(*) from casa_acessos)=4,'o administrador lê');
select pg_temp.ok(pg_temp.n('delete from casa_acessos')=-1 and pg_temp.n('update casa_acessos set nome=''x''')=-1,'nem o administrador apaga ou muda');
select pg_temp.eu(2);
-- aviso e pedido de suspensão
select pg_temp.eu(4);
select pg_temp.ok(item_pedir_suspensao(current_setting('t.a')::uuid,'i1',' ')->>'erro' like 'escreva o motivo%','pedido sem motivo é recusado');
select pg_temp.ok(item_pedir_suspensao(current_setting('t.a')::uuid,'i1','Manchas na pele')->>'ok'='true' and item_pedir_suspensao(current_setting('t.a')::uuid,'i1','De novo')->>'ja'='true','cuidador pede a suspensão uma vez');
select pg_temp.ok((select not dados ? 'suspenso' from casa_itens where casa_id=current_setting('t.a')::uuid and id='i1') and (select count(*) from casa_avisos)=0,'pedir não suspende, e quem pediu não lê os avisos');
select pg_temp.eu(7); select pg_temp.ok(item_pedir_suspensao(current_setting('t.a')::uuid,'i1','x')->>'erro' like 'sua função%' and aviso_responder(current_setting('t.a')::uuid,1)->>'erro' is not null and (select count(*) from casa_avisos)=0,'outra casa não pede, não responde e não lê');
reset role; update casa_equipe set funcao='Enfermeiro(a)', admin=false, ativo=true where casa_id=current_setting('t.a')::uuid and id='enf'; select set_config('t.av',(select max(id) from casa_avisos)::text,false); set role authenticated;
select pg_temp.eu(4); select pg_temp.ok(aviso_responder(current_setting('t.a')::uuid,current_setting('t.av')::bigint)->>'erro' like 'só a enfermagem%','quem pediu não responde o próprio pedido');
select pg_temp.eu(2); select pg_temp.ok((select count(*) from casa_avisos where tipo='pedido' and motivo='Manchas na pele' and remedio like 'Losartana%')=1,'a enfermagem recebe o pedido');
select pg_temp.ok(aviso_responder(current_setting('t.a')::uuid,(select max(id) from casa_avisos))->>'ok'='true','responde'); select pg_temp.ok((select resposta from casa_avisos order by id desc limit 1)='mantido','a enfermagem pode manter o remédio');
select pg_temp.eu(4); select item_pedir_suspensao(current_setting('t.a')::uuid,'i1','Piorou');
select pg_temp.eu(2); select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1')->>'ok'='true','enfermagem suspende'); select pg_temp.ok(not exists(select 1 from casa_avisos where tipo='pedido' and visto_em is null) and (select count(*) from casa_avisos where tipo='suspenso')=0,'suspender fecha o pedido; o aviso não é para a enfermagem');
select pg_temp.eu(1); select pg_temp.ok((select count(*) from casa_avisos where tipo='suspenso' and nome<>'' and residente<>'' and visto_em is null)=1,'o administrador recebe o aviso com nome, remédio e residente');
select pg_temp.ok(aviso_responder(current_setting('t.a')::uuid,(select id from casa_avisos where tipo='suspenso'))->>'ok'='true','dá ciência'); select pg_temp.ok((select visto_nome<>'' from casa_avisos where tipo='suspenso') and (select count(*) from casa_historico where texto like 'Ficou ciente da suspensão de Losartana%')=1,'ciente fica no histórico');
select pg_temp.ok(pg_temp.n('delete from casa_avisos')=-1,'ninguém apaga avisos');
reset role; update casa_itens set dados=dados-'suspenso' where casa_id=current_setting('t.a')::uuid; set role authenticated;
-- desfazer antigo sem permissão devolve a dose junto, como antes
reset role; update casa_doses set atualizado=now()-interval '1 hour', atualizado_por=pg_temp.u(2) where casa_id=current_setting('t.a')::uuid; set role authenticated;
select pg_temp.eu(4); select pg_temp.ok((r->>'erro') like 'depois de 15%' and r->'dose'->>'item_id'='i1','recusa ao desfazer continua devolvendo a dose') from (select dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('00:00')) r) x;
-- cópia completa: casa apagada volta com histórico, registros de dose e acessos
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
create temp table antes as select (select count(*) from casa_historico where casa_id=current_setting('t.a')::uuid) h,(select count(*) from casa_dose_eventos where casa_id=current_setting('t.a')::uuid) e,pg_temp.ac() a;
select copia.fazer(); delete from casas where id=current_setting('t.a')::uuid;
select pg_temp.ok(pg_temp.ac()=0,'casa apagada');
select copia.repor(current_setting('t.a')::uuid,(select max(dia) from copia.casas where casa_id=current_setting('t.a')::uuid));
select pg_temp.ok(h>0 and e>0 and a>0 and h=(select count(*) from casa_historico where casa_id=current_setting('t.a')::uuid) and e=(select count(*) from casa_dose_eventos where casa_id=current_setting('t.a')::uuid) and a=pg_temp.ac(),'a cópia devolve histórico, registros de dose e acessos') from antes;
select copia.repor(current_setting('t.a')::uuid,(select max(dia) from copia.casas where casa_id=current_setting('t.a')::uuid));
select pg_temp.ok(a=pg_temp.ac(),'repor duas vezes não duplica') from antes;
set role authenticated; select pg_temp.eu(4); select casa_abriu(current_setting('t.a')::uuid,'copia'); reset role;
select pg_temp.ok(pg_temp.ac($$tipo='copia'$$)=1,'depois de repor, novos registros continuam entrando');
\echo ACESSOS OK
