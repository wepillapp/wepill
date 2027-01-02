-- WePill · 21 · Módulo Casa: dose marcada muito antes da hora pede o motivo · 02/01/2027
-- Rode DEPOIS do 20, no banco das casas. Pode rodar mais de uma vez. Só troca a função dose_registrar (igual à do 19, com a conferência da hora).
-- Folga de 1 hora na tela; 65 minutos aqui, para um relógio de aparelho um pouco adiantado não travar o registro.
create or replace function public.dose_registrar(p_casa uuid, p_item text, p_dia date, p_hora text, p_status text, p_motivo text default '', p_hora_aparelho text default '') returns json
language plpgsql security definer set search_path = public as $$
declare i casa_itens%rowtype; q casa_equipe%rowtype; d casa_doses%rowtype; agora timestamp := now() at time zone 'America/Sao_Paulo'; k text := p_dia || '|' || p_item || '|' || p_hora; m numeric;
begin
  if not public.casa_pode(p_casa,'dose') then return json_build_object('erro','sua função não registra doses'); end if;
  if p_status is null or p_status not in ('tomada','pulada') then return json_build_object('erro','situação inválida'); end if;
  if p_status = 'pulada' and trim(coalesce(p_motivo,'')) = '' then return json_build_object('erro','diga o motivo de não ter dado'); end if;
  if p_dia is null or p_dia not in (agora::date, agora::date - 1) then return json_build_object('erro','só dá para registrar doses de hoje e de ontem'); end if;
  select * into i from casa_itens where casa_id = p_casa and id = p_item for update;   -- um aparelho por vez
  if not found or i.dados ? 'suspenso' or exists (select 1 from residentes r where r.casa_id = p_casa and r.id = i.residente_id and r.dados ? 'arquivado')
     then return json_build_object('erro','este remédio foi suspenso'); end if;
  select * into d from casa_doses where casa_id = p_casa and id = k;
  if found then return json_build_object('ja', true, 'dose', to_jsonb(d), 'estoque', i.dados->'estoque'); end if;
  if not coalesce(i.dados->'horas' ? p_hora, false) or coalesce(nullif(i.dados->>'inicio','')::date > p_dia, false) or coalesce(nullif(i.dados->>'fim','')::date < p_dia, false)
     then return json_build_object('erro','a prescrição mudou: confira o horário antes de registrar'); end if;
  if p_status = 'tomada' and trim(coalesce(p_motivo,'')) = '' and p_dia + p_hora::time > agora + interval '65 minutes'
     then return json_build_object('erro','ainda não está na hora: para dar antes, escreva o motivo'); end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  insert into casa_doses(casa_id, id, dia, item_id, hora, status, dado_por, motivo, feito_as)
    values (p_casa, k, p_dia, p_item, p_hora, p_status, q.nome, left(coalesce(p_motivo,''),300), to_char(agora,'HH24:MI')) returning * into d;
  if p_status = 'tomada' then
    m := public.casa_estoque(p_casa, p_item, -(case when i.dados->>'qtd' ~ '^\d+(\.\d+)?$' and (i.dados->>'qtd')::numeric > 0 then (i.dados->>'qtd')::numeric else 1 end));
  end if;
  insert into casa_dose_eventos(casa_id, dose_id, tipo, por, equipe_id, nome, hora_aparelho, motivo, dose)
    values (p_casa, k, 'registrada', auth.uid(), q.id, q.nome, case when p_hora_aparelho ~ '^\d\d:\d\d$' and p_hora_aparelho <> d.feito_as then p_hora_aparelho else '' end, d.motivo, to_jsonb(d) || jsonb_build_object('baixa', -coalesce(m,0)));
  return json_build_object('ok', true, 'dose', to_jsonb(d), 'estoque', (select dados->'estoque' from casa_itens where casa_id = p_casa and id = p_item));
end $$;
revoke execute on function public.dose_registrar(uuid,text,date,text,text,text,text) from public, anon;
grant execute on function public.dose_registrar(uuid,text,date,text,text,text,text) to authenticated;
