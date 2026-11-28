-- Stage venue changes in the draft JSON; switch the public event relation only
-- in the same transaction that publishes the matching version.
create or replace function app_private.publicar_evento(p_evento uuid,p_revisao bigint,p_chave uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.eventos; r public.rascunhos_evento; v public.versoes_evento; nova uuid;
 marca public.marcas; local public.locais; proximo integer; anterior jsonb; parametros jsonb; resultado jsonb; conteudo_novo jsonb;
begin
 parametros:=jsonb_build_object('evento',p_evento,'revisao',p_revisao);
 anterior:=app_private.repeticao(p_chave,'publicar_evento',parametros);
 select * into e from public.eventos where id=p_evento for update;
 if not found or not app_private.tem_permissao(e.marca_id,'publicar_eventos') then
  raise exception 'sem_permissao' using errcode='42501';
 end if;
 if anterior is not null then return anterior; end if;
 select * into r from public.rascunhos_evento where evento_id=p_evento for update;
 if r.evento_id is null or p_revisao is null or r.revisao<>p_revisao then
  raise exception 'conflito_revisao' using errcode='PT409';
 end if;
 select * into marca from public.marcas where id=e.marca_id;
 if r.conteudo ? 'localId' then
  select * into local from public.locais where id_legado=r.conteudo->>'localId' for share;
 else
  select * into local from public.locais where id=e.local_id for share;
 end if;
 if not coalesce(marca.ativo,false) or not coalesce(local.ativo,false) then
  raise exception 'marca_ou_local_inativo' using errcode='22023';
 end if;
 if e.id_legado is null or marca.id_legado is null or local.id_legado is null then
  raise exception 'identidade_publica_obrigatoria' using errcode='22023';
 end if;
 -- Event and brand identity remain immutable; local identity is selected in the draft.
 if (r.conteudo ? 'id' and (r.conteudo->>'id') is distinct from e.id_legado)
  or (r.conteudo ? 'slug' and (r.conteudo->>'slug') is distinct from e.slug)
  or (r.conteudo ? 'marcaId' and (r.conteudo->>'marcaId') is distinct from marca.id_legado) then
  raise exception 'identidade_imutavel' using errcode='22023';
 end if;
 conteudo_novo:=r.conteudo||jsonb_build_object('id',e.id_legado,'slug',e.slug,'marcaId',marca.id_legado,'localId',local.id_legado);
 perform app_private.validar_publicacao(conteudo_novo);
 select * into v from public.versoes_evento where id=e.versao_publicada_id;
 select coalesce(max(numero),0)+1 into proximo from public.versoes_evento where evento_id=e.id;
 insert into public.versoes_evento(evento_id,numero,conteudo,situacao,publicado_por)
 values(e.id,proximo,conteudo_novo,coalesce(v.situacao,'confirmado'),auth.uid()) returning id into nova;
 update public.eventos set local_id=local.id,versao_publicada_id=nova,estado_publicacao='publicado',atualizado_em=now() where id=e.id;
 update public.rascunhos_evento set conteudo=conteudo_novo,revisao=revisao+1,atualizado_em=now()
 where evento_id=e.id;
 insert into public.auditoria_administrativa(marca_id,entidade_id,acao,autor_id,antes,depois)
 values(e.marca_id,e.id,'publicar_evento',auth.uid(),to_jsonb(v),jsonb_build_object('versao_id',nova,'numero',proximo,'local_id_anterior',e.local_id,'local_id',local.id,'conteudo',conteudo_novo));
 insert into app_private.outbox_publicacoes(evento_id,versao_id) values(e.id,nova);
 resultado:=jsonb_build_object('evento_id',e.id,'versao_id',nova,'numero',proximo,'revisao',r.revisao+1);
 return app_private.registrar_operacao(p_chave,'publicar_evento',parametros,resultado);
end
$$;
