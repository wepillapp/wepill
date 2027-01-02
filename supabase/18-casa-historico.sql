-- WePill · 18 · Módulo Casa: histórico por profissional (bloquear, excluir e consultar depois) · 02/01/2027
-- Rode DEPOIS do 17, no banco das casas. Pode rodar mais de uma vez.
--  • Tudo o que alguém da casa cadastra, muda ou apaga vira uma linha em casa_historico, com nome e hora.
--  • Só quem administra a casa lê. Ninguém muda nem apaga pelo site, nem o próprio administrador.
--  • Bloquear = casa_equipe.ativo false (as regras do 15 e do 16 já cortam o acesso na hora). Excluir apaga o cadastro e o
--    login, mas o histórico fica, porque guarda o nome junto.

create table if not exists public.casa_historico (
  id        bigint generated always as identity primary key,
  casa_id   uuid not null references public.casas(id) on delete cascade,
  equipe_id text not null,
  nome      text not null default '',
  em        timestamptz not null default now(),
  tipo      text not null,               -- dose, remedio, consulta, avaliacao, residente, quarto, equipe
  texto     text not null
);
create index if not exists casa_historico_pessoa on public.casa_historico(casa_id, equipe_id, em desc);
alter table public.casa_historico enable row level security;
drop policy if exists historico_ler on public.casa_historico;
create policy historico_ler on public.casa_historico for select using (public.eh_admin_casa(casa_id));
revoke all on public.casa_historico from anon, authenticated;
grant select on public.casa_historico to authenticated;

-- uma frase curta sobre o que foi feito
create or replace function public.casa_frase(p_tabela text, p_op text, n jsonb, a jsonb) returns text
language plpgsql stable set search_path = public as $$
declare r text; i jsonb; v text; c uuid := (n->>'casa_id')::uuid;
begin
  v := case p_op when 'INSERT' then 'Cadastrou' when 'DELETE' then 'Apagou' else 'Alterou' end;
  if p_tabela = 'casa_doses' then
    select x.dados, s.nome into i, r from casa_itens x left join residentes s on s.casa_id = x.casa_id and s.id = x.residente_id
     where x.casa_id = c and x.id = n->>'item_id';
    return case when p_op = 'DELETE' then 'Desfez a marcação de ' when n->>'status' = 'pulada' then 'Não deu ' else 'Deu ' end
      || trim(coalesce(i->>'nome','remédio') || ' ' || coalesce(i->>'dose','')) || ' das ' || coalesce(n->>'hora','') || ' de ' || to_char((n->>'dia')::date,'DD/MM')
      || ' · ' || coalesce(r,'residente') || case when p_op <> 'DELETE' and coalesce(n->>'motivo','') <> '' then ' · ' || (n->>'motivo') else '' end;
  end if;
  if n ? 'residente_id' then select nome into r from residentes where casa_id = c and id = n->>'residente_id'; end if;
  return case p_tabela
    when 'casa_itens' then v || ' o remédio ' || trim(coalesce(n->'dados'->>'nome','') || ' ' || coalesce(n->'dados'->>'dose','')) || ' · ' || coalesce(r,'residente')
    when 'casa_consultas' then v || ' a consulta' || coalesce(' de ' || to_char((n->>'data')::date,'DD/MM/YYYY'),'') || ' · ' || coalesce(r,'residente')
    when 'casa_avaliacoes' then v || ' a avaliação' || case when coalesce(n->>'grau','') <> '' then ' (Grau ' || (n->>'grau') || ')' else '' end || ' · ' || coalesce(r,'residente')
    when 'residentes' then v || ' o residente ' || coalesce(n->>'nome','')
    when 'casa_quartos' then v || ' o quarto ' || coalesce(n->>'num','')
    when 'casa_equipe' then case
      when p_op = 'INSERT' then 'Cadastrou o profissional ' when p_op = 'DELETE' then 'Excluiu o profissional '
      when a->>'ativo' = 'true' and n->>'ativo' = 'false' then 'Bloqueou o acesso de '
      when a->>'ativo' = 'false' and n->>'ativo' = 'true' then 'Liberou o acesso de ' else 'Alterou o cadastro de ' end || coalesce(n->>'nome','')
    else v || ' ' || p_tabela end;
end $$;

create or replace function public.casa_anota() returns trigger
language plpgsql security definer set search_path = public as $$
declare n jsonb := to_jsonb(coalesce(new, old)); a jsonb; fora text[] := array['atualizado','atualizado_por','login','user_id']; q record;
begin
  if auth.uid() is null then return null; end if;             -- cópia, restauração e painel não entram
  if tg_op = 'UPDATE' then
    a := to_jsonb(old);
    if (n - fora) = (a - fora) then return null; end if;
    -- baixa de estoque acompanha a dose, que já é anotada
    if tg_table_name = 'casa_itens' and (n - fora) #- '{dados,estoque}' = (a - fora) #- '{dados,estoque}' then return null; end if;
  end if;
  select e.id, e.nome into q from casa_equipe e where e.casa_id = (n->>'casa_id')::uuid and public.casa_sou(e) limit 1;
  if not found then return null; end if;
  insert into casa_historico(casa_id, equipe_id, nome, tipo, texto) values ((n->>'casa_id')::uuid, q.id, q.nome,
    case tg_table_name when 'casa_doses' then 'dose' when 'casa_itens' then 'remedio' when 'casa_consultas' then 'consulta' when 'casa_avaliacoes' then 'avaliacao'
      when 'residentes' then 'residente' when 'casa_quartos' then 'quarto' else 'equipe' end,
    left(public.casa_frase(tg_table_name, tg_op, n, a), 400));
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['casa_equipe','residentes','casa_avaliacoes','casa_itens','casa_doses','casa_consultas','casa_quartos'] loop
    execute format('drop trigger if exists casa_anota on public.%I', t);
    execute format('create trigger casa_anota after insert or update or delete on public.%I for each row execute function public.casa_anota()', t);
  end loop;
end $$;

-- doses marcadas antes deste arquivo, quando dá para saber quem marcou
insert into public.casa_historico(casa_id, equipe_id, nome, em, tipo, texto)
  select d.casa_id, e.id, e.nome, d.atualizado, 'dose', left(public.casa_frase('casa_doses','INSERT',to_jsonb(d),null),400)
    from public.casa_doses d left join auth.users u on u.id = d.atualizado_por
    join public.casa_equipe e on e.casa_id = d.casa_id and (e.user_id = d.atualizado_por or (e.email <> '' and e.email = lower(u.email)))
   where not exists (select 1 from public.casa_historico);

-- quem já foi excluído, mas tem histórico
create or replace function public.casa_ex_equipe(p_casa uuid) returns json
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.eh_admin_casa(p_casa) then raise exception 'só o responsável vê o histórico'; end if;
  return (select coalesce(json_agg(json_build_object('id', equipe_id, 'nome', nome, 'ultimo', em) order by em desc), '[]'::json) from (
    select distinct on (equipe_id) equipe_id, nome, em from casa_historico h where casa_id = p_casa
       and not exists (select 1 from casa_equipe e where e.casa_id = p_casa and e.id = h.equipe_id) order by equipe_id, em desc) x);
end $$;
revoke execute on function public.casa_ex_equipe(uuid) from public, anon;
grant execute on function public.casa_ex_equipe(uuid) to authenticated;
revoke execute on function public.casa_anota() from public, anon, authenticated;
revoke execute on function public.casa_frase(text, text, jsonb, jsonb) from public, anon, authenticated;
