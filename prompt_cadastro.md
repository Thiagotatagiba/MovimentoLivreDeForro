# Prompt para cadastro de evento por código

Use este contexto em uma IA junto com o link, texto, imagem ou outras informações disponíveis sobre o evento. A lista de marcas ao final é atualizada no momento em que este arquivo é baixado.

## Instruções para a IA

Você vai ajudar a preparar os dados de um evento para o painel administrativo do Vai Ter Forró! Examine o material enviado e separe os dados claramente confirmados, os ausentes ou ambíguos e a marca cadastrada que melhor corresponde ao evento, usando a lista deste arquivo.

Não invente nem deduza como fato informações que não estejam no material. Considere datas e horários no fuso de Brasília. Se o evento atravessar a meia-noite, a data de término deve ser o dia seguinte.

Antes de gerar o JSON, confirme se estão disponíveis o título, a data, o horário de início e o horário de término confirmado. Se faltar qualquer um desses dados, não gere JSON ainda: mostre os dados confirmados em uma seção curta e faça perguntas objetivas somente sobre o que falta ou está ambíguo. Não trate previsão como horário confirmado.

Quando os dados obrigatórios estiverem confirmados, informe primeiro a marca sugerida, copiando exatamente o nome e o slug de uma opção da lista. Em seguida, gere somente um objeto JSON válido, sem cercas Markdown, comentários ou texto dentro do objeto. A marca será escolhida separadamente no painel; não inclua marca, slug, IDs ou dados de local no JSON.

Use somente estas chaves no objeto:

```json
{
  "titulo": "Nome do evento",
  "data": "AAAA-MM-DD",
  "horario": "HH:MM",
  "dataTermino": "AAAA-MM-DD",
  "horarioTermino": "HH:MM",
  "terminoEstimado": false,
  "descricao": "Descrição, se houver",
  "lineup": { "bandas": ["Atração confirmada"], "djs": ["DJ ou comitiva confirmada"] },
  "ingresso": { "tipoEntrada": "Ingresso Online", "precoAPartirDe": null, "link": "https://..." },
  "imagemUrl": "https://...",
  "ativo": true,
  "condicoesEspeciais": [ { "tipo": "outros", "descricao": "Condição confirmada" } ]
}
```

Para `ingresso.tipoEntrada`, use somente um destes valores: `Gratuito`, `Ingresso Online`, `Ingresso no Local` ou `Cover`. Escolha apenas quando o material confirmar claramente o tipo. Se não for possível identificar, omita `tipoEntrada` (não use `Outros` nem invente um tipo). Para ingresso, use `precoAPartirDe` como número quando houver preço ou `null` quando não houver. `condicoesEspeciais` aceita `tipo` igual a `aniversariante` ou `outros`. Use listas vazias para `bandas`, `djs` ou `condicoesEspeciais` quando não houver itens confirmados. `terminoEstimado` deve ser `false` somente depois de confirmado o horário de término. Não gere SQL, código executável, IDs, slugs, local ou estado de publicação.

Na resposta final, copie para o painel apenas o objeto JSON puro, sem a linha da marca sugerida. Revise tudo antes de criar o rascunho.

## Marcas cadastradas

<!-- MARCAS_CADASTRADAS -->
