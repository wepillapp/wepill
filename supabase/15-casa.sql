-- WePill · 15 · Módulo Casa (casas de repouso) · 20/12/2026
-- Sistema da casa em wepill.com.br/casa/, com login próprio da equipe. O app WePill (/app/) não muda.
-- Tudo aqui é novo: nenhuma tabela do app é alterada. As tabelas começam com casa_ (e casas, residentes).
--
-- IMPORTANTE: rode primeiro num banco de TESTE (projeto separado ou branch do Supabase), não no wepill-br.
-- Cole tudo no SQL Editor e clique em Run. Pode rodar mais de uma vez.
--
-- Quem entra: só quem está na equipe da casa (casa_equipe), pelo e-mail, com o mesmo código de 8 números
-- do WePill (signInWithOtp). Login anônimo não vê nada. O dono/RT (admin) cuida da equipe e do perfil da casa.
-- Os remédios (casa_itens.dados) usam o mesmo formato dos itens do WePill: nome, cat, dose, horas[], dias[].

-- ── casas ──────────────────────────────────────────────────────────────────
create table if not exists public.casas (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null check (char_length(nome) between 2 and 120),
  dono      uuid not null references auth.users(id),
  config    jsonb not null default '{}'::jsonb,   -- cidade, capacidade, graus atendidos, prazo de reavaliação, RT
  criado    timestamptz not null default now(),
  atualizado timestamptz not null default now()
);

-- ── equipe: e-mail na lista = acesso à casa ───────────────────────────────
create table if not exists public.casa_equipe (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,
  nome      text not null default '',
  funcao    text not null default '',
  turno     text not null default '',
  fone      text not null default '',
  email     text not null default '',
  admin     boolean not null default false,
  ativo     boolean not null default true,
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);
create unique index if not exists casa_equipe_email on public.casa_equipe(casa_id, lower(email)) where email <> '';
create index if not exists casa_equipe_email_busca on public.casa_equipe(lower(email)) where email <> '';

-- ── dados dos residentes (um registro por coisa, id curto gerado no aparelho) ──
create table if not exists public.residentes (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,
  nome      text not null default '',
  dados     jsonb not null default '{}'::jsonb,  -- quarto, idade, convênio, alergias, contatos da família, planilhas, grau
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);

create table if not exists public.casa_avaliacoes (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,
  residente_id text not null,
  data      date,
  grau      text not null default '',
  avaliador text not null default '',
  dados     jsonb not null default '{}'::jsonb,  -- notas por pergunta, planilhas usadas, responsável, justificativa
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);

create table if not exists public.casa_itens (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,
  residente_id text not null,
  dados     jsonb not null default '{}'::jsonb,  -- igual a itens.dados do WePill + estoque, embalagem, EAN
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);

create table if not exists public.casa_doses (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,                       -- dia|item|hora
  dia       date not null,
  item_id   text not null default '',
  hora      text not null default '',
  status    text not null check (status in ('tomada','pulada')),
  dado_por  text not null default '',
  motivo    text not null default '',
  feito_as  text not null default '',            -- hora em que a equipe marcou (HH:MM)
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);
create index if not exists casa_doses_dia on public.casa_doses(casa_id, dia);

create table if not exists public.casa_consultas (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,
  residente_id text not null,
  data      date,
  hora      text not null default '',
  dados     jsonb not null default '{}'::jsonb,  -- profissional, especialidade, local, acompanhante, lembretes
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);

create table if not exists public.casa_quartos (
  casa_id   uuid not null references public.casas(id) on delete cascade,
  id        text not null,
  num       text not null default '',
  leitos    int not null default 1 check (leitos between 0 and 20),
  tipo      text not null default '',
  atualizado timestamptz not null default now(),
  atualizado_por uuid,
  primary key (casa_id, id)
);

-- quem mexeu por último e quando
create or replace function public.casa_toque() returns trigger
language plpgsql set search_path = public as $$ begin
  new.atualizado := now();
  if tg_table_name <> 'casas' then new.atualizado_por := auth.uid(); end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['casas','casa_equipe','residentes','casa_avaliacoes','casa_itens','casa_doses','casa_consultas','casa_quartos'] loop
    execute format('drop trigger if exists casa_toque on public.%I', t);
    execute format('create trigger casa_toque before insert or update on public.%I for each row execute function public.casa_toque()', t);
  end loop;
end $$;

-- e-mail sempre em minúsculas na equipe
create or replace function public.casa_equipe_norm() returns trigger
language plpgsql set search_path = public as $$ begin new.email := lower(trim(coalesce(new.email,''))); return new; end $$;
drop trigger if exists casa_equipe_norm on public.casa_equipe;
create trigger casa_equipe_norm before insert or update on public.casa_equipe
for each row execute function public.casa_equipe_norm();

-- ── quem é da casa ─────────────────────────────────────────────────────────
create or replace function public.meu_email() returns text
language sql stable set search_path = public as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.eh_da_casa(p_casa uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select auth.uid() is not null
     and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
     and public.meu_email() <> ''
     and exists (select 1 from casa_equipe e
                  where e.casa_id = p_casa and e.ativo and e.email = public.meu_email())
$$;

create or replace function public.eh_admin_casa(p_casa uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select public.eh_da_casa(p_casa)
     and exists (select 1 from casa_equipe e
                  where e.casa_id = p_casa and e.ativo and e.admin and e.email = public.meu_email())
$$;

-- ── regras de acesso (RLS) ─────────────────────────────────────────────────
alter table public.casas enable row level security;
drop policy if exists casas_ler on public.casas;
create policy casas_ler on public.casas for select using (public.eh_da_casa(id));
drop policy if exists casas_editar on public.casas;
create policy casas_editar on public.casas for update using (public.eh_admin_casa(id)) with check (public.eh_admin_casa(id));
-- criar casa só pela função criar_casa; apagar só pelo painel do Supabase

alter table public.casa_equipe enable row level security;
drop policy if exists equipe_ler on public.casa_equipe;
create policy equipe_ler on public.casa_equipe for select using (public.eh_da_casa(casa_id));
drop policy if exists equipe_incluir on public.casa_equipe;
create policy equipe_incluir on public.casa_equipe for insert with check (public.eh_admin_casa(casa_id));
drop policy if exists equipe_editar on public.casa_equipe;
create policy equipe_editar on public.casa_equipe for update using (public.eh_admin_casa(casa_id)) with check (public.eh_admin_casa(casa_id));
drop policy if exists equipe_tirar on public.casa_equipe;
create policy equipe_tirar on public.casa_equipe for delete using (public.eh_admin_casa(casa_id) and email <> public.meu_email());

-- dados do dia a dia: toda a equipe da casa lê e grava
do $$ declare t text; begin
  foreach t in array array['residentes','casa_avaliacoes','casa_itens','casa_doses','casa_consultas','casa_quartos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists equipe_tudo on public.%I', t);
    execute format('create policy equipe_tudo on public.%I for all using (public.eh_da_casa(casa_id)) with check (public.eh_da_casa(casa_id))', t);
  end loop;
end $$;

revoke all on public.casas, public.casa_equipe, public.residentes, public.casa_avaliacoes, public.casa_itens,
  public.casa_doses, public.casa_consultas, public.casa_quartos from anon;

-- o último admin não perde o admin nem sai (a casa ficaria sem dono)
create or replace function public.casa_admin_guarda() returns trigger
language plpgsql security definer set search_path = public as $$
declare c uuid := coalesce(old.casa_id, new.casa_id);
begin
  if not exists (select 1 from casas where id = c) then return coalesce(new, old); end if; -- casa sendo apagada
  if tg_op = 'DELETE' or not new.admin or not new.ativo then
    if old.admin and old.ativo and not exists (
      select 1 from casa_equipe where casa_id = c and admin and ativo and id <> old.id) then
      raise exception 'a casa precisa de pelo menos um administrador';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists casa_admin_guarda on public.casa_equipe;
create trigger casa_admin_guarda before update or delete on public.casa_equipe
for each row execute function public.casa_admin_guarda();

-- ── funções que o sistema da casa chama ────────────────────────────────────
-- casas em que o meu e-mail está na equipe
create or replace function public.minhas_casas() returns json
language sql security definer set search_path = public stable as $$
  select coalesce(json_agg(json_build_object('id', c.id, 'nome', c.nome, 'admin', e.admin, 'nome_equipe', e.nome) order by c.nome), '[]'::json)
    from casas c join casa_equipe e on e.casa_id = c.id
   where e.ativo and e.email = public.meu_email() and public.meu_email() <> ''
     and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
$$;

-- cria a casa e põe quem criou como administrador. Até 3 casas por pessoa.
create or replace function public.criar_casa(p_nome text, p_meu_nome text default '', p_config jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid; nm text := left(trim(coalesce(p_nome,'')), 120);
begin
  if auth.uid() is null or public.meu_email() = '' or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'entre com seu e-mail para criar a casa';
  end if;
  if char_length(nm) < 2 then raise exception 'escreva o nome da casa'; end if;
  if (select count(*) from casas where dono = auth.uid()) >= 3 then raise exception 'limite de 3 casas por pessoa'; end if;
  insert into casas(nome, dono, config) values (nm, auth.uid(), coalesce(p_config, '{}'::jsonb)) returning id into c;
  insert into casa_equipe(casa_id, id, nome, funcao, turno, email, admin)
  values (c, substr(replace(gen_random_uuid()::text,'-',''),1,10),
          left(coalesce(nullif(trim(p_meu_nome),''), split_part(public.meu_email(),'@',1)), 80),
          'Responsável', 'Integral', public.meu_email(), true);
  return c;
end $$;

revoke execute on function public.criar_casa(text, text, jsonb) from public, anon;
revoke execute on function public.minhas_casas() from public, anon;
grant execute on function public.criar_casa(text, text, jsonb) to authenticated;
grant execute on function public.minhas_casas() to authenticated;
-- as regras de acesso usam estas; ninguém sem login chama, e a do gatilho ninguém chama direto
revoke execute on function public.eh_da_casa(uuid) from public, anon;
revoke execute on function public.eh_admin_casa(uuid) from public, anon;
grant execute on function public.eh_da_casa(uuid) to authenticated;
grant execute on function public.eh_admin_casa(uuid) to authenticated;
revoke execute on function public.casa_admin_guarda() from public, anon, authenticated;

-- Próximo passo (não incluído aqui): plano 'casa' na tabela assinantes.
-- Hoje o check de assinantes.plano aceita só 'premium' e 'familia'; mudar isso mexe no app, então fica para depois.
