# Relatório consolidado de pendências — Vai Ter Forró!

**Data do levantamento: 4 de dezembro de 2026**  
**Escopo:** leitura do roadmap, backlog, documentação operacional e estado Git local. Este relatório não altera código, banco de dados, hospedagem ou produção.

## Como interpretar

- **Pendente confirmado em documentação:** há registro explícito de capacidade incompleta ou decisão por tomar.
- **A confirmar:** documentação antiga, conflitante ou dependente de teste/acesso autenticado. Não significa que o recurso esteja quebrado.
- **Backlog futuro:** evolução de produto, não defeito atual.
- **Feito/documentado:** não repetir como tarefa antes de verificar evidência atual.

O principal risco de planejamento não é uma falha única aparente: é a defasagem entre documentos de outubro/novembro e entregas administrativas mais recentes. O [ROADMAP.md](../ROADMAP.md) agora reflete esta reconciliação; [docs/MELHORIAS.md](MELHORIAS.md) preserva a auditoria de 26/10 como linha de base histórica, pois várias entradas foram concluídas depois. Assim, esta lista deve ser usada como mapa de reconciliação, não como afirmação de que todo item histórico segue aberto.

## Prioridade 0 — esclarecer o estado real antes de novas funcionalidades

### 1. Reconciliação do roadmap e do backlog

**Estado: pendente confirmado.** O roadmap ainda lista validações antigas de cadastro por código, local, VIP, Google/Magic Link, gravação JSON local e PWA. Já [docs/ESTADO_ATUAL_2026-11-15.md](ESTADO_ATUAL_2026-11-15.md) relata publicação do painel, convites, VIP e cadastros oficiais, com entregas posteriores de menu e lista dentro do cadastro. O documento de estado também traz uma seção explicitamente histórica e datada.

**A fazer:** percorrer os itens do roadmap e backlog, rotular cada um como entregue, pendente atual, obsoleto/descartado ou dependente de validação; registrar evidência e data; corrigir links e referências. Não apagar o histórico técnico útil.

### 2. Alteração local em `agenda-instagram.html`

**Estado: existe no checkout e precisa ser preservada.** O diff local acrescenta a localização “Grande Vitória - ES” ao cabeçalho do material para Instagram e ajusta seu layout. Não faz parte deste relatório e não foi tocada.

**A fazer:** revisar visualmente em formato de arte e decidir commit/continuidade junto ao trabalho correspondente. Não reverter nem incluir automaticamente em commits alheios.

### 3. Validações reais que dependem do responsável/autenticação

**Estado: não confirmado como concluído.** O roadmap pede conferência de login em produção e instalação/cache offline. Os registros de publicação deixam claro que não se usaram credenciais do responsável; portanto, a autenticação pessoal deve ser validada pelo próprio responsável, sem compartilhar senha ou sessão. Também é preciso verificar o PWA instalado e o comportamento com e sem rede.

**A fazer:** checklist do usuário: login Google/Magic Link, painel e permissões com conta própria, instalação PWA e páginas funcionais após instalação; teste offline com expectativa explícita sobre dados Supabase (rede/API é necessária para conteúdo remoto). Separar resultado de homologação do de produção.

## Prioridade 1 — pendências funcionais/operacionais conhecidas

### 4. Limitações remanescentes no painel

**Estado: confirmado em documento de estado de 15/11; verificar entregas posteriores antes de implementar.** A lista registrada inclui:

- envio de imagem por arquivo no cadastro de evento (criação aceita URL HTTPS);
- substituição de imagem existente;
- edição de marcas/locais existentes (há incremento posterior documentado, então este item provavelmente foi superado);
- cadastro específico de aniversariantes;
- alteração posterior de termos/prazos das listas;
- exportação CSV, não aprovada;
- e-mail automático, dependente de provedor/remetente configurado em homologação.

O envio e agendamento de e-mails de convites permanecem explicitamente desativados em produção segundo [docs/ESTADO_ATUAL_2026-11-15.md](ESTADO_ATUAL_2026-11-15.md) e [docs/GUIA_LISTAS_VIP.md](GUIA_LISTAS_VIP.md). A edição de marcas/locais foi descrita como incremento posterior no mesmo documento; não a considerar aberta sem checagem.

**A fazer:** verificar a branch/produção atual por item. Para e-mail, configurar e provar envio em homologação antes de qualquer ativação. CSV requer decisão de produto/privacidade; não implementar por inferência.

### 5. Privacidade das interações (`SEC-02`)

**Estado: decisão pendente no backlog antigo; configuração atual não foi auditada neste levantamento.** O backlog aponta policy `select using (true)` em `interacoes`, que pode expor relações individuais de favoritos/seguimentos. O roadmap propõe decidir entre leitura pública documentada e view agregada.

**A fazer:** consultar policy/RLS atual no projeto correto, confirmar quais colunas/linhas são legíveis anonimamente e escolher exposição mínima compatível com o produto. Não usar contagem social até essa decisão estar resolvida. Mudança de RLS requer migração revisada e validação de consumidores existentes.

### 6. Exclusão de conta (LGPD)

**Estado: fluxo automático explicitamente inexistente no roadmap/backlog.** A página de privacidade oferece canal manual; automação por Edge Function não está registrada como implementada.

**A fazer:** decidir se o canal manual é suficiente operacionalmente. Se automatizar, definir escopo por tabela e Storage (perfil, interações, carteira/ingressos), autenticação/confirmacão, auditoria, retenção e comportamento de falha. Atualizar a política e o guia do usuário. Não excluir dados sem fluxo e escopo aprovados.

### 7. PWA offline

**Estado: parcial/ambíguo.** O backlog de outubro dizia que a casca abria sem módulos; roadmap e entregas posteriores registram módulos pré-cacheados e service worker atualizado. Isso não prova navegação offline completa. Catálogo Supabase depende de conectividade conforme o modo atual registrado na documentação de publicação.

**A fazer:** testar instalação, atualização do worker, primeira carga online e abertura subsequente offline; documentar claramente quais telas/assets ficam disponíveis e quais dados não podem ser consultados. Não armazenar dados pessoais ou agenda mutável em cache persistente sem desenho apropriado.

### 8. Navegação desktop — relato não reproduzido

**Estado: inconclusivo.** Registro recente menciona itens do menu visíveis apenas no celular; anotação histórica diz que não foi reproduzido. A navegação é centralizada em `js/barraTopo.js` e `js/pwa.js`.

**A fazer:** comparar desktop e mobile no mesmo build servido, verificar breakpoint/cascata CSS e testar foco, busca, drawer, botão contextual de voltar e destinos. Preservar a barra inferior móvel. Só abrir correção após reproduzir.

### 9. Modelo público de músico

**Estado: protótipo, não integração funcional.** [musico.html](../musico.html) e [css/musico.css](../css/musico.css) são descritos na memória do projeto como template com placeholders, sem cadastro ou integração com banco. A validação final não foi registrada.

**A fazer:** decidir se fica protótipo isolado ou aguarda modelo de artistas/bandas. Se avançar, definir contrato de dados, múltiplas bandas por artista, contatos/redes e publicação; validar responsividade e conteúdo real. Não anunciar como recurso público funcional enquanto não houver integração.

## Prioridade 2 — backlog técnico a revalidar item a item

O backlog [docs/MELHORIAS.md](MELHORIAS.md) reúne tarefas de várias épocas. As entradas abaixo continuam relevantes como **perguntas de auditoria**, mas não devem ser implementadas às cegas:

- **TEC-07:** lint/formatação/CI — conferir configuração e workflows atuais.
- **TEC-08:** profundidade do modo offline — ver item 7.
- **TEC-09:** detecção de slug duplicado no admin — confirmar editor atual.
- **TEC-11:** campos órfãos/timestamps — reexaminar schema e uso atual.
- **TEC-14:** `<head>` duplicado — refatoração opcional; ponderar manutenção sem build.
- **DAT-02:** política de arquivamento de eventos passados — definir regra e preservação histórica.
- **DAT-03:** consistência de formatos de contato — checar dados reais sem alterar contratos públicos.
- **DOC-05:** arquivar decisões antigas — organização, não funcionalidade.
- **DOC-06:** checklist de deploy — criar/atualizar só após confirmar scripts reais e fluxo atual.
- **OPS-01:** analytics privacy-friendly — requer decisão de privacidade e necessidade antes de selecionar serviço.
- **PRD-07:** avisos/selos (chuva etc.) — backlog afirma parcial; revisar se ainda faz sentido e como evitar informação não confirmada.
- **PRD-08:** contagem social — bloqueada pela decisão SEC-02.

Itens como busca da Home, bloco Hoje, SEO, privacidade básica, service worker, validação de dados, navegação, cards e arte compartilhável aparecem como entregues em registros posteriores. Revalidar antes de reabrir.

## Prioridade 3 — evoluções de produto

Em ordem estrutural sugerida; não são defeitos atuais:

1. **Festival:** Marca → Festival → dias → eventos diários; não modelar festival como evento único.
2. **Bandas/DJs como entidades:** evoluir arrays textuais quando perfis/histórico forem necessários. É pré-requisito de perfil/contratação de artistas.
3. **Compartilhamento:** automatizar geração de páginas Open Graph por evento no deploy e resolver URLs coladas manualmente; adicionar compartilhamento a Marca/Local se desejado.
4. **Importação de eventos:** Google Agenda, flyers/Instagram e plataformas; fluxo deve manter confirmação humana e não inferir dados ausentes.
5. **Mapa interativo no perfil de Local:** coordenadas existentes segundo o roadmap; confirmar dados e bibliotecas/licenças.
6. **Curadoria regional:** primeira classe para cidade/região em Local antes de delegar colaboradores.
7. **Acolhimento “Novo no Forró?”**, **contador de comunidade** e **avaliações** (estas dependem de moderação e base de usuários madura).
8. **Contratar artistas:** depende de entidades e perfis de artistas.

## Itens deliberadamente adiados (não pendências)

- Recorrência automática de eventos: removida por falta de confirmação e edição; só reabrir com confirmação explícita/importação confiável.
- Gamificação, entidade Professores, admin desktop Python, álbuns/letras e jogos/quiz: decisões anteriores de não priorizar.
- CSV para listas: registrado como não aprovado.
- Envio/agendamento automático de e-mail: desligado, não habilitar sem configuração e validação.

## Sequência recomendada de retomada

1. Preservar/revisar a modificação em `agenda-instagram.html`.
2. Fazer reconciliação do roadmap/backlog contra código e entregas de novembro/dezembro.
3. Fechar checklist autenticado com o responsável e testes do PWA.
4. Auditar `interacoes` e resolver a política de privacidade.
5. Decidir canal/automação de exclusão de conta e atualizar a política.
6. Confirmar limitações atuais do painel e status do envio de e-mail em homologação.
7. Reproduzir relato de desktop e decidir destino do template de músico.
8. Escolher uma evolução de produto e atualizar roadmap com critérios de pronto.

## Limites e evidência

Consulta somente documental e local; não houve login, acesso ao projeto Supabase, consulta das policies atuais, teste de navegador, execução de testes, alteração remota ou deploy. O branch visto foi `codex/evento-local-lista-condicoes`, alinhado com seu upstream, com a única modificação local citada acima. Estados que dependem de autenticação/serviço remoto estão marcados como não confirmados, não como falhas.
