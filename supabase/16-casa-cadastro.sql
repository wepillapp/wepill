-- WePill · 16 · Módulo Casa: cadastro único por casa e equipe sem e-mail · 30/12/2026
-- Rode DEPOIS do 15-casa.sql, no banco das casas (wepill-casa-teste), nunca no wepill-br. Pode rodar mais de uma vez.
--
-- O que muda:
--  1. Só o WePill abre casa (tela /casa/wepill.html), com CNPJ, plano e responsável. criar_casa deixa de ser pública.
--  2. Cada casa tem um código curto (6 letras/números), que a equipe digita para entrar.
--  3. O profissional entra com código da casa + nome + senha. Não informa e-mail. Quem cria a senha é o responsável
--     (função supabase/functions/casa-equipe) e a pessoa troca no primeiro acesso.
--  4. O responsável continua entrando com o e-mail e o código de 8 números.
--
-- Depois de rodar, diga quem é do WePill (troque pelo e-mail certo; não deixe e-mail neste arquivo, o repositório é público):
--   insert into public.casa_wepill(email) values ('seu@email.com') on conflict do nothing;

-- ── código da casa ─────────────────────────────────────────────────────────
create or replace function public.casa_novo_codigo() returns text
language plpgsql volatile set search_path = public as $$
declare letras text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text; b bytea;   -- sem I, L, O, 0 e 1, que confundem
begin
  loop
    b := decode(replace(gen_random_uuid()::text,'-',''),'hex'); c := '';
    for i in 0..5 loop c := c || substr(letras, 1 + get_byte(b, i) % length(letras), 1); end loop;
    exit when not exists (select 1 from casas where codigo = c);
  end loop;
  return c;
end $$;
alter table public.casas alter column dono drop not null;   -- a casa nasce antes do primeiro acesso do responsável
alter table public.casas add column if not exists codigo text;
update public.casas set codigo = public.casa_novo_codigo() where codigo is null;
alter table public.casas alter column codigo set default public.casa_novo_codigo();
alter table public.casas alter column codigo set not null;
create unique index if not exists casas_codigo on public.casas(codigo);

-- ── acesso do profissional sem e-mail ──────────────────────────────────────
alter table public.casa_equipe add column if not exists login text not null default '';
alter table public.casa_equipe add column if not exists user_id uuid;
alter table public.casa_equipe add column if not exists senha_provisoria boolean not null default false;
create unique index if not exists casa_equipe_login on public.casa_equipe(casa_id, login) where login <> '';
create unique index if not exists casa_equipe_user on public.casa_equipe(user_id) where user_id is not null;

-- a tela muda só estas colunas; código da casa, dono, login e user_id só mudam pelas funções
revoke insert, update on public.casas from authenticated;
grant update (nome, config) on public.casas to authenticated;
revoke insert, update on public.casa_equipe from authenticated;
grant insert (casa_id, id, nome, funcao, turno, fone, email, admin, ativo),
      update (casa_id, id, nome, funcao, turno, fone, email, admin, ativo) on public.casa_equipe to authenticated;

-- ── contrato: só o WePill lê e muda ────────────────────────────────────────
create or replace function public.cnpj_limpo(p text) returns text
language sql immutable set search_path = public as $$ select upper(regexp_replace(coalesce(p,''), '[^0-9A-Za-z]', '', 'g')) $$;

-- confere os 2 dígitos finais; vale para o CNPJ só com números e para o novo, com letras
create or replace function public.cnpj_ok(p text) returns boolean
language plpgsql immutable set search_path = public as $$
declare c text := public.cnpj_limpo(p); s int; r int; peso int;
begin
  if c !~ '^[0-9A-Z]{12}[0-9]{2}$' or c ~ '^(.)\1{13}$' then return false; end if;
  for n in 12..13 loop
    s := 0; peso := 2;
    for i in reverse n..1 loop
      s := s + (ascii(substr(c,i,1)) - 48) * peso;
      peso := case when peso = 9 then 2 else peso + 1 end;
    end loop;
    r := s % 11; r := case when r < 2 then 0 else 11 - r end;
    if r <> substr(c, n + 1, 1)::int then return false; end if;
  end loop;
  return true;
end $$;

create table if not exists public.casa_contratos (
  casa_id     uuid primary key references public.casas(id) on delete cascade,
  cnpj        text unique check (cnpj is null or public.cnpj_ok(cnpj)),
  teste       boolean not null default false,
  capacidade  int not null default 10 check (capacidade between 1 and 1000),
  situacao    text not null default 'aguardando' check (situacao in ('aguardando','ativa','encerrada')),
  responsavel text not null default '',
  email       text not null default '',
  fone        text not null default '',
  obs         text not null default '',
  criado      timestamptz not null default now(),
  ativada_em  timestamptz,
  ativada_por uuid,
  constraint casa_contratos_cnpj_obrigatorio check (teste or cnpj is not null)
);
alter table public.casa_contratos enable row level security;
revoke all on public.casa_contratos from anon, authenticated;
-- casas que já existiam entram como teste, já ativas
insert into public.casa_contratos(casa_id, teste, situacao, ativada_em, capacidade)
  select id, true, 'ativa', now(), 50 from public.casas on conflict do nothing;

create table if not exists public.casa_wepill (email text primary key check (email = lower(trim(email))));
alter table public.casa_wepill enable row level security;
revoke all on public.casa_wepill from anon, authenticated;

-- ── quem é da casa (e-mail do responsável OU usuário criado pela casa) ─────
create or replace function public.casa_sou(e public.casa_equipe) returns boolean
language sql stable set search_path = public as $$
  select auth.uid() is not null
     and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
     and e.ativo
     and (coalesce(e.user_id = auth.uid(), false) or (public.meu_email() <> '' and e.email = public.meu_email()))
$$;
create or replace function public.eh_da_casa(p_casa uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from casa_equipe e where e.casa_id = p_casa and public.casa_sou(e))
     and not exists (select 1 from casa_contratos k where k.casa_id = p_casa and k.situacao = 'encerrada')
$$;
create or replace function public.eh_admin_casa(p_casa uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select public.eh_da_casa(p_casa)
     and exists (select 1 from casa_equipe e where e.casa_id = p_casa and e.admin and public.casa_sou(e))
$$;
create or replace function public.eh_wepill() returns boolean
language sql security definer set search_path = public stable as $$
  select auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
     and exists (select 1 from casa_wepill w where w.email = public.meu_email() and w.email <> '')
$$;
-- quem entrou com senha não tem e-mail próprio: também não pode se tirar da equipe
drop policy if exists equipe_tirar on public.casa_equipe;
create policy equipe_tirar on public.casa_equipe for delete
  using (public.eh_admin_casa(casa_id) and email is distinct from public.meu_email() and user_id is distinct from auth.uid());

-- ── funções da tela da casa ────────────────────────────────────────────────
create or replace function public.minhas_casas() returns json
language sql security definer set search_path = public stable as $$
  select coalesce(json_agg(json_build_object('id', c.id, 'nome', c.nome, 'codigo', c.codigo, 'admin', e.admin,
           'nome_equipe', e.nome, 'senha_provisoria', e.senha_provisoria and e.user_id = auth.uid(),
           'situacao', coalesce(k.situacao,'ativa'), 'capacidade', case when e.admin then k.capacidade end) order by c.nome), '[]'::json)
    from casas c join casa_equipe e on e.casa_id = c.id left join casa_contratos k on k.casa_id = c.id
   where public.casa_sou(e) and coalesce(k.situacao,'ativa') <> 'encerrada'
$$;

-- primeiro acesso do responsável: confirma os dados e a casa passa a ativa
create or replace function public.casa_ativar(p_casa uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_admin_casa(p_casa) then raise exception 'só o responsável ativa a casa'; end if;
  update casa_contratos set situacao = 'ativa', ativada_em = now(), ativada_por = auth.uid()
   where casa_id = p_casa and situacao = 'aguardando';
  update casas set dono = auth.uid() where id = p_casa and dono is null;
end $$;

create or replace function public.casa_senha_trocada() returns void
language sql security definer set search_path = public as $$
  update casa_equipe set senha_provisoria = false where user_id = auth.uid() $$;

-- ── funções da tela do WePill ──────────────────────────────────────────────
-- só números de uso: o WePill não vê nome nem saúde de residente por aqui
create or replace function public.wepill_casas() returns json
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.eh_wepill() then raise exception 'acesso só do WePill'; end if;
  return (select coalesce(json_agg(json_build_object('id', c.id, 'nome', c.nome, 'codigo', c.codigo, 'cidade', c.config->>'cidade',
      'cnpj', k.cnpj, 'teste', k.teste, 'capacidade', k.capacidade, 'situacao', k.situacao, 'responsavel', k.responsavel,
      'email', k.email, 'fone', k.fone, 'obs', k.obs, 'criado', k.criado, 'ativada_em', k.ativada_em,
      'residentes', (select count(*) from residentes r where r.casa_id = c.id),
      'equipe', (select count(*) from casa_equipe e where e.casa_id = c.id and e.ativo)) order by k.criado desc), '[]'::json)
    from casas c join casa_contratos k on k.casa_id = c.id);
end $$;

create or replace function public.wepill_liberar(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare c casas%rowtype; nm text := left(trim(coalesce(p->>'nome','')),120); doc text := nullif(public.cnpj_limpo(p->>'cnpj'),'');
  mail text := lower(trim(coalesce(p->>'email',''))); resp text := left(trim(coalesce(p->>'responsavel','')),80);
  tst boolean := coalesce((p->>'teste')::boolean, false); outra text;
begin
  if not public.eh_wepill() then raise exception 'acesso só do WePill'; end if;
  if char_length(nm) < 2 then raise exception 'escreva o nome da casa'; end if;
  if resp = '' then raise exception 'escreva o nome do responsável'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'e-mail do responsável inválido'; end if;
  if doc is null and not tst then raise exception 'preencha o CNPJ ou marque casa de teste'; end if;
  if doc is not null and not public.cnpj_ok(doc) then raise exception 'CNPJ inválido, confira os números'; end if;
  select x.nome into outra from casa_contratos k join casas x on x.id = k.casa_id where k.cnpj = doc;
  if found then raise exception 'este CNPJ já está cadastrado: %', outra; end if;
  insert into casas(nome, dono, config) values (nm, null, coalesce(p->'config','{}'::jsonb) || jsonb_build_object('cidade', coalesce(p->>'cidade','')))
    returning * into c;
  insert into casa_contratos(casa_id, cnpj, teste, capacidade, responsavel, email, fone, obs)
    values (c.id, doc, tst, coalesce(nullif(p->>'capacidade','')::int, 10), resp, mail, coalesce(p->>'fone',''), coalesce(p->>'obs',''));
  insert into casa_equipe(casa_id, id, nome, funcao, turno, fone, email, admin)
    values (c.id, substr(replace(gen_random_uuid()::text,'-',''),1,10), resp, 'Responsável', 'Integral', coalesce(p->>'fone',''), mail, true);
  return json_build_object('id', c.id, 'codigo', c.codigo);
end $$;

-- muda contrato; o e-mail do responsável só antes do primeiro acesso (depois, quem cuida da equipe é a casa)
create or replace function public.wepill_contrato(p_casa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare k casa_contratos%rowtype; doc text; mail text; outra text; tst boolean;
begin
  if not public.eh_wepill() then raise exception 'acesso só do WePill'; end if;
  select * into k from casa_contratos where casa_id = p_casa for update;
  if not found then raise exception 'casa não encontrada'; end if;
  doc := case when p ? 'cnpj' then nullif(public.cnpj_limpo(p->>'cnpj'),'') else k.cnpj end;
  tst := coalesce((p->>'teste')::boolean, k.teste);
  mail := lower(trim(coalesce(p->>'email', k.email)));
  if doc is null and not tst then raise exception 'preencha o CNPJ ou marque casa de teste'; end if;
  if doc is not null and not public.cnpj_ok(doc) then raise exception 'CNPJ inválido, confira os números'; end if;
  select x.nome into outra from casa_contratos o join casas x on x.id = o.casa_id where o.cnpj = doc and o.casa_id <> p_casa;
  if found then raise exception 'este CNPJ já está cadastrado: %', outra; end if;
  if mail <> k.email then
    if k.ativada_em is not null then raise exception 'a casa já foi ativada: o responsável muda a equipe pela tela da casa'; end if;
    if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'e-mail do responsável inválido'; end if;
    update casa_equipe set email = mail where casa_id = p_casa and email = k.email and admin;
  end if;
  update casa_contratos set cnpj = doc, teste = tst, email = mail,
    capacidade = coalesce(nullif(p->>'capacidade','')::int, capacidade),
    responsavel = coalesce(p->>'responsavel', responsavel), fone = coalesce(p->>'fone', fone), obs = coalesce(p->>'obs', obs),
    situacao = case when p->>'situacao' = 'encerrada' then 'encerrada'
                    when p->>'situacao' = 'reabrir' then case when ativada_em is null then 'aguardando' else 'ativa' end
                    else situacao end
   where casa_id = p_casa;
end $$;

-- ── apoio da função casa-equipe (só o servidor chama) ──────────────────────
create or replace function public.casa_uid_do_email(p_email text) returns uuid
language sql security definer set search_path = public stable as $$ select id from auth.users where email = lower(p_email) limit 1 $$;

-- profissional excluído (ou casa apagada): apaga também o usuário de acesso que a casa criou
create or replace function public.casa_limpa_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.user_id is not null then
    delete from auth.users where id = old.user_id and email like '%@equipe.casa.wepill.com.br';
  end if;
  return old;
end $$;
drop trigger if exists casa_limpa_usuario on public.casa_equipe;
create trigger casa_limpa_usuario after delete on public.casa_equipe
for each row execute function public.casa_limpa_usuario();

-- ── quem pode chamar o quê ─────────────────────────────────────────────────
revoke execute on function public.criar_casa(text, text, jsonb) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['casa_sou(public.casa_equipe)','eh_da_casa(uuid)','eh_admin_casa(uuid)','eh_wepill()','minhas_casas()','casa_ativar(uuid)',
    'casa_senha_trocada()','wepill_casas()','wepill_liberar(jsonb)','wepill_contrato(uuid, jsonb)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['casa_uid_do_email(text)','casa_novo_codigo()','casa_limpa_usuario()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.casa_uid_do_email(text) to service_role;
