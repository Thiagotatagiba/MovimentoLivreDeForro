import {
  listarEventosPorData,
  listarEventosParaSugestao,
} from "../services/eventoService.js";
import {
  capitalizar,
  formatarDataCompleta,
  paraISOLocal,
  inicioDoDia,
  escaparHtml,
  rotuloTipoEntrada,
} from "../utils/format.js";
import { horarioEvento, situacaoEvento } from "../utils/eventoPublico.js";

const lista = document.getElementById("lista");
const dataEl = document.getElementById("data");
const subtitulo = document.getElementById("subtitulo");
const status = document.getElementById("status");
const poster = document.getElementById("poster");
const paginas = document.getElementById("paginas");
const seletorData = document.getElementById("data-escolhida");
const botaoModoDia = document.getElementById("modo-dia");
const botaoModoPeriodo = document.getElementById("modo-periodo");
const formatoArte = document.getElementById("formato-arte");
const seletorDataFinal = document.getElementById("data-final");

const iconesLineup = {
  banda:
    '<svg class="icone-lineup" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg>',
  dj: '<svg class="icone-lineup" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="13" width="4" height="6" rx="2"/><rect x="17" y="13" width="4" height="6" rx="2"/></svg>',
  professor:
    '<img class="icone-lineup icone-lineup--pegadas" src="assets/icons/pegadas.svg?v=19" alt="" width="20" height="20">',
};

function formatarLineupInstagram(lineup) {
  const bandas = [
    ...new Set(
      (lineup?.bandas ?? []).map((nome) => String(nome).trim()).filter(Boolean),
    ),
  ];
  const djs = [
    ...new Set(
      (lineup?.djs ?? []).map((nome) => String(nome).trim()).filter(Boolean),
    ),
  ];
  const professores = [
    ...new Set(
      (lineup?.professores ?? [])
        .map((nome) => String(nome).trim())
        .filter(Boolean),
    ),
  ];
  const grupos = [];
  if (bandas.length)
    grupos.push(
      `<span class="grupo-lineup">${iconesLineup.banda}<span>${bandas.map(escaparHtml).join(" · ")}</span></span>`,
    );
  if (djs.length)
    grupos.push(
      `<span class="grupo-lineup">${iconesLineup.dj}<span>${djs.map(escaparHtml).join(" · ")}</span></span>`,
    );
  if (professores.length)
    grupos.push(
      `<span class="grupo-lineup">${iconesLineup.professor}<span>${professores.map(escaparHtml).join(" · ")}</span></span>`,
    );
  return grupos.join("");
}
const rotuloDataInicio = document.getElementById("rotulo-data-inicio");
const rotuloDataFinal = document.getElementById("rotulo-data-final");
const modalPreview = document.getElementById("modal-preview");
const imagemPreview = document.getElementById("imagem-preview");
const contadorPreview = document.getElementById("contador-preview");
const legendaInstagram = document.getElementById("legenda-instagram");
const legendaStatus = document.getElementById("legenda-status");
const botaoCopiarLegenda = document.getElementById("copiar-legenda");
const mostrarArtistas = document.getElementById("mostrar-artistas");
let imagensPreview = [];
let indicePreview = 0;
let dataSelecionada = paraISOLocal(inicioDoDia());

function handleInstagram(valor) {
  const texto = String(valor ?? "").trim();
  if (!texto) return "";
  if (texto.startsWith("@")) return texto;
  try {
    const url = new URL(texto);
    const handle = url.pathname.split("/").filter(Boolean)[0];
    return handle ? `@${handle}` : "";
  } catch {
    const handle = texto
      .replace(/^https?:\/\//, "")
      .split("/")
      .filter(Boolean)[0];
    return handle ? `@${handle.replace(/^@/, "")}` : "";
  }
}

function formatarDataLegenda(iso) {
  const dataCompleta = formatarDataCompleta(iso).replace(/^[^,]+,\s*/, "");
  const partes = dataCompleta.split(" de ");
  if (partes.length < 2) return capitalizar(dataCompleta);
  partes[1] = capitalizar(partes[1]);
  return partes.join(" de ");
}

function atualizarLegenda(eventos) {
  const grupos = new Map();
  eventos.forEach((evento) => {
    if (!grupos.has(evento.data)) grupos.set(evento.data, []);
    grupos.get(evento.data).push(evento);
  });

  const linhas = [];
  [...grupos.entries()]
    .sort(([dataA], [dataB]) => dataA.localeCompare(dataB))
    .forEach(([data, eventosDia]) => {
      const dataCompleta = formatarDataLegenda(data);
      const diaSemana = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        timeZone: "UTC",
      })
        .format(new Date(`${data}T12:00:00Z`))
        .toLocaleUpperCase("pt-BR");

      if (linhas.length) linhas.push("");
      linhas.push(dataCompleta);
      linhas.push(diaSemana);
      linhas.push("");

      [...eventosDia]
        .sort((a, b) =>
          String(a.horario ?? "").localeCompare(String(b.horario ?? "")),
        )
        .forEach((evento) => {
          const hora = evento.horario
            ? horarioEvento({ horario: evento.horario })
            : "Horário a confirmar";
          const titulo = tituloEvento(evento);
          const perfil = handleInstagram(evento.marca?.instagram);
          linhas.push(`🪗 ${hora} - ${titulo}${perfil ? ` ${perfil}` : ""}`);
        });
    });

  legendaInstagram.value = linhas.join("\n");
  legendaStatus.textContent = eventos.length
    ? `${eventos.length} ${eventos.length === 1 ? "baile" : "bailes"} na legenda.`
    : "Nenhum baile na legenda.";
}

botaoCopiarLegenda.addEventListener("click", async () => {
  if (!legendaInstagram.value.trim()) return;
  try {
    await navigator.clipboard.writeText(legendaInstagram.value);
    legendaStatus.textContent = "Legenda copiada!";
  } catch {
    legendaInstagram.focus();
    legendaInstagram.select();
    legendaStatus.textContent = "Legenda selecionada. Use Ctrl+C para copiar.";
  }
});

function ajustarEscalaPoster() {
  const alturaPoster = formatoArte.checked ? 1920 : 1350;
  const escalaLargura = (window.innerWidth - 48) / 1080;
  const escalaAltura = (window.innerHeight - 48) / alturaPoster;
  const escala = Math.min(1, escalaLargura, escalaAltura);
  paginas.querySelectorAll(".poster").forEach((arte) => {
    arte.classList.toggle("poster--story", formatoArte.checked);
    arte.style.setProperty("--poster-scale", escala);
  });
}

formatoArte.addEventListener("change", () => {
  ajustarEscalaPoster();
  if (modoSelecionado === "periodo") {
    carregarPeriodo(seletorData.value, seletorDataFinal.value);
  } else if (seletorData.value) {
    carregarData(seletorData.value);
  }
});
window.addEventListener("resize", ajustarEscalaPoster);
mostrarArtistas.addEventListener("change", () => {
  if (modoSelecionado === "periodo") {
    carregarPeriodo(seletorData.value, seletorDataFinal.value);
  } else if (seletorData.value) {
    carregarData(seletorData.value);
  }
});
ajustarEscalaPoster();

seletorData.value = dataSelecionada;
await carregarData(dataSelecionada);
let modoSelecionado = "dia";
function selecionarModoVisual(modo) {
  const periodo = modo === "periodo";
  botaoModoDia.classList.toggle("ativo", !periodo);
  botaoModoPeriodo.classList.toggle("ativo", periodo);
  botaoModoDia.setAttribute("aria-pressed", String(!periodo));
  botaoModoPeriodo.setAttribute("aria-pressed", String(periodo));
}
function selecionarModo(modo) {
  modoSelecionado = modo;
  const periodo = modo === "periodo";
  mostrarArtistas.disabled = false;
  mostrarArtistas.title = "Mostra os artistas nos cards da arte";
  botaoModoDia.setAttribute("aria-pressed", String(!periodo));
  botaoModoDia.classList.toggle("ativo", !periodo);
  botaoModoPeriodo.setAttribute("aria-pressed", String(periodo));
  botaoModoPeriodo.classList.toggle("ativo", periodo);
  rotuloDataFinal.hidden = !periodo;
  seletorDataFinal.hidden = !periodo;
  rotuloDataInicio.textContent = periodo ? "De:" : "Dia:";
  document
    .querySelector(".grupo-datas")
    .classList.toggle("grupo-datas--periodo", periodo);
  if (periodo) {
    if (!seletorDataFinal.value || seletorDataFinal.value < seletorData.value)
      seletorDataFinal.value = seletorData.value;
    carregarPeriodo(seletorData.value, seletorDataFinal.value);
  } else if (seletorData.value) carregarData(seletorData.value);
}
botaoModoDia.addEventListener("click", () => selecionarModo("dia"));
botaoModoPeriodo.addEventListener("click", () => selecionarModo("periodo"));
selecionarModoVisual("dia");
mostrarArtistas.disabled = false;
seletorData.addEventListener("change", () => {
  if (!seletorData.value) return;
  if (modoSelecionado === "periodo") {
    if (!seletorDataFinal.value || seletorDataFinal.value < seletorData.value)
      seletorDataFinal.value = seletorData.value;
    carregarPeriodo(seletorData.value, seletorDataFinal.value);
  } else carregarData(seletorData.value);
});
seletorDataFinal.addEventListener("change", () => {
  if (
    modoSelecionado === "periodo" &&
    seletorData.value &&
    seletorDataFinal.value
  ) {
    carregarPeriodo(seletorData.value, seletorDataFinal.value);
  }
});

async function carregarData(data) {
  poster.classList.remove("poster--periodo");
  dataSelecionada = data;
  const rotuloData = capitalizar(formatarDataCompleta(data));
  [...paginas.querySelectorAll(".poster:not(#poster)")].forEach((pagina) =>
    pagina.remove(),
  );
  const dataSemDiaSemana = rotuloData.replace(/^[^,]+,\s*/, "");
  dataEl.textContent = dataSemDiaSemana;
  const diaSemana = capitalizar(
    new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      timeZone: "UTC",
    }).format(new Date(`${data}T12:00:00Z`)),
  );
  document.querySelector("#poster h1").textContent = diaSemana;
  [...paginas.querySelectorAll(".poster:not(#poster)")].forEach((pagina) =>
    pagina.remove(),
  );
  lista.replaceChildren();
  status.textContent = "Carregando agenda…";
  try {
    const eventos = await listarEventosPorData(data);
    atualizarLegenda(eventos);
    if (eventos.length) {
      subtitulo.textContent = `${eventos.length} ${eventos.length === 1 ? "baile" : "bailes"}`;
      const cards = eventos.map((evento) => {
        const atracoes = formatarLineupInstagram(evento.lineup);
        return `
      <article class="evento">
        <div class="hora">${escaparHtml(evento.horario ? horarioEvento({ horario: evento.horario }) : "Hoje")}</div>
        <div class="info-evento"><h2 class="${classeNome(evento)}">${escaparHtml(tituloEvento(evento))}</h2>
          ${mostrarArtistas.checked && atracoes ? `<p class="atracoes">${atracoes}</p>` : ""}
          ${situacaoEvento(evento) ? `<div class="selo">${escaparHtml(situacaoEvento(evento))}</div>` : ""}
        </div>
        <p class="detalhe">${escaparHtml(evento.local?.cidade ?? evento.marca?.cidadeBase ?? "Cidade a confirmar")}${evento.local?.nome ? ` &middot; ${escaparHtml(evento.local.nome)}` : ""}</p>
        ${evento.ingresso?.tipoEntrada ? `<span class="tag-entrada">${escaparHtml(rotuloTipoEntrada(evento.ingresso.tipoEntrada))}</span>` : ""}
      </article>`;
      });
      lista.innerHTML = cards.join("");
      dividirEmPaginas(cards);
    } else {
      lista.innerHTML = `<div class="vazio">Nenhum baile cadastrado para ${rotuloData}. Confira outras datas na agenda!</div>`;
      document.querySelector("#poster h1").innerHTML =
        "Sem bailes<br>neste dia";
      subtitulo.textContent = "Escolha outra data para ver os forrós";
    }
    status.textContent = `${eventos.length} ${eventos.length === 1 ? "evento carregado" : "eventos carregados"}`;
  } catch (erro) {
    console.error(
      "Não foi possível carregar os forrós da data selecionada:",
      erro,
    );
    lista.innerHTML =
      '<div class="vazio">Não foi possível carregar a agenda. Tente novamente mais tarde.</div>';
    status.textContent = "Falha ao carregar agenda";
  } finally {
  }
}

async function carregarPeriodo(inicio, fim) {
  if (!inicio || !fim || inicio > fim) {
    status.textContent =
      "Informe um período válido, com a data inicial antes da final.";
    return;
  }
  poster.classList.add("poster--periodo");
  status.textContent = "Carregando eventos do período…";
  [...paginas.querySelectorAll(".poster:not(#poster)")].forEach((pagina) =>
    pagina.remove(),
  );
  try {
    // Inclui datas passadas: listarAgendaOrdenada filtra tudo que antecede hoje.
    const eventos = (await listarEventosParaSugestao())
      .filter((evento) => evento.data >= inicio && evento.data <= fim)
      .sort(
        (a, b) =>
          a.data.localeCompare(b.data) ||
          String(a.horario ?? "").localeCompare(String(b.horario ?? "")),
      );
    lista.replaceChildren();
    atualizarLegenda(eventos);
    poster.querySelector("#data").textContent = "";
    poster.querySelector("h1").textContent = "Agenda do Forró";
    poster.querySelector(".subtitulo").textContent = "";
    poster.setAttribute("data-data-arte", inicio);
    if (!eventos.length) {
      atualizarLegenda(eventos);
      lista.innerHTML =
        '<div class="vazio">Nenhum baile cadastrado nesse período.</div>';
      status.textContent = "Nenhum evento encontrado nesse período.";
      return;
    }
    const grupos = new Map();
    eventos.forEach((evento) => {
      if (!grupos.has(evento.data)) grupos.set(evento.data, []);
      grupos.get(evento.data).push(evento);
    });
    const cards = [...grupos.entries()].flatMap(([data, eventosDia]) => {
      const dia = capitalizar(
        new Intl.DateTimeFormat("pt-BR", {
          weekday: "long",
          timeZone: "UTC",
        }).format(new Date(`${data}T12:00:00Z`)),
      );
      const dataCurta = formatarDataCompleta(data).replace(/^[^,]+,\s*/, "");
      return [
        `<h2 class="separador-dia"><span class="dia-nome">${escaparHtml(dia)}</span><span class="dia-data">${escaparHtml(dataCurta)}</span></h2>`,
        ...eventosDia.map((evento) => criarCard(evento)),
      ];
    });
    lista.innerHTML = cards.join("");
    dividirEmPaginas(cards);
    status.textContent = `Agenda do Forró pronta: ${grupos.size} ${grupos.size === 1 ? "dia" : "dias"}.`;
  } catch (erro) {
    console.error("Falha ao carregar período:", erro);
    status.textContent = "Não foi possível carregar o período.";
  } finally {
  }
}

function tituloEvento(evento) {
  return String(evento.titulo ?? "").trim() || evento.marca?.nome || "";
}
function classeNome(evento) {
  return tituloEvento(evento).length > 38 ? "nome nome--longo" : "nome";
}
function criarCard(evento) {
  const atracoes = formatarLineupInstagram(evento.lineup);
  return `<article class="evento">
    <div class="info-evento"><h2 class="${classeNome(evento)}">${evento.horario ? `<span class="hora-periodo">${escaparHtml(horarioEvento({ horario: evento.horario }))}</span> - ` : ""}${escaparHtml(tituloEvento(evento))}</h2>${mostrarArtistas.checked && atracoes ? `<p class="atracoes-periodo">${atracoes}</p>` : ""}${situacaoEvento(evento) ? `<div class="selo">${escaparHtml(situacaoEvento(evento))}</div>` : ""}</div>
    <p class="detalhe">${escaparHtml(evento.local?.cidade ?? evento.marca?.cidadeBase ?? "Cidade a confirmar")}${evento.local?.nome ? ` &middot; ${escaparHtml(evento.local.nome)}` : ""}</p>
    ${evento.ingresso?.tipoEntrada ? `<span class="tag-entrada">${escaparHtml(rotuloTipoEntrada(evento.ingresso.tipoEntrada))}</span>` : ""}
  </article>`;
}
document.getElementById("visualizar").addEventListener("click", async () => {
  const botao = document.getElementById("visualizar");
  botao.disabled = true;
  status.textContent = "Preparando visualização…";
  try {
    imagensPreview = await gerarImagens();
    indicePreview = 0;
    atualizarPreview();
    modalPreview.hidden = false;
    document.body.style.overflow = "hidden";
  } catch (erro) {
    console.error("Falha ao preparar visualização:", erro);
    status.textContent = "Não foi possível preparar a visualização";
  } finally {
    botao.disabled = false;
  }
});

document
  .getElementById("fechar-preview")
  .addEventListener("click", fecharPreview);
document
  .getElementById("anterior-preview")
  .addEventListener("click", () => navegarPreview(-1));
document
  .getElementById("proxima-preview")
  .addEventListener("click", () => navegarPreview(1));
modalPreview.addEventListener("click", (e) => {
  if (e.target === modalPreview) fecharPreview();
});
document.addEventListener("keydown", (e) => {
  if (modalPreview.hidden) return;
  if (e.key === "Escape") fecharPreview();
  if (e.key === "ArrowLeft") navegarPreview(-1);
  if (e.key === "ArrowRight") navegarPreview(1);
});

document.getElementById("baixar").addEventListener("click", async (evento) => {
  const botao = evento.currentTarget;
  botao.disabled = true;
  botao.textContent = "Gerando PNG…";
  try {
    const imagens = await gerarImagens();
    for (let indice = 0; indice < imagens.length; indice += 1) {
      const link = document.createElement("a");
      link.download = `forros-${dataSelecionada}${imagens.length > 1 ? `-pagina-${indice + 1}` : ""}.png`;
      link.href = imagens[indice];
      link.click();
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  } catch (erro) {
    console.error("Falha ao gerar PNG:", erro);
    status.textContent =
      "Não foi possível gerar a imagem. Confira sua conexão e tente novamente.";
  } finally {
    botao.disabled = false;
    botao.textContent = "Baixar PNG";
  }
});

function dividirEmPaginas(htmlCards) {
  const modelo = poster.cloneNode(true);
  modelo.removeAttribute("id");
  modelo.querySelector("#lista").innerHTML = "";
  modelo.querySelector(".pagina-numero").textContent = "";
  modelo.style.position = "absolute";
  modelo.style.left = "-10000px";
  modelo.style.top = "0";
  document.body.append(modelo);

  const todasPaginas = [poster];
  const listaInicial = poster.querySelector("#lista");
  listaInicial.innerHTML = "";
  let paginaAtual = poster;
  let listaAtual = listaInicial;

  const criarPagina = () => {
    const novaPagina = modelo.cloneNode(true);
    novaPagina.style.position = "relative";
    novaPagina.style.left = "";
    novaPagina.style.top = "";
    novaPagina.querySelector("h1").textContent =
      paginaAtual.querySelector("h1").textContent;
    novaPagina.querySelector(".subtitulo").textContent = subtitulo.textContent;
    paginas.append(novaPagina);
    todasPaginas.push(novaPagina);
    paginaAtual = novaPagina;
    listaAtual = novaPagina.querySelector("#lista");
  };

  const ehPeriodo = poster.classList.contains("poster--periodo");
  const ehStory = poster.classList.contains("poster--story");
  const gruposDia = [];

  for (let indice = 0; indice < htmlCards.length; ) {
    const bloco = document.createElement("div");
    bloco.innerHTML = htmlCards[indice];
    const primeiro = bloco.firstElementChild;

    if (primeiro?.matches?.(".separador-dia")) {
      const grupo = { cabecalho: primeiro, eventos: [] };
      indice += 1;
      while (indice < htmlCards.length) {
        const blocoEvento = document.createElement("div");
        blocoEvento.innerHTML = htmlCards[indice];
        const elemento = blocoEvento.firstElementChild;
        if (elemento?.matches?.(".separador-dia")) break;
        grupo.eventos.push(elemento);
        indice += 1;
      }
      gruposDia.push(grupo);
    } else {
      gruposDia.push({ cabecalho: null, eventos: [primeiro] });
      indice += 1;
    }
  }

  const limitePagina = () =>
    paginaAtual.querySelector(".rodape").getBoundingClientRect().top;

  if (!ehPeriodo) {
    for (const grupo of gruposDia) {
      for (const item of grupo.eventos) {
        listaAtual.append(item);
        if (item.getBoundingClientRect().bottom > limitePagina() - 24) {
          item.remove();
          criarPagina();
          listaAtual.append(item);
        }
      }
    }
  } else if (!ehStory) {
    for (const grupo of gruposDia) {
      const itens = [grupo.cabecalho, ...grupo.eventos].filter(Boolean);
      itens.forEach((item) => listaAtual.append(item));
      const fimGrupo = itens.at(-1).getBoundingClientRect().bottom;
      if (fimGrupo > limitePagina() - 24) {
        itens.forEach((item) => item.remove());
        criarPagina();
        itens.forEach((item) => listaAtual.append(item));
      }
    }
  } else {
    for (const grupo of gruposDia) {
      if (grupo.eventos.length === 0) continue;

      if (grupo.cabecalho) {
        const cabecalho = grupo.cabecalho.cloneNode(true);
        listaAtual.append(cabecalho);
        if (cabecalho.getBoundingClientRect().bottom > limitePagina() - 24) {
          cabecalho.remove();
          criarPagina();
          listaAtual.append(grupo.cabecalho.cloneNode(true));
        }
      }

      for (const eventoOriginal of grupo.eventos) {
        const evento = eventoOriginal.cloneNode(true);
        listaAtual.append(evento);

        if (evento.getBoundingClientRect().bottom > limitePagina() - 24) {
          evento.remove();
          criarPagina();
          if (grupo.cabecalho) {
            listaAtual.append(grupo.cabecalho.cloneNode(true));
          }
          listaAtual.append(evento);
        }
      }
    }
  }

  modelo.remove();
  todasPaginas.forEach((pagina, indice) => {
    pagina.querySelector(".pagina-numero").textContent =
      todasPaginas.length > 1 ? `${indice + 1}/${todasPaginas.length}` : "";
    pagina.setAttribute(
      "aria-label",
      `Arte dos forrós de hoje, página ${indice + 1}`,
    );
  });
  ajustarEscalaPoster();
}

async function gerarImagens() {
  const { default: html2canvas } =
    await import("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm");
  await document.fonts.ready;
  const artes = [...paginas.querySelectorAll(".poster")];
  const imagens = [];
  artes.forEach((arte) => arte.classList.add("poster--export"));
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  try {
    for (const arte of artes) {
      const canvas = await html2canvas(arte, {
        scale: 2,
        backgroundColor: "#f5f0e5",
        width: 1080,
        height: formatoArte.checked ? 1920 : 1350,
        windowWidth: 1080,
        windowHeight: formatoArte.checked ? 1920 : 1350,
      });
      imagens.push(canvas.toDataURL("image/png"));
    }
  } finally {
    artes.forEach((arte) => arte.classList.remove("poster--export"));
    ajustarEscalaPoster();
  }
  return imagens;
}

function atualizarPreview() {
  imagemPreview.src = imagensPreview[indicePreview];
  contadorPreview.textContent =
    imagensPreview.length > 1
      ? `${indicePreview + 1} / ${imagensPreview.length}`
      : "";
  document.getElementById("anterior-preview").hidden =
    imagensPreview.length < 2;
  document.getElementById("proxima-preview").hidden = imagensPreview.length < 2;
}

function navegarPreview(delta) {
  indicePreview =
    (indicePreview + delta + imagensPreview.length) % imagensPreview.length;
  atualizarPreview();
}

function fecharPreview() {
  modalPreview.hidden = true;
  document.body.style.overflow = "";
}
