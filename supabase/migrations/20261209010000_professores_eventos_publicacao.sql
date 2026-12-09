-- Exige professores como listas e valida os nomes ao publicar eventos.
create or replace function app_private.validar_publicacao(p_conteudo jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare inicio timestamp; fim timestamp; chave text;
begin
 if p_conteudo is null or jsonb_typeof(p_conteudo)<>'object' then
  raise exception 'conteudo_invalido' using errcode='22023';
 end if;
 for chave in select jsonb_object_keys(p_conteudo) loop
  if chave<>all(array['id','slug','marcaId','localId','titulo','data','horario','dataTermino','horarioTermino',
    'terminoEstimado','descricao','ingresso','lineup','imagemUrl','ativo','condicoesEspeciais']) then
   raise exception 'campo_nao_publicavel: %',chave using errcode='22023';
  end if;
 end loop;
 if jsonb_typeof(p_conteudo->'titulo') is distinct from 'string' or nullif(btrim(p_conteudo->>'titulo'),'') is null or length(p_conteudo->>'titulo')>200
  or jsonb_typeof(p_conteudo->'ativo') is distinct from 'boolean' then
  raise exception 'titulo_ou_ativo_invalido' using errcode='22023';
 end if;
 if coalesce(p_conteudo->>'terminoEstimado','false')<>'false' then
  raise exception 'confirme_horario_termino' using errcode='22023';
 end if;
 if coalesce(p_conteudo->>'data','')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  or coalesce(p_conteudo->>'dataTermino','')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  or coalesce(p_conteudo->>'horario','')!~'^([01][0-9]|2[0-3]):[0-5][0-9]$'
  or coalesce(p_conteudo->>'horarioTermino','')!~'^([01][0-9]|2[0-3]):[0-5][0-9]$' then
  raise exception 'inicio_e_termino_obrigatorios' using errcode='22023';
 end if;
 inicio:=(p_conteudo->>'data')::date+(p_conteudo->>'horario')::time;
 fim:=(p_conteudo->>'dataTermino')::date+(p_conteudo->>'horarioTermino')::time;
 if fim<=inicio then raise exception 'termino_anterior_ao_inicio' using errcode='22023'; end if;
 if p_conteudo ? 'lineup' and (
  jsonb_typeof(p_conteudo->'lineup') is distinct from 'object'
  or jsonb_typeof(p_conteudo->'lineup'->'bandas') is distinct from 'array'
  or jsonb_typeof(p_conteudo->'lineup'->'djs') is distinct from 'array'
  or (p_conteudo->'lineup' ? 'professores' and jsonb_typeof(p_conteudo->'lineup'->'professores') is distinct from 'array')) then
  raise exception 'lineup_invalido' using errcode='22023';
 end if;
 if p_conteudo ? 'lineup' and exists (
  select 1 from jsonb_array_elements(
    (p_conteudo->'lineup'->'bandas')||(p_conteudo->'lineup'->'djs')||
    coalesce(p_conteudo->'lineup'->'professores','[]'::jsonb)
  ) x
  where jsonb_typeof(x)<>'string' or nullif(btrim(x#>> '{}'),'') is null) then
  raise exception 'lineup_invalido' using errcode='22023';
 end if;
 if p_conteudo ? 'ingresso' and jsonb_typeof(p_conteudo->'ingresso') is distinct from 'object' then
  raise exception 'ingresso_invalido' using errcode='22023';
 end if;
 if p_conteudo->'ingresso' ? 'precoAPartirDe'
  and jsonb_typeof(p_conteudo->'ingresso'->'precoAPartirDe') <> 'null' then
  if jsonb_typeof(p_conteudo->'ingresso'->'precoAPartirDe') <> 'number' then
   raise exception 'preco_invalido' using errcode='22023';
  end if;
  if (p_conteudo->'ingresso'->>'precoAPartirDe')::numeric < 0 then
   raise exception 'preco_invalido' using errcode='22023';
  end if;
 end if;
 if coalesce(p_conteudo->'ingresso'->>'link','') not in ('','em breve')
  and (p_conteudo->'ingresso'->>'link')!~'^https?://' then
  raise exception 'link_ingresso_invalido' using errcode='22023';
 end if;
 if coalesce(p_conteudo->>'imagemUrl','') not in ('','em breve')
  and (p_conteudo->>'imagemUrl')!~'^(https?://|assets/)' then
  raise exception 'imagem_invalida' using errcode='22023';
 end if;
 if p_conteudo ? 'condicoesEspeciais' then
  if jsonb_typeof(p_conteudo->'condicoesEspeciais') is distinct from 'array' then
   raise exception 'condicoes_especiais_invalidas' using errcode='22023'; end if;
  if exists(select 1 from jsonb_array_elements(p_conteudo->'condicoesEspeciais') c
   where jsonb_typeof(c) is distinct from 'object' or coalesce(c->>'tipo','') not in ('aniversariante','outros')
    or jsonb_typeof(c->'descricao') is distinct from 'string' or nullif(btrim(c->>'descricao'),'') is null) then
   raise exception 'condicoes_especiais_invalidas' using errcode='22023'; end if;
 end if;
end
$$;
