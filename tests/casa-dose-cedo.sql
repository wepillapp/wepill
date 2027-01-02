-- WePill · teste de supabase/21-casa-dose-cedo.sql, com dados inventados. Rodar depois de tests/casa-liberacao.sql, na mesma chamada do psql.
-- o "agora" do banco é simulado trocando o horário da prescrição; perto da meia-noite não há horário 2 horas à frente, e o teste pula essa parte
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
\i supabase/21-casa-dose-cedo.sql
\i supabase/21-casa-dose-cedo.sql
insert into auth.sessions select pg_temp.u(n), pg_temp.u(n) from generate_series(1,9) n on conflict (id) do update set created_at=now(), user_id=excluded.user_id;
select to_char(now() at time zone 'America/Sao_Paulo' + interval '2 hours','HH24:MI') as longe, to_char(now() at time zone 'America/Sao_Paulo' + interval '40 minutes','HH24:MI') as perto,
  (now() at time zone 'America/Sao_Paulo')::time < '21:55' as da \gset
update casa_itens set dados=jsonb_build_object('nome','Losartana','qtd',1,'estoque',9,'horas',jsonb_build_array(:'longe',:'perto','00:00')) where casa_id=current_setting('t.a')::uuid and id='i1';
update residentes set dados=dados-'arquivado' where casa_id=current_setting('t.a')::uuid;
set role authenticated; select pg_temp.eu(4);
\if :da
select pg_temp.ok(pg_temp.reg(:'longe')->>'erro' like 'ainda não está na hora%','2 horas antes sem motivo é recusada');
select pg_temp.ok((select dados->>'estoque' from casa_itens where casa_id=current_setting('t.a')::uuid and id='i1')='9','recusada não mexe no estoque');
select pg_temp.ok(pg_temp.reg(:'perto')->>'ok'='true','40 minutos antes não pede motivo');
select pg_temp.ok(pg_temp.reg(:'longe','tomada','Exame às 10h')->>'ok'='true','2 horas antes com motivo é aceita');
select pg_temp.ok((select motivo from casa_dose_eventos where dose_id=pg_temp.did(:'longe') order by id desc limit 1)='Exame às 10h','o motivo fica no registro');
\endif
select pg_temp.ok(pg_temp.reg('00:00')->>'ok'='true' and pg_temp.reg('00:00')->>'ja'='true','dose atrasada não pede motivo');
\echo CEDO OK
