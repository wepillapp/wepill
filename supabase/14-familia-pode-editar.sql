-- WePill · Família: quem gerencia e quem acompanha (v163)
-- Quem pagou o plano (responsável) sempre gerencia. Os outros "acompanham":
-- veem as doses e recebem os avisos. "Pode editar remédios" liga/desliga por pessoa (desligado para quem entra daqui em diante).
alter table public.membros add column if not exists pode_editar boolean not null default false;
-- quem já estava na família continua podendo editar (nada muda para eles)
update public.membros set pode_editar = true where papel = 'membro';
grant select (pode_editar) on public.membros to authenticated;
create or replace function public.definir_pode_editar(p_user uuid, p_valor boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
declare f uuid;
begin
  select familia_id into f from public.membros where user_id = auth.uid() and papel = 'responsavel';
  if f is null then raise exception 'só quem gerencia a família muda isso'; end if;
  update public.membros set pode_editar = coalesce(p_valor,false)
   where familia_id = f and user_id = p_user and papel <> 'responsavel';
end $$;
revoke all on function public.definir_pode_editar(uuid, boolean) from public, anon;
grant execute on function public.definir_pode_editar(uuid, boolean) to authenticated;
