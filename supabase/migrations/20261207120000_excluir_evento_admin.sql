-- Hard-delete is restricted to system/brand administrators and audited before removal.
create or replace function app_private.excluir_evento_admin(p_evento uuid,p_chave uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.eventos; marca uuid; resultado jsonb;
begin
 if p_chave is null then raise exception 'chave_obrigatoria' using errcode='22023'; end if;
 select * into e from public.eventos where id=p_evento for update;
 if not found then raise exception 'evento_indisponivel' using errcode='22023'; end if;
 if not app_private.admin_marca(e.marca_id) then raise exception 'sem_permissao' using errcode='42501'; end if;
 insert into public.auditoria_administrativa(marca_id,entidade_id,acao,autor_id,antes,depois)
 values(e.marca_id,e.id,'excluir_evento',auth.uid(),to_jsonb(e)||jsonb_build_object('versao_publicada',
  (select to_jsonb(v) from public.versoes_evento v where v.id=e.versao_publicada_id)),null);
 delete from public.listas_vip where evento_id=e.id;
 delete from public.rascunhos_evento where evento_id=e.id;
 delete from public.versoes_evento where evento_id=e.id;
 delete from public.eventos where id=e.id;
 return jsonb_build_object('evento_id',p_evento,'excluido',true);
end $$;
create function public.excluir_evento_admin(p_evento uuid,p_chave uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select app_private.excluir_evento_admin(p_evento,p_chave)
$$;
revoke all on function app_private.excluir_evento_admin(uuid,uuid),public.excluir_evento_admin(uuid,uuid) from public,anon;
grant execute on function public.excluir_evento_admin(uuid,uuid) to authenticated;
