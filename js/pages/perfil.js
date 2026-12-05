// js/pages/perfil.js
// Página de VISUALIZAÇÃO do perfil (somente leitura). A edição em si vive
// em js/pages/perfil-editar.js — cada página com uma responsabilidade só.

import { obterUsuarioAtual, aoMudarAutenticacao } from '../../services/authService.js';
import { obterPerfil } from '../../services/perfilService.js';
import { abrirModalLogin } from '../../components/loginModal.js';

const secaoBloqueada = document.getElementById('perfil-bloqueado');
const secaoCarregando = document.getElementById('perfil-carregando');
const secaoVisualizacao = document.getElementById('perfil-visualizacao');
const botaoEntrar = document.getElementById('perfil-botao-entrar');

const AVATAR_PADRAO = 'assets/icons/avatar-padrao.svg';

const els = {
  avatar: document.getElementById('perfil-avatar'),
  apelido: document.getElementById('perfil-card-apelido'),
  nomeCompleto: document.getElementById('perfil-card-nome-completo'),
  bio: document.getElementById('perfil-card-bio'),

  itemLocalizacao: document.getElementById('item-localizacao'),
  valorLocalizacao: document.getElementById('valor-localizacao'),

  itemInstagram: document.getElementById('item-instagram'),
  valorInstagram: document.getElementById('valor-instagram'),

  itemWhatsapp: document.getElementById('item-whatsapp'),
  valorWhatsapp: document.getElementById('valor-whatsapp'),

  itemNascimento: document.getElementById('item-nascimento'),
  valorNascimento: document.getElementById('valor-nascimento'),

  itemGenero: document.getElementById('item-genero'),
  valorGenero: document.getElementById('valor-genero'),

  valorEmail: document.getElementById('valor-email')
};

const ROTULOS_GENERO = {
  feminino: 'Feminino',
  masculino: 'Masculino',
  'nao-binario': 'Não-binário',
  outro: 'Outro'
};

function mostrarEstado(estado) {
  secaoBloqueada.hidden = estado !== 'bloqueado';
  secaoCarregando.hidden = estado !== 'carregando';
  secaoVisualizacao.hidden = estado !== 'visualizacao';
}

function formatarData(dataIso) {
  if (!dataIso) return '';
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

// Formata um telefone brasileiro pra exibição: "27999004437" → "(27) 99900-4437".
// Números em formato inesperado são mostrados como foram digitados, sem quebrar.
function formatarTelefone(numero) {
  const digitos = numero.replace(/\D/g, '');
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }
  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return numero;
}

function preencherCampoOpcional(itemEl, valorEl, valor, formatador) {
  if (valor) {
    valorEl.textContent = formatador ? formatador(valor) : valor;
    itemEl.hidden = false;
  } else {
    itemEl.hidden = true;
  }
}

function renderizar(usuario, perfil) {
  els.avatar.src = perfil?.avatar_url || AVATAR_PADRAO;
  els.apelido.textContent = perfil?.apelido || perfil?.nome || 'Forrozeiro';

  const nomeCompleto = [perfil?.nome, perfil?.sobrenome].filter(Boolean).join(' ');
  if (nomeCompleto && nomeCompleto !== els.apelido.textContent) {
    els.nomeCompleto.textContent = nomeCompleto;
    els.nomeCompleto.hidden = false;
  } else {
    els.nomeCompleto.hidden = true;
  }

  if (perfil?.bio) {
    els.bio.textContent = perfil.bio;
    els.bio.hidden = false;
  } else {
    els.bio.hidden = true;
  }

  const localizacao = [perfil?.cidade, perfil?.estado, perfil?.pais].filter(Boolean).join(', ');
  preencherCampoOpcional(els.itemLocalizacao, els.valorLocalizacao, localizacao);

  if (perfil?.instagram) {
    const usuarioInsta = perfil.instagram.replace(/^@/, '');
    els.valorInstagram.textContent = `@${usuarioInsta}`;
    els.itemInstagram.href = `https://instagram.com/${usuarioInsta}`;
    els.itemInstagram.hidden = false;
  } else {
    els.itemInstagram.hidden = true;
  }

  if (perfil?.telefone) {
    const digitos = perfil.telefone.replace(/\D/g, '');
    els.valorWhatsapp.textContent = formatarTelefone(perfil.telefone);
    // Só vira link clicável quando o formato parece um celular/fixo BR válido.
    els.itemWhatsapp.href = digitos.length >= 10 ? `https://wa.me/55${digitos}` : '#';
    els.itemWhatsapp.hidden = false;
  } else {
    els.itemWhatsapp.hidden = true;
  }
  preencherCampoOpcional(els.itemNascimento, els.valorNascimento, perfil?.data_nascimento, formatarData);
  preencherCampoOpcional(els.itemGenero, els.valorGenero, perfil?.genero, (g) => ROTULOS_GENERO[g] || g);

  els.valorEmail.textContent = usuario.email || '';
}

async function carregar() {
  mostrarEstado('carregando');
  const idSolicitado = new URLSearchParams(window.location.search).get('id');
  const usuario = idSolicitado ? null : await obterUsuarioAtual();

  if (idSolicitado) {
    try {
      const { data, error } = await (await import('../../data/supabaseClient.js')).supabase.rpc('perfis_publicos_por_ids', { ids: [idSolicitado] });
      if (error || !data?.length) { mostrarEstado('bloqueado'); return; }
      const publico = data[0];
      renderizar({ email: '' }, { ...publico, apelido: [publico.nome, publico.sobrenome].filter(Boolean).join(' ') });
      // Em links públicos escondemos qualquer campo que não seja nome.
      ['itemLocalizacao','itemInstagram','itemWhatsapp','itemNascimento','itemGenero'].forEach(k => { if (els[k]) els[k].hidden = true; });
      document.querySelector('.perfil-card-botao-editar')?.remove();
      mostrarEstado('visualizacao');
      return;
    } catch (erro) { console.error('Não foi possível carregar perfil público:', erro); mostrarEstado('bloqueado'); return; }
  }

  if (!usuario) {
    mostrarEstado('bloqueado');
    return;
  }

  try {
    const perfil = await obterPerfil(usuario.id);
    renderizar(usuario, perfil);
    mostrarEstado('visualizacao');
  } catch (erro) {
    console.error('Não foi possível carregar o perfil:', erro);
    // Mesmo com erro, mostra o que dá pra mostrar (e-mail da sessão) em vez
    // de travar a pessoa numa tela de carregando pra sempre.
    renderizar(usuario, null);
    mostrarEstado('visualizacao');
  }
}

botaoEntrar.addEventListener('click', () => abrirModalLogin());

let jaCarregouLogado = false;
aoMudarAutenticacao((usuario) => {
  if (usuario && !jaCarregouLogado) {
    jaCarregouLogado = true;
    carregar();
  }
});

carregar();
