// sw.js — service worker do Vai Ter Forró!
//
// Estratégia (revisada em 2026-10-28 — ver MELHORIAS.md, TEC-01/TEC-02):
//
// - HTML/CSS/JS: rede primeiro, cache como fallback offline. Assim um deploy
//   novo não fica escondido pela versão antiga do menu ou das páginas.
// - demais arquivos estáticos: stale-while-revalidate.
// - dados (data/*.json): network-only — agenda desatualizada é pior que nada.
// - cross-origin (Supabase, Google Fonts, esm.sh): network-only, sem cache.
//   Antes, TODO GET fora de /data/ era cacheado, incluindo chamadas do
//   Supabase cujo cache key é só a URL (risco de resposta antiga de sessão).
// - localhost/127.0.0.1: network-only, pra não mascarar mudanças em dev.
// - instalação: pré-cacheia a casca (incluindo os módulos JS), então o app
//   instalado abre offline em vez de mostrar página vazia.

const CACHE_NOME = "vai-ter-forro-v22";

const EH_LOCALHOST =
  self.location.hostname === "localhost" ||
  self.location.hostname === "127.0.0.1";

const ARQUIVOS_ESTATICOS = [
  "index.html",
  "agenda.html",
  "sobre.html",
  "favoritos.html",
  "configuracoes.html",
  "app.html",
  "privacidade.html",
  "evento.html",
  "marca.html",
  "musico.html",
  "dj.html",
  "professor-danca.html",
  "banda.html",
  "comitiva.html",
  "escolas-projetos.html",
  "local.html",
  "perfil.html",
  "perfil-editar.html",
  "carteira.html",
  "gestao.html",
  "agenda-instagram.html",
  "whatsapp-agenda.html",
  "revisar-agenda.html",
  "sorteios.html",
  "css/tokens.css",
  "css/base.css",
  "css/components.css",
  "css/musico.css",
  "css/artista.css",
  "css/perfil.css",
  "css/perfil-visualizar.css",
  "css/app.css",
  "css/carteira.css",
  "components/modal-login.css",
  "components/loginModal.js",
  "components/painelUsuario.js",
  "components/atalhoGestao.js",
  "admin/js/navegacaoModelo.js?v=lista-evento-1",
  "components/botaoInteracao.js",
  "components/compartilhar.js",
  "components/modalIngresso.js",
  "components/detalheIngresso.js",
  "js/barraTopo.js",
  "js/pwa.js",
  "js/pages/home.js",
  "js/pages/agenda.js",
  "js/pages/evento.js",
  "js/pages/marca.js",
  "js/pages/local.js",
  "js/pages/favoritos.js",
  "js/pages/perfil.js",
  "js/pages/perfil-editar.js",
  "js/pages/configuracoes.js",
  "js/pages/app.js",
  "js/pages/carteira.js",
  "js/pages/agenda-instagram.js",
  "js/pages/whatsapp-agenda.js",
  "js/pages/revisar-agenda.js",
  "js/pages/sorteios.js",
  "js/repositories/catalogoConfig.js",
  "js/repositories/catalogoAdapter.js",
  "js/repositories/catalogoSupabase.js",
  "js/repositories/catalogoRepository.js",
  "js/utils/eventoPublico.js",
  "js/repositories/eventoRepository.js",
  "js/repositories/marcaRepository.js",
  "js/repositories/localRepository.js",
  "js/services/eventoService.js",
  "js/services/marcaService.js",
  "js/services/localService.js",
  "js/services/buscaService.js",
  "js/services/eventValidator.js",
  "js/utils/format.js",
  "js/utils/midiasLocais.js",
  "js/utils/cardEvento.js",
  "js/utils/ui.js",
  "js/utils/meta.js",
  "js/utils/ingressos.js",
  "js/utils/dom.js",
  "services/authService.js",
  "services/perfilService.js",
  "services/interacaoService.js",
  "services/ingressoService.js",
  "manifest.json",
  "assets/icons/favicon-32.png",
  "assets/icons/logo-64.png",
  "assets/icons/avatar-padrao.svg",
  "assets/icons/pegadas.svg",
];

self.addEventListener("install", (evento) => {
  if (EH_LOCALHOST) {
    evento.waitUntil(self.skipWaiting());
    return;
  }

  evento.waitUntil(
    caches
      .open(CACHE_NOME)
      .then((cache) => cache.addAll(ARQUIVOS_ESTATICOS))
      .catch((erro) => console.warn("Pré-cache incompleto:", erro))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves
            .filter((chave) => chave !== CACHE_NOME)
            .map((chave) => caches.delete(chave)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cross-origin (Supabase, fontes, esm.sh): direto na rede, nunca no cache.
  if (url.origin !== self.location.origin) return;

  // Dev local: sempre rede.
  if (EH_LOCALHOST) {
    evento.respondWith(fetch(request));
    return;
  }

  // Dados: sempre rede.
  if (url.pathname.includes("/data/")) {
    evento.respondWith(fetch(request));
    return;
  }

  // Administrative screens and demo APIs are online-only, including their shell.
  if (
    url.pathname.includes("/admin/") ||
    url.pathname.includes("/__admin_demo/") ||
    url.pathname.endsWith("/services/administracaoService.js") ||
    url.pathname.includes("lista-vip") ||
    url.pathname.endsWith("/services/listasVipService.js")
  ) {
    evento.respondWith(fetch(request));
    return;
  }

  if (request.mode === "navigate" || /\.(?:html|css|js)$/.test(url.pathname)) {
    evento.respondWith(responderRedePrimeiro(request));
    return;
  }

  evento.respondWith(responderComCache(evento));
});

async function responderRedePrimeiro(request) {
  const cache = await caches.open(CACHE_NOME);
  try {
    const resposta = await fetch(request);
    if (resposta.ok) await cache.put(request, resposta.clone()).catch(() => {});
    return resposta;
  } catch {
    const anterior = await cache.match(request, { ignoreSearch: true });
    if (anterior) return anterior;
    if (request.mode === "navigate") {
      const home = await cache.match("index.html");
      if (home) return home;
    }
    return Response.error();
  }
}

async function responderComCache(evento) {
  const { request } = evento;
  const cache = await caches.open(CACHE_NOME);
  const emCache = await cache.match(request);

  const daRede = fetch(request)
    .then((resposta) => {
      if (resposta && resposta.ok) cache.put(request, resposta.clone());
      return resposta;
    })
    .catch(() => null);

  // Mantém o worker vivo até a atualização de cache terminar (SWR).
  evento.waitUntil(daRede);

  if (emCache) return emCache;

  const respostaRede = await daRede;
  if (respostaRede) return respostaRede;

  // Navegação offline: devolve a Home cacheada.
  if (request.mode === "navigate") {
    const home = await cache.match("index.html");
    if (home) return home;
  }

  return new Response("Sem conexão e sem cópia em cache.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
