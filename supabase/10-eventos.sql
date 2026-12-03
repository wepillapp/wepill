-- 10-eventos.sql · WePill · fluxo de uso do app, ANÔNIMO (03/12/2026)
-- Para saber por onde as pessoas passam: visitou o site, abriu o app, criou o perfil,
-- cadastrou o 1º remédio, marcou "Tomei", abriu Planos, foi para o pagamento...
-- O que fica guardado: o dia, o nome da etapa, de onde veio (site, navegador ou app
-- instalado), o tipo de aparelho (iPhone, Android ou computador) e um número sorteado
-- no próprio celular. NENHUM nome, e-mail, conta, remédio ou dado de saúde.
-- Cada aparelho conta no máximo 1 vez por etapa por dia.
-- Só quem está na equipe (tabela equipe, do arquivo 08) vê os números, na página
-- wepill.com.br/funil.html.
-- Rode este arquivo inteiro uma vez no SQL Editor do Supabase.

create table if not exists public.eventos (
  dia      date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  aparelho uuid not null,
  evento   text not null,
  origem   text not null,
  sistema  text not null default 'outro',
  vezes    int  not null default 1,
  primeiro timestamptz not null default now(),
  primary key (dia, aparelho, evento)
);
alter table public.eventos enable row level security;
-- sem políticas: ninguém lê nem escreve direto; só pelas funções abaixo.
create index if not exists eventos_evento_dia on public.eventos (evento, dia);

-- 1) o site e o app avisam que uma etapa aconteceu (qualquer pessoa, com ou sem conta)
create or replace function public.registrar_evento(p_evento text, p_origem text, p_sistema text, p_aparelho uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_aparelho is null
     or p_evento not in ('site','site_app','site_assinar','abriu','perfil','remedio1','limite',
                         'alarme','tomei','planos','assinar','pagamento','voucher','conta')
     or p_origem not in ('site','navegador','instalado','ios','android') then
    return;
  end if;
  insert into eventos (aparelho, evento, origem, sistema)
  values (p_aparelho, p_evento, p_origem,
          case when p_sistema in ('iphone','android','computador') then p_sistema else 'outro' end)
  on conflict (dia, aparelho, evento) do update set vezes = least(eventos.vezes + 1, 999);
  -- limpeza: guarda só os últimos 400 dias
  if random() < 0.002 then
    delete from eventos where dia < current_date - 400;
  end if;
end $$;
revoke all on function public.registrar_evento(text,text,text,uuid) from public;
grant execute on function public.registrar_evento(text,text,text,uuid) to anon, authenticated;

-- 2) painel da equipe: quantos aparelhos passaram por cada etapa (no período e por dia)
create or replace function public.funil(p_dias int default 30, p_origem text default null)
returns json language plpgsql security definer set search_path = public stable as $$
declare ini date := (now() at time zone 'America/Sao_Paulo')::date - greatest(1, least(coalesce(p_dias,30), 400)) + 1;
begin
  if not sou_equipe() then raise exception 'Só a equipe WePill pode ver o fluxo.'; end if;
  return json_build_object(
    'desde', ini,
    'resumo', (select coalesce(json_agg(r), '[]') from (
       select evento, count(distinct aparelho) as aparelhos, sum(vezes) as vezes
         from eventos
        where dia >= ini and (p_origem is null or origem = p_origem or (p_origem = 'navegador' and origem = 'site'))
        group by evento) r),
    'dias', (select coalesce(json_agg(d order by d.dia), '[]') from (
       select dia, evento, count(*) as aparelhos
         from eventos
        where dia >= ini and (p_origem is null or origem = p_origem or (p_origem = 'navegador' and origem = 'site'))
        group by dia, evento) d),
    'origens', (select coalesce(json_agg(o), '[]') from (
       select origem, sistema, count(distinct aparelho) as aparelhos
         from eventos where dia >= ini group by origem, sistema) o)
  );
end $$;
revoke all on function public.funil(int,text) from public, anon;
grant execute on function public.funil(int,text) to authenticated;
