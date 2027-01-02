-- 18-eventos-rede.sql · WePill · de qual REDE SOCIAL veio a visita (02/01/2027)
-- Continua ANÔNIMO: guarda só o nome da rede (instagram, facebook, whatsapp, tiktok,
-- google, outro ou direto). Nenhum nome, e-mail, conta, remédio ou dado de saúde.
-- Como a rede é descoberta: pelo link próprio de cada rede (wepill.com.br/?de=instagram),
-- pelo utm_source de anúncios, ou pelo navegador interno do Instagram/Facebook.
-- A rede fica guardada no aparelho e acompanha as etapas seguintes (abriu o app,
-- 1º remédio, pagamento...), para ver qual rede traz gente que usa de verdade.
-- Rode este arquivo inteiro uma vez no SQL Editor do Supabase. Pode rodar de novo sem problema.

alter table public.eventos add column if not exists rede text not null default 'direto';
create index if not exists eventos_rede_dia on public.eventos (rede, dia);

-- 1) registrar_evento ganha p_rede (opcional: quem ainda manda só 4 dados continua funcionando)
drop function if exists public.registrar_evento(text,text,text,uuid);
create or replace function public.registrar_evento(p_evento text, p_origem text, p_sistema text, p_aparelho uuid, p_rede text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r text := case when p_rede in ('instagram','facebook','whatsapp','tiktok','youtube','google','outro') then p_rede else 'direto' end;
begin
  if p_aparelho is null
     or p_evento not in ('site','site_app','site_assinar','abriu','perfil','remedio1','limite',
                         'alarme','tomei','planos','assinar','pagamento','voucher','conta')
     or p_origem not in ('site','navegador','instalado','ios','android') then
    return;
  end if;
  insert into eventos (aparelho, evento, origem, sistema, rede)
  values (p_aparelho, p_evento, p_origem,
          case when p_sistema in ('iphone','android','computador') then p_sistema else 'outro' end, r)
  on conflict (dia, aparelho, evento) do update
     set vezes = least(eventos.vezes + 1, 999),
         rede  = case when eventos.rede = 'direto' then excluded.rede else eventos.rede end;
  if random() < 0.002 then
    delete from eventos where dia < current_date - 400;
  end if;
end $$;
revoke all on function public.registrar_evento(text,text,text,uuid,text) from public;
grant execute on function public.registrar_evento(text,text,text,uuid,text) to anon, authenticated;

-- 2) painel: filtro por rede + tabela "de qual rede veio"
drop function if exists public.funil(int,text);
create or replace function public.funil(p_dias int default 30, p_origem text default null, p_rede text default null)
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
          and (p_rede is null or rede = p_rede)
        group by evento) r),
    'dias', (select coalesce(json_agg(d order by d.dia), '[]') from (
       select dia, evento, count(*) as aparelhos
         from eventos
        where dia >= ini and (p_origem is null or origem = p_origem or (p_origem = 'navegador' and origem = 'site'))
          and (p_rede is null or rede = p_rede)
        group by dia, evento) d),
    'origens', (select coalesce(json_agg(o), '[]') from (
       select origem, sistema, count(distinct aparelho) as aparelhos
         from eventos where dia >= ini and (p_rede is null or rede = p_rede) group by origem, sistema) o),
    'redes', (select coalesce(json_agg(x), '[]') from (
       select rede, evento, count(distinct aparelho) as aparelhos
         from eventos
        where dia >= ini and (p_origem is null or origem = p_origem or (p_origem = 'navegador' and origem = 'site'))
        group by rede, evento) x)
  );
end $$;
revoke all on function public.funil(int,text,text) from public, anon;
grant execute on function public.funil(int,text,text) to authenticated;
