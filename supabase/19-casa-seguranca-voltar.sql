-- WePill · 19 (voltar) · só se a publicação da etapa 1 der errado. Devolve as permissões que a tela ANTERIOR precisa para gravar.
-- Não apaga nada: doses, eventos e históricos ficam. O prazo do login, os formatos e a proteção dos suspensos continuam.
-- Remédio suspenso e residente arquivado voltam a aparecer na tela anterior, que não conhece essas marcas.
-- Para refazer a etapa 1, rode de novo o 19-casa-seguranca.sql.
do $$ declare t text; p text; begin
  foreach t in array array['residentes','casa_avaliacoes','casa_itens','casa_doses','casa_consultas','casa_quartos'] loop
    foreach p in array array['ler','incluir','editar','tirar','equipe_tudo'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy equipe_tudo on public.%I for all using (public.eh_da_casa(casa_id)) with check (public.eh_da_casa(casa_id))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
