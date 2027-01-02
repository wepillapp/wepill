-- WePill · teste de supabase/24-casa-permissao-suspender.sql, com dados inventados. Rodar depois de tests/casa-suspender-motivo.sql, na mesma chamada do psql.
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
create temp table h0 as select count(*) n from casa_historico;
\i supabase/24-casa-permissao-suspender.sql
select pg_temp.ok((select bool_and(suspende = (funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)'))) from casa_equipe) and (select count(*) from casa_historico)=(select n from h0),'enfermagem e médicos já cadastrados ficam com a permissão, sem sujar o histórico');
update casa_equipe set suspende=false where casa_id=current_setting('t.a')::uuid and id='cui';
\i supabase/24-casa-permissao-suspender.sql
update auth.sessions set created_at=now();
update casa_itens set dados=dados-'suspenso' where casa_id=current_setting('t.a')::uuid and id='i1';
delete from casa_avisos;
create function pg_temp.susp() returns boolean language sql security definer as $$ select dados ? 'suspenso' from public.casa_itens where casa_id=current_setting('t.a')::uuid and id='i1' $$;
create function pg_temp.volta() returns void language sql security definer as $$ update public.casa_itens set dados=dados-'suspenso' where casa_id=current_setting('t.a')::uuid and id='i1' $$;
create function pg_temp.velho(n int) returns void language sql security definer as $$ update auth.sessions set created_at=now()-interval '4 minutes' where id=pg_temp.u(n) $$;
create temp table quem as select (select pg_temp.u(n)) u, n from generate_series(1,9) n; grant select on quem to authenticated;
set role authenticated; select pg_temp.eu(4);
-- cuidador sem permissão: recusa; não consegue se dar a permissão
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1','x')->>'erro' like 'você não tem permissão%','sem a permissão não suspende');
do $$ begin update casa_equipe set suspende=true where casa_id=current_setting('t.a')::uuid and id='cui'; exception when others then null; end $$;
select pg_temp.ok(not casa_pode(current_setting('t.a')::uuid,'suspender'),'profissional não se dá a permissão');
select item_pedir_suspensao(current_setting('t.a')::uuid,'i1','Tontura');
-- administrador aprova o pedido sem digitar senha, mesmo com login antigo
select pg_temp.eu(1);
update casa_equipe set suspende=true where casa_id=current_setting('t.a')::uuid and id='adm';
select pg_temp.velho(1);
select pg_temp.ok(casa_pode(current_setting('t.a')::uuid,'suspender'),'administrador marca a própria permissão');
select item_suspender(current_setting('t.a')::uuid,'i1','Pedido de C: Tontura') as r \gset
select pg_temp.ok(:'r'::json->>'ok'='true','administrador aprova o pedido com um toque');
select pg_temp.ok(pg_temp.susp() and (select resposta from casa_avisos where tipo='pedido')='suspenso','pedido fica respondido');
-- sem pedido aberto, a senha continua obrigatória até para o administrador
select pg_temp.volta();
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1','x')->>'erro' like 'confirme%','sem pedido, administrador confirma que é ele');
-- administrador dá a permissão ao cuidador
update casa_equipe set suspende=true where casa_id=current_setting('t.a')::uuid and id='cui';
select pg_temp.ok((select count(*) from casa_historico where texto like '%agora pode suspender remédios')>=1,'permissão dada fica no histórico');
select pg_temp.eu(4);
select pg_temp.velho(4);
select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1','Alergia')->>'erro' like 'confirme%','com a permissão ainda precisa da senha');
select pg_temp.ok(not casa_pode(current_setting('t.a')::uuid,'prescricao') and not casa_pode(current_setting('t.a')::uuid,'arquivar'),'a permissão não libera mudar a receita nem administrar');
reset role; update auth.sessions set created_at=now(); set role authenticated;
select item_suspender(current_setting('t.a')::uuid,'i1','Alergia') as r \gset
select pg_temp.ok(:'r'::json->>'ok'='true' and pg_temp.susp(),'com permissão, motivo e senha, o cuidador suspende');
select pg_temp.eu(1);
select pg_temp.ok((select count(*) from casa_avisos where tipo='suspenso' and motivo='Alergia' and visto_em is null)=1,'administrador é avisado do que o cuidador suspendeu');
\echo PERMISSAO OK
