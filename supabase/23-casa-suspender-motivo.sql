-- WePill · 23 · Módulo Casa: suspender um remédio pede sempre o motivo e a senha · 02/01/2027
-- Rode DEPOIS do 22, no banco das casas. Pode rodar mais de uma vez. Se rodar de novo o 20 ou o 22, rode este depois.
--  • O motivo vai para o registro do remédio, para o histórico e para o aviso de quem administra.
--  • A senha (ou o código do e-mail) vale por 3 minutos para suspender, e não mais pelos 10 das outras ações.

create or replace function public.casa_frase(p_tabela text, p_op text, n jsonb, a jsonb) returns text
language plpgsql stable set search_path = public as $$
declare f text := public.casa_frase_base(p_tabela, p_op, n, a);
begin
  if p_tabela = 'casa_equipe' and p_op = 'INSERT' then
    return f || ' · ' || coalesce(nullif(n->>'funcao',''),'sem função') || case when coalesce(n->>'conselho','') <> '' then ' · registro: ' || (n->>'conselho') else '' end;
  end if;
  if p_op <> 'UPDATE' then return f; end if;
  if p_tabela = 'casa_itens' and n->'dados' ? 'suspenso' and not a->'dados' ? 'suspenso' then
    return replace(f, 'Alterou o remédio', 'Suspendeu o remédio') || coalesce(' · motivo: ' || nullif(n->'dados'->'suspenso'->>'motivo',''), '');
  end if;
  if p_tabela = 'residentes' and n->'dados' ? 'arquivado' and not a->'dados' ? 'arquivado' then return replace(f, 'Alterou o', 'Arquivou o'); end if;
  if p_tabela = 'casa_equipe' then
    if n->>'funcao' <> a->>'funcao' then f := f || ' · função: de ' || coalesce(nullif(a->>'funcao',''),'nenhuma') || ' para ' || coalesce(nullif(n->>'funcao',''),'nenhuma'); end if;
    if n->>'conselho' <> a->>'conselho' then f := f || ' · registro: ' || coalesce(nullif(n->>'conselho',''),'retirado'); end if;
    if n->>'admin' <> a->>'admin' then f := f || case when n->>'admin' = 'true' then ' · agora administra' else ' · deixou de administrar' end; end if;
  end if;
  return f;
end $$;
revoke execute on function public.casa_frase(text, text, jsonb, jsonb) from public, anon, authenticated;

drop function if exists public.item_suspender(uuid, text);
create or replace function public.item_suspender(p_casa uuid, p_id text, p_motivo text default '') returns json
language plpgsql security definer set search_path = public as $$
declare i casa_itens%rowtype; q casa_equipe%rowtype; m text := left(trim(coalesce(p_motivo,'')),300);
begin
  if not public.casa_pode(p_casa,'prescricao') then return public.casa_recusa(p_casa, 'só a enfermagem ou o médico suspende um remédio'); end if;
  if m = '' then return json_build_object('erro','escreva o motivo para suspender'); end if;
  if not exists (select 1 from auth.sessions x where x.id::text = auth.jwt() ->> 'session_id' and x.user_id = auth.uid() and x.created_at > now() - interval '3 minutes')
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
