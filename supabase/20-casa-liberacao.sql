-- WePill · 20 · Módulo Casa: segurança, etapa 2 (primeira parte) · 02/01/2027
-- Rode DEPOIS do 19, no banco das casas, antes de publicar o site novo. Pode rodar mais de uma vez. Não apaga nem muda registro existente.
--  1. Quem libera a função de saúde é o administrador da casa (decisão do Jack, 02/01/2027). Quem administra a casa só usa a própria
--     função de saúde com o registro (COREN, CRM...) informado. O histórico guarda quem liberou, a função e o número.
--     Cuidador(a) não tem conselho e não precisa.
--  2. Suspender remédio, arquivar residente e desfazer dose antiga pedem a senha (ou o código do e-mail) de novo, se o login tiver mais de 10 minutos.

alter table public.casa_equipe add column if not exists conselho text not null default '';
alter table public.casa_equipe drop constraint if exists formato_conselho, add constraint formato_conselho
  check (conselho = '' or (conselho ~ '^[[:alnum:] /.-]{4,40}$' and conselho ~ '\d.*\d.*\d'));
grant insert (conselho), update (conselho) on public.casa_equipe to authenticated;

create or replace function public.casa_tem_conselho(p_funcao text) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(p_funcao,'') in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Técnico(a) de enfermagem','Fisioterapeuta','Nutricionista') $$;

create or replace function public.casa_pode(p_casa uuid, p_acao text) returns boolean
language sql security definer set search_path = public stable as $$
  select public.eh_da_casa(p_casa) and exists (
    select 1 from casa_equipe e, lateral (select case when e.admin and public.casa_tem_conselho(e.funcao) and e.conselho = '' then '' else e.funcao end as f) x
     where e.casa_id = p_casa and public.casa_sou(e) and case p_acao
      when 'prescricao'     then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)')
      when 'desfazer'       then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)')
      when 'dose'           then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Técnico(a) de enfermagem','Cuidador(a)')
      when 'avaliacao'      then x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Fisioterapeuta','Nutricionista')
      when 'residente'      then e.admin or x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Administrativo')
      when 'consulta_apaga' then e.admin or x.f in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Administrativo')
      when 'quarto'         then e.admin or x.f = 'Administrativo'
      when 'arquivar'       then e.admin
      else false end)
$$;

create or replace function public.casa_frase(p_tabela text, p_op text, n jsonb, a jsonb) returns text
language plpgsql stable set search_path = public as $$
declare f text := public.casa_frase_base(p_tabela, p_op, n, a);
begin
  if p_tabela = 'casa_equipe' and p_op = 'INSERT' then
    return f || ' · ' || coalesce(nullif(n->>'funcao',''),'sem função') || case when coalesce(n->>'conselho','') <> '' then ' · registro: ' || (n->>'conselho') else '' end;
  end if;
  if p_op <> 'UPDATE' then return f; end if;
  if p_tabela = 'casa_itens' and n->'dados' ? 'suspenso' and not a->'dados' ? 'suspenso' then return replace(f, 'Alterou o remédio', 'Suspendeu o remédio'); end if;
  if p_tabela = 'residentes' and n->'dados' ? 'arquivado' and not a->'dados' ? 'arquivado' then return replace(f, 'Alterou o', 'Arquivou o'); end if;
  if p_tabela = 'casa_equipe' then
    if n->>'funcao' <> a->>'funcao' then f := f || ' · função: de ' || coalesce(nullif(a->>'funcao',''),'nenhuma') || ' para ' || coalesce(nullif(n->>'funcao',''),'nenhuma'); end if;
    if n->>'conselho' <> a->>'conselho' then f := f || ' · registro: ' || coalesce(nullif(n->>'conselho',''),'retirado'); end if;
    if n->>'admin' <> a->>'admin' then f := f || case when n->>'admin' = 'true' then ' · agora administra' else ' · deixou de administrar' end; end if;
  end if;
  return f;
end $$;

-- ── senha de novo ──────────────────────────────────────────────────────────
create or replace function public.casa_recente() returns boolean
language sql security definer set search_path = public stable as $$
  select public.casa_sessao_ok() and exists (select 1 from auth.sessions x where x.id::text = auth.jwt() ->> 'session_id' and x.user_id = auth.uid() and x.created_at > now() - interval '10 minutes')
$$;
create or replace function public.dose_desfazer(p_casa uuid, p_id text, p_motivo text default '') returns json
language plpgsql security definer set search_path = public as $$
declare d casa_doses%rowtype; q casa_equipe%rowtype; b numeric; recente boolean;
begin
  if not public.casa_pode(p_casa,'dose') then return json_build_object('erro','sua função não desfaz doses'); end if;
  perform 1 from casa_itens i join casa_doses x on x.casa_id = i.casa_id and x.item_id = i.id where x.casa_id = p_casa and x.id = p_id for update of i;
  select * into d from casa_doses where casa_id = p_casa and id = p_id for update;
  if not found then return json_build_object('ok', true, 'ja', true); end if;
  recente := d.atualizado_por = auth.uid() and d.atualizado > now() - interval '15 minutes';
  if not coalesce(recente, false) then
    if not public.casa_pode(p_casa,'desfazer') then return json_build_object('erro','depois de 15 minutos, só a enfermagem ou o médico desfaz', 'dose', to_jsonb(d)); end if;
    if trim(coalesce(p_motivo,'')) = '' then return json_build_object('erro','escreva o motivo para desfazer', 'dose', to_jsonb(d)); end if;
    if not public.casa_recente() then return json_build_object('erro','confirme que é você: digite a senha de novo', 'dose', to_jsonb(d)); end if;
  end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  select (v.dose->>'baixa')::numeric into b from casa_dose_eventos v where v.casa_id = p_casa and v.dose_id = p_id and v.tipo = 'registrada' order by v.id desc limit 1;
  insert into casa_dose_eventos(casa_id, dose_id, tipo, por, equipe_id, nome, motivo, dose)
    values (p_casa, p_id, 'desfeita', auth.uid(), q.id, q.nome, left(coalesce(nullif(trim(p_motivo),''),'marcado por engano'),300), to_jsonb(d));
  delete from casa_doses where casa_id = p_casa and id = p_id;
  if coalesce(b,0) > 0 then perform public.casa_estoque(p_casa, d.item_id, b); end if;
  return json_build_object('ok', true, 'estoque', (select dados->'estoque' from casa_itens where casa_id = p_casa and id = d.item_id));
end $$;
create or replace function public.item_suspender(p_casa uuid, p_id text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.casa_pode(p_casa,'prescricao') then return json_build_object('erro','só a enfermagem ou o médico suspende um remédio'); end if;
  if not public.casa_recente() then return json_build_object('erro','confirme que é você: digite a senha de novo'); end if;
  update casa_itens set dados = dados || jsonb_build_object('suspenso', jsonb_build_object('em', now(), 'por', auth.uid())) where casa_id = p_casa and id = p_id and not dados ? 'suspenso';
  return json_build_object('ok', true);
end $$;
create or replace function public.residente_arquivar(p_casa uuid, p_id text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.casa_pode(p_casa,'arquivar') then return json_build_object('erro','só quem administra a casa arquiva um residente'); end if;
  if not public.casa_recente() then return json_build_object('erro','confirme que é você: digite a senha de novo'); end if;
  update residentes set dados = dados || jsonb_build_object('arquivado', jsonb_build_object('em', now(), 'por', auth.uid())) where casa_id = p_casa and id = p_id and not dados ? 'arquivado';
  return json_build_object('ok', true);
end $$;

do $$ declare f text; begin
  foreach f in array array['casa_recente()','dose_desfazer(uuid,text,text)','item_suspender(uuid,text)','residente_arquivar(uuid,text)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  execute 'revoke execute on function public.casa_tem_conselho(text) from public, anon, authenticated';
end $$;
