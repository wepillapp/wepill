-- WePill · 19 · Módulo Casa: segurança, etapa 1 · 02/01/2027
-- Rode DEPOIS do 18, no banco das casas, junto com a publicação do site novo (a tela antiga não grava doses depois deste arquivo).
-- Pode rodar mais de uma vez. Não apaga nem muda nenhum registro existente.
--  1. Cada função da equipe só grava o que é da sua função (casa_pode). A tela só repete a regra; quem decide é o banco.
--  2. Dose: só pelas funções dose_registrar e dose_desfazer. Quem deu e a hora vêm do login. Dois aparelhos não gravam a
--     mesma dose duas vezes, a baixa do estoque vai junto, e nada some: casa_dose_eventos guarda o registro e o desfazer.
--  3. Remédio e residente não são apagados pela tela: o remédio é suspenso e o residente é arquivado.
--  4. Login vale 12 horas e cai na hora se a sessão for encerrada.
--  5. Formatos conferidos (identificador, data, nota, logo) e permissões no mínimo necessário.

-- ── login com prazo ────────────────────────────────────────────────────────
create or replace function public.casa_sessao_ok() returns boolean
language plpgsql security definer set search_path = public stable as $$
declare s text := auth.jwt() ->> 'session_id';
begin
  if auth.uid() is null or s is null or s !~ '^[0-9a-f-]{36}$' then return false; end if;
  return exists (select 1 from auth.sessions x where x.id = s::uuid and x.user_id = auth.uid() and x.created_at > now() - interval '12 hours');
end $$;
revoke execute on function public.casa_sessao_ok() from public, anon;
grant execute on function public.casa_sessao_ok() to authenticated;

create or replace function public.casa_sou(e public.casa_equipe) returns boolean
language sql stable set search_path = public as $$
  select auth.uid() is not null
     and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
     and e.ativo
     and (coalesce(e.user_id = auth.uid(), false) or (public.meu_email() <> '' and e.email = public.meu_email()))
     and public.casa_sessao_ok()
$$;
create or replace function public.eh_wepill() returns boolean
language sql security definer set search_path = public stable as $$
  select auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) and public.casa_sessao_ok()
     and exists (select 1 from casa_wepill w where w.email = public.meu_email() and w.email <> '')
$$;

-- ── o que cada função pode gravar (igual a PODE em casa/nuvem.js) ──────────
create or replace function public.casa_pode(p_casa uuid, p_acao text) returns boolean
language sql security definer set search_path = public stable as $$
  select public.eh_da_casa(p_casa) and exists (
    select 1 from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) and case p_acao
      when 'prescricao'     then e.funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)')
      when 'desfazer'       then e.funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)')
      when 'dose'           then e.funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Técnico(a) de enfermagem','Cuidador(a)')
      when 'avaliacao'      then e.funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Fisioterapeuta','Nutricionista')
      when 'residente'      then e.admin or e.funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Administrativo')
      when 'consulta_apaga' then e.admin or e.funcao in ('Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)','Administrativo')
      when 'quarto'         then e.admin or e.funcao = 'Administrativo'
      when 'arquivar'       then e.admin
      else false end)
$$;
revoke execute on function public.casa_pode(uuid, text) from public, anon;
grant execute on function public.casa_pode(uuid, text) to authenticated;

do $$ declare t text; begin
  foreach t in array array['residentes','casa_avaliacoes','casa_itens','casa_doses','casa_consultas','casa_quartos'] loop
    execute format('drop policy if exists equipe_tudo on public.%I', t);
    execute format('drop policy if exists ler on public.%I', t);
    execute format('drop policy if exists incluir on public.%I', t);
    execute format('drop policy if exists editar on public.%I', t);
    execute format('drop policy if exists tirar on public.%I', t);
    execute format('create policy ler on public.%I for select using (public.eh_da_casa(casa_id))', t);
  end loop;
end $$;
create policy incluir on public.residentes      for insert with check (public.casa_pode(casa_id,'residente'));
create policy editar  on public.residentes      for update using (public.casa_pode(casa_id,'residente')) with check (public.casa_pode(casa_id,'residente'));
create policy incluir on public.casa_itens      for insert with check (public.casa_pode(casa_id,'prescricao'));
create policy editar  on public.casa_itens      for update using (public.casa_pode(casa_id,'prescricao')) with check (public.casa_pode(casa_id,'prescricao'));
create policy incluir on public.casa_avaliacoes for insert with check (public.casa_pode(casa_id,'avaliacao'));
create policy incluir on public.casa_consultas  for insert with check (public.eh_da_casa(casa_id));
create policy editar  on public.casa_consultas  for update using (public.eh_da_casa(casa_id)) with check (public.eh_da_casa(casa_id));
create policy tirar   on public.casa_consultas  for delete using (public.casa_pode(casa_id,'consulta_apaga'));
create policy incluir on public.casa_quartos    for insert with check (public.casa_pode(casa_id,'quarto'));
create policy editar  on public.casa_quartos    for update using (public.casa_pode(casa_id,'quarto')) with check (public.casa_pode(casa_id,'quarto'));
create policy tirar   on public.casa_quartos    for delete using (public.casa_pode(casa_id,'quarto'));

-- permissões no mínimo: sem TRUNCATE, e tabela nova não nasce aberta
revoke all on public.residentes, public.casa_avaliacoes, public.casa_itens, public.casa_doses, public.casa_consultas, public.casa_quartos from anon, authenticated;
revoke truncate, references, trigger on public.casas, public.casa_equipe from authenticated;
revoke delete on public.casas from authenticated;
grant select on public.residentes, public.casa_avaliacoes, public.casa_itens, public.casa_doses, public.casa_consultas, public.casa_quartos to authenticated;
grant insert, update (casa_id, id, nome, dados) on public.residentes to authenticated;
grant insert, update (casa_id, id, residente_id, dados) on public.casa_itens to authenticated;
grant insert on public.casa_avaliacoes to authenticated;
grant insert, update (casa_id, id, residente_id, data, hora, dados), delete on public.casa_consultas to authenticated;
grant insert, update (casa_id, id, num, leitos, tipo), delete on public.casa_quartos to authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

-- ── formatos (segunda barreira; a tela também trata cada valor) ────────────
create or replace function public.casa_data_ok(p text) returns boolean
language sql immutable set search_path = public as $$ select coalesce(p,'') ~ '^(\d{4}-\d{2}-\d{2})?$' $$;
create or replace function public.casa_notas_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select case when p is null then true when jsonb_typeof(p) <> 'object' then false
    else not exists (select 1 from jsonb_each(p) as n(k,v) where k !~ '^\d{1,2}$' or v::text not in ('1','2','3')) end $$;
do $$ declare t text; begin
  foreach t in array array['casa_equipe','residentes','casa_avaliacoes','casa_itens','casa_doses','casa_consultas','casa_quartos'] loop
    execute format('alter table public.%I drop constraint if exists formato_id', t);
    execute format($q$alter table public.%I add constraint formato_id check (id ~ '^[A-Za-z0-9_|:.-]{1,80}$')$q$, t);
  end loop;
  foreach t in array array['residentes','casa_avaliacoes','casa_itens','casa_consultas'] loop
    execute format('alter table public.%I drop constraint if exists tamanho', t);
    execute format('alter table public.%I add constraint tamanho check (length(dados::text) <= 60000)', t);
  end loop;
end $$;
alter table public.casa_avaliacoes drop constraint if exists formato_dados, add constraint formato_dados check
  (public.casa_data_ok(dados->>'data') and public.casa_notas_ok(dados->'notas') and grau in ('','I','II','III') and coalesce(dados->>'grau','') in ('','I','II','III'));
alter table public.casa_consultas drop constraint if exists formato_dados, add constraint formato_dados check (public.casa_data_ok(dados->>'data'));
alter table public.residentes drop constraint if exists formato_dados, add constraint formato_dados check
  (public.casa_data_ok(dados->>'entrada') and coalesce(dados->>'grau','') in ('','I','II','III'));
alter table public.casa_itens drop constraint if exists formato_dados, add constraint formato_dados check
  (public.casa_data_ok(dados->>'inicio') and public.casa_data_ok(dados->>'fim'));
alter table public.casas drop constraint if exists formato_logo, add constraint formato_logo check
  (length(config::text) <= 600000 and coalesce(config->>'logo','') ~ '^$|^logos/[a-z0-9-]+\.(webp|png)$|^data:image/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$');

-- ── doses ──────────────────────────────────────────────────────────────────
create table if not exists public.casa_dose_eventos (
  id        bigint generated always as identity primary key,
  casa_id   uuid not null references public.casas(id) on delete cascade,
  dose_id   text not null,
  tipo      text not null check (tipo in ('registrada','desfeita')),
  por       uuid, equipe_id text not null default '', nome text not null default '',
  em        timestamptz not null default now(),
  hora_aparelho text not null default '',   -- só quando o aparelho enviou atrasado (sem internet)
  motivo    text not null default '',
  dose      jsonb not null                  -- a dose como estava
);
create index if not exists casa_dose_eventos_dose on public.casa_dose_eventos(casa_id, dose_id);
alter table public.casa_dose_eventos enable row level security;
drop policy if exists ler on public.casa_dose_eventos;
create policy ler on public.casa_dose_eventos for select using (public.casa_pode(casa_id,'desfazer') or public.eh_admin_casa(casa_id));
revoke all on public.casa_dose_eventos from anon, authenticated;
grant select on public.casa_dose_eventos to authenticated;

-- muda o estoque sem passar de zero; devolve quanto mudou de verdade
create or replace function public.casa_estoque(p_casa uuid, p_item text, p_soma numeric) returns numeric
language plpgsql security definer set search_path = public as $$
declare e numeric; n numeric;
begin
  select case when dados->>'estoque' ~ '^\d+(\.\d+)?$' then (dados->>'estoque')::numeric end into e from casa_itens where casa_id = p_casa and id = p_item;
  if e is null then return 0; end if;
  n := trim_scale(greatest(0, round(e + p_soma, 2)));
  update casa_itens set dados = jsonb_set(dados, '{estoque}', to_jsonb(n)) where casa_id = p_casa and id = p_item;
  return n - e;
end $$;
revoke execute on function public.casa_estoque(uuid, text, numeric) from public, anon, authenticated;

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
  end if;
  select * into q from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e) limit 1;
  select (v.dose->>'baixa')::numeric into b from casa_dose_eventos v where v.casa_id = p_casa and v.dose_id = p_id and v.tipo = 'registrada' order by v.id desc limit 1;
  insert into casa_dose_eventos(casa_id, dose_id, tipo, por, equipe_id, nome, motivo, dose)
    values (p_casa, p_id, 'desfeita', auth.uid(), q.id, q.nome, left(coalesce(nullif(trim(p_motivo),''),'marcado por engano'),300), to_jsonb(d));
  delete from casa_doses where casa_id = p_casa and id = p_id;
  if coalesce(b,0) > 0 then perform public.casa_estoque(p_casa, d.item_id, b); end if;
  return json_build_object('ok', true, 'estoque', (select dados->'estoque' from casa_itens where casa_id = p_casa and id = d.item_id));
end $$;

-- ── suspender remédio e arquivar residente (o registro fica) ───────────────
create or replace function public.item_suspender(p_casa uuid, p_id text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.casa_pode(p_casa,'prescricao') then return json_build_object('erro','só a enfermagem ou o médico suspende um remédio'); end if;
  update casa_itens set dados = dados || jsonb_build_object('suspenso', jsonb_build_object('em', now(), 'por', auth.uid())) where casa_id = p_casa and id = p_id and not dados ? 'suspenso';
  return json_build_object('ok', true);
end $$;
create or replace function public.residente_arquivar(p_casa uuid, p_id text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.casa_pode(p_casa,'arquivar') then return json_build_object('erro','só quem administra a casa arquiva um residente'); end if;
  update residentes set dados = dados || jsonb_build_object('arquivado', jsonb_build_object('em', now(), 'por', auth.uid())) where casa_id = p_casa and id = p_id and not dados ? 'arquivado';
  return json_build_object('ok', true);
end $$;
-- a tela não desfaz nem falsifica essas marcas ao salvar a ficha
create or replace function public.casa_marca_fica() returns trigger
language plpgsql set search_path = public as $$
declare k text := tg_argv[0];
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  if tg_op = 'INSERT' then new.dados := new.dados - k;
  elsif old.dados ? k then raise exception 'este registro está arquivado ou suspenso';
  else
    -- duas pessoas mudando a mesma receita: a segunda é avisada, em vez de apagar o que a primeira fez
    if new.dados ? '_antes' and old.dados - 'estoque' is distinct from (new.dados->'_antes') - 'estoque' and old.dados - 'estoque' is distinct from new.dados - 'estoque' - '_antes' - k then
      raise exception 'Outra pessoa mudou este remédio agora há pouco. Confira como ficou e refaça a sua mudança';
    end if;
    new.dados := new.dados - k - '_antes';
    -- quem edita o remédio sem mexer no estoque não o envia; vale o do banco, que pode ter mudado com uma dose
    if k = 'suspenso' and old.dados ? 'estoque' and not new.dados ? 'estoque' then new.dados := new.dados || jsonb_build_object('estoque', old.dados->'estoque'); end if;
  end if;
  return new;
end $$;
drop trigger if exists casa_marca_fica on public.casa_itens;
create trigger casa_marca_fica before insert or update on public.casa_itens for each row execute function public.casa_marca_fica('suspenso');
drop trigger if exists casa_marca_fica on public.residentes;
create trigger casa_marca_fica before insert or update on public.residentes for each row execute function public.casa_marca_fica('arquivado');

-- a avaliação atualiza o grau do residente, mesmo feita por quem não edita a ficha
create or replace function public.casa_aval_grau() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return null; end if;
  update residentes set dados = dados || jsonb_build_object('planilhas', coalesce(new.dados->'planilhas', dados->'planilhas', '[]'::jsonb))
      || case when new.grau <> '' then jsonb_build_object('grau', new.grau) else '{}'::jsonb end
   where casa_id = new.casa_id and id = new.residente_id;
  return null;
end $$;
drop trigger if exists casa_aval_grau on public.casa_avaliacoes;
create trigger casa_aval_grau after insert on public.casa_avaliacoes for each row execute function public.casa_aval_grau();

-- o histórico diz com clareza suspensão, arquivamento, troca de função e de administrador
do $$ begin
  if to_regprocedure('public.casa_frase_base(text,text,jsonb,jsonb)') is null then
    alter function public.casa_frase(text, text, jsonb, jsonb) rename to casa_frase_base;
  end if;
end $$;
create or replace function public.casa_frase(p_tabela text, p_op text, n jsonb, a jsonb) returns text
language plpgsql stable set search_path = public as $$
declare f text := public.casa_frase_base(p_tabela, p_op, n, a);
begin
  if p_op <> 'UPDATE' then return f; end if;
  if p_tabela = 'casa_itens' and n->'dados' ? 'suspenso' and not a->'dados' ? 'suspenso' then return replace(f, 'Alterou o remédio', 'Suspendeu o remédio'); end if;
  if p_tabela = 'residentes' and n->'dados' ? 'arquivado' and not a->'dados' ? 'arquivado' then return replace(f, 'Alterou o', 'Arquivou o'); end if;
  if p_tabela = 'casa_equipe' then
    if n->>'funcao' <> a->>'funcao' then f := f || ' · função: de ' || coalesce(nullif(a->>'funcao',''),'nenhuma') || ' para ' || coalesce(nullif(n->>'funcao',''),'nenhuma'); end if;
    if n->>'admin' <> a->>'admin' then f := f || case when n->>'admin' = 'true' then ' · agora administra' else ' · deixou de administrar' end; end if;
  end if;
  return f;
end $$;

do $$ declare f text; begin
  foreach f in array array['dose_registrar(uuid,text,date,text,text,text,text)','dose_desfazer(uuid,text,text)','item_suspender(uuid,text)','residente_arquivar(uuid,text)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['casa_marca_fica()','casa_aval_grau()','casa_frase(text,text,jsonb,jsonb)','casa_frase_base(text,text,jsonb,jsonb)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $$;
