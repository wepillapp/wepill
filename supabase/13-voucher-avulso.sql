-- 13-voucher-avulso.sql · WePill · vouchers só em particular (07/12/2026)
-- 1) Desliga os vouchers públicos WEPILL30 e FAMILIA30 (quem já ativou continua com o prazo que ganhou).
-- 2) Cria o comando novo_voucher(): gera um código de 1 uso só, para mandar a UMA pessoa pelo WhatsApp.
--    Voucher Família: o titular fica com o plano Família e pode conectar mais 2 pessoas (titular + 2).
-- Rode este arquivo inteiro uma vez no Supabase (SQL Editor > New query > colar > Run).
--
-- COMO GERAR UM CÓDIGO (no SQL Editor, depois de rodar este arquivo uma vez):
--   select novo_voucher('premium', 30, 'Maria');   -- Premium por 30 dias
--   select novo_voucher('familia', 30, 'Carlos');  -- Família por 30 dias (titular + 2 pessoas)
-- O resultado já vem com a mensagem pronta para copiar e colar no WhatsApp.
--
-- VER OS CÓDIGOS QUE VOCÊ GEROU:
--   select codigo, plano, dias, usados, obs, criado from vouchers order by criado desc;

update public.vouchers set ativo = false where codigo in ('WEPILL30','FAMILIA30');

create or replace function public.novo_voucher(p_plano text default 'premium', p_dias int default 30, p_para text default null)
returns text language plpgsql security definer set search_path = public as $$
declare letras text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text; i int; pref text; msg text;
begin
  if p_plano not in ('premium','familia') then raise exception 'Plano deve ser premium ou familia'; end if;
  pref := case when p_plano = 'familia' then 'FAM' else 'WP' end;
  loop
    c := pref;
    for i in 1..5 loop c := c || substr(letras, 1 + floor(random()*length(letras))::int, 1); end loop;
    exit when not exists (select 1 from vouchers where codigo = c);
  end loop;
  insert into vouchers (codigo, plano, dias, max_usos, valido_ate, ativo, obs)
    values (c, p_plano, p_dias, 1, current_date + 60, true, coalesce('Para: ' || p_para, 'Avulso'));
  msg := 'Oi' || coalesce(' ' || p_para, '') || '! Separei um presente para você: ' || p_dias || ' dias do WePill '
      || case when p_plano = 'familia' then 'Família (você e mais 2 pessoas da sua família)' else 'Premium completo' end
      || ', sem pagar nada. Toque no link para ativar: https://wepill.com.br/app/?voucher=' || c
      || '  (seu código: ' || c || ', vale para 1 pessoa, ative até ' || to_char(current_date + 60, 'DD/MM/YYYY') || ')';
  return msg;
end $$;
-- só você, pelo SQL Editor, pode gerar códigos. O app e os visitantes não.
revoke all on function public.novo_voucher(text, int, text) from public, anon, authenticated;
