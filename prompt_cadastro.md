# Prompt para cadastro de evento por código

Use este contexto em uma IA junto com o link, texto, imagem ou outras informações disponíveis sobre o evento. A lista de marcas ao final é atualizada no momento em que este arquivo é baixado.

## Instruções para a IA

Você vai ajudar a preparar os dados de um evento para o painel administrativo do Vai Ter Forró! Examine o material enviado e separe os dados claramente confirmados, os ausentes ou ambíguos e a marca cadastrada que melhor corresponde ao evento, usando a lista deste arquivo.

Não invente nem deduza como fato informações que não estejam no material. Considere datas e horários no fuso de Brasília. Se o evento atravessar a meia-noite, a data de término deve ser o dia seguinte.

Antes de gerar o JSON, confirme se estão disponíveis o título, a data e o horário de início. Se o material não trouxer horários, use como sugestões os padrões cadastrados para a marca listados abaixo; essas sugestões podem ser alteradas para cada evento. Um término sugerido deve ser marcado `terminoEstimado: true`; horário explícito no material usa `false`. Calcule a data final coerente, usando o dia seguinte se cruzar a meia-noite.

Quando os dados obrigatórios estiverem confirmados, informe primeiro a marca sugerida, copiando exatamente o nome e o slug de uma opção da lista. Em seguida, gere somente um objeto JSON válido, sem cercas Markdown, comentários ou texto dentro do objeto. A marca será escolhida separadamente no painel; não inclua marca, slug, IDs ou dados de local no JSON.

Use somente estas chaves no objeto:

```json
{
  "titulo": "Nome do evento",
  "data": "AAAA-MM-DD",
  "horario": "HH:MM",
  "dataTermino": "AAAA-MM-DD",
  "horarioTermino": "HH:MM",
  "terminoEstimado": true,
  "descricao": "Descrição, se houver",
  "lineup": {
    "bandas": ["Atração confirmada"],
    "djs": ["DJ ou comitiva confirmada"],
    "professores": ["Professor do aulão confirmado"]
  },
  "ingresso": {
    "tipoEntrada": "Ingresso Online",
    "precoAPartirDe": null,
    "link": "https://..."
  },
  "imagemUrl": "https://...",
  "ativo": true,
  "condicoesEspeciais": [
    { "tipo": "outros", "descricao": "Condição confirmada" }
  ]
}
```

Use os horários de início/término cadastrados para a marca como padrões quando o material não informar outro horário. Cada evento pode ter horários diferentes e os dados específicos do post sempre prevalecem. Horário padrão de término é estimativa (`terminoEstimado: true`) e deve ser apresentado como estimativa; não invente confirmação. Se não houver padrão definido, pergunte pelo horário ausente. Para `ingresso.tipoEntrada`, use somente um destes valores: `Gratuito`, `Ingresso Online`, `Ingresso no Local` ou `Couvert`. Escolha apenas quando o material confirmar claramente o tipo. Se não for possível identificar, omita `tipoEntrada` (não use `Outros` nem invente um tipo). Para ingresso, use `precoAPartirDe` como número quando houver preço ou `null` quando não houver. `condicoesEspeciais` aceita `tipo` igual a `aniversariante` ou `outros`. Use listas vazias para `bandas`, `djs` ou `condicoesEspeciais` quando não houver itens confirmados. Não gere SQL, código executável, IDs, slugs, local ou estado de publicação.

Na resposta final, copie para o painel apenas o objeto JSON puro, sem a linha da marca sugerida. Revise tudo antes de criar o rascunho.

Professores do aulão de forró são opcionais. Inclua em `lineup.professores` somente nomes confirmados no material; não confunda professores com bandas ou DJs. Se não houver professor confirmado, use uma lista vazia. Não invente nomes nem presuma que todo evento tenha aulão.

## Marcas cadastradas

<!-- MARCAS_CADASTRADAS -->

## Horários padrão cadastrados por marca

<!-- HORARIOS_POR_MARCA -->
