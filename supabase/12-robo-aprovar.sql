-- 12-robo-aprovar.sql · WePill · "chave do robô" (10/12/2026)
-- Permite que a tarefa diária do Claude aprove itens da fila quando o Jack toca em "Aprovar",
-- sem abrir a página da equipe. A chave fica guardada só como "impressão digital" (hash);
-- o valor de verdade vai para as Configurações da nuvem (Network secrets) e nunca aparece no chat.
-- Rode este arquivo inteiro uma vez no SQL Editor do Supabase. No fim ele mostra a chave UMA vez.

create table if not exists public.robo_chave (id int primary key default 1 check (id = 1), hash text not null, criada timestamptz not null default now());
alter table public.robo_chave enable row level security;  -- sem políticas: ninguém lê pela internet

create table if not exists public.robo_log (
  id bigserial primary key, quando timestamptz not null default now(),
  item_id bigint, nome text, substancia text, cat text, acao text not null default 'aprovado'
);
alter table public.robo_log enable row level security;

create or replace function public.robo_ok() returns boolean
language sql security definer set search_path = public, extensions stable as $$
  select exists (select 1 from robo_chave where hash = encode(extensions.digest(
    coalesce(current_setting('request.headers', true)::json->>'x-wepill-robo',''), 'sha256'), 'hex'))
$$;

-- aprova um item da fila (igual à página da equipe) e registra no relatório
create or replace function public.robo_aprovar(p_id bigint, p_nome text, p_dose text, p_substancia text, p_cat text) returns void
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not robo_ok() then raise exception 'Chave do robô inválida.'; end if;
  if coalesce(trim(p_nome),'') = '' then raise exception 'Falta o nome.'; end if;
  select codigo into c from remedios_extra where id = p_id and not aprovado;
  if not found then raise exception 'Item % não está na fila.', p_id; end if;
  if c is not null then delete from remedios_extra where codigo = c and aprovado and id <> p_id; end if;
  update remedios_extra set nome = left(trim(p_nome),160), dose = nullif(left(trim(coalesce(p_dose,'')),60),''),
    substancia = nullif(left(trim(coalesce(p_substancia,'')),200),''),
    cat = case when p_cat in ('remedio','suplemento','vitamina','fito') then p_cat else 'remedio' end,
    aprovado = true, revisado = now(), foto = null
  where id = p_id;
  insert into robo_log (item_id, nome, substancia, cat) values (p_id, left(trim(p_nome),160), p_substancia, p_cat);
end $$;

-- apaga pedido sem nome (leitura ruim da câmera)
create or replace function public.robo_apagar(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not robo_ok() then raise exception 'Chave do robô inválida.'; end if;
  insert into robo_log (item_id, nome, acao) select id, coalesce(nome, codigo), 'apagado' from remedios_extra where id = p_id and not aprovado;
  delete from remedios_extra where id = p_id and not aprovado;
end $$;

-- relatório: o que foi aprovado (pela página ou pelo robô)
create or replace function public.robo_relatorio() returns table (id bigint, codigo text, nome text, dose text, substancia text, cat text, revisado timestamptz)
language plpgsql security definer set search_path = public stable as $$
begin
  if not robo_ok() then raise exception 'Chave do robô inválida.'; end if;
  return query select r.id, r.codigo, r.nome, r.dose, r.substancia, r.cat, r.revisado from remedios_extra r where r.aprovado order by r.revisado desc nulls last limit 300;
end $$;

grant execute on function public.robo_aprovar(bigint,text,text,text,text) to anon;
grant execute on function public.robo_apagar(bigint) to anon;
grant execute on function public.robo_relatorio() to anon;
revoke execute on function public.robo_ok() from public, anon, authenticated;

-- gera a chave nova (troca a antiga) e mostra UMA vez
create extension if not exists pgcrypto with schema extensions;
with k as (select encode(extensions.gen_random_bytes(24), 'hex') as chave),
     s as (insert into public.robo_chave (id, hash) select 1, encode(extensions.digest(chave,'sha256'),'hex') from k
           on conflict (id) do update set hash = excluded.hash, criada = now() returning 1)
select chave as "COPIE ESTA CHAVE (aparece só agora)" from k, s;
