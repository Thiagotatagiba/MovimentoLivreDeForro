import {validarParaPublicar} from './editorModelo.js?v=professores-1';
import {rotuloTipoEntrada} from './entradaEvento.js?v=2';
const chavesEvento=new Set(['titulo','data','horario','dataTermino','horarioTermino','terminoEstimado','descricao','lineup','ingresso','imagemUrl','ativo','condicoesEspeciais']);
function conferirChaves(objeto,permitidas,caminho){
 for(const chave of Object.keys(objeto))if(!permitidas.has(chave))throw Error(`Campo não permitido em ${caminho}: ${chave}.`);
}
function textoOpcional(valor,campo){
 if(valor===undefined)return undefined;
 if(typeof valor!=='string')throw Error(`${campo} deve ser um texto.`);
 return valor.trim();
}
export function interpretarCodigoEvento(codigo){
 if(typeof codigo!=='string'||!codigo.trim())throw Error('Cole o JSON do evento.');
 if(codigo.length>50000)throw Error('O JSON passou do limite de 50 mil caracteres.');
 let entrada;try{entrada=JSON.parse(codigo);}catch{throw Error('JSON inválido. Copie somente o objeto JSON, sem cercas Markdown ou texto ao redor.');}
 if(!entrada||typeof entrada!=='object'||Array.isArray(entrada))throw Error('O JSON precisa ser um objeto de evento.');
 conferirChaves(entrada,chavesEvento,'evento');
 const conteudo={...conteudoNovoEvento(),condicoesEspeciais:[]};
 for(const campo of ['titulo','data','horario','dataTermino','horarioTermino','descricao','imagemUrl']){
  const valor=textoOpcional(entrada[campo],campo);if(valor!==undefined)conteudo[campo]=valor;
 }
 if(entrada.terminoEstimado!==undefined&&typeof entrada.terminoEstimado!=='boolean')throw Error('terminoEstimado deve ser true ou false.');
 conteudo.terminoEstimado=entrada.terminoEstimado===true;
 if(entrada.ativo!==undefined){if(typeof entrada.ativo!=='boolean')throw Error('ativo deve ser true ou false.');conteudo.ativo=entrada.ativo;}
 if(entrada.lineup!==undefined){
  if(!entrada.lineup||typeof entrada.lineup!=='object'||Array.isArray(entrada.lineup))throw Error('lineup deve ser um objeto com as listas bandas, djs e professores.');
  conferirChaves(entrada.lineup,new Set(['bandas','djs','professores']),'lineup');
  for(const campo of ['bandas','djs','professores']){
   const lista=entrada.lineup[campo];if(lista===undefined)continue;
   if(!Array.isArray(lista)||lista.some(item=>typeof item!=='string'||!item.trim()))throw Error(`lineup.${campo} deve ser uma lista de textos não vazios.`);
   conteudo.lineup[campo]=lista.map(item=>item.trim());
  }
 }
 if(entrada.ingresso!==undefined){
  if(!entrada.ingresso||typeof entrada.ingresso!=='object'||Array.isArray(entrada.ingresso))throw Error('ingresso deve ser um objeto.');
  conferirChaves(entrada.ingresso,new Set(['tipoEntrada','precoAPartirDe','link']),'ingresso');
  for(const campo of ['tipoEntrada','link']){const valor=textoOpcional(entrada.ingresso[campo],`ingresso.${campo}`);if(valor!==undefined)conteudo.ingresso[campo]=valor;}
  if(entrada.ingresso.precoAPartirDe!==undefined){
   const preco=entrada.ingresso.precoAPartirDe;
   if(preco!==null&&(typeof preco!=='number'||!Number.isFinite(preco)||preco<0))throw Error('ingresso.precoAPartirDe deve ser um número não negativo ou null.');
   conteudo.ingresso.precoAPartirDe=preco;
  }
 }
 if(entrada.condicoesEspeciais!==undefined){
  if(!Array.isArray(entrada.condicoesEspeciais))throw Error('condicoesEspeciais deve ser uma lista.');
  conteudo.condicoesEspeciais=entrada.condicoesEspeciais.map((item,i)=>{
   if(!item||typeof item!=='object'||Array.isArray(item))throw Error(`condicoesEspeciais[${i}] deve ser um objeto.`);
   conferirChaves(item,new Set(['tipo','descricao']),`condicoesEspeciais[${i}]`);
   if(!['aniversariante','outros'].includes(item.tipo))throw Error(`condicoesEspeciais[${i}].tipo deve ser aniversariante ou outros.`);
   if(typeof item.descricao!=='string'||!item.descricao.trim())throw Error(`condicoesEspeciais[${i}].descricao deve ser preenchida.`);
   return {tipo:item.tipo,descricao:item.descricao.trim()};
  });
 }
 validarImagemNova(conteudo.imagemUrl);
 return conteudo;
}
export function errosNovoEvento(c,localId){
 const erros=[];const add=(campo,mensagem)=>erros.push({campo,mensagem});
 if(!localId)add('local-novo','Escolha o local desta edição.');
 if(!String(c.titulo??'').trim())add('titulo','Informe o título do evento.');
 else if(c.titulo.length>200)add('titulo','Use até 200 caracteres no título.');
 const dataValida=d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'')&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const horaValida=h=>/^([01]\d|2[0-3]):[0-5]\d$/.test(h??'');
 for(const [campo,rotulo,validar] of [['data','a data de início',dataValida],['horario','o horário de início',horaValida],['dataTermino','a data de término',dataValida],['horarioTermino','o horário de término',horaValida]])if(!validar(c[campo]))add(campo,'Informe '+rotulo+' '+(campo.startsWith('data')?'válida.':'válido.'));
 if(dataValida(c.data)&&dataValida(c.dataTermino)&&horaValida(c.horario)&&horaValida(c.horarioTermino)&&c.dataTermino+'T'+c.horarioTermino<=c.data+'T'+c.horario)add('dataTermino','O término deve ser depois do início. Se o baile atravessa a meia-noite, escolha a data do dia seguinte.');
 if(c.ingresso?.precoAPartirDe!=null&&(!Number.isFinite(c.ingresso.precoAPartirDe)||c.ingresso.precoAPartirDe<0))add('preco','Informe um preço válido ou deixe em branco.');
 try{validarImagemNova(c.imagemUrl);}catch(error){add('imagem-url-nova',error.message);}
 return erros;
}
export function resumoNovoEvento({conteudo:c,marca,local}){
 const data=d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'')?d.split('-').reverse().join('/'):'Não informada';
 const inicio=data(c.data)+' às '+(c.horario||'—'),fim=data(c.dataTermino)+' às '+(c.horarioTermino||'—');
 let duracao='Informe início e término';
 if(!errosNovoEvento(c,'local').some(e=>['data','horario','dataTermino','horarioTermino'].includes(e.campo))){const minutos=(Date.parse(c.dataTermino+'T'+c.horarioTermino+':00Z')-Date.parse(c.data+'T'+c.horario+':00Z'))/60000;duracao=Math.floor(minutos/60)+'h'+(minutos%60?' '+minutos%60+'min':'');}
 const ingresso=c.ingresso??{},preco=ingresso.precoAPartirDe;
 return [['Evento',c.titulo?.trim()||'Título não informado'],['Marca',marca||'Não selecionada'],['Local',local||'Não selecionado'],['Início',inicio],['Término',fim],['Duração',duracao],['Atrações',[...(c.lineup?.bandas??[]),...(c.lineup?.djs??[])].join(' · ')||'Não informadas'],['Professores do aulão',(c.lineup?.professores??[]).join(' · ')||'Não informados'],['Ingresso',(rotuloTipoEntrada(ingresso.tipoEntrada)||'Tipo não informado')+(Number.isFinite(preco)?' · a partir de '+preco.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'')],['Link do ingresso',ingresso.link&&ingresso.link!=='em breve'?ingresso.link:'Não informado'],['Descrição',c.descricao?.trim()||'Não informada'],['Condições especiais',(c.condicoesEspeciais??[]).map(x=>(x.tipo==='aniversariante'?'Aniversariante':'Outros')+': '+x.descricao).join('\n')||'Não informadas'],['Imagem',c.imagemUrl||'Não informada'],['Após publicar',c.ativo?'Visível no catálogo':'Oculto do catálogo']];
}
export function conteudoNovoEvento(){return {titulo:'',data:'',horario:'',dataTermino:'',horarioTermino:'',
 terminoEstimado:true,descricao:'',lineup:{bandas:[],djs:[],professores:[]},ingresso:{tipoEntrada:'',precoAPartirDe:null,link:'em breve'},ativo:true};}
export function validarImagemNova(value){
 if(!value)return;
 let url;try{url=new URL(value);}catch{throw Error('Informe uma URL HTTPS válida para a imagem ou deixe em branco.');}
 if(url.protocol!=='https:'||url.username||url.password||value.length>2000||url.href.length>2000||/[\s\x00-\x1f\x7f]/.test(value))throw Error('Use uma URL HTTPS sem usuário ou senha para a imagem.');
 return url.href;
}
export function snapshotCriado(result){return {
 evento:{id:result.evento_id,id_legado:result.id_legado,slug:result.slug,marca_id:result.marca_id,local_id:result.local_id,estado_publicacao:'rascunho',versao_publicada_id:null,versao:null},
 rascunho:{conteudo:result.conteudo,revisao:result.revisao},conteudo:result.conteudo,revisao:result.revisao,
};}
export function criarNovoEvento({servico,novaChave=()=>crypto.randomUUID()}){
 let pendente=null,busy=false;
 return {async salvar({marcaId,localId,conteudo}){
  if(busy)throw Error('Aguarde a criação em andamento.');
  if(!marcaId||!localId)throw Error('Escolha a marca e o local desta edição.');
  validarParaPublicar(conteudo);validarImagemNova(conteudo.imagemUrl);
  const args={marcaId,localId,conteudo:structuredClone(conteudo)};
  if(args.conteudo.imagemUrl)args.conteudo.imagemUrl=validarImagemNova(args.conteudo.imagemUrl);
  const fingerprint=JSON.stringify(args);
  if(!pendente||pendente.fingerprint!==fingerprint)pendente={fingerprint,chave:novaChave()};
  busy=true;
  try{const result=await servico.criarEvento({...args,chave:pendente.chave});pendente=null;return snapshotCriado(result);}
  catch(error){if(error.codigo&&error.codigo!=='INDISPONIVEL')pendente=null;throw error;}
  finally{busy=false;}
 },limpar(){pendente=null;}};
}
