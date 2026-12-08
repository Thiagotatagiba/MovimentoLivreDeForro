import { listarAgendaOrdenada } from "../services/eventoService.js";
import {
  capitalizar,
  formatarDataCompleta,
  inicioDoDia,
  paraISOLocal,
  rotuloTipoEntrada,
} from "../utils/format.js";
import { horarioEvento } from "../utils/eventoPublico.js";

const lista = document.getElementById("lista");
const resumo = document.getElementById("resumo");
const status = document.getElementById("status");
let eventos = [];
let filtroAtual = "todos";

function escapar(texto) {
  return String(texto ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

function verificar(evento) {
  const pendencias = [];
  if (!evento.titulo && !evento.marca?.nome) pendencias.push("Nome do evento");
  if (!evento.data || !/^\d{4}-\d{2}-\d{2}$/.test(evento.data))
    pendencias.push("Data");
  if (!evento.horario || !/^\d{2}:\d{2}$/.test(evento.horario))
    pendencias.push("Horário");
  if (!evento.local?.nome) pendencias.push("Local");
  if (!(evento.local?.cidade ?? evento.marca?.cidadeBase))
    pendencias.push("Cidade");
  if (!evento.ingresso?.tipoEntrada) pendencias.push("Tipo de ingresso");
  return pendencias;
}

function renderizar() {
  const filtrados = eventos.filter((evento) => {
    const faltas = verificar(evento);
    return (
      filtroAtual === "todos" ||
      (filtroAtual === "pendencias" ? faltas.length > 0 : faltas.length === 0)
    );
  });
  const problemas = eventos.filter(
    (evento) => verificar(evento).length > 0,
  ).length;
  resumo.textContent = `${eventos.length} eventos · ${problemas} com pendências`;
  if (!filtrados.length) {
    lista.innerHTML = `<div class="vazio">${eventos.length ? "Nenhum evento neste filtro." : "Não há eventos futuros cadastrados."}</div>`;
    return;
  }
  let diaAtual = "";
  lista.innerHTML = filtrados
    .map((evento) => {
      const data = evento.data;
      const tituloData = capitalizar(formatarDataCompleta(data));
      const cabecalho =
        data !== diaAtual ? `<h2 class="dia">${escapar(tituloData)}</h2>` : "";
      diaAtual = data;
      const faltas = verificar(evento);
      const local = evento.local;
      const detalhes = [local?.cidade ?? evento.marca?.cidadeBase, local?.nome]
        .filter(Boolean)
        .join(" · ");
      return `${cabecalho}<article class="evento"><div><h2>${escapar(evento.marca?.nome ?? evento.titulo ?? "Evento sem nome")}</h2><p class="meta">${escapar(evento.horario ? horarioEvento({ horario: evento.horario }) : "Horário não informado")}${detalhes ? ` · ${escapar(detalhes)}` : ""}${evento.ingresso?.tipoEntrada ? ` · ${escapar(rotuloTipoEntrada(evento.ingresso.tipoEntrada))}` : ""}</p><div class="pendencias">${faltas.length ? faltas.map((f) => `<span class="pendencia">Falta: ${escapar(f)}</span>`).join("") : '<span class="ok">Pronto para divulgar</span>'}</div></div><a class="editar" href="admin/gestao.html">Abrir cadastro</a></article>`;
    })
    .join("");
}

document.querySelectorAll("[data-filtro]").forEach((botao) =>
  botao.addEventListener("click", () => {
    filtroAtual = botao.dataset.filtro;
    document
      .querySelectorAll("[data-filtro]")
      .forEach((item) =>
        item.setAttribute("aria-pressed", String(item === botao)),
      );
    renderizar();
  }),
);

try {
  eventos = await listarAgendaOrdenada();
  const hoje = paraISOLocal(inicioDoDia());
  const em7Dias = new Date(`${hoje}T12:00:00`);
  em7Dias.setDate(em7Dias.getDate() + 7);
  const limite = paraISOLocal(em7Dias);
  eventos = eventos.filter((evento) => evento.data <= limite);
  renderizar();
  status.textContent = `Mostrando eventos de ${capitalizar(formatarDataCompleta(hoje))} até ${capitalizar(formatarDataCompleta(limite))}.`;
} catch (erro) {
  console.error("Falha ao revisar agenda:", erro);
  lista.innerHTML =
    '<div class="erro">Não foi possível carregar os eventos para revisão.</div>';
  resumo.textContent = "Revisão indisponível";
}
