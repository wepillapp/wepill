-- WePill · 22 · Módulo Casa: quem abriu cada ficha, tentativas recusadas e cópia completa · 02/01/2027
-- Rode DEPOIS do 21, no banco das casas. Pode rodar mais de uma vez. Se rodar de novo o 17, 19, 20 ou 21, rode este e o 23 depois.
--  1. casa_acessos guarda quem entrou, que ficha abriu, quem baixou cópia e o que foi recusado. Só quem administra a casa lê; ninguém muda nem apaga pelo site.
--  2. Suspender um remédio avisa o administrador; quem só dá remédio pode pedir a suspensão à enfermagem ou ao médico.
--  3. A cópia de segurança passa a levar também o histórico, os registros de dose e os acessos.

create table if not exists public.casa_acessos (
  id           bigint generated always as identity primary key,
  casa_id      uuid not null references public.casas(id) on delete cascade,
  equipe_id    text not null default '',       -- vazio: alguém de fora da casa
  nome         text not null default '',
  por          uuid,
  em           timestamptz not null default now(),
  tipo         text not null check (tipo in ('entrada','ficha','copia','negado')),
  residente_id text not null default '',
  texto        text not null
);
create index if not exists casa_acessos_pessoa on public.casa_acessos(casa_id, equipe_id, em desc);
create index if not exists casa_acessos_ficha on public.casa_acessos(casa_id, residente_id, em desc) where residente_id <> '';
alter table public.casa_acessos enable row level security;
drop policy if exists ler on public.casa_acessos;
create policy ler on public.casa_acessos for select using (public.eh_admin_casa(casa_id));
revoke all on public.casa_acessos from anon, authenticated;
grant select on public.casa_acessos to authenticated;

-- a tela avisa o que foi aberto; o nome, a hora e o texto são do banco
create or replace function public.casa_abriu(p_casa uuid, p_tipo text, p_residente text default '') returns void
language plpgsql security definer set search_path = public as $$
declare q casa_equipe%rowtype; r text := ''; t text;
begin
  if p_tipo is null or p_tipo not in ('entrada','ficha','copia','negado') or not public.eh_da_casa(p_casa) then return; end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  if p_tipo = 'ficha' then
    select nome into r from residentes where casa_id = p_casa and id = p_residente;
    if not found then return; end if;
  end if;
  t := case p_tipo when 'entrada' then 'Entrou no sistema' when 'ficha' then 'Abriu a ficha de ' || r when 'copia' then 'Baixou a cópia de segurança da casa'
    else 'Tentou fazer uma mudança que a função não permite' end;
  -- a mesma ficha em seguida conta uma vez só; cópia baixada conta sempre
  if p_tipo <> 'copia' and exists (select 1 from casa_acessos a where a.casa_id = p_casa and a.equipe_id = q.id and a.tipo = p_tipo and a.texto = left(t,300)
     and a.residente_id = case when p_tipo = 'ficha' then p_residente else '' end and a.em > now() - case when p_tipo = 'negado' then interval '1 minute' else interval '30 minutes' end) then return; end if;
  insert into casa_acessos(casa_id, equipe_id, nome, por, tipo, residente_id, texto) values (p_casa, q.id, q.nome, auth.uid(), p_tipo, case when p_tipo = 'ficha' then p_residente else '' end, left(t,300));
end $$;
revoke execute on function public.casa_abriu(uuid, text, text) from public, anon;
grant execute on function public.casa_abriu(uuid, text, text) to authenticated;

-- resposta de recusa das funções do banco: anota quem tentou e devolve a mesma mensagem de antes
create or replace function public.casa_recusa(p_casa uuid, p_msg text, p_chave text default null, p_valor jsonb default null) returns json
language plpgsql security definer set search_path = public as $$
declare q casa_equipe%rowtype;
begin
  if p_msg ~ '^(sua função|só a enfermagem|só quem administra|depois de 15)' and public.casa_sessao_ok() and exists (select 1 from casas where id = p_casa)
     and (select count(*) from casa_acessos a where a.casa_id = p_casa and a.por = auth.uid() and a.tipo = 'negado' and a.em > now() - interval '1 hour') < 60 then
    select * into q from casa_equipe e where e.casa_id = p_casa and (e.user_id = auth.uid() or (public.meu_email() <> '' and e.email = public.meu_email())) limit 1;
    insert into casa_acessos(casa_id, equipe_id, nome, por, tipo, texto) values (p_casa, coalesce(q.id,''), coalesce(q.nome,'Alguém de fora da casa'), auth.uid(), 'negado',
      left('Tentativa recusada: ' || p_msg || case when q.id is not null and not q.ativo then ' (acesso bloqueado)' else '' end, 300));
  end if;
  return (jsonb_build_object('erro', p_msg) || case when p_chave is null then '{}'::jsonb else jsonb_build_object(p_chave, p_valor) end)::json;
end $$;
revoke execute on function public.casa_recusa(uuid, text, text, jsonb) from public, anon, authenticated;

-- ── avisos: remédio suspenso (para quem administra) e pedido de suspensão (para a enfermagem e o médico) ──
create table if not exists public.casa_avisos (
  id           bigint generated always as identity primary key,
  casa_id      uuid not null references public.casas(id) on delete cascade,
  tipo         text not null check (tipo in ('suspenso','pedido')),
  item_id      text not null,
  residente_id text not null default '',
  remedio      text not null default '',
  residente    text not null default '',
  por          uuid, nome text not null default '',
  motivo       text not null default '',
  em           timestamptz not null default now(),
  visto_em     timestamptz, visto_nome text not null default '', resposta text not null default ''
);
create index if not exists casa_avisos_abertos on public.casa_avisos(casa_id, em desc) where visto_em is null;
create unique index if not exists casa_avisos_um_pedido on public.casa_avisos(casa_id, item_id) where tipo = 'pedido' and visto_em is null;
alter table public.casa_avisos enable row level security;
drop policy if exists ler on public.casa_avisos;
create policy ler on public.casa_avisos for select using (public.eh_admin_casa(casa_id) or (tipo = 'pedido' and public.casa_pode(casa_id,'prescricao')));
revoke all on public.casa_avisos from anon, authenticated;
grant select on public.casa_avisos to authenticated;

create or replace function public.item_suspender(p_casa uuid, p_id text) returns json
language plpgsql security definer set search_path = public as $$
declare i casa_itens%rowtype; q casa_equipe%rowtype;
begin
  if not public.casa_pode(p_casa,'prescricao') then return public.casa_recusa(p_casa, 'só a enfermagem ou o médico suspende um remédio'); end if;
  if not public.casa_recente() then return public.casa_recusa(p_casa, 'confirme que é você: digite a senha de novo'); end if;
  update casa_itens set dados = dados || jsonb_build_object('suspenso', jsonb_build_object('em', now(), 'por', auth.uid())) where casa_id = p_casa and id = p_id and not dados ? 'suspenso' returning * into i;
  if not found then return json_build_object('ok', true); end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  update casa_avisos set visto_em = now(), visto_nome = q.nome, resposta = 'suspenso' where casa_id = p_casa and item_id = p_id and tipo = 'pedido' and visto_em is null;
  if not q.admin then   -- quem administra não precisa ser avisado do que fez
    insert into casa_avisos(casa_id, tipo, item_id, residente_id, remedio, residente, por, nome)
      values (p_casa, 'suspenso', p_id, i.residente_id, left(trim(coalesce(i.dados->>'nome','') || ' ' || coalesce(i.dados->>'dose','')),200),
        coalesce((select r.nome from residentes r where r.casa_id = p_casa and r.id = i.residente_id),''), auth.uid(), q.nome);
  end if;
  return json_build_object('ok', true);
end $$;

create or replace function public.item_pedir_suspensao(p_casa uuid, p_id text, p_motivo text) returns json
language plpgsql security definer set search_path = public as $$
declare i casa_itens%rowtype; q casa_equipe%rowtype; r text; m text := left(trim(coalesce(p_motivo,'')),300);
begin
  if not public.casa_pode(p_casa,'dose') then return public.casa_recusa(p_casa, 'sua função não pede suspensão de remédio'); end if;
  if m = '' then return json_build_object('erro','escreva o motivo do pedido'); end if;
  select * into i from casa_itens where casa_id = p_casa and id = p_id and not dados ? 'suspenso';
  if not found then return json_build_object('erro','este remédio já foi suspenso'); end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  select nome into r from residentes where casa_id = p_casa and id = i.residente_id;
  insert into casa_avisos(casa_id, tipo, item_id, residente_id, remedio, residente, por, nome, motivo)
    values (p_casa, 'pedido', p_id, i.residente_id, left(trim(coalesce(i.dados->>'nome','') || ' ' || coalesce(i.dados->>'dose','')),200), coalesce(r,''), auth.uid(), q.nome, m)
    on conflict do nothing;
  if not found then return json_build_object('ok', true, 'ja', true); end if;
  insert into casa_historico(casa_id, equipe_id, nome, tipo, texto) values (p_casa, q.id, q.nome, 'remedio', left('Pediu para suspender ' || coalesce(i.dados->>'nome','o remédio') || ' · ' || coalesce(r,'residente') || ' · ' || m, 400));
  return json_build_object('ok', true);
end $$;

-- "Ciente" no aviso de suspensão (quem administra) ou "Não suspender" no pedido (enfermagem ou médico)
create or replace function public.aviso_responder(p_casa uuid, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare a casa_avisos%rowtype; q casa_equipe%rowtype;
begin
  select * into a from casa_avisos where casa_id = p_casa and id = p_id and visto_em is null for update;
  if not public.eh_da_casa(p_casa) then return json_build_object('erro','aviso não encontrado'); end if;
  if a.id is null then return json_build_object('ok', true); end if;
  if a.tipo = 'suspenso' and not public.eh_admin_casa(p_casa) then return public.casa_recusa(p_casa, 'só quem administra a casa dá ciência'); end if;
  if a.tipo = 'pedido' and not public.casa_pode(p_casa,'prescricao') then return public.casa_recusa(p_casa, 'só a enfermagem ou o médico responde a um pedido de suspensão'); end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  update casa_avisos set visto_em = now(), visto_nome = q.nome, resposta = case when a.tipo = 'pedido' then 'mantido' else 'ciente' end where id = a.id;
  insert into casa_historico(casa_id, equipe_id, nome, tipo, texto) values (p_casa, q.id, q.nome, 'remedio',
    left(case when a.tipo = 'pedido' then 'Manteve ' || a.remedio || ' · ' || a.residente || ' · pedido de ' || a.nome else 'Ficou ciente da suspensão de ' || a.remedio || ' · ' || a.residente || ' · por ' || a.nome end, 400));
  return json_build_object('ok', true);
end $$;
do $$ declare f text; begin
  foreach f in array array['item_suspender(uuid,text)','item_pedir_suspensao(uuid,text,text)','aviso_responder(uuid,bigint)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- as outras três funções continuam iguais; só a resposta de erro passa pela casa_recusa
do $$ declare f text; d text; begin
  foreach f in array array['dose_registrar(uuid,text,date,text,text,text,text)','dose_desfazer(uuid,text,text)','residente_arquivar(uuid,text)'] loop
    d := pg_get_functiondef(('public.' || f)::regprocedure);
    if position('json_build_object(''erro'',' in d) > 0 then execute replace(d, 'json_build_object(''erro'',', 'public.casa_recusa(p_casa, '); end if;
  end loop;
end $$;

-- ── cópia completa ─────────────────────────────────────────────────────────
-- registros que só crescem: a cópia diária leva os últimos 35 dias, como as doses; o arquivo baixado leva tudo
create or replace function copia.registros() returns text[] language sql immutable set search_path = '' as
$$ select array['casa_historico','casa_dose_eventos','casa_acessos','casa_avisos'] $$;
create or replace function copia.tabelas() returns text[] language sql immutable set search_path = '' as
$$ select array['casa_equipe','residentes','casa_avaliacoes','casa_itens','casa_consultas','casa_quartos','casa_doses'] $$;

create or replace function copia.montar(p_casa uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare d jsonb; t text; l jsonb;
begin
  select jsonb_build_object('versao', 1, 'casas', jsonb_agg(to_jsonb(c))) into d from casas c where id = p_casa;
  select coalesce(jsonb_agg(to_jsonb(k)), '[]') into l from casa_contratos k where casa_id = p_casa;
  d := d || jsonb_build_object('casa_contratos', l);
  foreach t in array copia.tabelas() || copia.registros() loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x where casa_id = $1 %s', t,
      case when t = 'casa_doses' then 'and dia >= current_date - 35' when t = any(copia.registros()) then 'and em >= now() - interval ''35 days''' else '' end) into l using p_casa;
    d := d || jsonb_build_object(t, l);
  end loop;
  return d;
end $$;

create or replace function copia.repor_arquivo(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare t text; r jsonb := '{}'; c jsonb := p->'casas'; n int; cols text;
begin
  if (p->>'versao') is distinct from '1' or jsonb_array_length(c) <> 1 then raise exception 'este arquivo não é uma cópia de casa'; end if;
  foreach t in array copia.tabelas() || copia.registros() loop
    if exists (select 1 from jsonb_array_elements(coalesce(p->t,'[]')) x where x->>'casa_id' is distinct from c->0->>'id') then raise exception 'há registros de outra casa em %', t; end if;
  end loop;
  -- o dono pode não existir mais como usuário
  if not exists (select 1 from auth.users where id = (c->0->>'dono')::uuid) then c := jsonb_set(c, '{0,dono}', 'null'); end if;
  r := r || jsonb_build_object('casas', copia.por_linhas('casas', 'id', c));
  r := r || jsonb_build_object('casa_contratos', copia.por_linhas('casa_contratos', 'casa_id', p->'casa_contratos'));
  foreach t in array copia.tabelas() loop
    r := r || jsonb_build_object(t, copia.por_linhas(t, 'casa_id,id', p->t));
  end loop;
  -- histórico nunca é corrigido por uma cópia: só volta o que falta
  foreach t in array copia.registros() loop
    n := 0;
    if jsonb_array_length(coalesce(p->t,'[]')) > 0 then
      select string_agg(quote_ident(column_name), ',') into cols from information_schema.columns where table_schema = 'public' and table_name = t and (p->t->0) ? column_name;
      execute format('insert into public.%1$I (%2$s) overriding system value select %2$s from jsonb_populate_recordset(null::public.%1$I, $1) on conflict (id) do nothing', t, cols) using p->t;
      get diagnostics n = row_count;
      execute format('select setval(pg_get_serial_sequence(%L, ''id''), greatest((select max(id) from public.%I), nextval(pg_get_serial_sequence(%1$L, ''id''))))', 'public.' || t, t);
    end if;
    r := r || jsonb_build_object(t, n);
  end loop;
  return r::json;
end $$;
revoke all on all functions in schema copia from public, anon, authenticated;
select copia.fazer();
