'use strict';
// Plano do gerente, autonomia, provedor reserva e consumo do dia. As mesmas regras do programa
// (app-nativo/PlanoGerente.cs e ConsumoAgentes.cs); o que é só texto está em core.js.

/* ---------- Consumo do dia ---------- */
function consumoHoje(){
  const dia = new Date().toLocaleDateString('sv');   // AAAA-MM-DD no horário daqui
  if (S.consumo?.dia !== dia) S.consumo = {dia,agentes:{}};
  return S.consumo.agentes;
}
function somarConsumo(id,tokens){
  if (!id) return;
  const c = consumoHoje()[id] ||= {tokens:0,chamadas:0};
  c.tokens += tokens; c.chamadas++;
  save();
}
function tokensHoje(){ return Object.values(consumoHoje()).reduce((n,c)=>n+c.tokens,0); }
function limiteAtingido(){ return S.settings.limiteTokens > 0 && tokensHoje() >= S.settings.limiteTokens; }
function salvarLimite(){
  const n = Number(document.getElementById('limiteTokens').value || 0);
  if (!Number.isSafeInteger(n) || n < 0) return toast('Escreva um número inteiro, ou 0 para sem limite');
  S.settings.limiteTokens = n; save(); render();
  toast(n ? 'Limite salvo' : 'Sem limite diário');
}
function consumoHtml(){
  const num = n=>n.toLocaleString('pt-BR'), usos = Object.entries(consumoHoje()).sort((a,b)=>b[1].tokens-a[1].tokens);
  return '<div class="card"><b>Consumo de hoje</b>'+(usos.length
    ? '<p>'+num(tokensHoje())+' tokens no total</p>'+usos.map(([id,c])=>'<p>'+esc(agentById(id)?.name || 'Agente removido')+': '+
      num(c.tokens)+' tokens em '+num(c.chamadas)+(c.chamadas === 1 ? ' chamada' : ' chamadas')+'</p>').join('')
    : '<p>Nenhuma chamada ainda.</p>')+
    '<label for="limiteTokens">Limite diário da liberdade, em tokens (0 = sem limite)</label><div class="ferramentas">'+
    '<input id="limiteTokens" type="number" min="0" step="1000" value="'+(S.settings.limiteTokens || 0)+'"><button class="btn" onclick="salvarLimite()">Salvar limite</button></div>'+
    (limiteAtingido() ? '<p class="perigo">Limite atingido: os agentes não criam trabalho sozinhos até amanhã. Seus pedidos continuam.</p>' : '')+'</div>';
}

/* ---------- Provedor reserva ---------- */
function candidatosDe(a){
  const vistos = new Set(), lista = [];
  const por = (provedor,modelo)=>{
    const c = Object.assign({},a,{provedor,modelo}), chave = provedor+'|'+modeloDoAgente(c,provedor);
    if (vistos.has(chave) || !apiFor(c)) return;
    vistos.add(chave); lista.push(c);
  };
  const principal = provedorDoAgente(a);
  if (principal) {
    por(principal,a.modelo || '');
    for (const bruto of String(a.modelosReserva || '').split(',')) {
      const item = bruto.trim(), sep = item.indexOf(':'), prov = item.slice(0,sep);
      if (item) sep > 0 && C.PROVEDORES_API[prov] ? por(prov,item.slice(sep+1).trim()) : por(principal,item);
    }
    if (a.provedorReserva) por(a.provedorReserva,'');
  }
  return lista;
}
async function comReserva(a,chamar){
  const lista = candidatosDe(a);
  if (!lista.length) return chamar(a);   // sem chave: a própria chamada explica o que falta
  for (let i = 0; ; i++) {
    try { return await chamar(lista[i]); }
    catch(e) {
      if (i+1 >= lista.length || !C.erroPassageiro(e)) throw e;
      const p = lista[i+1];
      if (a.passos) C.registrarPasso(a,'provedor ocupado ou fora do ar: tentando '+C.PROVEDORES_API[p.provedor].nome+' (modelo '+modeloDoAgente(p,p.provedor)+')');
    }
  }
}

/* ---------- Autonomia ---------- */
// Fica por cima do hotel e não apaga a janela que o dono estiver usando. Uma pergunta por vez.
let perguntas = Promise.resolve();
function perguntar(titulo,texto,sim){
  return perguntas = perguntas.then(()=>new Promise(ok=>{
    const d = document.createElement('dialog');
    d.className = 'sheet'; d.setAttribute('aria-label',titulo);
    d.innerHTML = '<h3>'+esc(titulo)+'</h3><p>'+esc(texto)+'</p><form method="dialog" class="rowbtns"><button class="btn" value="">Não</button><button class="btn-lime" value="sim">'+esc(sim)+'</button></form>';
    d.onclose = ()=>{ d.remove(); ok(d.returnValue === 'sim'); };
    document.body.append(d); d.showModal();
  }));
}
const supervisionado = a=>a.autonomia === 'supervisionado';
function podePlanejar(a,item){
  return chefia(a) && item.tipo !== 'liberdade' && (a.autonomia !== 'autonomo' || /\bplano\b/i.test(item.texto));
}
function instrucoesDoTurno(a,item){
  return [supervisionado(a) && '[Autonomia: supervisionado] Antes de alterar o quarto ou executar ações de impacto, peça confirmação rápida ao dono.',
    podePlanejar(a,item) && C.instrucoesPlano(C.pedidoGrande(item.texto))].filter(Boolean).join('\n\n');
}

/* ---------- Plano do gerente ---------- */
const planosRodando = new Set();
function planoAtivo(){ return (S.planos || []).find(p=>['revisar','ajuste','executando','parado'].includes(p.estado)); }
const paraRevisar = p=>p.estado === 'revisar' || p.estado === 'ajuste';
function planoPorId(id){ return (S.planos || []).find(p=>p.id === id); }
function etapasDo(p){ return p.etapas.filter(e=>e.incluir !== false); }
// Guarda o plano e devolve a fala, sem o bloco. Nulo: a resposta não trouxe plano que se aproveite.
function receberPlano(a,item,resposta){
  const lido = C.extrairPlano(resposta);
  if (!lido) return null;
  for (const p of S.planos ||= []) if (paraRevisar(p)) p.estado = 'rejeitado';
  const plano = Object.assign(lido,{id:C.uid(),gerente:a.id,pedido:item.pedidoOriginal || item.texto,estado:'revisar',criado:Date.now()});
  if (!plano.etapas.length) plano.etapas = [{titulo:plano.titulo,descricao:plano.resumo,responsavel:a.name,criterio:''}];
  S.planos = [plano,...S.planos].slice(0,25);
  save(); render();
  if (!document.getElementById('modal').innerHTML) revisarPlano(plano.id);
  toast('Plano de '+a.name+' pronto para revisar');
  return C.semPlano(resposta) || 'O plano está pronto para você revisar.';
}
function planoHtml(){
  const p = guestSession ? null : planoAtivo();
  if (!p) return '';
  const revisar = paraRevisar(p), feitas = etapasDo(p).filter(etapaPronta).length, rodando = planosRodando.has(p.id);
  return '<div class="card plano"><b>'+(revisar ? 'Plano para aprovar: ' : 'Plano em andamento: ')+esc(p.titulo)+'</b><p>'+
    (revisar ? (p.estado === 'ajuste' ? 'Ajuste pedido a ' : 'De ')+esc(agentById(p.gerente)?.name || 'gerente')+', com '+etapasDo(p).length+(etapasDo(p).length === 1 ? ' etapa' : ' etapas')
      : feitas+' de '+etapasDo(p).length+' etapas prontas'+(rodando ? '' : '. Parado'+(p.aviso ? ': '+esc(p.aviso) : '')))+'</p><div class="actions">'+
    (revisar ? '<button class="btn-lime" onclick="executarPlano(\''+p.id+'\')">Aprovar plano</button><button class="btn" onclick="revisarPlano(\''+p.id+'\')">Revisar plano</button>'
      : (rodando ? '' : '<button class="btn-lime" onclick="executarPlano(\''+p.id+'\')">Continuar</button><button class="btn" onclick="encerrarPlano(\''+p.id+'\')">Encerrar plano</button>')+
        '<button class="btn" onclick="revisarPlano(\''+p.id+'\')">Ver etapas</button>')+'</div></div>';
}
function responsavelDe(p,e){
  return C.agentePorMencao('@'+String(e.responsavel || '').replace(/^@/,''),agentesCadastrados())?.agente || agentById(p.gerente) || equipeAtiva()[0];
}
function revisarPlano(id){
  const p = planoPorId(id); if (!p) return;
  const edita = paraRevisar(p), quem = agentesCadastrados();
  showModal('<form id="plano"><h3>'+esc(p.titulo)+'</h3>'+(p.resumo ? '<p>'+esc(p.resumo)+'</p>' : '')+
    p.etapas.map((e,i)=>edita ? '<fieldset class="card"><legend>Etapa '+(i+1)+'</legend>'+
      '<label class="marca"><input type="checkbox" name="incluir'+i+'"'+(e.incluir === false ? '' : ' checked')+'> Incluir</label>'+
      '<label>Título<input name="titulo'+i+'" maxlength="100" value="'+esc(e.titulo)+'"></label>'+
      '<label>O que fazer<textarea name="descricao'+i+'" rows="2" maxlength="2000">'+esc(e.descricao)+'</textarea></label>'+
      '<label>Responsável<select name="responsavel'+i+'">'+quem.map(a=>'<option'+(a === responsavelDe(p,e) ? ' selected' : '')+'>'+esc(a.name)+'</option>').join('')+'</select></label>'+
      '<label class="marca"><input type="checkbox" name="confirmar'+i+'"'+(e.confirmar ? ' checked' : '')+'> Pedir minha confirmação antes</label></fieldset>'
      : e.incluir === false ? '' : '<div class="card"><b>'+(i+1)+'. '+esc(e.titulo)+'</b><p>'+esc(e.responsavel || '')+'. '+esc(etapaPronta(e) ? 'Pronta' : S.tasks.find(t=>t.id === e.tarefa)?.status || 'a fazer')+'</p></div>').join('')+
    (p.riscos.length ? '<p><b>Pontos de atenção</b></p>'+p.riscos.map(r=>'<p>'+esc(r)+'</p>').join('') : '')+
    (edita ? '<label>Observações para a equipe, ou o que ajustar<textarea name="obs" rows="2" maxlength="2000"></textarea></label>'+
      '<div class="rowbtns"><button class="btn-lime">Aprovar e executar</button><button type="button" class="btn" id="ajustarPlano">Pedir ajustes</button>'+
      '<button type="button" class="btn perigo" id="rejeitarPlano">Rejeitar</button><button type="button" class="btn" onclick="closeModal()">Depois</button></div>'
      : '<div class="rowbtns"><button type="button" class="btn" onclick="closeModal()">Fechar</button></div>')+'</form>');
  if (!edita) return;
  const f = document.getElementById('plano'), ler = ()=>{
    p.etapas.forEach((e,i)=>Object.assign(e,{incluir:f.elements['incluir'+i].checked,titulo:f.elements['titulo'+i].value.trim() || e.titulo,
      descricao:f.elements['descricao'+i].value.trim(),responsavel:f.elements['responsavel'+i].value,confirmar:f.elements['confirmar'+i].checked}));
    p.obs = f.elements.obs.value.trim(); save();
  };
  f.onsubmit = ev=>{ ev.preventDefault(); ler(); if (etapasDo(p).length) { closeModal(); executarPlano(p.id); } else toast('Inclua pelo menos uma etapa'); };
  document.getElementById('ajustarPlano').onclick = ()=>{ ler(); if (p.obs) { closeModal(); ajustarPlano(p); } else { toast('Escreva o que ajustar'); f.elements.obs.focus(); } };
  document.getElementById('rejeitarPlano').onclick = ()=>{ closeModal(); encerrarPlano(p.id,'rejeitado'); };
}
function ajustarPlano(p){
  const a = agentById(p.gerente);
  if (!a || !apiFor(a)) return toast('O gerente está sem chave de IA.');
  p.estado = 'ajuste'; save(); render();
  enfileirarParaAgente(a,{texto:'Ajustar o plano: '+p.obs,tipo:'plano',pedidoOriginal:p.pedido,
    promptPronto:'O dono revisou o plano "'+p.titulo+'" e pediu ajustes antes de aprovar. Responda com a nova versão no bloco [PLANO]. Não execute ainda.\n\nPedido original: '+
      p.pedido+'\n\n[Plano atual]\n'+C.textoPlano(p)+'\n\nAjuste pedido: '+p.obs});
  toast('Ajuste pedido a '+a.name);
}
function encerrarPlano(id,estado='encerrado'){
  const p = planoPorId(id); if (!p) return;
  p.estado = estado; save(); render();
  toast(estado === 'rejeitado' ? 'Plano rejeitado. Nada foi executado.' : 'Plano encerrado. As tarefas ficam no quadro.');
}
function etapaPronta(e){ return ['revisão','concluída'].includes(S.tasks.find(t=>t.id === e.tarefa)?.status); }
// O que cada etapa precisa saber: o pedido, o plano inteiro e o que as anteriores entregaram.
function contextoDoPlano(t){
  const p = planoPorId(t.planoId); if (!p) return '';
  const antes = etapasDo(p).filter(e=>e.tarefa !== t.id && etapaPronta(e)).map(e=>'- '+e.titulo+': '+
    (S.tasks.find(x=>x.id === e.tarefa).entrega || 'pronta'));
  return '\n\n[Plano aprovado pelo dono]\nPedido original: '+p.pedido+'\n'+C.textoPlano(p)+(p.obs ? '\nObservações do dono: '+p.obs : '')+
    (antes.length ? '\n\n[Já entregue]\n'+antes.join('\n') : '')+'\nFaça só a sua etapa. Não gere outro plano.';
}
// Uma etapa por vez, porque a seguinte usa o que a anterior entregou.
async function executarPlano(id){
  const p = planoPorId(id);
  if (!p || planosRodando.has(id)) return;
  if (previewMode) return toast('Na prévia nada é executado.');
  planosRodando.add(id); p.estado = 'executando'; p.aviso = '';
  for (const e of etapasDo(p)) {
    if (S.tasks.some(t=>t.id === e.tarefa)) continue;
    const a = responsavelDe(p,e), t = {id:C.uid(),planoId:id,title:e.titulo,desc:[e.descricao,e.criterio && 'Como validar: '+e.criterio].filter(Boolean).join('\n'),
      agentId:a?.id || '',status:'a fazer',mission:p.titulo,created:Date.now()};
    e.tarefa = t.id; registrar(t,'Criada pelo plano'); S.tasks.push(t);
  }
  save(); render(); syncNow(false);
  try {
    for (const e of etapasDo(p)) {
      if (p.estado !== 'executando') return;
      const t = S.tasks.find(t=>t.id === e.tarefa);
      if (!t || etapaPronta(e)) continue;   // tirada do quadro pelo dono, ou já feita antes de recarregar
      const a = equipeAtiva().find(a=>a.id === t.agentId);
      if (!a) throw new Error('o responsável por "'+e.titulo+'" está sem chave de IA ou pausado');
      if (e.confirmar && !await perguntar('Próxima etapa do plano',a.name+' vai começar: '+e.titulo,'Pode fazer')) throw new Error('você pediu para esperar antes de "'+e.titulo+'"');
      await fazerDoQuadro(a,t);
      if (!etapaPronta(e)) throw new Error('"'+e.titulo+'" não terminou');
    }
    p.estado = 'concluído'; toast('Plano concluído. Confira as tarefas em Revisão.');
  } catch(e) { p.estado = 'parado'; p.aviso = e.message; toast('Plano parado: '+e.message); }
  finally { planosRodando.delete(id); save(); render(); syncNow(false); }
}

/* ---------- Comandos do chat, os mesmos do programa ---------- */
function mandarJa(texto){
  if (!texto) {
    const ultimo = agentesCadastrados().flatMap(a=>(a.fila || []).map(item=>({a,item}))).sort((x,y)=>y.item.criado-x.item.criado)[0];
    return ultimo ? mandarAgoraFila(ultimo.a.id,ultimo.item.id) : toast('Nenhuma mensagem esperando.');
  }
  const a = texto.startsWith('@') && C.agentePorMencao(texto,agentesCadastrados())?.agente;
  if (!a) return toast('Escreva :forcar @nome mensagem.');
  if (!apiFor(a)) return toast(a.name+' está sem chave de IA.');
  S.messages.push({id:C.uid(),from:'owner',text:texto,time:Date.now()});
  const {item,comecou} = enfileirarParaAgente(a,{texto,tipo:'missao',sala:screen === 'escritorio' ? quartoAberto()?.id : undefined});
  if (!comecou) mandarAgoraFila(a.id,item.id);
}
// Verdadeiro: era um comando da equipe e não vai para a conversa.
function comandoEquipe(texto){
  const m = !guestSession && texto.trim().match(/^:(plano|aprovar|rejeitar|parar|forcar|forçar)(?:\s+([\s\S]*))?$/i);
  if (!m) return false;
  const nome = m[1].toLowerCase().replace('ç','c'), resto = (m[2] || '').trim(), p = planoAtivo();
  if (nome === 'forcar') mandarJa(resto);
  else if (nome === 'parar') {
    const quem = agentesCadastrados().filter(a=>ocupadoAgente[a.id]);
    for (const x of S.planos || []) if (planosRodando.has(x.id)) x.estado = 'parado';
    quem.forEach(a=>pararAgente(a.id,true));
    toast(quem.length ? 'Agentes parados. A fila continua.' : 'Nenhum agente está trabalhando agora.');
  }
  else if (nome === 'plano' && p) revisarPlano(p.id);
  else if (!p || !paraRevisar(p)) toast('Não há plano aguardando revisão.');
  else if (nome === 'aprovar') executarPlano(p.id);
  else encerrarPlano(p.id,'rejeitado');
  return true;
}
