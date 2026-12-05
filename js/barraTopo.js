// js/barraTopo.js
// Fonte única da barra do topo — gerada aqui em vez de duplicada em cada
// página. Cada página só precisa de:
//   <script src="js/barraTopo.js"></script>   (primeira linha depois de <body>)
// e, opcionalmente, atributos no <body> pra customizar:
//   data-busca-topo          → mostra o botão de busca (só a Home usa)
//   data-voltar-topo="x.html" → fallback do ícone de voltar (padrão: index.html)
//
// Revisão 2026-10-28:
// - ícone de voltar virou chevron (antes era uma casa rotulada "Voltar", o que
//   confundia: parecia "início" mas voltava pro histórico);
// - "voltar" usa history.back() quando o referrer é do próprio site;
// - nav de desktop (Início / Agenda / Favoritos / Perfil) dentro da barra;
// - favicon entra como marca visual ao lado do nome.
//
// É um script CLÁSSICO (sem type="module") de propósito: precisa rodar de
// forma síncrona, bem no início do <body>, ANTES dos scripts de página
// (type="module", sempre adiados pelo navegador) tentarem usar a busca.
(function () {
  var body = document.body;
  var temBusca = body.hasAttribute('data-busca-topo');
  var voltarPara = body.getAttribute('data-voltar-topo') || 'index.html';

  var pagina = location.pathname.split('/').pop() || 'index.html';
  function atual(alvo) {
    return pagina === alvo || (pagina === 'perfil-editar.html' && alvo === 'perfil.html') ? ' aria-current="page"' : '';
  }

  var svgBusca = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
  var svgVoltar = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  var svgCoracao = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';

  var iconeDireita = temBusca
    ? '<button type="button" class="barra-topo-icone barra-topo-contextual" id="botao-busca" aria-expanded="false" aria-controls="busca-container" aria-label="Buscar Marca, Local ou evento">' + svgBusca + '</button>'
    : '<a href="' + voltarPara + '" class="barra-topo-icone barra-topo-voltar barra-topo-contextual" aria-label="Voltar">' + svgVoltar + '</a>';

  var html =
    '<div class="barra-topo' + (temBusca ? ' barra-topo-com-busca' : '') + '">' +
      '<a class="barra-topo-marca" href="index.html" aria-label="Vai Ter Forró! — início">' +
        '<img src="assets/icons/logo-64.png" alt="" width="26" height="26">' +
        '<span>Vai Ter Forró!</span>' +
      '</a>' +
      '<span class="barra-topo-espaco-mobile"></span>' +
      '<button type="button" class="barra-topo-conta-entrar" id="topo-entrar">Entrar</button>' +
      '<a href="favoritos.html" class="barra-topo-icone barra-topo-favoritos" id="topo-favoritos" aria-label="Ver favoritos" hidden>' + svgCoracao + '</a>' +
      '<a class="barra-topo-conta-perfil" id="topo-perfil" href="perfil.html" aria-label="Abrir meu perfil" hidden>' +
        '<img src="assets/icons/avatar-padrao.svg" alt="" width="40" height="40">' +
      '</a>' +
      '<span class="barra-topo-espaco"></span>' +
      '<nav class="barra-topo-nav" aria-label="Navega\u00e7\u00e3o principal">' +
        '<a href="index.html"' + atual('index.html') + '>In\u00edcio</a>' +
        '<a href="index.html?buscar=1" class="barra-topo-buscar">Buscar</a>' +
        '<a href="agenda.html"' + atual('agenda.html') + '>Eventos</a>' +
        '<a href="favoritos.html"' + atual('favoritos.html') + '>Favoritos</a>' +
        '<a href="perfil.html"' + atual('perfil.html') + '>Meu Perfil</a>' +
        '<a id="topo-gestao" hidden>Gestão</a>' +
        '<button type="button" class="barra-topo-menu botao-menu-global" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu-lateral">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
          '<span>Menu</span>' +
        '</button>' +
      '</nav>' +
      iconeDireita +
    '</div>';

  body.insertAdjacentHTML('afterbegin', html);

  var buscarNav = document.querySelector('.barra-topo-buscar');
  var botaoBusca = document.getElementById('botao-busca');
  if (temBusca && buscarNav && botaoBusca) {
    buscarNav.addEventListener('click', function (evento) {
      evento.preventDefault();
      botaoBusca.click();
    });
  }

  var voltar = document.querySelector('.barra-topo-voltar');
  if (voltar) {
    voltar.addEventListener('click', function (evento) {
      var veioDoSite = document.referrer && document.referrer.indexOf(location.origin) === 0;
      if (veioDoSite && history.length > 1) {
        evento.preventDefault();
        history.back();
      }
    });
  }
})();
