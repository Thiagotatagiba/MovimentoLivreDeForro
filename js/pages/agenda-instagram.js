import { listarEventosPorData } from '../services/eventoService.js';
import { capitalizar, formatarDataCompleta, paraISOLocal, inicioDoDia, escaparHtml } from '../utils/format.js';
import { horarioEvento, situacaoEvento } from '../utils/eventoPublico.js';

const lista = document.getElementById('lista');
const dataEl = document.getElementById('data');
const subtitulo = document.getElementById('subtitulo');
const status = document.getElementById('status');
const poster = document.getElementById('poster');
const paginas = document.getElementById('paginas');
const seletorData = document.getElementById('data-escolhida');
const botaoCarregar = document.getElementById('carregar-dia');
const modalPreview = document.getElementById('modal-preview');
const imagemPreview = document.getElementById('imagem-preview');
const contadorPreview = document.getElementById('contador-preview');
let imagensPreview = [];
let indicePreview = 0;
let dataSelecionada = paraISOLocal(inicioDoDia());

seletorData.value = dataSelecionada;
await carregarData(dataSelecionada);
botaoCarregar.addEventListener('click', () => seletorData.value && carregarData(seletorData.value));
seletorData.addEventListener('change', () => seletorData.value && carregarData(seletorData.value));

async function carregarData(data) {
  dataSelecionada = data;
  const rotuloData = capitalizar(formatarDataCompleta(data));
  const dataSemDiaSemana = rotuloData.replace(/^[^,]+,\s*/, '');
  dataEl.textContent = dataSemDiaSemana;
  const diaSemana = capitalizar(new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${data}T12:00:00Z`)));
  document.querySelector('#poster h1').textContent = diaSemana;
  [...paginas.querySelectorAll('.poster:not(#poster)')].forEach((pagina) => pagina.remove());
  lista.replaceChildren();
  status.textContent = 'Carregando agenda…';
  botaoCarregar.disabled = true;
  try {
  const eventos = await listarEventosPorData(data);
  if (eventos.length) {
    subtitulo.textContent = `${eventos.length} ${eventos.length === 1 ? 'baile' : 'bailes'}`;
    const cards = eventos.map((evento) => `
      <article class="evento">
        <div class="hora">${escaparHtml(evento.horario ? horarioEvento({ horario: evento.horario }) : 'Hoje')}</div>
        <div class="info-evento"><h2 class="nome">${escaparHtml(evento.marca?.nome ?? evento.titulo)}</h2>
          ${situacaoEvento(evento) ? `<div class="selo">${escaparHtml(situacaoEvento(evento))}</div>` : ''}
        </div>
        <p class="detalhe">${escaparHtml(evento.local?.cidade ?? evento.marca?.cidadeBase ?? 'Cidade a confirmar')}${evento.local?.nome ? ` &middot; ${escaparHtml(evento.local.nome)}` : ''}</p>
        ${evento.ingresso?.tipoEntrada ? `<span class="tag-entrada">${escaparHtml(evento.ingresso.tipoEntrada)}</span>` : ''}
      </article>`);
    lista.innerHTML = cards.join('');
    dividirEmPaginas(cards);
  } else {
    lista.innerHTML = `<div class="vazio">Nenhum baile cadastrado para ${rotuloData}. Confira outras datas na agenda!</div>`;
    document.querySelector('#poster h1').innerHTML = 'Sem bailes<br>neste dia';
    subtitulo.textContent = 'Escolha outra data para ver os forrós';
  }
  status.textContent = `${eventos.length} ${eventos.length === 1 ? 'evento' : 'eventos'} carregados`;
} catch (erro) {
  console.error('Não foi possível carregar os forrós da data selecionada:', erro);
  lista.innerHTML = '<div class="vazio">Não foi possível carregar a agenda. Tente novamente mais tarde.</div>';
  status.textContent = 'Falha ao carregar agenda';
  } finally {
    botaoCarregar.disabled = false;
  }
}

document.getElementById('visualizar').addEventListener('click', async () => {
  const botao = document.getElementById('visualizar');
  botao.disabled = true;
  status.textContent = 'Preparando visualização…';
  try {
    imagensPreview = await gerarImagens();
    indicePreview = 0;
    atualizarPreview();
    modalPreview.hidden = false;
    document.body.style.overflow = 'hidden';
  } catch (erro) {
    console.error('Falha ao preparar visualização:', erro);
    status.textContent = 'Não foi possível preparar a visualização';
  } finally {
    botao.disabled = false;
  }
});

document.getElementById('fechar-preview').addEventListener('click', fecharPreview);
document.getElementById('anterior-preview').addEventListener('click', () => navegarPreview(-1));
document.getElementById('proxima-preview').addEventListener('click', () => navegarPreview(1));
modalPreview.addEventListener('click', (e) => { if (e.target === modalPreview) fecharPreview(); });
document.addEventListener('keydown', (e) => { if (modalPreview.hidden) return; if (e.key === 'Escape') fecharPreview(); if (e.key === 'ArrowLeft') navegarPreview(-1); if (e.key === 'ArrowRight') navegarPreview(1); });

document.getElementById('baixar').addEventListener('click', async (evento) => {
  const botao = evento.currentTarget;
  botao.disabled = true;
  botao.textContent = 'Gerando PNG…';
  try {
    const imagens = await gerarImagens();
    for (let indice = 0; indice < imagens.length; indice += 1) {
      const link = document.createElement('a');
      link.download = `forros-${dataSelecionada}${imagens.length > 1 ? `-pagina-${indice + 1}` : ''}.png`;
      link.href = imagens[indice];
      link.click();
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  } catch (erro) {
    console.error('Falha ao gerar PNG:', erro);
    status.textContent = 'Não foi possível gerar a imagem. Confira sua conexão e tente novamente.';
  } finally {
    botao.disabled = false;
    botao.textContent = 'Baixar imagem PNG';
  }
});

function dividirEmPaginas(htmlCards) {
  const modelo = poster.cloneNode(true);
  modelo.removeAttribute('id');
  modelo.querySelector('#lista').innerHTML = '';
  modelo.querySelector('.pagina-numero').textContent = '';
  modelo.style.position = 'absolute';
  modelo.style.left = '-10000px';
  modelo.style.top = '0';
  document.body.append(modelo);

  const todasPaginas = [poster];
  const listaInicial = poster.querySelector('#lista');
  listaInicial.innerHTML = '';
  let paginaAtual = poster;
  let listaAtual = listaInicial;

  htmlCards.forEach((html) => {
    const recipiente = document.createElement('div');
    recipiente.innerHTML = html;
    const card = recipiente.firstElementChild;
    listaAtual.append(card);
    const limite = paginaAtual.querySelector('.rodape').getBoundingClientRect().top;
    if (card.getBoundingClientRect().bottom > limite - 24) {
      card.remove();
      const novaPagina = modelo.cloneNode(true);
      novaPagina.style.position = 'relative';
      novaPagina.style.left = '';
      novaPagina.style.top = '';
      novaPagina.querySelector('h1').textContent = paginaAtual.querySelector('h1').textContent;
      novaPagina.querySelector('.subtitulo').textContent = subtitulo.textContent;
      novaPagina.querySelector('#lista').append(card);
      paginas.append(novaPagina);
      todasPaginas.push(novaPagina);
      paginaAtual = novaPagina;
      listaAtual = novaPagina.querySelector('#lista');
    }
  });

  modelo.remove();
  todasPaginas.forEach((pagina, indice) => {
    pagina.querySelector('.pagina-numero').textContent = todasPaginas.length > 1 ? `${indice + 1}/${todasPaginas.length}` : '';
    pagina.setAttribute('aria-label', `Arte dos forrós de hoje, página ${indice + 1}`);
  });
}



async function gerarImagens() {
  const { default: html2canvas } = await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm');
  await document.fonts.ready;
  const artes = [...paginas.querySelectorAll('.poster')];
  const imagens = [];
  for (const arte of artes) {
    const canvas = await html2canvas(arte, { scale: 2, backgroundColor: '#f5f0e5', width: 1080, height: 1350, windowWidth: 1080, windowHeight: 1350 });
    imagens.push(canvas.toDataURL('image/png'));
  }
  return imagens;
}

function atualizarPreview() {
  imagemPreview.src = imagensPreview[indicePreview];
  contadorPreview.textContent = imagensPreview.length > 1 ? `${indicePreview + 1} / ${imagensPreview.length}` : '';
  document.getElementById('anterior-preview').hidden = imagensPreview.length < 2;
  document.getElementById('proxima-preview').hidden = imagensPreview.length < 2;
}

function navegarPreview(delta) {
  indicePreview = (indicePreview + delta + imagensPreview.length) % imagensPreview.length;
  atualizarPreview();
}

function fecharPreview() {
  modalPreview.hidden = true;
  document.body.style.overflow = '';
}


