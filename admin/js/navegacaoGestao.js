import {dependencias as deps} from './gestaoDependencias.js?v=menu-1';
import {acessosMenu,itensGestao} from './navegacaoModelo.js?v=lista-evento-1';
const menu=document.getElementById('menu-gestao');
let geracao=0,abaAtual=new URLSearchParams(location.search).get('aba')==='marca'?'marca':'local';
function paginaAtual(){const path=location.pathname;return path.endsWith('cadastros.html')?(abaAtual==='marca'?'marcas':'locais'):path.endsWith('listas.html')?'listas':path.endsWith('convites.html')?'gerentes':'eventos';}
function marcarAtual(){for(const a of menu.querySelectorAll('a')){if(a.dataset.secao===paginaAtual())a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
async function atualizar(){
 const atual=++geracao;menu.replaceChildren();menu.hidden=true;
 try{
  const user=await deps.obterUsuario();if(atual!==geracao||!user)return;
  const contexto=await deps.servico.carregarContexto();if(atual!==geracao)return;const permissoes=acessosMenu(contexto);
  const itens=itensGestao.filter(item=>permissoes[item.id]);if(!itens.length)return;
  for(const item of itens){const a=document.createElement('a');a.href=item.url;a.textContent=item.nome;a.dataset.secao=item.id;menu.append(a);}
  menu.hidden=false;marcarAtual();
 }catch{if(atual===geracao){const p=document.createElement('p');p.textContent='Não foi possível carregar o menu. Atualize a página para conferir seus acessos.';menu.append(p);menu.hidden=false;}}
}
window.addEventListener('gestao-aba',event=>{abaAtual=event.detail;marcarAtual();});
deps.observarSessao(()=>setTimeout(atualizar,0));window.addEventListener('pageshow',atualizar);atualizar();
