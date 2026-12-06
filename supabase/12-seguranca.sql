-- 12-seguranca.sql · WePill · correções da auditoria de segurança (06/12/2026)
-- Rode este arquivo inteiro uma vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Não apaga dados de clientes.
--
-- O que muda:
--  1) Ninguém consegue mais encher o banco de dados de fora (pedidos com foto, alarmes, fluxo de uso).
--  2) Voucher FAMILIA30 não transforma mais um Premium pago em Família até o fim do ano.
--  3) "Apagar minha conta" também apaga os horários de alarme ligados à conta.
-- Teto de espaço depois disto (pior caso, mesmo com ataque): ~100 MB alarmes + ~40 MB fotos + ~120 MB fluxo de uso.

-- 1a) Pedidos de remédio (pedir_remedio): no máximo 20 fotos por hora, 40 MB de fotos guardadas
--     e 2.000 pedidos esperando revisão. Passou disso, o pedido ainda entra, só que sem a foto
--     (ou é ignorado, se a fila estiver cheia). Fotos de pedidos com mais de 60 dias são apagadas.
create or replace function public.pedir_remedio(p_codigo text, p_nome text, p_foto text) returns void
language plpgsql security definer set search_path = public as $$
declare r remedios_extra;
begin
  p_codigo := nullif(regexp_replace(coalesce(p_codigo,''), '[^0-9]', '', 'g'), '');
  p_nome := nullif(left(trim(coalesce(p_nome,'')), 160), '');
  if p_codigo is not null and p_codigo !~ '^[0-9]{8,14}$' then return; end if;
  if p_codigo is null and p_nome is null then return; end if;
  if p_foto is not null and (length(p_foto) > 300000 or p_foto !~ '^data:image/jpeg;base64,') then p_foto := null; end if;
  -- proteção contra abuso
  if (select count(*) from remedios_extra where criado > now() - interval '1 hour') > 300 then return; end if;
  if (select count(*) from remedios_extra where not aprovado) >= 2000 then return; end if;
  if p_foto is not null and (
       (select count(*) from remedios_extra where foto is not null and criado > now() - interval '1 hour') >= 20
    or (select coalesce(sum(length(foto)),0) from remedios_extra where foto is not null) > 40000000) then
    p_foto := null;
  end if;
  if random() < 0.02 then
    update remedios_extra set foto = null where foto is not null and not aprovado and criado < now() - interval '60 days';
  end if;
  -- código já aprovado: nada a fazer
  if p_codigo is not null and exists (select 1 from remedios_extra where codigo = p_codigo and aprovado) then return; end if;
  if p_codigo is not null then
    select * into r from remedios_extra where codigo = p_codigo and not aprovado order by id limit 1;
  else
    select * into r from remedios_extra where codigo is null and not aprovado and lower(nome) = lower(p_nome) order by id limit 1;
  end if;
  if r.id is null then
    insert into remedios_extra (codigo, nome, sugestoes, foto) values (p_codigo, p_nome, p_nome, p_foto);
  else
    update remedios_extra set
      pedidos   = pedidos + case when p_nome is null or p_codigo is null then 1 else 0 end,
      nome      = coalesce(nome, p_nome),
      sugestoes = case when p_nome is null or position(p_nome in coalesce(sugestoes,'')) > 0 then sugestoes
                       else left(concat_ws(' | ', sugestoes, p_nome), 2000) end,
      foto      = case when p_foto is not null and (foto is null or p_nome is not null) then p_foto else foto end
    where id = r.id;
  end if;
end $$;
grant execute on function public.pedir_remedio(text,text,text) to anon, authenticated;

-- 1b) Alarmes (push_save): celular que já existe atualiza sempre, como hoje.
--     Celular NOVO: no máximo 120 por hora e 5.000 no total (hoje são poucas dezenas).
--     Se um dia chegar perto de 5.000 de verdade, é só aumentar o número abaixo.
alter table public.push_subs add column if not exists criado timestamptz not null default now();
create index if not exists push_subs_criado on public.push_subs(criado);
create or replace function public.push_save(p_endpoint text, p_p256dh text, p_auth text, p_tz text, p_schedule jsonb, p_taken jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_endpoint is null or p_endpoint !~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'endpoint inválido';
  end if;
  if length(p_endpoint) > 1000 or length(coalesce(p_p256dh,'')) > 200 or length(coalesce(p_auth,'')) > 100 then raise exception 'dados grandes demais'; end if;
  if jsonb_typeof(p_schedule) <> 'array' or jsonb_array_length(p_schedule) > 80 then raise exception 'horários inválidos'; end if;
  if length(p_schedule::text) > 20000 or length(coalesce(p_taken,'{}'::jsonb)::text) > 5000 then raise exception 'dados grandes demais'; end if;
  if not exists (select 1 from push_subs where endpoint = p_endpoint) then
    if (select count(*) from push_subs where criado > now() - interval '1 hour') >= 120
       or (select count(*) from push_subs) >= 5000 then
      raise exception 'muitos celulares novos agora, tente mais tarde';
    end if;
  end if;
  insert into push_subs(endpoint,p256dh,auth,tz,schedule,taken,updated_at)
  values (p_endpoint,p_p256dh,p_auth,coalesce(nullif(p_tz,''),'America/Sao_Paulo'),p_schedule,coalesce(p_taken,'{}'::jsonb),now())
  on conflict (endpoint) do update set p256dh=excluded.p256dh, auth=excluded.auth, tz=excluded.tz,
    schedule=excluded.schedule, taken=excluded.taken, updated_at=now();
end $$;
revoke all on function public.push_save(text,text,text,text,jsonb,jsonb) from public;
grant execute on function public.push_save(text,text,text,text,jsonb,jsonb) to anon, authenticated;

-- 1c) Fluxo de uso (registrar_evento): no máximo 2.000 aparelhos novos por dia.
--     Aparelho que já contou hoje continua somando normalmente.
create or replace function public.registrar_evento(p_evento text, p_origem text, p_sistema text, p_aparelho uuid)
returns void language plpgsql security definer set search_path = public as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_aparelho is null
     or p_evento not in ('site','site_app','site_assinar','abriu','perfil','remedio1','limite',
                         'alarme','tomei','planos','assinar','pagamento','voucher','conta')
     or p_origem not in ('site','navegador','instalado','ios','android') then
    return;
  end if;
  if not exists (select 1 from eventos where dia = hoje and aparelho = p_aparelho)
     and (select count(*) from eventos where dia = hoje) >= 2000 then
    return;
  end if;
  insert into eventos (aparelho, evento, origem, sistema)
  values (p_aparelho, p_evento, p_origem,
          case when p_sistema in ('iphone','android','computador') then p_sistema else 'outro' end)
  on conflict (dia, aparelho, evento) do update set vezes = least(eventos.vezes + 1, 999);
  if random() < 0.002 then
    delete from eventos where dia < current_date - 400;
  end if;
end $$;
revoke all on function public.registrar_evento(text,text,text,uuid) from public;
grant execute on function public.registrar_evento(text,text,text,uuid) to anon, authenticated;

-- 2) Voucher: quem já PAGA um plano diferente do voucher recebe a mensagem
--    "você já tem um plano pago" e nada muda (antes, Premium anual + FAMILIA30 virava Família até o fim do Premium).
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
    insert into convite_tentativas(user_id) values (auth.uid());
    return json_build_object('erro','VOUCHER_INVALIDO');
  end if;
  if exists (select 1 from voucher_usos where codigo = c and email = mail) then raise exception 'VOUCHER_USADO'; end if;
  if v.usados >= v.max_usos then raise exception 'VOUCHER_ESGOTADO'; end if;
  select * into a from assinantes where email = mail;
  if found and a.plano = 'familia' and a.ate >= current_date then raise exception 'VOUCHER_FAMILIA'; end if;
  if found and a.ate >= current_date and a.plano <> v.plano and coalesce(a.obs,'') not like 'Voucher%' then
    raise exception 'VOUCHER_ASSINANTE';
  end if;
  novo := current_date + v.dias;
  if found and a.ate >= novo and a.plano = v.plano then
    novo := a.ate;
  else
    if found and a.ate > novo and a.plano = v.plano then novo := a.ate; end if;
    insert into assinantes (email, plano, ate, obs) values (mail, v.plano, novo, 'Voucher ' || c)
      on conflict (email) do update set plano = excluded.plano, ate = excluded.ate, obs = excluded.obs;
  end if;
  insert into voucher_usos(codigo, email) values (c, mail);
  update vouchers set usados = usados + 1 where codigo = c;
  return json_build_object('plano',v.plano,'ate',novo,'voucher',c);
end $$;
revoke all on function public.resgatar_voucher(text) from public, anon;
grant execute on function public.resgatar_voucher(text) to authenticated;

-- 3) Apagar a conta também apaga os horários de alarme ligados a ela.
create or replace function public.apagar_minha_conta() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'faça login'; end if;
  delete from public.push_subs where user_id = me;
  delete from auth.users where is_anonymous and id in (
    select m.user_id from public.membros m join public.familias fa on fa.id = m.familia_id
    where fa.dono = me and m.user_id <> me);
  delete from public.familias where dono = me;
  delete from auth.users where id = me;
end $$;
revoke execute on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

select 'ok' as resultado;
