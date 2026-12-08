import { listarEventosParaSugestao } from "../services/eventoService.js";
import {
  inicioDoDia,
  paraISOLocal,
  rotuloTipoEntrada,
} from "../utils/format.js";
import { horarioEvento } from "../utils/eventoPublico.js";

const inicio = document.getElementById("data-inicio");
const fim = document.getElementById("data-fim");
const mensagem = document.getElementById("mensagem");
const status = document.getElementById("status");
const hoje = paraISOLocal(inicioDoDia());
inicio.value = hoje;
fim.value = hoje;

function dataBonita(iso, comDiaSemana = false) {
  return new Intl.DateTimeFormat("pt-BR", {
    ...(comDiaSemana ? { weekday: "long" } : {}),
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}

function instagram(marca) {
  const url = marca?.instagram;
  if (!url) return "";
  if (/^https:\/\//i.test(url)) return url;
  if (/^@[\w.]+$/.test(url))
    return `https://www.instagram.com/${url.slice(1)}/`;
  return "";
}

async function gerar() {
  if (!inicio.value || !fim.value || inicio.value > fim.value) {
    status.textContent = "Informe um intervalo válido.";
    return;
  }
  status.textContent = "Montando a agenda…";
  try {
    const eventos = (await listarEventosParaSugestao())
      .filter(
        (evento) => evento.data >= inicio.value && evento.data <= fim.value,
      )
      .sort(
        (a, b) =>
          a.data.localeCompare(b.data) ||
          String(a.horario ?? "").localeCompare(String(b.horario ?? "")),
      );
    const grupos = new Map();
    for (const evento of eventos) {
      if (!grupos.has(evento.data)) grupos.set(evento.data, []);
      grupos.get(evento.data).push(evento);
    }
    const linhas = [
      "🎶 *AGENDA DE FORRÓ*",
      "*Vai Ter Forró!*",
      "vaiterforro.com.br",
      "",
      `📅 ${dataBonita(inicio.value)} a ${dataBonita(fim.value)}`,
      "",
    ];
    if (!eventos.length) {
      linhas.push(
        "Não encontramos bailes cadastrados nesse período. Confira outras datas em vaiterforro.com.br",
      );
    } else {
      for (const [data, eventosDia] of grupos) {
        const diaSemana = new Intl.DateTimeFormat("pt-BR", {
          weekday: "long",
          timeZone: "UTC",
        })
          .format(new Date(`${data}T12:00:00Z`))
          .toLocaleUpperCase("pt-BR")
          .replace("-FEIRA", " FEIRA");
        linhas.push(`✨ *${dataBonita(data)}*`, diaSemana, "");
        for (const evento of eventosDia) {
          const nome = evento.marca?.nome ?? evento.titulo;
          const horario = evento.horario
            ? horarioEvento({ horario: evento.horario })
            : "Horário a confirmar";
          const lugar = [
            evento.local?.cidade ?? evento.marca?.cidadeBase,
            evento.local?.nome,
          ]
            .filter(Boolean)
            .join(" · ");
          linhas.push(`🪗 *${horario} — ${nome}*`);
          if (lugar) linhas.push(`📍 _${lugar}_`);
          if (evento.ingresso?.tipoEntrada)
            linhas.push(`🎟️ ${rotuloTipoEntrada(evento.ingresso.tipoEntrada)}`);
          const ig = instagram(evento.marca);
          if (ig) linhas.push(`📲 ${ig}`);
          linhas.push("");
        }
      }
    }
    linhas.push(
      "💚 Mais informações e agenda completa: https://vaiterforro.com.br",
      `> Lista atualizada ${dataBonita(hoje)}`,
    );
    mensagem.value = linhas.join("\n");
    status.textContent = eventos.length
      ? `${eventos.length} ${eventos.length === 1 ? "baile" : "bailes"} em ${grupos.size} ${grupos.size === 1 ? "dia" : "dias"}. Texto pronto para compartilhar.`
      : "Nenhum evento encontrado nesse período.";
  } catch (erro) {
    console.error("Não foi possível montar a agenda para WhatsApp:", erro);
    status.textContent = "Falha ao carregar os eventos. Tente novamente.";
  }
}

inicio.addEventListener("change", () => {
  if (fim.value < inicio.value) fim.value = inicio.value;
  gerar();
});
fim.addEventListener("change", gerar);
document.getElementById("copiar").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(mensagem.value);
    status.textContent = "Texto copiado. Agora é só colar no WhatsApp!";
  } catch {
    mensagem.select();
    status.textContent = "Selecione e copie o texto manualmente.";
  }
});
document.getElementById("compartilhar").addEventListener("click", () => {
  if (mensagem.value.trim())
    window.open(
      `https://wa.me/?text=${encodeURIComponent(mensagem.value)}`,
      "_blank",
      "noopener,noreferrer",
    );
});
await gerar();
