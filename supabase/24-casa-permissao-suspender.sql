-- WePill · 24 · Módulo Casa: quem administra escolhe quem pode suspender remédios · 02/01/2027
-- Rode DEPOIS do 23, no banco das casas. Pode rodar mais de uma vez. Se rodar de novo o 20, o 22 ou o 23, rode este depois.
--  • casa_equipe.suspende: marcado no cadastro do profissional. Quem tem suspende com motivo e a própria senha; quem não tem, pede.
--    Na primeira vez, a enfermagem e os médicos já cadastrados ficam marcados, como era até aqui.
--  • Pedido da equipe: quem administra (e tem a permissão) aprova com um toque, sem código. O pedido já traz quem pediu e por quê.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'casa_equipe' and column_name = 'suspende') then
    alter table public.casa_equipe add column suspende boolean not null default false;
    alter table public.casa_equipe disable trigger user;   -- acerto do sistema: não entra no histórico da casa
    update public.casa_equipe set suspende = true where funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)');
    alter table public.casa_equipe enable trigger user;
  end if;
end $$;
grant insert (suspende), update (suspende) on public.casa_equipe to authenticated;

create or replace function public.casa_pode(p_casa uuid, p_acao text) returns boolean
language sql security definer set search_path = public stable as $$
  select public.eh_da_casa(p_casa) and exists (
    select 1 from casa_equipe e, lateral (select case when e.admin and public.casa_tem_conselho(e.funcao) and e.conselho = '' then '' else e.funcao end as f) x
     where e.casa_id = p_casa and public.casa_sou(e) and case p_acao
      when 'prescricao'     then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)')
      when 'suspender'      then e.suspende and (x.f <> '' or e.funcao = '')   -- administrador com função de saúde ainda precisa do registro
      when 'desfazer'       then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)')
      when 'dose'           then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Técnico(a) de enfermagem','Cuidador(a)')
      when 'avaliacao'      then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Fisioterapeuta','Nutricionista')
      when 'residente'      then e.admin or x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Administrativo')
      when 'consulta_apaga' then e.admin or x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Administrativo')
      when 'quarto'         then e.admin or x.f = 'Administrativo'
      when 'arquivar'       then e.admin
      else false end)
$$;
revoke execute on function public.casa_pode(uuid, text) from public, anon;
grant execute on function public.casa_pode(uuid, text) to authenticated;

drop policy if exists ler on public.casa_avisos;
create policy ler on public.casa_avisos for select using (public.eh_admin_casa(casa_id) or (tipo = 'pedido' and public.casa_pode(casa_id,'suspender')));

create or replace function public.casa_frase(p_tabela text, p_op text, n jsonb, a jsonb) returns text
language plpgsql stable set search_path = public as $$
declare f text := public.casa_frase_base(p_tabela, p_op, n, a);
begin
  if p_tabela = 'casa_equipe' and p_op = 'INSERT' then
    return f || ' · ' || coalesce(nullif(n->>'funcao',''),'sem função') || case when coalesce(n->>'conselho','') <> '' then ' · registro: ' || (n->>'conselho') else '' end || case when n->>'suspende' = 'true' then ' · pode suspender remédios' else '' end;
  end if;
  if p_op <> 'UPDATE' then return f; end if;
  if p_tabela = 'casa_itens' and n->'dados' ? 'suspenso' and not a->'dados' ? 'suspenso' then
    return replace(f, 'Alterou o remédio', 'Suspendeu o remédio') || coalesce(' · motivo: ' || nullif(n->'dados'->'suspenso'->>'motivo',''), '');
  end if;
  if p_tabela = 'residentes' and n->'dados' ? 'arquivado' and not a->'dados' ? 'arquivado' then return replace(f, 'Alterou o', 'Arquivou o'); end if;
  if p_tabela = 'casa_equipe' then
    if n->>'funcao' <> a->>'funcao' then f := f || ' · função: de ' || coalesce(nullif(a->>'funcao',''),'nenhuma') || ' para ' || coalesce(nullif(n->>'funcao',''),'nenhuma'); end if;
    if n->>'conselho' <> a->>'conselho' then f := f || ' · registro: ' || coalesce(nullif(n->>'conselho',''),'retirado'); end if;
    if n->>'suspende' <> a->>'suspende' then f := f || case when n->>'suspende' = 'true' then ' · agora pode suspender remédios' else ' · não pode mais suspender remédios' end; end if;
    if n->>'admin' <> a->>'admin' then f := f || case when n->>'admin' = 'true' then ' · agora administra' else ' · deixou de administrar' end; end if;
  end if;
  return f;
end $$;
revoke execute on function public.casa_frase(text, text, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.item_suspender(p_casa uuid, p_id text, p_motivo text default '') returns json
language plpgsql security definer set search_path = public as $$
declare i casa_itens%rowtype; q casa_equipe%rowtype; m text := left(trim(coalesce(p_motivo,'')),300);
begin
  if not public.casa_pode(p_casa,'suspender') then return public.casa_recusa(p_casa, 'você não tem permissão para suspender remédios: envie um pedido'); end if;
  if m = '' then return json_build_object('erro','escreva o motivo para suspender'); end if;
  -- aprovar o pedido de um colega: o toque de quem administra já vale
  if not (public.eh_admin_casa(p_casa) and exists (select 1 from casa_avisos v where v.casa_id = p_casa and v.item_id = p_id and v.tipo = 'pedido' and v.visto_em is null and v.por is distinct from auth.uid()))
     and not exists (select 1 from auth.sessions x where x.id::text = auth.jwt() ->> 'session_id' and x.user_id = auth.uid() and x.created_at > now() - interval '3 minutes')
     then return json_build_object('erro','confirme que é você: digite a senha de novo'); end if;
  update casa_itens set dados = dados || jsonb_build_object('suspenso', jsonb_build_object('em', now(), 'por', auth.uid(), 'motivo', m)) where casa_id = p_casa and id = p_id and not dados ? 'suspenso' returning * into i;
  if not found then return json_build_object('ok', true); end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  update casa_avisos set visto_em = now(), visto_nome = q.nome, resposta = 'suspenso' where casa_id = p_casa and item_id = p_id and tipo = 'pedido' and visto_em is null;
  if not q.admin then   -- quem administra não precisa ser avisado do que fez
    insert into casa_avisos(casa_id, tipo, item_id, residente_id, remedio, residente, por, nome, motivo)
      values (p_casa, 'suspenso', p_id, i.residente_id, left(trim(coalesce(i.dados->>'nome','') || ' ' || coalesce(i.dados->>'dose','')),200),
        coalesce((select r.nome from residentes r where r.casa_id = p_casa and r.id = i.residente_id),''), auth.uid(), q.nome, m);
  end if;
  return json_build_object('ok', true);
end $$;
revoke execute on function public.item_suspender(uuid, text, text) from public, anon;
grant execute on function public.item_suspender(uuid, text, text) to authenticated;

create or replace function public.aviso_responder(p_casa uuid, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare a casa_avisos%rowtype; q casa_equipe%rowtype;
begin
  select * into a from casa_avisos where casa_id = p_casa and id = p_id and visto_em is null for update;
  if not public.eh_da_casa(p_casa) then return json_build_object('erro','aviso não encontrado'); end if;
  if a.id is null then return json_build_object('ok', true); end if;
  if a.tipo = 'suspenso' and not public.eh_admin_casa(p_casa) then return public.casa_recusa(p_casa, 'só quem administra a casa dá ciência'); end if;
  if a.tipo = 'pedido' and not public.casa_pode(p_casa,'suspender') then return public.casa_recusa(p_casa, 'você não tem permissão para responder a pedidos de suspensão'); end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  update casa_avisos set visto_em = now(), visto_nome = q.nome, resposta = case when a.tipo = 'pedido' then 'mantido' else 'ciente' end where id = a.id;
  insert into casa_historico(casa_id, equipe_id, nome, tipo, texto) values (p_casa, q.id, q.nome, 'remedio',
    left(case when a.tipo = 'pedido' then 'Manteve ' || a.remedio || ' · ' || a.residente || ' · pedido de ' || a.nome else 'Ficou ciente da suspensão de ' || a.remedio || ' · ' || a.residente || ' · por ' || a.nome end, 400));
  return json_build_object('ok', true);
end $$;
revoke execute on function public.aviso_responder(uuid, bigint) from public, anon;
grant execute on function public.aviso_responder(uuid, bigint) to authenticated;
