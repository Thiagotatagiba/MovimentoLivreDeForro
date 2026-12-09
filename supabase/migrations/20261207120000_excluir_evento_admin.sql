-- Hard-delete is restricted to system/brand administrators and audited before removal.
create or replace function app_private.excluir_evento_admin(p_evento uuid,p_chave uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.eventos; marca uuid; resultado jsonb;
begin
 if p_chave is null then raise exception 'chave_obrigatoria' using errcode='22023'; end if;
 resultado:=app_private.repeticao(p_chave,'excluir_evento_admin',jsonb_build_object('evento',p_evento));
 if resultado is not null then
  select marca_id into marca from public.auditoria_administrativa
  where entidade_id=p_evento and acao='excluir_evento' and autor_id=auth.uid()
  order by ocorrido_em desc limit 1;
  if marca is null or not app_private.admin_marca(marca) then
   raise exception 'sem_permissao' using errcode='42501';
  end if;
  return resultado;
 end if;
 select * into e from public.eventos where id=p_evento for update;
 if not found then raise exception 'evento_indisponivel' using errcode='22023'; end if;
 if not app_private.admin_marca(e.marca_id) then raise exception 'sem_permissao' using errcode='42501'; end if;
 insert into public.auditoria_administrativa(marca_id,entidade_id,acao,autor_id,antes,depois)
 values(e.marca_id,e.id,'excluir_evento',auth.uid(),to_jsonb(e)||jsonb_build_object(
  'versao_publicada',(select to_jsonb(v) from public.versoes_evento v where v.id=e.versao_publicada_id),
  'listas_vip',coalesce((select jsonb_agg(to_jsonb(l) order by l.id) from public.listas_vip l where l.evento_id=e.id),'[]'::jsonb)),null);
 delete from app_private.outbox_publicacoes where evento_id=e.id;
 delete from public.inscricoes_vip where lista_id in(select id from public.listas_vip where evento_id=e.id);
 delete from app_private.auditoria_listas_vip where lista_id in(select id from public.listas_vip where evento_id=e.id);
 delete from public.listas_vip where evento_id=e.id;
 delete from public.rascunhos_evento where evento_id=e.id;
 update public.eventos set versao_publicada_id=null where id=e.id;
 delete from public.versoes_evento where evento_id=e.id;
 delete from public.eventos where id=e.id;
 resultado:=jsonb_build_object('evento_id',p_evento,'excluido',true);
 return app_private.registrar_operacao(p_chave,'excluir_evento_admin',jsonb_build_object('evento',p_evento),resultado);
end $$;
create function public.excluir_evento_admin(p_evento uuid,p_chave uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select app_private.excluir_evento_admin(p_evento,p_chave)
$$;
revoke all on function app_private.excluir_evento_admin(uuid,uuid),public.excluir_evento_admin(uuid,uuid) from public,anon;
grant execute on function app_private.excluir_evento_admin(uuid,uuid),public.excluir_evento_admin(uuid,uuid) to authenticated;
