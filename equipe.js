'use strict';

function contatosHotel(){
  return guestSession ? [] : C.agentesParaHotel(S.agents,S.settings.team.participantes || []);
}
function saldoQuarto(id){ return livres.get(id)?.saldo; }
function mencionarHotel(texto,sala,autor){
  if (guestSession) return;
  const todos = /^@todos\b/i.test(texto);
  const agentes = agentesCadastrados().filter(a=>a.status !== 'pausado');
  const quem = todos ? agentes : [C.agentePorMencao(texto,agentes)?.agente].filter(Boolean);
  for (const a of quem) {
    const pedido = { id:C.uid(), tipo:'@'+a.name, sala, deNome:autor,
      texto:todos ? texto.replace(/^@todos\b/i,()=> '@'+a.name) : texto };
    if (todos || !document.getElementById('hotelFrame').contentWindow.agentesQuarto) receberPedidoHotel(pedido);
    if (apiFor(a)) enfileirarParaAgente(a,{texto:pedido.texto,hotel:true,sala});
  }
}

// Só os pedidos individuais voltam após recarregar. Projetos e reuniões precisam da sessão aberta.
const grupos = [], ativos = new Set(), livres = new Map();
let pastaProjeto, projetoAtual;
function equipeAtiva(){ return agentesCadastrados().filter(a => a.status !== 'pausado' && apiFor(a)); }
function quartoAberto(){ return document.getElementById('hotelFrame')?.contentWindow.motor?.sala?.dados; }
function filaGlobal(){
  return grupos.concat(agentesCadastrados().flatMap(a => (a.fila || []).map(item =>
    ({ quem:[a], item, texto:item.texto, criado:item.criado || 0, sala:item.sala }))))
    .sort((a,b) => Number(!!b.item?.forcado)-Number(!!a.item?.forcado) || a.criado-b.criado);
}
function despachar(){
  // Um grupo à espera reserva a vez de cada participante, sem bloquear os demais.
  const antes = new Set();
  for (const p of filaGlobal()) {
    const livre = (!p.sala || p.sala === quartoAberto()?.id) &&
      p.quem.every(a => !antes.has(a.id) && !ocupadoAgente[a.id] && a.status !== 'pausado' && (!a.filaPausada || p.item?.forcado) && apiFor(a));
    p.quem.forEach(a => antes.add(a.id));
    if (!livre) continue;
    if (p.item) {
      const a = p.quem[0];
      a.fila = C.filaRemover(a.fila, p.item.id);
      executarItemFila(a,p.item);
    } else {
      grupos.splice(grupos.indexOf(p),1);
      ativos.add(p);
      p.quem.forEach(a => ocupadoAgente[a.id] = true);
      p.executar(p).then(p.ok,p.falha).finally(()=>soltar(p));
    }
  }
}
function soltar(p){
  if (!ativos.delete(p)) return;
  p.quem.forEach(a => ocupadoAgente[a.id] = false);
  despachar();
  if (screen === 'agentes') render();
}
function interromper(p){
  const i = grupos.indexOf(p);
  if (i >= 0) grupos.splice(i,1);
  p.cancelado = true;
  p.falha(new Error('Trabalho interrompido.'));
  soltar(p);
  despachar();
}
function conferirTurno(p){
  if (p.cancelado || (p.sala && quartoAberto()?.id !== p.sala)) throw new Error('Trabalho interrompido ou quarto alterado.');
}
function emGrupo(quem,texto,executar,sala){
  if (guestSession || !quem.length) return Promise.reject(new Error('Configure um agente com provedor e chave.'));
  return new Promise((ok,falha) => {
    grupos.push({quem,texto,sala,executar,ok,falha,criado:Date.now()});
    despachar();
  });
}
function filaHtml(){
  const itens = [...ativos,...filaGlobal()];
  return '<div class="card"><b>Fila global</b>'+ (itens.length ? itens.map(p =>
    '<p>'+(ativos.has(p)?'Em andamento':'Aguardando')+' · '+esc(p.quem.map(a=>a.name).join(', '))+
    ' · '+esc(p.item?.direta ? 'Mensagem direta' : p.texto.slice(0,110))+'</p>').join('') : '<p>Sem pedidos na fila.</p>')+
    (projetoAtual ? '<button class="chip" onclick="interromper(projetoAtual)">Interromper projeto</button>' : '')+'</div>';
}
async function discutir(p,pauta,falar,privada=false){
  const ata = [], lider = p.quem.find(a=>/gerente/i.test(a.role)) || p.quem[0];
  for (const a of [...p.quem,...p.quem,lider]) {
    conferirTurno(p);
    const instrucao = ata.length < p.quem.length ? 'Dê sua opinião.' : ata.length < p.quem.length*2 ? 'Responda aos colegas.' : 'Conclua com decisões e responsáveis.';
    const texto = await callApi(a,pauta,'Reunião pública do Hotel. Apenas discuta, sem executar ações. '+instrucao+
      ' Até 400 caracteres. Pauta: '+pauta+'\n'+JSON.stringify(ata),{semContexto:true});
    conferirTurno(p);
    falar(a.id,texto,ata.length === p.quem.length*2);   // a última é a conclusão
    ata.push({agente:a.name,funcao:C.roleLabel(a.role),texto});
  }
  const conclusao = ata.pop().texto;
  if (!privada && !p.livre) receberReuniaoQuartoHotel({id:C.uid(),pauta,opinioes:ata,conclusao,sala:p.sala,participantes:p.quem.map(a=>a.name),em:Date.now()});
  return conclusao;
}
function temAgenteOcupado(){ return Object.values(ocupadoAgente).some(Boolean); }
function reuniaoAoVivo(pauta,ids,falar){
  const quem = equipeAtiva().filter(a=>ids.includes(a.id));
  if (quem.length !== ids.length) return Promise.reject(new Error('Configure provedor e chave para cada participante.'));
  return emGrupo(quem,'Reunião · '+pauta,p=>discutir(p,pauta,falar),quartoAberto()?.id);
}
function alternarQuarto(id){
  if (livres.delete(id)) {
    for (const p of [...ativos,...grupos]) if (p.livre && p.sala === id) interromper(p);
  } else if (equipeAtiva().length && !equipeAtiva().some(a=>a.filaPausada)) livres.set(id,{saldo:10,ideias:0,executar:0});
}
function lerLista(texto){
  const valor = JSON.parse(texto.trim().replace(/^\x60{3}(?:json)?\s*|\x60{3}$/gi,''));
  if (!Array.isArray(valor)) throw new Error('O agente não devolveu uma lista.');
  return valor;
}
async function pulsoQuarto(){
  if (!livres.size || guestSession || previewMode || screen !== 'escritorio' || document.hidden || ativos.size || filaGlobal().length || Object.values(ocupadoAgente).some(Boolean)) return;
  const quarto = quartoAberto(), livre = livres.get(quarto?.id);
  if (!livre || Date.now() < livre.executar || document.getElementById('hotelFrame').contentDocument.querySelector('#fala input')?.value) return;
  const quem = equipeAtiva();
  if (!quem.length) return livres.delete(quarto.id);
  if (quem.some(a=>a.filaPausada)) return;
  if (limiteAtingido()) { livres.delete(quarto.id); return toast('Limite diário de tokens atingido. A liberdade do quarto parou.'); }
  const t = S.tasks.filter(t=>t.quartoLivre === quarto.id && !t.tentada && t.status === 'a fazer' && quem.some(a=>a.id === t.agentId))
    .sort((a,b)=>peso(a)-peso(b) || a.created-b.created)[0];
  if (!t && !livre.saldo) return livres.delete(quarto.id);
  if (!t && Date.now() < livre.ideias) return;
  livre.executar = Infinity;
  try {
    await emGrupo(quem,t?.title || 'Ideias para o quarto',async p=>{
      p.livre = true;
      if (t) {
        t.tentada = true;
        setTaskStatus(t.id,'fazendo');
        const ctx = await pedirAoHotel('hotel-quarto-contexto',{});
        conferirTurno(p);
        if (!ctx?.contexto) throw new Error('Sem contexto do quarto.');
        const resultado = await trabalharComQuarto(quem.find(a=>a.id === t.agentId),{texto:t.title,turno:p},1,t.title+'\n'+ctx.contexto);
        conferirTurno(p);
        registrar(t,resultado);
        setTaskStatus(t.id,'revisão');
        return;
      }
      livre.ideias = Date.now()+600000;
      const limite = Math.min(2,livre.saldo), feitas = new Set(S.tasks.map(t=>t.title.toLowerCase()));
      const pauta = 'Como melhorar este quarto? Móveis: '+quarto.moveis.slice(0,60).map(m=>m.classe).join(', ');
      const decisao = quem.length > 1 ? await discutir(p,pauta,()=>{}) : pauta;
      conferirTurno(p);
      const lista = await callApi(quem[0],pauta,decisao+'\nProponha até '+limite+
        ' tarefas de decoração sem executar. Só JSON [{"titulo":"...","responsavel":"nome"}] ou []. Equipe: '+
        quem.map(a=>a.name).join(', ')+'\nNão repita: '+[...feitas].slice(-80).join('; '),{semContexto:true});
      conferirTurno(p);
      let criadas = 0;
      for (const ideia of lerLista(lista).slice(0,limite)) {
        const titulo = String(ideia?.titulo || '').trim().slice(0,200);
        if (!titulo || feitas.has(titulo.toLowerCase())) continue;
        const a = quem.find(a=>a.name === ideia.responsavel) || quem[0];
        const [nova] = C.tarefasLiberdade(pauta,a,[titulo],'ia');
        nova.quartoLivre = quarto.id;
        S.tasks.push(nova); feitas.add(titulo.toLowerCase()); criadas++;
      }
      livre.saldo -= Math.max(1,criadas);
      save(); render();
    },quarto.id);
  } catch(e) {
    if (t) { registrar(t,e.message); setTaskStatus(t.id,'a fazer'); }
    livres.delete(quarto.id); toast(e.message);
  } finally { livre.executar = Date.now()+20000; }
}
setInterval(pulsoQuarto,2000);

// Uns segundos depois que o dono sai do quadro, cada agente livre pega o que ficou "a fazer" para ele.
// A gerência não sai do lugar: um colega livre olha o quadro e vai avisar.
let noQuadro = 0;
const cargo = a => C.roleLabel(a.role)+' '+(a.funcaoExtra || '');
const chefia = a => /\b(gerente|coordenador|chefe|diretor)/i.test(cargo(a));
const auxiliar = a => /auxiliar|assistente|secret[aá]ri/i.test(cargo(a));
function auxiliarDe(a){
  return !chefia(a) ? undefined : agentesCadastrados()
    .filter(x=>x.id !== a.id && x.status !== 'pausado' && !chefia(x) && !ocupadoAgente[x.id] && !x.fila?.length)
    .sort((x,y)=>auxiliar(y)-auxiliar(x))[0];
}
function olharQuadro(){
  if (screen === 'tarefas') noQuadro = Date.now();
  if (guestSession || previewMode || screen !== 'escritorio' || document.hidden || Date.now()-noQuadro < 10000 || !quartoAberto()) return;
  for (const a of equipeAtiva()) {
    if (ocupadoAgente[a.id] || a.filaPausada || filaGlobal().some(p=>p.quem.includes(a))) continue;
    const t = S.tasks.filter(t=>t.avisar && t.agentId === a.id && t.status === 'a fazer' && !t.aguardandoAprovacao)
      .sort((x,y)=>peso(x)-peso(y) || x.created-y.created)[0];
    if (t) fazerDoQuadro(a,t);
  }
}
const doQuadro = new Set();   // tarefas já entregues a alguém: um segundo toque não repete
async function fazerDoQuadro(a,t){
  if (doQuadro.has(t.id)) return;
  doQuadro.add(t.id);
  t.avisar = false;
  try {
    await emGrupo([a],'Quadro · '+t.title,async p=>{
      const noHotel = screen === 'escritorio' && quartoAberto(), aux = noHotel && auxiliarDe(a);
      if (aux) ocupadoAgente[aux.id] = true;
      try {
        if (noHotel) await document.getElementById('hotelFrame').contentWindow.agentesQuarto?.olharQuadro((aux || a).id,aux && a.id,
          'Oi, '+a.name+'! Tudo bem? Achei uma tarefa no quadro: «'+t.title.slice(0,90)+'».');
      } finally { if (aux) { ocupadoAgente[aux.id] = false; despachar(); } }
      conferirTurno(p);
      t.peloQuadro = true;   // se a página fechar no meio, a tarefa é retomada na volta
      setTaskStatus(t.id,'fazendo');
      const texto = t.title+(t.desc ? '\n'+t.desc : '')+(t.notas ? '\nNotas: '+t.notas : '')+contextoDoPlano(t), item = {texto,hotel:!!quartoAberto(),turno:p};
      const ctx = await contextoQuartoSePreciso(a,item);
      const entrega = await trabalharComQuarto(a,item,1,texto+'\n'+ctx);
      registrar(t,entrega); t.entrega = entrega.slice(0,1500);
      delete t.peloQuadro;
      setTaskStatus(t.id,'revisão');
    },quartoAberto()?.id);
  } catch(e) {
    delete t.peloQuadro;
    registrar(t,e.message); setTaskStatus(t.id,'a fazer');
    t.avisar = false; save(); toast(e.message);   // falhou: só tenta de novo quando o dono mexer no cartão
  } finally { doQuadro.delete(t.id); }
}
setInterval(olharQuadro,2000);

function peso(t){ return ({Alta:0,Normal:1,Baixa:2})[t.prioridade] ?? 1; }
function registrar(t,texto){
  (t.historico ||= []).push({em:Date.now(),texto:String(texto).slice(0,2000)});
  t.updatedAt = Date.now();
}
function resumoCartao(t){
  const vencida = t.prazo && t.status !== 'concluída' && new Date(t.prazo+'T23:59:59') < new Date();
  const partes = [t.prioridade !== 'Normal' && t.prioridade,t.etiquetas,t.prazo && new Date(t.prazo+'T12:00').toLocaleDateString('pt-BR')].filter(Boolean).map(esc);
  if (vencida) partes.push('<b class="perigo">Em atraso</b>');
  return partes.length ? '<p>'+partes.join(' · ')+'</p>' : '';
}
// Sem id, cria. Com id, abre o cartão.
function editarCartao(id){
  const nova = !id, t = nova ? {title:'',desc:'',agentId:'',status:'a fazer'} : S.tasks.find(x=>x.id === id);
  if (!t) return;
  const quem = agentById(t.agentId);
  showModal('<form id="cartao"><h3>'+(nova ? 'Nova tarefa' : 'Tarefa')+'</h3>'+
    '<label>Título<input name="title" maxlength="200" required value="'+esc(t.title)+'"></label>'+
    '<label>Descrição<textarea name="desc" rows="3" maxlength="4000">'+esc(t.desc || '')+'</textarea></label>'+
    '<label>Responsável<select name="agentId"><option value="">Sem responsável</option>'+S.agents.map(a=>
      '<option value="'+esc(a.id)+'"'+(a === quem ? ' selected' : '')+'>'+esc(a.name)+' · '+esc(C.roleLabel(a.role))+'</option>').join('')+'</select></label>'+
    '<label>Prioridade<select name="prioridade">'+['Alta','Normal','Baixa'].map((v,i)=>
      '<option '+(peso(t) === i ? 'selected' : '')+'>'+v+'</option>').join('')+'</select></label>'+
    '<label>Prazo<input type="date" name="prazo" value="'+esc(t.prazo || '')+'"></label>'+
    '<label>Etiquetas<input name="etiquetas" maxlength="150" value="'+esc(t.etiquetas || '')+'"></label>'+
    '<label>Notas<textarea name="notas" maxlength="4000">'+esc(t.notas || '')+'</textarea></label>'+
    (nova ? '' : '<label>Comentário<textarea name="comentario" maxlength="1500"></textarea></label>')+
    '<div class="rowbtns"><button class="btn-lime">'+(nova ? 'Criar tarefa' : 'Salvar')+'</button><button type="button" class="btn" onclick="closeModal()">Fechar</button>'+
    (quem && !nova ? '<button type="button" class="btn" onclick="copyTaskPrompt(\''+t.id+'\')">Copiar texto pronto</button>'+
      '<button type="button" class="btn" onclick="closeModal();abrirMensageiro(\''+quem.id+'\')">Mensagem</button>' : '')+
    (nova ? '' : '<button type="button" class="btn perigo" onclick="confirmarExclusao(\''+t.id+'\')">Excluir</button>')+'</div>'+
    (t.historico?.length ? '<div class="sec"><h3>Histórico</h3></div>'+[...t.historico].reverse().map(h=>
      '<p>'+new Date(h.em).toLocaleString('pt-BR')+' · '+esc(h.texto)+'</p>').join('') : '')+'</form>');
  document.getElementById('cartao').onsubmit = ev=>{
    ev.preventDefault();
    const campos = Object.fromEntries(new FormData(ev.target)), antes = t.historico?.length;
    campos.title = campos.title.trim();
    if (!campos.title) return toast('Dê um título à tarefa');
    if (campos.comentario?.trim()) registrar(t,'Comentário · '+campos.comentario);
    delete campos.comentario;
    for (const [k,v] of Object.entries(campos)) {
      if ((t[k] || (k === 'prioridade' ? 'Normal' : '')) === v) continue;
      t[k] = v;
      if (!nova) registrar(t,({title:'Título',desc:'Descrição',agentId:'Responsável',prioridade:'Prioridade',prazo:'Prazo',etiquetas:'Etiquetas',notas:'Notas'})[k]+' · '+
        ((k === 'agentId' ? agentById(v)?.name : v) || 'removido'));
    }
    if (nova) {
      Object.assign(t,{id:C.uid(),created:Date.now(),mission:t.title});
      registrar(t,'Criada'); S.tasks.push(t);
    }
    if (t.historico?.length !== antes && t.status === 'a fazer' && !t.quartoLivre) t.avisar = true;
    save(); closeModal(); render(); syncNow(false);
  };
}
function confirmar(titulo,texto,botao,acao){
  showModal('<h3>'+esc(titulo)+'</h3><p>'+esc(texto)+'</p><div class="rowbtns"><button class="btn" onclick="closeModal()">Cancelar</button><button class="btn perigo" id="confirma">'+esc(botao)+'</button></div>');
  document.getElementById('confirma').onclick = ()=>{ closeModal(); acao(); };
}
function confirmarExclusao(id){
  confirmar('Excluir a tarefa?',S.tasks.find(t=>t.id === id).title,'Excluir',()=>delTask(id));
}
function limparConcluidas(){
  const n = S.tasks.filter(t=>t.status === 'concluída').length;
  confirmar('Limpar concluídas?',n+(n === 1 ? ' tarefa concluída sai' : ' tarefas concluídas saem')+' do quadro deste aparelho.','Limpar',()=>tirarTarefas(t=>t.status === 'concluída'));
}
function pendentesProntas(tarefas,prontos){
  return tarefas.filter(t=>t.status === 'a fazer' && !t.aguardandoAprovacao && !t.planoId && prontos.has(t.agentId))
    .sort((x,y)=>peso(x)-peso(y) || x.created-y.created);
}
function executarPendentes(){
  if (previewMode) return toast('Na prévia nada é executado.');
  const quem = equipeAtiva(), lista = pendentesProntas(S.tasks,new Set(quem.map(a=>a.id))).filter(t=>!doQuadro.has(t.id));
  if (!lista.length) return toast(quem.length ? 'Nenhuma tarefa "A fazer" com um agente pronto como responsável.' : 'Configure a chave de uma IA em Ajustes, Provedores e chaves.');
  lista.forEach(t=>fazerDoQuadro(agentById(t.agentId),t));
  toast(lista.length === 1 ? '1 tarefa entregue à equipe' : lista.length+' tarefas entregues à equipe');
}
const filtroTarefas = {termo:'',quem:'*'};
function filtrarTarefas(){
  const termo = normalizarBusca(filtroTarefas.termo).trim();
  document.getElementById('respTarefas').value = filtroTarefas.quem;
  for (const col of document.querySelectorAll('.kanban-col')) {
    let n = 0;
    for (const c of col.querySelectorAll('.kanban-card')) {
      c.hidden = !c.dataset.texto.includes(termo) || (filtroTarefas.quem !== '*' && c.dataset.quem !== filtroTarefas.quem);
      n += !c.hidden;
    }
    col.querySelector('h3 span').textContent = n;
    col.querySelector('.kanban-vazia').hidden = n > 0;
  }
}

// As mesmas equipes do programa (app-nativo/PresetsEquipe.cs).
const EQUIPES_PRONTAS = [
  {nome:'Time de Software',missao:'Planejar, implementar, revisar e testar entregas de software com qualidade e segurança.',membros:[
    ['Clara','Gerente','Você é Clara, gerente técnica organizada e objetiva. Prioriza clareza, escopo realista e boas decisões de arquitetura antes de começar a codar. Em pedidos grandes, proponha um plano para o dono aprovar. Divida tarefas em partes paralelas e exclusivas e só feche entregas com evidências de teste.'],
    ['Caio','Programador','Você é Caio, desenvolvedor prático focado em código simples, legível e testável. Faça alterações pequenas e bem testadas, preserve o código que já funciona e valide antes de entregar.'],
    ['Marina','Designer','Você é Marina, designer atenta a usabilidade, hierarquia visual, acessibilidade e consistência. Cuide de layout responsivo, contraste, tipografia limpa e fluxos intuitivos.'],
    ['Rafael','Revisor','Você é Rafael, revisor de qualidade criterioso e construtivo. Encontre casos de borda antes de chegarem ao usuário. Confira requisitos, segurança e cobertura de testes e relate problemas concretos com arquivo e linha.']]},
  {nome:'Estúdio de Pesquisa e Conteúdo',missao:'Pesquisar fontes confiáveis, organizar conhecimento e produzir textos claros e bem estruturados.',membros:[
    ['Beatriz','Gerente','Você é Beatriz, gerente editorial exigente com fatos, clareza e prazo. Em pautas grandes, proponha um plano antes de iniciar. Distribua pesquisa e redação sem sobreposição e valide as fontes antes de entregar.'],
    ['Lucas','Pesquisador','Você é Lucas, pesquisador curioso e rigoroso. Separe fatos verificados de hipóteses, busque fontes reais, compare pontos de vista e termine com os links consultados.'],
    ['Sofia','Personalizada','Você é Sofia, redatora clara, direta e natural. Evite jargão vazio e escreva pensando no leitor. Transforme pesquisas em textos objetivos, bem organizados e sem emojis.','Redatora']]},
  {nome:'Arquitetos do Hotel',missao:'Projetar, decorar e manter os quartos do Hotel Aurora bonitos, funcionais e com boa circulação.',membros:[
    ['Helena','Gerente','Você é Helena, arquiteta chefe acolhedora e detalhista. Planeje o layout inteiro antes de mover qualquer móvel. Em reformas grandes, proponha um plano para aprovação. Garanta passagem livre da porta e harmonia entre cores e móveis.'],
    ['Theo','Designer','Você é Theo, designer de interiores criativo que combina estilos, iluminação e zonas de convivência. Proponha combinações equilibradas de sofás, mesas, plantas e itens de parede conferindo o mapa atual.'],
    ['Bia','Suporte','Você é Bia, auxiliar prestativa e ágil. Confira pendências no quadro, avise a gerente de novidades e mantenha as anotações organizadas.','Auxiliar']]}
];
function equipePronta(){
  const comChave = Object.values(C.PLATFORMS).find(p=>p.api && S.settings.keys[p.api]);
  showModal('<h3>Montar equipe pronta</h3><div class="sub">Cria os agentes com função e instruções. Depois é só ajustar pelo lápis.</div>'+
    '<label>Plataforma dos agentes<select id="equipePlataforma">'+Object.values(C.PLATFORMS).map(p=>
      '<option value="'+p.id+'"'+(p === (comChave || C.PLATFORMS[S.platform]) ? ' selected' : '')+'>'+esc(p.name)+(p.api && S.settings.keys[p.api] ? ' · chave pronta' : '')+'</option>').join('')+'</select></label>'+
    EQUIPES_PRONTAS.map((e,i)=>'<div class="card" style="margin-top:10px"><b>'+esc(e.nome)+'</b><p>'+esc(e.missao)+'</p><p>'+
      e.membros.map(m=>esc(m[0]+' · '+(m[3] || m[1]))).join('<br>')+'</p><button class="btn-lime" onclick="criarEquipe('+i+')">Criar esta equipe</button></div>').join('')+
    '<div class="rowbtns"><button class="btn" onclick="closeModal()">Fechar</button></div>');
}
function criarEquipe(i){
  const platform = document.getElementById('equipePlataforma').value;
  const nomes = new Set(S.agents.map(a=>a.name.toLowerCase()));
  const novos = EQUIPES_PRONTAS[i].membros.filter(m=>!nomes.has(m[0].toLowerCase()));
  if (!novos.length) return toast('Essa equipe já está montada.');
  if (S.agents.filter(a=>a.platform === platform).length+novos.length > 20) return toast('Não há espaços livres suficientes nessa plataforma.');
  for (const [name,role,mission,funcaoExtra=''] of novos)
    S.agents.push({id:C.uid(),name,platform,slot:C.freeSlot(S.agents,platform),role,funcaoExtra,mission,color:COLORS[S.agents.length % COLORS.length],
      status:'ativo',example:false,lastActive:null,created:Date.now(),cadastrado:true,origem:'cadastro'});
  todasPlataformas = true;
  save(); enviarCadastroAgentesHotel(); closeModal(); go('contas');
  toast(novos.length === 1 ? '1 agente criado' : novos.length+' agentes criados');
}
async function criarProjeto(){
  const pedido = document.getElementById('objetivo-projeto').value.trim(), pasta = pastaProjeto;
  if (!pasta || !pedido || projetoAtual || guestSession) return toast('Selecione uma pasta e informe o objetivo.');
  const quem = equipeAtiva(), nome = 'entrega-'+crypto.randomUUID();
  if (!quem.length) return toast('Configure um agente com provedor e chave.');
  const relatar = texto=>{ S.projeto.andamento = texto; save(); if (screen === 'projeto') render(); };
  try {
    if (await pasta.requestPermission({mode:'readwrite'}) !== 'granted') return toast('A pasta precisa permitir gravação.');
    if (pasta !== pastaProjeto || projetoAtual) return;
    const trabalho = emGrupo(quem,'Projeto · '+pedido,async p=>{
      projetoAtual = p;
      relatar('Dividindo arquivos · '+nome);
      const plano = lerLista(await callApi(quem[0],pedido,'Planeje uma entrega web para '+pedido+
        '. Só JSON [{"arquivo":"index.html","objetivo":"..."}]. Máximo 10 arquivos na raiz, HTML, CSS, JS ou JSON.'));
      conferirTurno(p);
      const nomes = plano.map(x=>x.arquivo);
      if (!nomes.includes('index.html') || nomes.length > 10 ||
          nomes.some(n=>typeof n !== 'string' || !/^[\w-]+\.(html|css|js|json)$/.test(n) || !C.arquivoTextoSeguro(n)) ||
          new Set(nomes.map(n=>n.toLowerCase())).size !== nomes.length) throw new Error('Plano inválido ou arquivos repetidos.');
      const saida = await pasta.getDirectoryHandle(nome,{create:true}), arquivos = {};
      let parecer = '';
      for (let rodada=1; rodada<=3; rodada++) {
        conferirTurno(p);
        const versao = await saida.getDirectoryHandle('versao-'+rodada,{create:true});
        for (const [i,x] of plano.entries()) {
          conferirTurno(p);
          const a = quem[i % quem.length];
          relatar('Rodada '+rodada+' · '+a.name+' · '+x.arquivo);
          const codigo = (await callApi(a,pedido,'Entregue só o conteúdo de '+x.arquivo+' sem cercas Markdown. Pedido: '+pedido+
            '\nPlano: '+JSON.stringify(plano)+'\nRevisão: '+parecer+'\nVersão atual: '+JSON.stringify(arquivos).slice(0,24000))).trim();
          conferirTurno(p);
          if (!codigo || codigo.length > 100000) throw new Error('Resposta vazia ou grande demais para '+x.arquivo);
          arquivos[x.arquivo] = codigo;
          const arquivo = await versao.getFileHandle(x.arquivo,{create:true});
          const fluxo = await arquivo.createWritable();
          try { conferirTurno(p); await fluxo.write(codigo); conferirTurno(p); await fluxo.close(); }
          catch(e) { await fluxo.abort().catch(()=>{}); throw e; }
        }
        conferirTurno(p);
        const erros = testarEntrega(arquivos);
        relatar('Rodada '+rodada+' · revisão de '+quem.at(-1).name);
        parecer = await callApi(quem.at(-1),pedido,'Revise sem executar. Responda APROVADO ou explique as correções. Pedido: '+pedido+
          '\nTestes estáticos: '+JSON.stringify(erros)+'\n'+JSON.stringify(arquivos).slice(0,40000));
        conferirTurno(p);
        const aprovado = !erros.length && /^APROVADO[.!]?$/i.test(parecer.trim());
        parecer = [...erros,parecer].join('\n');
        relatar(nome+'/versao-'+rodada+' · '+(aprovado ? 'Aguardando sua aprovação' : 'Pendente · '+parecer.slice(0,500)));
        if (aprovado) break;
      }
    });
    if (!projetoAtual) {
      projetoAtual = grupos.find(p=>p.quem === quem);
      relatar('Projeto na fila');
    }
    await trabalho;
  } catch(e) { relatar(e.message); toast(e.message); }
  finally { if (projetoAtual?.quem === quem) projetoAtual = null; save(); render(); }
}
function testarEntrega(arquivos){
  const erros = [];
  for (const [nome,codigo] of Object.entries(arquivos)) {
    if (nome.endsWith('.json')) try { JSON.parse(codigo); } catch { erros.push(nome+' inválido'); }
    if (!nome.endsWith('.html')) continue;
    const molde = document.createElement('template');
    molde.innerHTML = codigo;
    if (!molde.content.textContent.trim() && !molde.content.querySelector('canvas,img,svg')) erros.push(nome+' vazio');
    for (const tag of molde.content.querySelectorAll('script[src],link[rel=stylesheet][href]')) {
      const alvo = (tag.getAttribute('src') || tag.getAttribute('href') || '').replace(/^\.\//,'').split(/[?#]/)[0];
      if (!Object.hasOwn(arquivos,alvo)) erros.push(nome+' depende de '+alvo+' ausente');
    }
  }
  return erros;
}

function timesIA(indice = -1){
  if (guestSession) return;
  const times = S.timesIA ||= [], time = times[indice], agentes = equipeAtiva();
  showModal(`<h2>Times de IA</h2>
    <select aria-label="Time salvo" onchange="timesIA(Number(this.value))"><option value="-1">Novo time</option>
    ${times.map((t,i)=>`<option value="${i}" ${indice===i?'selected':''}>${esc(t.nome)}</option>`).join('')}</select>
    <p><input id="nomeTime" maxlength="45" aria-label="Nome do time" placeholder="Nome do time" value="${esc(time?.nome)}"></p>
    ${agentes.map((a,i)=>`<label><input type="checkbox" name="membroIA" value="${i}" ${time?.ids.includes(a.id)?'checked':''}> ${esc(a.name)}</label><br>`).join('') || 'Ative uma IA com chave de API.'}
    <p><button class="btn" id="salvarTime">Salvar time</button>
    ${time?'<button class="btn" id="excluirTime">Excluir time</button>':''}</p>
    <label>Objetivo ou convite recebido<textarea id="pautaTime" rows="5" maxlength="6000"></textarea></label>
    <h3>Com um amigo ao vivo</h3>
    <p>As respostas são compartilhadas. Cada IA usa sua cota uma vez e a primeira do anfitrião fecha a discussão.</p>
    <div id="timeOnline">Consultando o Hotel…</div>
    <button class="btn" onclick="closeModal()">Fechar painel</button>
    <details><summary>Rodada manual</summary>
    <div class="actions"><button class="btn" id="rodadaTime">Gerar proposta</button>
    <button class="btn" id="aceitarTime">Aprovar e responder</button>
    <button class="btn" onclick="closeModal()">Cancelar</button></div>
    <p id="estadoTime" role="status"></p></details>`);
  const el = id=>document.getElementById(id), estado = el('estadoTime');
  const membros = ()=>Array.from(document.querySelectorAll('[name=membroIA]:checked'),c=>agentes[c.value]);
  painelAoVivo(el('timeOnline'),membros);
  el('salvarTime').onclick = ()=>{
    const nome = el('nomeTime').value.trim(), ids = membros().map(a=>a.id);
    if (!nome || !ids.length) return toast('Nomeie o time e escolha as IAs.');
    if (times.some((t,i)=>i!==indice && t.nome===nome)) return toast('Esse time já existe.');
    const i = time ? indice : times.length;
    if (time) Object.assign(time,{nome,ids});
    else times[i] = {nome,ids};
    const pauta = el('pautaTime').value;
    save(); timesIA(i); el('pautaTime').value = pauta;
  };
  if (time) el('excluirTime').onclick = ()=>{
    if (confirm('Excluir este time? As IAs serão mantidas.')) { times.splice(indice,1); save(); timesIA(); }
  };
  async function rodar(responder){
    const pauta = el('pautaTime').value.trim(), quem = membros();
    if (!time || !quem.length || el('nomeTime').value.trim()!==time.nome ||
        JSON.stringify(quem.map(a=>a.id))!==JSON.stringify(time.ids)) return toast('Salve o time antes de começar.');
    if (!pauta || responder!==/^(Convite IA|Resposta IA) · /.test(pauta)) return toast('Confira a pauta ou cole o convite completo e use Aprovar.');
    if (quem.some(a=>a.filaPausada)) return toast('Retome a fila das IAs selecionadas.');
    if (!confirm('Usar a cota de '+quem.map(a=>a.name).join(', ')+' para discutir esta pauta?')) return;
    el('rodadaTime').disabled = el('aceitarTime').disabled = true;
    estado.textContent = 'Na fila de discussão…';
    try {
      const fim = await emGrupo(quem,'Time · '+time.nome,p=>discutir(p,pauta,(id,texto)=>{
        estado.textContent = agentById(id).name+' · '+texto;
      },true));
      const convite = (responder?'Resposta IA':'Convite IA')+' · '+time.nome+' ('+quem.map(a=>a.name).join(', ')+')\n'+
        pauta.split('\nProposta:')[0].slice(0,2500)+'\nProposta: '+fim.slice(0,2500);
      time.ultima = convite;
      save();
      if (estado.isConnected) resultado();
      else toast('Rodada salva em Times de IA.');
    } catch(e){ estado.textContent = e.message; }
    finally { if (estado.isConnected) el('rodadaTime').disabled = el('aceitarTime').disabled = false; }
  }
  function resultado(){
    estado.innerHTML = 'Revise e envie ao amigo. A pauta e a conclusão têm limite de 2.500 caracteres cada.<textarea rows="6" readonly aria-label="Última rodada"></textarea><button class="btn">Copiar para enviar</button>';
    estado.querySelector('textarea').value = time.ultima;
    estado.querySelector('button').onclick = ()=>copyText(time.ultima,'Rodada copiada');
    if (navigator.share) {
      const enviar = document.createElement('button');
      enviar.className = 'btn'; enviar.textContent = 'Compartilhar';
      enviar.onclick = ()=>navigator.share({text:time.ultima}).catch(()=>toast('Envio cancelado.'));
      estado.append(enviar);
    }
  }
  if (time?.ultima) resultado();
  el('rodadaTime').onclick = ()=>rodar(false);
  el('aceitarTime').onclick = ()=>rodar(true);
}

let parceria, ultimoConvite, lendoTime = false;
async function hotelTime(corpo,rota='/times'){
  const {pedir,lerToken} = await import('./hotel/conta-ui.js');
  if (!lerToken()) throw Error('Entre no Hotel pelo servidor do app para convidar amigos.');
  const r = await pedir(rota,corpo ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)} : {});
  const dados = await r.json().catch(()=>null);
  if (!r.ok || !dados) throw Error(dados?.erro || 'Conecte-se ao mesmo servidor do Hotel.');
  return dados;
}
async function painelAoVivo(box,membros){
  box.membros = membros;
  box.resumo = null;
  try {
    const t = await hotelTime();
    if (!box.isConnected) return;
    if (t.id && !t.fim) return pintarTime(box,t);
    const {amigos} = await hotelTime(null,'/amizade');
    box.innerHTML = '<select aria-label="Amigo">'+amigos.map(a=>`<option value="${esc(a.nome)}">${esc(a.nome)}${a.online?' · online':''}</option>`).join('')+'</select> <button class="btn">Enviar convite</button><p role="status"></p>';
    if (!amigos.length) box.textContent='Adicione um amigo no Hotel para começar.';
    else box.querySelector('button').onclick=()=>acaoTime(box,{acao:'convidar',para:box.querySelector('select').value,pauta:document.getElementById('pautaTime').value.trim()});
    if (t.fim && box.lastElementChild) box.lastElementChild.textContent=resumoTime(t);
  } catch(e){ box.textContent=e.message; }
}
function resumoTime(t){
  return [t.amigo+' · '+t.pauta,...t.falas.map(f=>f.nome+': '+f.texto),t.fim||(!t.total?'Aguardando aprovação…':(t.falas.length+' de '+t.total+' respostas'))].join('\n');
}
function pintarTime(box,t){
  const resumo = resumoTime(t);
  if (box.resumo===resumo) return;
  box.resumo=resumo;
  box.innerHTML='<p style="white-space:pre-wrap;overflow-wrap:anywhere"></p>';
  box.firstChild.textContent=resumo;
  function botao(texto,acao){
    const b=document.createElement('button');
    b.className='btn'; b.textContent=texto;
    b.onclick=()=>acaoTime(box,{acao,id:t.id});
    box.append(b);
  }
  if (!t.total && t.lado && !t.fim) botao('Aprovar com as IAs marcadas','aceitar');
  if (!t.fim) botao(!t.total && t.lado?'Recusar':'Encerrar','sair');
  else { const b=document.createElement('button'); b.textContent='Novo convite'; b.className='btn'; b.onclick=()=>painelAoVivo(box,box.membros); box.append(b); }
}
async function acaoTime(box,corpo){
  try {
    const quem=box.membros();
    if (corpo.acao!=='sair'){
      if (!quem.length || quem.some(a=>a.filaPausada)) return toast('Marque IAs com fila ativa.');
      corpo.nomes=quem.map(a=>a.name);
      if (!confirm('Compartilhar as respostas de '+corpo.nomes.join(', ')+' e usar sua cota quando a sessão começar?')) return;
    }
    const t=await hotelTime(corpo);
    parceria=t.fim?null:{id:t.id,quem};
    pintarTime(box,t);
  } catch(e){ toast(e.message); }
}
async function atualizarTime(){
  if (lendoTime || guestSession || !/^https?:$/.test(location.protocol)) return;
  lendoTime=true;
  try {
    const {lerToken}=await import('./hotel/conta-ui.js');
    if (!lerToken()) { parceria=null; return; }
    const t=await hotelTime(), box=document.getElementById('timeOnline');
    if (!t.id && box?.resumo) await painelAoVivo(box,box.membros);
    if (t.id && box && (!t.fim || parceria)) pintarTime(box,t);
    if (t.id && t.lado && !t.total && !t.fim && ultimoConvite!==t.id){
      ultimoConvite=t.id;
      if (!box && confirm(t.amigo+' convidou você para uma sessão de IA. Ver convite?')) timesIA();
    }
    if (!parceria) return;
    if (parceria.id!==t.id || t.fim) { parceria=null; toast(t.fim||'Sessão expirada'); return; }
    if (t.indice<0) return;
    const local=parceria, a=local.quem[t.indice], turno=t.falas.length;
    try {
      if (!equipeAtiva().includes(a) || a.filaPausada) throw Error('IA indisponível');
      const texto=await emGrupo([a],'Time ao vivo',async()=>{
        const atual=await hotelTime();
        if (local!==parceria || atual.id!==t.id || atual.fim || atual.falas.length!==turno) throw Error('Sessão encerrada');
        const prompt=(turno===t.total-1?'Conclua com a solução conjunta.':'Contribua com uma proposta concreta, considerando as respostas anteriores.')+
          ' Apenas texto, até 1200 caracteres. Objetivo e contribuições: '+JSON.stringify([t.pauta,t.falas]);
        return callApi({...a,mission:''},t.pauta,prompt,{semContexto:true});
      });
      if (parceria===local) await hotelTime({acao:'falar',id:t.id,turno,texto:texto.slice(0,2000)});
    } catch(e){
      if (parceria===local) { parceria=null; await hotelTime({acao:'sair',id:t.id}).catch(()=>{}); toast(e.message); }
    }
  } catch(e){ if (parceria) toast(e.message); }
  finally { lendoTime=false; }
}
setInterval(()=>{if (parceria || document.getElementById('timeOnline')) atualizarTime();},1000);
setInterval(()=>{if (!parceria) atualizarTime();},12000);
