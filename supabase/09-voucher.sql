-- 09-voucher.sql · WePill · voucher de acesso (02/12/2026)
-- Um código (ex.: WEPILL30) libera o Premium por X dias para o e-mail de quem usar.
-- Quando o prazo acaba, o app volta sozinho para o Grátis. Nada é apagado.
-- Rode este arquivo inteiro uma vez no Supabase (SQL Editor > New query > colar > Run).

create table if not exists public.vouchers (
  codigo     text primary key,
  plano      text not null default 'premium' check (plano in ('premium','familia')),
  dias       int  not null default 30 check (dias between 1 and 400),
  max_usos   int  not null default 100,
  usados     int  not null default 0,
  valido_ate date not null default (current_date + 60),
  ativo      boolean not null default true,
  obs        text,
  criado     timestamptz not null default now()
);
create table if not exists public.voucher_usos (
  codigo text not null references public.vouchers(codigo) on delete cascade,
  email  text not null,
  em     timestamptz not null default now(),
  primary key (codigo, email)
);
alter table public.vouchers enable row level security;
alter table public.voucher_usos enable row level security;
alter table public.vouchers add column if not exists plano text not null default 'premium' check (plano in ('premium','familia'));
-- sem políticas: o app não lê a lista de vouchers; só usa pela função abaixo.

create or replace function public.resgatar_voucher(p_codigo text) returns json
language plpgsql security definer set search_path = public, auth as $$
declare v vouchers%rowtype; mail text := lower(coalesce(auth.jwt()->>'email','')); c text; a assinantes%rowtype; novo date;
begin
  if auth.uid() is null or mail = '' then raise exception 'VOUCHER_EMAIL'; end if;
  if (select count(*) from convite_tentativas where user_id = auth.uid() and em > now() - interval '1 hour') >= 5 then
    raise exception 'muitas tentativas';
  end if;
  c := upper(regexp_replace(coalesce(p_codigo,''), '[^0-9A-Za-z]', '', 'g'));
  select * into v from vouchers where codigo = c for update;
  if not found or not v.ativo or v.valido_ate < current_date then
    insert into convite_tentativas(user_id) values (auth.uid());  -- conta tentativa errada (raise desfaria o insert)
    return json_build_object('erro','VOUCHER_INVALIDO');
  end if;
  if exists (select 1 from voucher_usos where codigo = c and email = mail) then raise exception 'VOUCHER_USADO'; end if;
  if v.usados >= v.max_usos then raise exception 'VOUCHER_ESGOTADO'; end if;
  select * into a from assinantes where email = mail;
  if found and a.plano = 'familia' and a.ate >= current_date then raise exception 'VOUCHER_FAMILIA'; end if;
  -- 30 dias corridos a partir do dia em que a pessoa ativa
  novo := current_date + v.dias;
  if found and a.ate >= novo and a.plano = v.plano then
    novo := a.ate;  -- já tem o mesmo plano por mais tempo: não diminui
  else
    if found and a.ate > novo then novo := a.ate; end if;
    insert into assinantes (email, plano, ate, obs) values (mail, v.plano, novo, 'Voucher ' || c)
      on conflict (email) do update set plano = excluded.plano, ate = excluded.ate, obs = excluded.obs;
  end if;
  insert into voucher_usos(codigo, email) values (c, mail);
  update vouchers set usados = usados + 1 where codigo = c;
  return json_build_object('plano',v.plano,'ate',novo,'voucher',c);
end $$;
revoke all on function public.resgatar_voucher(text) from public, anon;
grant execute on function public.resgatar_voucher(text) to authenticated;

-- o app pergunta o plano e fica sabendo se é voucher (para avisar quando o teste estiver acabando)
create or replace function public.meu_plano() returns json
language plpgsql security definer set search_path = public, auth stable as $$
declare p text; d date; o text; f uuid;
begin
  if auth.uid() is null then return json_build_object('plano','gratis'); end if;
  select a.plano, a.ate, a.obs into p, d, o from assinantes a
   where a.email = lower(coalesce(auth.jwt()->>'email','')) and a.ate >= current_date;
  if p is not null then return json_build_object('plano',p,'ate',d,'voucher',coalesce(o,'') like 'Voucher%'); end if;
  select familia_id into f from membros where user_id = auth.uid() limit 1;
  if f is not null and public.familia_paga(f) then
    select a.ate, a.obs into d, o from familias fa join auth.users u on u.id = fa.dono
      join assinantes a on a.email = lower(u.email) where fa.id = f;
    return json_build_object('plano','familia','ate',d,'membro',true,'voucher',coalesce(o,'') like 'Voucher%');
  end if;
  return json_build_object('plano','gratis');
end $$;
grant execute on function public.meu_plano() to authenticated;

-- VOUCHERS DA DIVULGAÇÃO. Cada pessoa ganha 30 dias corridos a partir do dia em que ativa.
-- A data abaixo (valido_ate) é só o último dia para ATIVAR o código.
insert into public.vouchers (codigo, plano, dias, max_usos, valido_ate, obs)
values ('WEPILL30', 'premium', 30, 100, '2027-01-31', 'Divulgação: Premium 30 dias'),
       ('FAMILIA30', 'familia', 30, 50, '2027-01-31', 'Divulgação: Família 30 dias (titular + 2)')
on conflict (codigo) do update set plano = excluded.plano, dias = excluded.dias, max_usos = excluded.max_usos, valido_ate = excluded.valido_ate, obs = excluded.obs;

-- VER QUEM USOU:      select * from voucher_usos order by em desc;
-- DESLIGAR O VOUCHER: update vouchers set ativo = false where codigo = 'WEPILL30';
-- MUDAR O ÚLTIMO DIA: update vouchers set valido_ate = '2027-02-28' where codigo = 'WEPILL30';
-- CRIAR OUTRO:        insert into vouchers (codigo, plano, dias, max_usos, valido_ate) values ('AMIGOS15', 'premium', 15, 20, '2027-01-31');
