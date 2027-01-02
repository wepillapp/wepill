-- WePill · teste de supabase/19-casa-seguranca.sql, com dados inventados. Rodar depois dos outros três, no mesmo banco local:
-- psql -q -t -v ON_ERROR_STOP=1 -d casa_cad -f tests/casa-cadastro.sql -f tests/casa-copia.sql -f tests/casa-historico.sql -f tests/casa-seguranca.sql
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
create table if not exists auth.sessions(id uuid primary key, user_id uuid, created_at timestamptz default now());
grant all on all tables in schema public to authenticated;  -- como nasce no Supabase, para provar que o 19 fecha
revoke all on casa_contratos, casa_wepill, casa_historico from authenticated; grant select on casa_historico to authenticated;
\i supabase/19-casa-seguranca.sql
\i supabase/19-casa-seguranca.sql
-- duas casas, uma pessoa de cada função
insert into casas(nome) values ('Casa A') returning id as a \gset
insert into casas(nome) values ('Casa B') returning id as b \gset
select set_config('t.a', :'a', false), set_config('t.b', :'b', false);
insert into casa_contratos(casa_id,teste,situacao) values (:'a',true,'ativa'),(:'b',true,'ativa');
create function pg_temp.u(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0001-'||lpad(n::text,12,'0'))::uuid $$;
insert into auth.users select pg_temp.u(n), 'u'||n||'@x.com' from generate_series(1,9) n;
insert into auth.sessions select pg_temp.u(n), pg_temp.u(n) from generate_series(1,9) n;
insert into casa_equipe(casa_id,id,nome,funcao,admin,user_id,email) values (:'a','adm','Adm','Responsável',true,pg_temp.u(1),''),(:'a','enf','Enf','Enfermeiro(a)',false,pg_temp.u(2),''),
 (:'a','tec','Tec','Técnico(a) de enfermagem',false,pg_temp.u(3),''),(:'a','cui','Cui','Cuidador(a)',false,pg_temp.u(4),''),(:'a','fis','Fis','Fisioterapeuta',false,pg_temp.u(5),''),
 (:'a','esc','Esc','Administrativo',false,pg_temp.u(6),''),(:'b','adb','AdB','Enfermeiro(a) RT',true,pg_temp.u(7),''),(:'a','cu2','Cui Dois','Cuidador(a)',false,pg_temp.u(8),'');
insert into residentes(casa_id,id,nome,dados) values (:'a','r1','Dona Um','{}'),(:'b','r1','Dona Bê','{}');
insert into casa_itens(casa_id,id,residente_id,dados) values (:'a','i1','r1','{"nome":"Losartana","dose":"50 mg","qtd":2,"estoque":3,"horas":["08:00","20:00","21:00"]}'),(:'b','i1','r1','{"nome":"X","horas":["08:00"]}');
create function pg_temp.eu(n int) returns void language plpgsql as $$ begin perform set_config('t.uid', pg_temp.u(n)::text, false); perform set_config('t.jwt', json_build_object('email','u'||n||'@x.com','session_id',pg_temp.u(n))::text, false); end $$;
create function pg_temp.n(q text) returns int language plpgsql as $$ declare n int; begin execute q; get diagnostics n = row_count; return n; exception when insufficient_privilege then return -1; end $$;
create function pg_temp.reg(h text, s text default 'tomada', m text default '', d date default null, c text default 't.a') returns json language sql as $$ select dose_registrar(current_setting(c)::uuid,'i1',coalesce(d,(now() at time zone 'America/Sao_Paulo')::date),h,s,m,'') $$;
create function pg_temp.did(h text) returns text language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date||'|i1|'||h $$;
set role authenticated;

-- matriz: cada função x cada gravação. 1 = gravou, 0 ou -1 = negado
create temp table m(quem int, res int, item int, aval int, cons int, quarto int, apaga int, obs text);
insert into m values (1,1,-1,-1,1,1,1,'administrador sem função de saúde'),(2,1,1,1,1,-1,1,'enfermeiro'),(3,-1,-1,-1,1,-1,0,'técnico'),(4,-1,-1,-1,1,-1,0,'cuidador'),(5,-1,-1,1,1,-1,0,'fisioterapeuta'),(6,1,-1,-1,1,1,1,'administrativo'),(7,-1,-1,-1,-1,-1,0,'administrador de OUTRA casa'),(9,-1,-1,-1,-1,-1,0,'login sem casa');
do $$ declare x record; a text := current_setting('t.a'); k text; begin
  for x in select * from m loop perform pg_temp.eu(x.quem); k := 'k'||x.quem;
    perform pg_temp.ok(pg_temp.n(format('insert into residentes(casa_id,id,nome) values (%L,%L,''n'')',a,k))=x.res and (pg_temp.n(format('update residentes set nome=''Dona Um'' where casa_id=%L and id=''r1''',a))>0)=(x.res=1), x.obs||': residente');
    perform pg_temp.ok(pg_temp.n(format('insert into casa_itens(casa_id,id,residente_id,dados) values (%L,%L,''r1'',''{}'')',a,k))=x.item and (pg_temp.n(format('update casa_itens set dados=dados where casa_id=%L and id=''i1''',a))>0)=(x.item=1), x.obs||': prescrição');
    perform pg_temp.ok(pg_temp.n(format('insert into casa_avaliacoes(casa_id,id,residente_id,grau,dados) values (%L,%L,''r1'',''II'',''{"notas":{"1":2},"planilhas":["A"]}'')',a,k))=x.aval, x.obs||': avaliação');
    perform pg_temp.ok(pg_temp.n(format('insert into casa_consultas(casa_id,id,residente_id) values (%L,%L,''r1'')',a,k))=x.cons and pg_temp.n(format('delete from casa_consultas where casa_id=%L and id=%L',a,k))=x.apaga, x.obs||': consulta');
    perform pg_temp.ok(pg_temp.n(format('insert into casa_quartos(casa_id,id) values (%L,%L)',a,k))=x.quarto, x.obs||': quarto');
    perform pg_temp.ok(pg_temp.n(format('delete from residentes where casa_id=%L',a))=-1 and pg_temp.n(format('delete from casa_itens where casa_id=%L',a))=-1 and pg_temp.n('delete from casa_avaliacoes')=-1 and pg_temp.n('update casa_avaliacoes set grau=''I''')=-1, x.obs||': não apaga residente, remédio nem avaliação, e não reescreve avaliação');
    perform pg_temp.ok(pg_temp.n(format('insert into casa_doses(casa_id,id,dia,status,dado_por) values (%L,''z'',current_date,''tomada'',''Outro'')',a))=-1 and pg_temp.n('update casa_doses set dado_por=''Outro''')=-1 and pg_temp.n('delete from casa_doses')=-1 and pg_temp.n('truncate casa_quartos')=-1, x.obs||': não grava dose direto nem esvazia tabela');
  end loop; end $$;
select pg_temp.eu(4); select pg_temp.ok((select dados->>'grau' from residentes where casa_id=current_setting('t.a')::uuid and id='r1')='II','avaliação do fisioterapeuta atualiza o grau na ficha');
select pg_temp.ok(pg_temp.n('update casa_equipe set admin=true,funcao=''Enfermeiro(a)'' where id=''cui''')=0,'cuidador não muda a própria função');

-- doses
select pg_temp.eu(1); select pg_temp.ok(pg_temp.reg('08:00')->>'erro' like 'sua função%','administrador sem função de saúde não registra dose');
select pg_temp.eu(7); select pg_temp.ok(pg_temp.reg('08:00')->>'erro' like 'sua função%','outra casa não registra dose aqui');
select pg_temp.eu(4); select set_config('t.r', pg_temp.reg('08:00')::text, false);
select pg_temp.ok((current_setting('t.r')::json->'dose'->>'dado_por')='Cui' and (current_setting('t.r')::json->>'estoque')='1','dose leva o nome do login e baixa o estoque (3 - 2)');
select pg_temp.eu(8); select set_config('t.r', pg_temp.reg('08:00')::text, false);
select pg_temp.ok((current_setting('t.r')::json->>'ja')='true' and (current_setting('t.r')::json->'dose'->>'dado_por')='Cui' and (current_setting('t.r')::json->>'estoque')='1','repetida por outra pessoa: mantém quem deu e não baixa de novo');
select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('08:00'),'x')->>'erro' like 'depois de 15%','colega não desfaz a dose de outro');
select pg_temp.ok(pg_temp.reg('20:00')->>'estoque'='0','estoque não fica negativo (1 - 2)');
select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('20:00'))->>'estoque'='1','desfazer devolve só o que tinha saído');
select pg_temp.ok(pg_temp.reg('20:00','pulada')->>'erro' like 'diga o motivo%' and pg_temp.reg('20:00','pulada','Recusou')->>'ok'='true','não deu exige motivo');
select pg_temp.ok(pg_temp.reg('09:30')->>'erro' like 'a prescrição mudou%' and pg_temp.reg('21:00','tomada','',current_date-5)->>'erro' like 'só dá%' and pg_temp.reg('21:00','tomada','',current_date+3)->>'erro' like 'só dá%','horário fora da prescrição, data antiga e data futura são recusados');
reset role; update casa_doses set atualizado=atualizado where false; alter table casa_doses disable trigger casa_toque; update casa_doses set atualizado=now()-interval '16 minutes' where casa_id=:'a'; alter table casa_doses enable trigger casa_toque; set role authenticated;
select pg_temp.eu(4); select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('08:00'),'x')->>'erro' like 'depois de 15%','passados 15 minutos nem o autor desfaz');
select pg_temp.eu(2); select pg_temp.ok(dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('08:00'))->>'erro' like 'escreva o motivo%' and dose_desfazer(current_setting('t.a')::uuid,pg_temp.did('08:00'),'Residente errado')->>'estoque'='3','enfermeiro desfaz com motivo e o estoque volta');
select pg_temp.ok((select array_agg(tipo||':'||nome||':'||motivo order by id) from casa_dose_eventos where dose_id=pg_temp.did('08:00'))=array['registrada:Cui:','desfeita:Enf:Residente errado'],'a dose desfeita continua no registro, com autor e motivo');
select pg_temp.ok(pg_temp.n('delete from casa_dose_eventos')=-1 and pg_temp.n('update casa_dose_eventos set nome=''x''')=-1,'ninguém muda o registro de doses');
select pg_temp.eu(7); select pg_temp.ok((select count(*) from casa_dose_eventos)=0,'outra casa não vê o registro de doses');

-- suspender e arquivar
select pg_temp.eu(4); select pg_temp.ok(item_suspender(current_setting('t.a')::uuid,'i1')->>'erro' is not null and residente_arquivar(current_setting('t.a')::uuid,'r1')->>'erro' is not null,'cuidador não suspende nem arquiva');
select pg_temp.eu(2); select item_suspender(current_setting('t.a')::uuid,'i1');
select pg_temp.nega($$update casa_itens set dados='{"nome":"volta"}' where casa_id=current_setting('t.a')::uuid and id='i1'$$,'suspenso','remédio suspenso não volta pela tela');
select pg_temp.eu(4); select pg_temp.ok(pg_temp.reg('21:00')->>'erro' like 'este remédio%','não registra dose de remédio suspenso');
select pg_temp.eu(1); select residente_arquivar(current_setting('t.a')::uuid,'r1');
select pg_temp.ok(exists(select 1 from residentes where casa_id=current_setting('t.a')::uuid and id='r1' and dados ? 'arquivado'),'administrador arquiva e o registro fica');
update casa_equipe set funcao='Enfermeiro(a)' where id='cui' and casa_id=current_setting('t.a')::uuid;
select pg_temp.ok((select count(*) from casa_historico where texto like 'Suspendeu o remédio Losartana%' or texto like 'Arquivou o residente Dona Um%' or texto like '%função: de Cuidador(a) para Enfermeiro(a)%')=3,'histórico diz suspendeu, arquivou e a troca de função');

-- editar a receita sem enviar o estoque não desfaz a baixa de uma dose
select pg_temp.eu(2);
insert into casa_itens(casa_id,id,residente_id,dados) values (current_setting('t.a')::uuid,'est','r1','{"nome":"X","estoque":7,"horas":["08:00"]}')
  on conflict (casa_id,id) do update set dados=excluded.dados;
insert into casa_itens(casa_id,id,residente_id,dados) values (current_setting('t.a')::uuid,'est','r1','{"nome":"Y","horas":["09:00"]}')
  on conflict (casa_id,id) do update set dados=excluded.dados;
select pg_temp.ok((select dados->>'nome'='Y' and dados->>'estoque'='7' from casa_itens where id='est'),'editar a receita mantém o estoque do banco');
update casa_itens set dados='{"nome":"Y","estoque":30}' where id='est';
select pg_temp.ok((select dados->>'estoque'='30' from casa_itens where id='est'),'estoque novo digitado vale');
update casa_itens set dados='{"nome":"Z","_antes":{"nome":"Y","estoque":7}}' where id='est';
select pg_temp.ok((select dados='{"nome":"Z","estoque":30}' from casa_itens where id='est'),'receita igual à lida: grava, mesmo com estoque diferente');
select pg_temp.nega($$update casa_itens set dados='{"nome":"W","_antes":{"nome":"Y"}}' where id='est'$$,'Outra pessoa mudou','receita mudada por outra pessoa não é sobrescrita');
update casa_itens set dados='{"nome":"Z","_antes":{"nome":"Y"}}' where id='est';
select pg_temp.ok((select not dados ? '_antes' and dados->>'nome'='Z' from casa_itens where id='est'),'reenvio da mesma mudança não dá conflito');

-- formatos
select pg_temp.eu(2);
select pg_temp.nega($$insert into casa_itens(casa_id,id,residente_id) values (current_setting('t.a')::uuid,'x"><img','r1')$$,'formato_id','identificador com código é recusado');
select pg_temp.nega($$insert into casa_avaliacoes(casa_id,id,residente_id,dados) values (current_setting('t.a')::uuid,'av','r1','{"notas":{"1":"<img>"}}')$$,'formato_dados','nota com código é recusada');
select pg_temp.nega($$insert into casa_avaliacoes(casa_id,id,residente_id,dados) values (current_setting('t.a')::uuid,'av','r1','{"data":"<img>"}')$$,'formato_dados','data com código é recusada');
select pg_temp.nega($$insert into casa_itens(casa_id,id,residente_id,dados) values (current_setting('t.a')::uuid,'gg','r1',jsonb_build_object('o',repeat('a',70000)))$$,'tamanho','texto enorme é recusado');
select pg_temp.eu(1);
select pg_temp.nega($$update casas set config='{"logo":"x\" onerror=\"1"}' where id=current_setting('t.a')::uuid$$,'formato_logo','logo com código é recusada');
select pg_temp.nega($$update casas set config='{"logo":"data:image/svg+xml;base64,AAAA"}' where id=current_setting('t.a')::uuid$$,'formato_logo','logo SVG é recusada');

-- sessão
select pg_temp.ok((select count(*) from residentes)>0,'sessão nova lê');
reset role; update auth.sessions set created_at=now()-interval '13 hours' where id=pg_temp.u(1); set role authenticated;
select pg_temp.ok((select count(*) from residentes)=0 and json_array_length(minhas_casas())=0 and pg_temp.n('update casas set nome=nome')=0,'depois de 12 horas não lê nem grava');
reset role; delete from auth.sessions where id=pg_temp.u(2); set role authenticated;
select pg_temp.eu(2); select pg_temp.ok((select count(*) from residentes)=0,'sessão encerrada perde o acesso na hora');
select set_config('t.jwt', json_build_object('email','u3@x.com','session_id',pg_temp.u(4))::text, false); select pg_temp.ok((select count(*) from residentes)=0,'sessão de outra pessoa não serve');
reset role; create table public.nova(x int); create function public.nova_f() returns int language sql as 'select 1';
select pg_temp.ok(not has_table_privilege('anon','public.nova','select') and not has_table_privilege('authenticated','public.nova','select'),'tabela nova nasce fechada'); drop table public.nova; drop function public.nova_f();
-- cópia de segurança continua voltando
select set_config('t.uid','',false), set_config('t.jwt','{}',false);
select copia.fazer(); delete from casas where id=:'a'; select copia.repor(:'a', (select max(dia) from copia.casas where casa_id=:'a'));
select pg_temp.ok((select count(*) from residentes where casa_id=:'a')>=3,'a cópia de segurança continua voltando com as regras novas');
\echo SEGURANCA OK
