import { supabase } from '../../data/supabaseClient.js';
import { obterUsuarioAtual } from '../../services/authService.js';
import { abrirModalLogin } from '../../components/loginModal.js';

const $ = (id) => document.getElementById(id);
const formWrap = $('form-wrap');
const lista = $('sorteios-lista');
const form = $('form-sorteio');
const textoSeguro = (valor = '') => String(valor).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dataLocal = (valor) => new Date(valor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const dataInput = (valor) => { const d = new Date(valor); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
let editando = null;

$('criar-sorteio').addEventListener('click', async () => {
  if (!await obterUsuarioAtual()) return abrirModalLogin({ subtitulo: 'Entre para criar um sorteio.' });
  editando = null; form.reset(); formWrap.hidden = false; $('titulo').focus();
});
$('cancelar').addEventListener('click', () => { formWrap.hidden = true; form.reset(); editando = null; });

async function carregar() {
  const usuario = await obterUsuarioAtual();
  const [{ data: sorteios, error }, { data: minhas }, { data: perfis }] = await Promise.all([
    supabase.from('sorteios').select('id,criador_id,titulo,premio,condicoes,descricao,inicio,fim,criado_em,ganhador_id,sorteado_em').order('criado_em', { ascending: false }),
    usuario ? supabase.from('sorteio_participantes').select('sorteio_id').eq('usuario_id', usuario.id) : Promise.resolve({ data: [] }),
    Promise.resolve({ data: [] })
  ]);
  if (error) { lista.innerHTML = '<p class="sorteios-vazio">Não foi possível carregar os sorteios. Atualize a página e tente novamente.</p>'; return; }
  if (!sorteios?.length) { lista.innerHTML = '<p class="sorteios-vazio">Ainda não há sorteios publicados. Que tal criar o primeiro?</p>'; return; }
  const inscritos = new Set((minhas || []).map(x => x.sorteio_id));
  const nomes = new Map((perfis || []).map(p => [p.id, [p.nome, p.sobrenome].filter(Boolean).join(' ') || 'Participante']));
  const agora = Date.now();
  lista.innerHTML = sorteios.map(s => {
    const aberto = Date.parse(s.inicio) <= agora && Date.parse(s.fim) > agora;
    const status = aberto ? 'Participação aberta' : Date.parse(s.inicio) > agora ? 'Em breve' : 'Encerrado';
    const participacao = inscritos.has(s.id) ? '<button class="botao" disabled>Você está participando</button>' : aberto ? `<button class="botao botao-primario" data-participar="${s.id}">Participar do sorteio</button>` : '';
    const controle = usuario?.id === s.criador_id ? `<section class="sorteio-gerenciar"><p><strong>Gerenciamento:</strong> <span data-contagem="${s.id}">...</span></p><div class="sorteio-acoes"><button class="botao" data-editar="${s.id}" ${s.ganhador_id ? 'disabled' : ''}>Editar</button>${!aberto && !s.ganhador_id ? `<button class="botao botao-primario" data-sortear="${s.id}">Realizar sorteio</button>` : ''}</div><ul class="sorteio-participantes" data-lista="${s.id}"></ul>${s.ganhador_id ? `<p><strong>Ganhador:</strong> ${textoSeguro(nomes.get(s.ganhador_id) || 'Participante')} — sorteado em ${dataLocal(s.sorteado_em)}</p>` : ''}</section>` : '';
    return `<article class="sorteio-card" data-sorteio="${s.id}"><span class="sorteio-status">${status}</span><h2>${textoSeguro(s.titulo)}</h2><p><strong>Prêmio:</strong> ${textoSeguro(s.premio)}</p>${s.descricao ? `<p>${textoSeguro(s.descricao)}</p>` : ''}<p><strong>Condições:</strong> ${textoSeguro(s.condicoes)}</p><p class="sorteio-meta">De ${dataLocal(s.inicio)} a ${dataLocal(s.fim)}</p>${participacao}${controle}</article>`;
  }).join('');
  if (usuario) await Promise.all(sorteios.filter(s => s.criador_id === usuario.id).map(async s => {
    const { data, error: err } = await supabase.from('sorteio_participantes').select('usuario_id,criado_em').eq('sorteio_id', s.id).order('criado_em');
    const card = lista.querySelector(`[data-sorteio="${s.id}"]`);
    if (err) { card.querySelector('[data-contagem]').textContent = 'Não foi possível carregar'; return; }
    card.querySelector('[data-contagem]').textContent = `${data.length} ${data.length === 1 ? 'participante' : 'participantes'}`;
    const { data: dadosPerfis } = await supabase.rpc('perfis_publicos_por_ids', { ids: data.map(p => p.usuario_id) });
    for (const p of dadosPerfis || []) nomes.set(p.id, [p.nome, p.sobrenome].filter(Boolean).join(' ') || 'Participante');
    card.querySelector('[data-lista]').innerHTML = data.map(p => {
      const nome = nomes.get(p.usuario_id) || 'Participante';
      return `<li><a href="perfil.html?id=${encodeURIComponent(p.usuario_id)}">${textoSeguro(nome)}</a> <small>(abrir perfil)</small></li>`;
    }).join('') || '<li>Ainda sem participantes.</li>';
  }));
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const usuario = await obterUsuarioAtual();
  if (!usuario) return abrirModalLogin({ subtitulo: 'Entre para criar um sorteio.' });
  const inicio = new Date($('inicio').value), fim = new Date($('fim').value);
  if (!Number.isFinite(+inicio) || !Number.isFinite(+fim) || fim <= inicio) return alert('O encerramento precisa ser depois do início.');
  const submit = event.submitter; submit.disabled = true;
  const dados = { titulo: $('titulo').value.trim(), premio: $('premio').value.trim(), condicoes: $('condicoes').value.trim(), descricao: $('descricao').value.trim(), inicio: inicio.toISOString(), fim: fim.toISOString() };
  const resultado = editando
    ? await supabase.from('sorteios').update(dados).eq('id', editando).eq('criador_id', usuario.id)
    : await supabase.from('sorteios').insert({ ...dados, criador_id: usuario.id });
  submit.disabled = false;
  if (resultado.error) { alert('Não foi possível salvar: ' + resultado.error.message); return; }
  form.reset(); formWrap.hidden = true; editando = null; await carregar();
});

lista.addEventListener('click', async event => {
  const editar = event.target.closest('[data-editar]');
  if (editar) {
    const { data: s, error } = await supabase.from('sorteios').select('*').eq('id', editar.dataset.editar).single();
    const usuario = await obterUsuarioAtual();
    if (error || !s || s.criador_id !== usuario?.id || s.ganhador_id) return alert('Este sorteio não pode ser editado.');
    editando = s.id;
    for (const [campo, valor] of Object.entries({ titulo:s.titulo, premio:s.premio, condicoes:s.condicoes, descricao:s.descricao, inicio:dataInput(s.inicio), fim:dataInput(s.fim) })) $(campo).value = valor;
    formWrap.hidden = false; $('form-wrap').scrollIntoView({ behavior: 'smooth' }); return;
  }
  const sortear = event.target.closest('[data-sortear]');
  if (sortear) {
    const usuario = await obterUsuarioAtual();
    const { data: s } = await supabase.from('sorteios').select('criador_id,fim,ganhador_id').eq('id', sortear.dataset.sortear).single();
    if (!usuario || s?.criador_id !== usuario.id || Date.parse(s.fim) > Date.now() || s.ganhador_id) return alert('Este sorteio ainda não pode ser realizado.');
    const { data: inscritos, error } = await supabase.from('sorteio_participantes').select('usuario_id').eq('sorteio_id', sortear.dataset.sortear);
    if (error || !inscritos?.length) return alert('Não há participantes para sortear.');
    const indice = Math.floor(Math.random() * inscritos.length);
    const { error: salvar } = await supabase.from('sorteios').update({ ganhador_id: inscritos[indice].usuario_id, sorteado_em: new Date().toISOString() }).eq('id', sortear.dataset.sortear).eq('criador_id', usuario.id).is('ganhador_id', null);
    if (salvar) alert('Não foi possível registrar o resultado: ' + salvar.message); else await carregar();
    return;
  }
  const participar = event.target.closest('[data-participar]');
  if (!participar) return;
  const usuario = await obterUsuarioAtual();
  if (!usuario) return abrirModalLogin({ subtitulo: 'Entre para participar do sorteio.' });
  participar.disabled = true;
  const { error } = await supabase.from('sorteio_participantes').insert({ sorteio_id: participar.dataset.participar, usuario_id: usuario.id });
  if (error && error.code !== '23505') alert('Não foi possível registrar sua participação: ' + error.message);
  await carregar();
});

carregar();
