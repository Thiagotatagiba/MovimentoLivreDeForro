// app.js — página de instalação (app.html), script não-módulo.
// Usa o prompt de instalação capturado globalmente em js/pwa.js e adapta a
// página ao contexto: já instalado, navegador do Instagram, iOS, Android
// ou computador. Sem prompt disponível, o botão leva ao passo certo.

const LINK_APP = 'https://vaiterforro.com.br/app.html';

const botaoInstalar = document.getElementById('botao-instalar-app');
const botaoCopiar = document.getElementById('botao-copiar-link');
const botaoCompartilhar = document.getElementById('botao-compartilhar');
const statusApp = document.getElementById('app-status');
const statusAbaixo = document.getElementById('app-status-abaixo');
const feedbackApp = document.getElementById('app-feedback');

function contextoAtual() {
  const ua = navigator.userAgent || '';
  const instalado = window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  if (instalado) return 'instalado';
  if (/Instagram|FBAN|FBAV/i.test(ua)) return 'instagram';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'computador';
}

let contexto = contextoAtual();

// Acima do botão vai só a frase curta; o restante da explicação fica
// abaixo dos botões, como o Thiago pediu.
const MENSAGENS = {
  instalado: {
    acima: '<strong>Você já está usando o aplicativo instalado.</strong>',
    abaixo: 'É só abrir pelo ícone na tela inicial sempre que quiser ver onde tem forró.',
  },
  instagram: {
    acima: '<strong>Você abriu pelo Instagram.</strong>',
    abaixo: 'Aqui dentro a instalação não aparece: siga o passo 1 abaixo pra ' +
      'abrir no navegador do celular e instalar.',
  },
  ios: {
    acima: 'Toque no botão abaixo para instalar.',
    abaixo: 'No iPhone/iPad, a instalação é pelo Safari: Compartilhar → ' +
      '“Adicionar à Tela de Início” (passo 3 abaixo).',
  },
  android: {
    acima: 'Toque no botão abaixo para instalar.',
    abaixo: 'Se o seu navegador não oferecer a instalação direta, a gente te ' +
      'mostra o passo a passo logo em seguida.',
  },
  computador: {
    acima: 'Clique no botão abaixo para instalar.',
    abaixo: 'Se o seu navegador não oferecer a instalação direta, a gente te ' +
      'mostra o passo a passo logo em seguida.',
  },
};

function atualizarPagina() {
  statusApp.innerHTML = MENSAGENS[contexto].acima;
  statusAbaixo.innerHTML = MENSAGENS[contexto].abaixo;
  botaoInstalar.textContent = contexto === 'instalado'
    ? 'Abrir a agenda de forró'
    : 'Instalar aplicativo';

  document.querySelectorAll('.app-passo').forEach((passo) => {
    passo.classList.toggle(
      'app-passo--destaque',
      passo.dataset.contexto === contexto
    );
  });
}

function irParaPasso() {
  const passo = document.querySelector(`.app-passo[data-contexto="${contexto}"]`) ||
    document.getElementById('passo-instagram');
  passo?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Mesmo botão de configuracoes.html: chama o prompt que o js/pwa.js
// capturou. A diferença é que lá o botão só aparece quando o navegador já
// liberou a instalação; aqui ele fica sempre visível, então, se a pessoa
// tocar antes de o navegador liberar, esperamos um instante pelo aviso
// 'pwa-instalavel' antes de cair no passo a passo.
function aguardarPrompt(tempoMs) {
  if (window.deferredInstallPrompt) {
    return Promise.resolve(window.deferredInstallPrompt);
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), tempoMs);
    window.addEventListener('pwa-instalavel', () => {
      clearTimeout(timer);
      resolve(window.deferredInstallPrompt);
    }, { once: true });
  });
}

window.addEventListener('pwa-instalavel', () => {
  if (contexto === 'android' || contexto === 'computador') {
    statusAbaixo.textContent =
      'Seu navegador liberou a instalação direta: é só tocar no botão ' +
      'acima e confirmar.';
  }
});

window.addEventListener('pwa-instalado', () => {
  contexto = 'instalado';
  atualizarPagina();
  feedbackApp.textContent =
    'Instalado! O ícone do Vai Ter Forró já está na sua tela inicial.';
});

botaoInstalar.addEventListener('click', async () => {
  if (contexto === 'instalado') {
    location.href = 'agenda.html';
    return;
  }

  let prompt = window.deferredInstallPrompt;
  if (!prompt && (contexto === 'android' || contexto === 'computador')) {
    feedbackApp.textContent = 'Preparando a instalação…';
    prompt = await aguardarPrompt(2500);
    feedbackApp.textContent = '';
  }
  if (!prompt) {
    irParaPasso();
    return;
  }

  prompt.prompt();
  const escolha = await prompt.userChoice;
  if (escolha.outcome === 'accepted') {
    window.deferredInstallPrompt = null;
    feedbackApp.textContent = 'Instalando… o ícone já vai aparecer na sua tela inicial.';
  } else {
    feedbackApp.textContent = 'Sem problema: dá pra instalar depois, pelo passo a passo abaixo.';
    irParaPasso();
  }
});

async function copiarLink() {
  try {
    await navigator.clipboard.writeText(LINK_APP);
    return true;
  } catch {
    // Webview antiga pode barrar a Clipboard API: tenta pelo campo temporário.
    const campo = document.createElement('textarea');
    campo.value = LINK_APP;
    campo.setAttribute('readonly', '');
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.appendChild(campo);
    campo.select();
    let copiou = false;
    try {
      copiou = document.execCommand('copy');
    } catch {
      copiou = false;
    }
    campo.remove();
    return copiou;
  }
}

botaoCopiar.addEventListener('click', async () => {
  const copiou = await copiarLink();
  feedbackApp.textContent = copiou
    ? 'Link copiado! Cole no Chrome (Android) ou no Safari (iPhone) pra instalar.'
    : 'Copie o link aqui de cima: vaiterforro.com.br/app.html';
});

if (navigator.share) {
  botaoCompartilhar.hidden = false;
  botaoCompartilhar.addEventListener('click', async () => {
    try {
      await navigator.share({
        title: 'Vai Ter Forró!',
        text: 'Instale o Vai Ter Forró! e saiba onde tem forró na Grande Vitória:',
        url: LINK_APP,
      });
    } catch {
      // Pessoa fechou o compartilhamento: nada a fazer.
    }
  });
}

window.addEventListener('pwa-instalado', () => {
  feedbackApp.textContent = 'Aplicativo instalado! Procure o ícone na sua tela inicial.';
});

atualizarPagina();
