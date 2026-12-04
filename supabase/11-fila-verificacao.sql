-- 11-fila-verificacao.sql · WePill · fila de itens "em verificação" (04/12/2026)
-- A tarefa diária do Claude lê esta fila para preparar as regras de combinação dos itens novos.
-- Mostra só o que já está na tabela remedios_extra e ainda não foi aprovado:
-- código de barras, nome digitado, quantas vezes foi pedido e quando. Nenhum dado de pessoa, sem fotos.
-- Rode este arquivo inteiro uma vez no SQL Editor do Supabase.

create or replace function public.fila_verificacao()
returns table (id bigint, codigo text, nome text, sugestoes text, pedidos int, criado timestamptz)
language sql security definer set search_path = public stable as $$
  select id, codigo, nome, sugestoes, pedidos, criado
  from remedios_extra where not aprovado order by pedidos desc, id limit 200
$$;
grant execute on function public.fila_verificacao() to anon, authenticated;
