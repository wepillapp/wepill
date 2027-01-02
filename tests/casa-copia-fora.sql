-- WePill · teste de supabase/25-casa-copia-fora.sql, com dados inventados. Rodar depois de tests/casa-permissao-suspender.sql, na mesma chamada do psql.
reset role; select set_config('t.uid','',false), set_config('t.jwt','{}',false);
\i supabase/25-casa-copia-fora.sql
\i supabase/25-casa-copia-fora.sql
insert into casa_doses(casa_id,id,dia,status) values (current_setting('t.a')::uuid,'muito-velha',current_date-400,'tomada') on conflict do nothing;
select pg_temp.ok((select count(*) from jsonb_array_elements(copia.montar_tudo(current_setting('t.a')::uuid)->'casa_doses') x where x->>'id'='muito-velha')=1,'cópia de fora leva as doses antigas');
select pg_temp.ok((select count(*) from copia.passe)=1 and copia_fora_passe((select valor from copia.passe)) and not copia_fora_passe('x') and copia_fora_passe(null) is not true,'passe interno nasce sozinho e confere');
select pg_temp.ok((select bool_and(not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute') and has_function_privilege('service_role',oid,'execute')) from pg_proc where proname like 'copia\_fora\_%') and (select bool_and(not has_function_privilege('anon',oid,'execute')) from pg_proc where proname in ('wepill_chave','wepill_copias_fora')),'só o servidor monta e anota a cópia');
select pg_temp.ok(not has_schema_privilege('authenticated','copia','usage') and not has_schema_privilege('anon','copia','usage'),'o site não alcança o esquema copia');
set role authenticated; select pg_temp.eu(1);
do $$ begin perform wepill_copias_fora(); raise exception 'passou'; exception when others then if sqlerrm not like '%só do WePill%' then raise; end if; end $$;
do $$ begin perform wepill_chave(repeat('a',400),'0123456789abcdef'); raise exception 'passou'; exception when others then if sqlerrm not like '%só do WePill%' then raise; end if; end $$;
reset role;
select copia_fora_anota(current_setting('t.a')::uuid,'a',10,'0123456789abcdef',''), copia_fora_anota(current_setting('t.a')::uuid,'b',0,'0123456789abcdef','Cloudflare respondeu 500');
insert into auth.users values ('00000000-0000-0000-0000-00000000ee01','jackcopia@wepill.com') on conflict do nothing; insert into casa_wepill values ('jackcopia@wepill.com') on conflict do nothing;
insert into auth.sessions select '00000000-0000-0000-0000-00000000ee01','00000000-0000-0000-0000-00000000ee01' on conflict (id) do update set created_at=now();
select set_config('t.uid','00000000-0000-0000-0000-00000000ee01',false), set_config('t.jwt','{"email":"jackcopia@wepill.com","session_id":"00000000-0000-0000-0000-00000000ee01"}',false);
set role authenticated;
select wepill_chave(repeat('a',400),'0123456789abcdef');
select pg_temp.ok(wepill_copias_fora()->>'digital'='0123456789abcdef' and (wepill_copias_fora()->'casas'->current_setting('t.a')->>'ok') is not null and wepill_copias_fora()->'casas'->current_setting('t.a')->>'erro' like 'Cloudflare%','WePill vê a última cópia boa e o último erro');
reset role; update auth.sessions set created_at=now()-interval '11 minutes' where id='00000000-0000-0000-0000-00000000ee01'; set role authenticated;
do $$ begin perform wepill_chave(repeat('a',400),'0123456789abcdef'); raise exception 'passou'; exception when others then if sqlerrm not like '%entre de novo%' then raise; end if; end $$;
\echo FORA OK
