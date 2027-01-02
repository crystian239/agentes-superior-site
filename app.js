'use strict';
var C = window.AgentesCore;
var LS = 'agentes-superior-v1';
var COLORS = ['#A6F750','#4CC9F0','#F72585','#FFB703','#B388FF','#FF8A65','#4ADE80','#F472B6'];
// v3.98: provedores completos (Gemini, OpenAI, Claude, OpenRouter,
// OpenCode Zen/Go, Groq, DeepSeek, Mistral e outra API compativel).
var DEFAULT_MODELS = {};
Object.keys(C.PROVEDORES_API).forEach(function(id){
  DEFAULT_MODELS[id] = C.PROVEDORES_API[id].modeloPadrao || '';
});
function chavesVazias(){ var o = {}; Object.keys(C.PROVEDORES_API)
  .forEach(function(id){ o[id] = ''; }); return o; }
function niveisPadrao(){ var o = {}; Object.keys(C.PROVEDORES_API)
  .forEach(function(id){ o[id] = 'padrao'; }); return o; }

function defaultState(){
  return { agents: C.seedAgents(), messages: [], tasks: [], board: [], reunioes: [], platform:'muse',
    settings:{ notificacoes:false, keys:chavesVazias(), models:Object.assign({},DEFAULT_MODELS), raciocinio:niveisPadrao(), urls:{compativel:''},
      team:{ code:C.genTeamCode(), supabaseUrl:(window.AGENTES_CONFIG||{}).supabaseUrl||'', anonKey:(window.AGENTES_CONFIG||{}).anonKey||'',
        donoCredencial:'', credenciais:{}, participantes:[], convidados:[], convidadosSqlPendente:false, seguro:{ etapa:'desconhecida', registrado:false } } } };
}
var previewMode = new URLSearchParams(location.search).get('preview');
var LS_BACKUP = 'agentes-superior-backup-v1';
var agentesRestaurados = [];
var agentesDuplicadosRemovidos = [];
function lerEstadoSalvo(txt){
  try { var d = JSON.parse(txt || 'null'); return (d && d.settings) ? d : null; }
  catch(e){ return null; }
}
function estadosDaCopia(){
  var lista = [];
  try { var b = lerEstadoSalvo(localStorage.getItem(LS_BACKUP)); if (b) lista.push(b); } catch(e){}
  try {
    if (window.Android && Android.lerCopiaDados) {
      var mapa = JSON.parse(Android.lerCopiaDados() || '{}');
      var n = lerEstadoSalvo(mapa[LS]);
      if (n) lista.push(n);
      var nb = lerEstadoSalvo(mapa[LS_BACKUP]);
      if (nb) lista.push(nb);
    }
  } catch(e){}
  return lista;
}
function unirPorId(atual, copia){
  var ids = {};
  (atual || []).forEach(function(x){ if (x && x.id) ids[x.id] = true; });
  (copia || []).forEach(function(x){
    if (x && x.id && !ids[x.id]) { atual.push(x); ids[x.id] = true; }
  });
  return atual;
}
var S;
try { S = JSON.parse(localStorage.getItem(LS)) || defaultState(); }
catch(e){ S = null; }
// Tarefa do quadro que ficou pela metade quando a página fechou: o agente pega de novo ao entrar no quarto.
// shortcut: duas abas abertas podem retomar a mesma tarefa; marcar a aba dona se isso aparecer.
((S && S.tasks) || []).forEach(function (t) {
  if (t.peloQuadro && t.status === 'fazendo') { t.status = 'a fazer'; t.avisar = !t.planoId; t.updatedAt = Date.now(); delete t.peloQuadro; }
});
if (!S || !S.settings) {
  // Estado principal ilegivel/ausente: tenta a copia antes de semear
  // exemplos por cima das contas logadas do dono.
  var copiasRecuperacao = estadosDaCopia();
  S = copiasRecuperacao.sort(function(a,b){
    return ((b.agents||[]).length) - ((a.agents||[]).length);
  })[0] || defaultState();
}
if (!Array.isArray(S.agents)) S.agents = [];
if (!Array.isArray(S.messages)) S.messages = [];
if (!Array.isArray(S.tasks)) S.tasks = [];
if (!Array.isArray(S.agentesRemovidos)) S.agentesRemovidos = [];
// Restauracao por uniao (v3.70): agente que esta na copia de seguranca
// e falta na lista atual volta no mesmo espaco. Nada e apagado aqui.
estadosDaCopia().forEach(function(copia){
  // Exclusao registrada em qualquer copia vale: perfil removido pelo
  // dono nao ressuscita de copia antiga (v3.72).
  (copia.agentesRemovidos || []).forEach(function(id){
    if (S.agentesRemovidos.indexOf(id) < 0) S.agentesRemovidos.push(id);
  });
  var r = C.restaurarAgentes(S.agents, copia.agents || [], S.agentesRemovidos);
  if (r.restaurados.length) {
    S.agents = r.agentes;
    r.restaurados.forEach(function(a){
      if (!agentesRestaurados.some(function(x){ return x.id === a.id; }))
        agentesRestaurados.push(a);
    });
  }
  unirPorId(S.messages, copia.messages || []);
  unirPorId(S.tasks, copia.tasks || []);
  if (Array.isArray(copia.board)) { if (!Array.isArray(S.board)) S.board = []; unirPorId(S.board, copia.board); }
});
if (!S.board) S.board = [];
if (!Array.isArray(S.reunioes)) S.reunioes = []; // v3.97 reunioes da equipe
if (S.mensageiroCom === undefined) S.mensageiroCom = null; // v3.97 conversa direta aberta
// v3.98: provedores completos, liberdade/fila por agente, diario,
// projeto vinculado e resumo da conversa. Chave continua SO neste
// aparelho (localStorage de sempre), fora da sala e da copia.
if (!S.settings.keys) S.settings.keys = {};
if (!S.settings.models) S.settings.models = {};
if (!S.settings.raciocinio) S.settings.raciocinio = {};
if (!S.settings.urls) S.settings.urls = {};
Object.keys(C.PROVEDORES_API).forEach(function(id){
  if (S.settings.keys[id] === undefined) S.settings.keys[id] = '';
  if (!S.settings.models[id]) S.settings.models[id] = DEFAULT_MODELS[id];
  if (!S.settings.raciocinio[id]) S.settings.raciocinio[id] = 'padrao';
});
if (S.settings.urls.compativel === undefined) S.settings.urls.compativel = '';
if (!Array.isArray(S.diario)) S.diario = [];
if (!S.projeto) S.projeto = { nome:'', arquivos:[], usarContexto:true, vinculadoEm:null };
if (!Array.isArray(S.projeto.arquivos)) S.projeto.arquivos = [];
if (S.resumoConversa === undefined) S.resumoConversa = null;
if (!Array.isArray(S.hotelEventosProcessados)) S.hotelEventosProcessados = [];
(S.agents || []).forEach(function(a){ C.normalizarAgenteV398(a); });
if (S.settings.notificacoes === undefined) S.settings.notificacoes = false;
if (!S.settings.team || S.settings.team.baseUrl !== undefined)
  S.settings.team = { code:(S.settings.team && S.settings.team.code) || C.genTeamCode(),
    supabaseUrl:(window.AGENTES_CONFIG||{}).supabaseUrl||'',
    anonKey:(window.AGENTES_CONFIG||{}).anonKey||'' };
if (!S.settings.team.supabaseUrl)
  S.settings.team.supabaseUrl = (window.AGENTES_CONFIG||{}).supabaseUrl || '';
if (!S.settings.team.anonKey)
  S.settings.team.anonKey = (window.AGENTES_CONFIG||{}).anonKey || '';
// Sala segura (v1.5): credencial individual do dono e de cada funcionario,
// geradas e guardadas so neste aparelho (o banco guarda so o resumo).
if (!S.settings.team.credenciais) S.settings.team.credenciais = {};
if (!S.settings.team.participantes) S.settings.team.participantes = [];
if (!S.settings.team.seguro) S.settings.team.seguro = { etapa:'desconhecida', registrado:false };
if (!S.settings.team.convidados) S.settings.team.convidados = [];
// GitHub (v3.58): login acontece na pagina oficial do GitHub; o aplicativo
// nunca pede nem guarda senha. O codigo de acesso gerado la fica so neste
// aparelho, fora da copia de seguranca, da sala e da conversa.
if (!S.settings.github) S.settings.github = { login:'', nome:'', avatar:'', token:'', conectadoEm:0 };
if (!S.settings.githubPending) S.settings.githubPending = null;
if (!S.settings.githubClientId) S.settings.githubClientId = (window.AGENTES_CONFIG||{}).githubClientId || '';
if (S.settings.team.convidadosSqlPendente === undefined) S.settings.team.convidadosSqlPendente = false;
// Ponte do Gemini (v3.68): identidade fixa definida pelo dono. A chave
// oficial fica so neste aparelho; pendencias guardam so o chamado.
if (!S.settings.geminiBridge) S.settings.geminiBridge = { ligado:true, processados:{}, pendentes:{}, iniciado:false };
if (!S.settings.geminiBridge.processados) S.settings.geminiBridge.processados = {};
if (!S.settings.geminiBridge.pendentes) S.settings.geminiBridge.pendentes = {};
function garantirAgenteGemini(){
  var g = S.agents.find(function(x){ return x.id === C.GEMINI_BRIDGE.id; });
  if (!g) {
    g = { id:C.GEMINI_BRIDGE.id, name:C.GEMINI_BRIDGE.name, platform:'gemini',
      slot:C.freeSlot(S.agents,'gemini') || 1, role:C.GEMINI_BRIDGE.role,
      mission:'Pesquisar referências, comparar opções e apoiar a equipe, respondendo ao Gerente de forma objetiva.',
      color:'#4CC9F0', status:'ativo', example:false, cadastrado:false,
      origem:'ponte-automatica', lastActive:null, created:Date.now() };
    S.agents.push(g);
  } else {
    // Nao forca plataforma/espaco: se o dono moveu esse agente, ele
    // continua onde o dono deixou (forcar fazia conta sumir da aba).
    g.name = C.GEMINI_BRIDGE.name; g.role = C.GEMINI_BRIDGE.role;
    if (!g.mission) g.mission = 'Pesquisar referências, comparar opções e apoiar a equipe, respondendo ao Gerente de forma objetiva.';
  }
  return g;
}
if (!S.settings.models) S.settings.models = Object.assign({}, DEFAULT_MODELS);
if (C.geminiModeloAntigo(S.settings.models.gemini))
  S.settings.models.gemini = DEFAULT_MODELS.gemini;
// Gemini duplicado (v3.72): perfil "Oi" + Gemini da ponte viram um so,
// o Gemini Pesquisador e apoio, sem tocar contas Muse nem sessoes.
(function(){
  var d = C.deduplicarGemini(S.agents, S.agentesRemovidos);
  if (d.removidosDetalhe.length || d.convertido) {
    S.agents = d.agentes;
    S.agentesRemovidos = d.removidos;
    agentesDuplicadosRemovidos = d.removidosDetalhe;
  }
})();
if (S.settings.geminiBridge.ligado !== false &&
    S.agentesRemovidos.indexOf(C.GEMINI_BRIDGE.id) < 0) garantirAgenteGemini();
// v3.76: presenca gravada do "Oi" duplicado sai junto com o perfil.
if (!S.presence) S.presence = {};
if (S.presence) Object.keys(S.presence).forEach(function(id){
  var r = S.presence[id] || {};
  if (S.agentesRemovidos.indexOf(id) >= 0 ||
      (C.ehPerfilOiDuplicado({ id:id, name:r.autor_nome, role:r.funcao,
        platform:'gemini' }) &&
       !S.agents.some(function(a){ return a.id === id; })))
    delete S.presence[id];
});
// v3.78 definitivo: historico do perfil "Oi" apagado do banco passa
// para o Gemini certo; o nome Oi nao aparece mais no aplicativo.
(S.messages || []).forEach(function(m){
  if (C.ehPerfilOiDuplicado({ id:m.agentId, name:m.agentName, role:m.role })) {
    m.agentId = C.GEMINI_BRIDGE.id; m.agentName = 'Gemini'; m.role = C.GEMINI_BRIDGE.role;
  }
});
(S.tasks || []).forEach(function(t){
  if (C.OI_BLOQUEADO_IDS.indexOf(t.agentId) >= 0) t.agentId = C.GEMINI_BRIDGE.id;
});
(S.board || []).forEach(function(b){
  if (C.ehPerfilOiDuplicado({ id:b.agentId, name:b.agentName, role:'' })) {
    b.agentId = C.GEMINI_BRIDGE.id; b.agentName = 'Gemini';
  }
});
// Flow imagem e video (v3.77): categoria/perfil Flow separado
// removido a pedido do dono. Quem executa e o Muse Principal,
// Gerente e executor do Flow. A conta/sessao do Google Flow oficial
// fica CONECTADA/guardada: nao apagar a conexao, so pedir login de
// novo se a sessao cair. Contas Muse/Gemini e sessoes intactas.
if (!S.settings.keys) S.settings.keys = {};
var flowBridgeExistia = !!S.settings.flowBridge;
if (!S.settings.flowBridge) S.settings.flowBridge = { ligado:true, processados:{}, pendentes:{}, iniciado:false, sessaoConectada:false };
if (!S.settings.flowBridge.processados) S.settings.flowBridge.processados = {};
if (!S.settings.flowBridge.pendentes) S.settings.flowBridge.pendentes = {};
if (S.settings.flowBridge.ligado === undefined) S.settings.flowBridge.ligado = true;
if (!S.settings.canvaBridge) S.settings.canvaBridge = { ligado:true, processados:{}, pendentes:{}, iniciado:false, sessaoConectada:false };
if (!S.settings.canvaBridge.processados) S.settings.canvaBridge.processados = {};
if (!S.settings.canvaBridge.pendentes) S.settings.canvaBridge.pendentes = {};
if (S.settings.canvaBridge.ligado === undefined) S.settings.canvaBridge.ligado = true;
var categoriaFlowRemovida = 0;
(function(){
  var r = C.removerCategoriaFlow(S.agents, S.agentesRemovidos);
  categoriaFlowRemovida = r.removidosDetalhe.length;
  S.agents = r.agentes; S.agentesRemovidos = r.removidos;
  // Ja tinha Flow conectado neste aparelho: sessao guardada continua.
  if (flowBridgeExistia || categoriaFlowRemovida)
    S.settings.flowBridge.sessaoConectada = true;
  if (S.platform === 'flow') S.platform = 'muse';
  if (S.presence) delete S.presence[C.FLOW_PERFIL_ANTIGO_ID];
  // Historico/tarefas/mural do perfil antigo passam para o Muse
  // Principal executor, sem apagar resultado nenhum.
  (S.messages || []).forEach(function(m){
    if (m.agentId === C.FLOW_PERFIL_ANTIGO_ID) {
      m.agentId = 'muse-principal'; m.agentName = 'Muse Principal';
      m.role = C.FLOW_BRIDGE.role;
    }
  });
  (S.tasks || []).forEach(function(t){
    if (t.agentId === C.FLOW_PERFIL_ANTIGO_ID) t.agentId = 'muse-principal';
  });
  (S.board || []).forEach(function(b){
    if (b.agentId === C.FLOW_PERFIL_ANTIGO_ID) {
      b.agentId = 'muse-principal'; b.agentName = 'Muse Principal';
    }
  });
})();
function garantirMuseExecutorFlow(){
  var principal = S.agents.find(function(x){
    return x.id === 'muse-principal' || x.name === 'Muse Principal';
  }) || S.agents.find(function(x){ return x.role === 'Gerente'; });
  if (principal) {
    principal.funcaoExtra = 'Executor do Flow · imagem e vídeo · Executor do Canva · arte e design';
    if (!/flow/i.test(principal.mission || ''))
      principal.mission = ((principal.mission || 'Coordenar a equipe.') +
        ' Também executa imagem e vídeo no Google Flow oficial conectado e traz o resultado para a sala.').trim();
  }
  return { id:'muse-principal', name:'Muse Principal', role:C.FLOW_BRIDGE.role,
    platform:'muse', slot:principal ? principal.slot : 1,
    color:principal ? principal.color : '#A6F750', status:'ativo',
    lastActive:principal ? principal.lastActive : null, _principal:principal || null };
}
garantirMuseExecutorFlow();
function garantirMuseExecutorCanva(){
  var f = garantirMuseExecutorFlow();
  var principal = f._principal;
  if (principal && !/canva/i.test(principal.mission || ''))
    principal.mission = ((principal.mission || 'Coordenar a equipe.') +
      ' Também executa arte e design no Canva oficial e traz o resultado para a sala.').trim();
  return { id:'muse-principal', name:'Muse Principal', role:C.CANVA_BRIDGE.role,
    platform:'muse', slot:f.slot, color:f.color, status:'ativo',
    lastActive:f.lastActive, _principal:principal };
}
garantirMuseExecutorCanva();
// Abre na plataforma que tem as contas (Muse primeiro): aba salva vazia
// fazia parecer que as contas logadas tinham sumido.
S.platform = C.plataformaParaAbrir(S.platform, S.agents);
// Sessão de convidado fica separada dos dados do dono e fora da cópia de segurança.
var guestSession = null;
try { guestSession = JSON.parse(localStorage.getItem('agentes-superior-convidado') || 'null'); } catch(e) { guestSession = null; }
var guestData = { messages:[], tasks:[], board:[], estado:null, erro:'', aviso:'' };
if (!S.syncMap) S.syncMap = { messages:{}, board:{} };
// Configuração interna da visita/nuvem para o mundo Nitro. Não mostra
// segredo em tela, convite, backup nem relatório.
window.officeConfigVisita = function(){
  var t = S.settings.team || {};
  return { supabaseUrl:t.supabaseUrl || '', chavePublica:t.anonKey || '',
    credencialDono:t.donoCredencial || '' };
};
if (!S.presence) S.presence = {};
// Atividade local é só em memória (agente com chave respondendo agora,
// neste aparelho). Nunca vem do que ficou gravado: estado velho ou
// inventado não pode aparecer como se fosse real.
S.localActivity = {};
// Correção v1.6 (print do dono em 2026-12-26): um perfil local com o id
// 'muse-principal' mas nome de outro funcionário (Testador) fazia as
// mensagens do Gerente aparecerem como se fossem do Testador, com a
// etiqueta roxa "Personalizada" — parecia dois testadores. O perfil
// local ganha um id próprio (nome, cor e espaço ficam) e o id
// 'muse-principal' volta a ser só do Muse Principal/Gerente.
(S.agents || []).forEach(function(a){
  if (a.name === 'Testador' && (!a.role || a.role === 'Personalizada')) a.role = 'Testador';
  if (a.id === 'muse-principal' && a.name !== 'Muse Principal' &&
      a.name !== 'Gerente') a.id = C.uid();
});
aplicarUnificacaoGerente();
var teamStatus = { state:'local', when:null, msg:'' };
var buscaChatAberta = false, buscaChatTermo = '';
var screen = (previewMode === 'convidados' ? 'ajustes' : previewMode) || (guestSession ? 'convidado' : 'contas');

var permitirReduzirBackup = agentesDuplicadosRemovidos.length > 0 || categoriaFlowRemovida > 0 || flowBridgeExistia;
// v4.07: duplicados (mesmo nome/funcao, ids diferentes) viram um so
// ja na abertura, sem apagar historico nem fila.
if (aplicarDeduplicacaoAgentes().mudou) permitirReduzirBackup = true;
function save(){
  if (previewMode) return;
  try { localStorage.setItem(LS, JSON.stringify(S)); } catch(e){}
  // Copia de seguranca automatica: so e substituida por estado com o
  // mesmo numero de agentes ou mais. Estado mais pobre (ex.: semeado
  // por erro) nunca sobrescreve a copia rica com as contas do dono.
  // Exclusao feita pelo dono marca permitirReduzirBackup antes.
  try {
    var anterior = lerEstadoSalvo(localStorage.getItem(LS_BACKUP));
    var qtdAnterior = anterior && Array.isArray(anterior.agents) ? anterior.agents.length : 0;
    if (permitirReduzirBackup || (S.agents || []).length >= qtdAnterior)
      localStorage.setItem(LS_BACKUP, JSON.stringify(S));
  } catch(e){}
  permitirReduzirBackup = false;
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function agentById(id){ return S.agents.find(function(a){return a.id===id;}); }
function agentesCadastrados(){ return C.agentesCadastrados(S.agents); }
function agenteCadastradoPorId(id){
  var a = agentById(id);
  if (C.agenteCadastrado(a)) return a;
  var p = (S.settings.team.participantes || []).find(function(x){
    return x && x.agente_id === id && x.ativa !== false &&
      x.papel !== 'convidado' && x.papel !== 'dono'; });
  return p ? (a || { id:id, name:p.nome, role:p.funcao, cadastrado:true,
    origem:'sala', status:'ativo' }) : null;
}
var baloesHotelPendentes = [];
function presencaParaHotel(){
  var saida = {}, vistosNome = {};
  Object.keys(S.presence || {}).forEach(function(id){
    if ((S.agentesRemovidos || []).indexOf(id) >= 0) return;
    // v4.09: presenca gravada com identificador antigo ja unificado
    // nao volta como segundo boneco; vale a do cadastro que ficou.
    if ((S.identidadesUnificadas || {})[id] &&
        agentById(S.identidadesUnificadas[id])) return;
    var linha = Object.assign({}, S.presence[id]);
    if (!linha.autor_nome || !linha.funcao) {
      for (var i = (S.messages || []).length - 1; i >= 0; i--) {
        var m = S.messages[i];
        if (m.agentId === id && m.agentName) {
          linha.autor_nome = linha.autor_nome || m.agentName;
          linha.funcao = linha.funcao || m.role;
          break;
        }
      }
    }
    // v4.09: duas linhas de presenca do mesmo agente (ids/grafias
    // diferentes) viram uma so, a mais recente.
    var chave = C.chaveNomeAgente(linha.autor_nome || id);
    var anterior = vistosNome[chave];
    if (anterior) {
      var tNovo = Date.parse(linha.visto_em) || linha.visto_em || 0;
      var tVelho = Date.parse(saida[anterior].visto_em) ||
        saida[anterior].visto_em || 0;
      if (tNovo <= tVelho) return;
      delete saida[anterior];
    }
    vistosNome[chave] = id;
    saida[id] = linha;
  });
  return saida;
}
function aplicarUnificacaoGerente(){
  var r = C.unificarIdentidadeGerente({
    agents:S.agents, messages:S.messages, tasks:S.tasks,
    board:S.board, presence:S.presence,
    participantes:S.settings.team.participantes || [] });
  if (r.agente) {
    S.agents = S.agents.filter(function(a){
      return a === r.agente || r.antigos.indexOf(String(a.id)) < 0; });
    if (!S.agents.includes(r.agente)) S.agents.push(r.agente);
    if (!S.identidadesUnificadas) S.identidadesUnificadas = {};
    r.antigos.forEach(function(id){
      S.identidadesUnificadas[id] = 'muse-principal';
      var cred = S.settings.team.credenciais[id];
      if (cred && !S.settings.team.credenciais['muse-principal'])
        S.settings.team.credenciais['muse-principal'] = cred;
    });
  }
  return r;
}
// v4.07: duplicados em geral viram identidade unica (mesmo nome e
// funcao, identificadores diferentes). Historico e fila sao
// preservados no cadastro que fica; credencial antiga acompanha.
function aplicarDeduplicacaoAgentes(){
  var r = C.deduplicarIdentidadesAgentes({
    agents:S.agents, messages:S.messages, tasks:S.tasks,
    board:S.board, diario:S.diario, presence:S.presence,
    participantes:S.settings.team.participantes || [] });
  if (r.mudou) {
    S.agents = r.agents;
    if (!S.identidadesUnificadas) S.identidadesUnificadas = {};
    Object.keys(r.mapa).forEach(function(antigo){
      S.identidadesUnificadas[antigo] = r.mapa[antigo];
      var cred = S.settings.team.credenciais[antigo];
      if (cred && !S.settings.team.credenciais[r.mapa[antigo]])
        S.settings.team.credenciais[r.mapa[antigo]] = cred;
    });
    permitirReduzirBackup = true;
  }
  return r;
}
function enviarCadastroAgentesHotel(){
  aplicarUnificacaoGerente();
  // v4.09: limpeza de duplicados grava na hora, para a copia de
  // seguranca nao restaurar os repetidos na proxima abertura.
  if (aplicarDeduplicacaoAgentes().mudou) save();
  var fr = document.getElementById('hotelFrame');
  if (!fr || !fr.contentWindow) return;
  fr.contentWindow.postMessage({ tipo:'hotel-agentes-cadastro',
    // v4.15: papel no hotel. Dono edita os moveis das salas
    // publicas (Cinema, Bilheteria...); convidado so com a
    // permissao "editar a cidade" que o dono liberou.
    papel:{ dono:!guestSession,
      podeEditarPublicas:!guestSession ||
        C.guestCan(guestSessionGuest(), 'editar_cidade') },
    agentes:C.agentesParaHotel(S.agents,
      S.settings.team.participantes || [],
      presencaParaHotel()).map(function(a){
        return Object.assign(a, { api:!!apiFor(agentById(a.id)) }); }) }, '*');
  // v4.08: balao que chegou com o hotel ainda fechado/carregando
  // (resposta do Gerente vinda da Sala) sai assim que o cadastro vai.
  if (baloesHotelPendentes.length) {
    var pendentes = baloesHotelPendentes.splice(0);
    setTimeout(function(){
      pendentes.forEach(function(b){
        enviarBalaoHotel({ id:b.agenteId, name:b.nome }, b.texto); });
    }, 400);
  }
}
function fmtTime(t){ var d=new Date(t); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function fmtWhen(t){ if(!t) return 'nunca aberto';
  var d=new Date(t), hoje=new Date();
  if (d.toDateString()===hoje.toDateString()) return 'última abertura '+fmtTime(t);
  return 'última abertura '+('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' '+fmtTime(t); }
function toast(msg){
  if (window.Android && Android.toast) { Android.toast(msg); return; }
  var t=document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t); setTimeout(function(){t.remove();},2600);
}
function copyText(txt, msg){
  if (window.Android && Android.copyText) Android.copyText(txt);
  else if (navigator.clipboard) navigator.clipboard.writeText(txt);
  toast(msg || 'Copiado!');
}
// Bonecos de docs/habbo/equipe.png. shortcut: são cinco, então dois agentes podem sair iguais; para mostrar o visual do quarto, pedir a cabeça ao hotel.
function boneco(id, nome, cor, sexo){
  var soma = 0, chave = String(id || nome || '');
  for (var i = 0; i < chave.length; i++) soma += chave.charCodeAt(i);
  var n = sexo === 'menina' ? [1,3][soma % 2] : sexo === 'menino' ? [0,2,4][soma % 3] : soma % 5;
  return '<div class="avatar" title="'+esc(nome || '')+'" style="background-color:'+esc(cor)+';--n:'+n+'"></div>';
}
function avatar(a){ return boneco(a.id, a.name, a.color, a.sexo); }
function openAccount(a){
  a.lastActive = Date.now(); save();
  if (a.platform === 'compativel') {
    // Outra API compativel nao tem conta/site para abrir: o trabalho
    // e pela chave (resposta automatica) ou texto pronto.
    toast('Outra API compatível não tem conta para abrir: ela responde pela chave em Ajustes, ou pelo texto pronto.');
    render(); return;
  }
  if (window.Android && Android.openAccount) Android.openAccount(a.platform, a.slot, a.name+' · '+C.PLATFORMS[a.platform].name);
  else window.open(C.PLATFORMS[a.platform].url,'_blank');
  render();
}

/* ---------- telas ---------- */
// Os traços são os do programa (app-nativo/Tema.xaml, Ico...). Só o clipe é daqui.
var ICONES = {
  tocar:'M4,2.5 L13,8 L4,13.5 Z',
  esquerda:'M13,8 H3 M7,4 L3,8 L7,12', direita:'M3,8 H13 M9,4 L13,8 L9,12', enviar:'M3,8 H13 M9,4 L13,8 L9,12',
  baixo:'M3,5.5 L8,10.5 L13,5.5', lupa:'M2.5,7 A4.5,4.5 0 1 1 11.5,7 A4.5,4.5 0 1 1 2.5,7 M10.4,10.4 L14,14',
  lapis:'M3,13 L3.5,10.5 L11,3 L13,5 L5.5,12.5 Z M9.5,4.5 L11.5,6.5',
  sino:'M3,11.5 H13 C11,9.5 11.5,4 8,3 C4.5,4 5,9.5 3,11.5 Z M7,14 H9 M8,1.5 V3',
  clipe:'M11,4.5 L6,9.5 A1.6,1.6 0 0 0 8.3,11.8 L13.2,6.9 A3.1,3.1 0 0 0 8.8,2.5 L3.7,7.6 A4.5,4.5 0 0 0 10,14 L13,11',
};
function ic(nome){ return '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="'+ICONES[nome]+'"/></svg>'; }
// Cada botão da barra de baixo reúne as telas do mesmo assunto, que viram abas no alto.
var GRUPOS = [
  { icone:'barra/agentes', nome:'Equipe', telas:[['contas','Contas'],['agentes','Painel'],['projeto','Projeto'],['diario','Diário']] },
  { icone:'barra/conversa', nome:'Conversa', telas:[['chat','Geral'],['mensageiro','Direta'],['reuniao','Reunião'],['mural','Mural']] },
  { icone:'noticeboard_icon', nome:'Tarefas', telas:[['tarefas','Tarefas']] },
  { icone:'barra/quartos', nome:'Hotel', telas:[['escritorio','Hotel']] },
  { icone:'steampunk_gear_1_icon', nome:'Ajustes', telas:[['ajustes','Ajustes']] }
];
function px(arquivo){ return '<img class="px" src="hotel/icones/'+arquivo+'.png" alt="">'; }
function grupoDaTela(s){ return GRUPOS.find(function(g){ return g.telas.some(function(x){ return x[0] === s; }); }); }
function ajuda(html){ return '<details class="ajuda" id="ajuda-'+screen+'"><summary>Como funciona</summary><p>'+html+'</p></details>'; }
function header(){
  var g = guestSession && !previewMode ? null : grupoDaTela(screen);
  if (!g) return '';
  return g.telas.length < 2 ? '<h2 class="titulo">'+g.nome+'</h2>' : '<div class="abas" role="navigation" aria-label="'+g.nome+'">'+g.telas.map(function(x){
      return '<button onclick="go(\''+x[0]+'\')"'+(x[0] === screen ? ' aria-current="page"' : '')+'>'+x[1]+'</button>'; }).join('')+'</div>';
}
function viewContas(){
  var plat = todasPlataformas ? null : C.PLATFORMS[S.platform];
  var list = S.agents.filter(function(a){ return !plat || a.platform === plat.id; });
  var contagem = C.contagemPlataformas(S.agents);
  var h = header();
  h += '<div class="actions"><button class="btn-lime" onclick="agentModal(null)">+ Adicionar agente</button>'+
    '<button class="btn" onclick="broadcastModal()">Missão para todos</button>'+
    '<button class="btn" onclick="guestEnterModal()">Entrar como convidado</button></div>';
  if (agentesDuplicadosRemovidos.length)
    h += '<p class="aviso"><b>Perfil duplicado removido:</b> '+
      agentesDuplicadosRemovidos.map(function(a){ return esc(a.name); }).join(', ')+
      '. Ficou só o <b>Gemini · Pesquisador e apoio</b>. Suas contas Muse e as sessões não foram tocadas.</p>';
  if (agentesRestaurados.length)
    h += '<p class="aviso"><b>Contas restauradas da cópia de segurança:</b> '+
      agentesRestaurados.map(function(a){
        return esc(a.name)+' ('+esc(C.PLATFORMS[a.platform].name)+' · espaço '+a.slot+')';
      }).join(', ')+'. A sessão de cada espaço continua no aparelho.</p>';
  // Só as plataformas em uso; as outras aparecem ao adicionar um agente.
  h += '<div class="fichas" role="group" aria-label="Plataforma">'+
    '<button aria-pressed="'+!plat+'" onclick="setPlatform(null)">Todos ('+S.agents.length+')</button>'+
    Object.values(C.PLATFORMS).filter(function(p){ return contagem[p.id] || p === plat; }).map(function(p){
      return '<button aria-pressed="'+(p === plat)+'" onclick="setPlatform(\''+p.id+'\')">'+esc(p.name)+' ('+contagem[p.id]+')</button>'; }).join('')+'</div>';
  if (!list.length) h += '<p class="note">Nenhum agente aqui ainda.</p>';
  var ordem = Object.keys(C.PLATFORMS);
  h += '<div class="grid2">';
  list.sort(function(x,y){ return ordem.indexOf(x.platform)-ordem.indexOf(y.platform) || x.slot-y.slot; }).forEach(function(a){
    var w = C.workload(a.id, S.tasks);
    var estado = (ocupadoAgente[a.id] ? '<span class="chip on">Trabalhando agora</span>' : '')+
      (a.fila && a.fila.length ? '<span class="chip">'+a.fila.length+' na fila'+(a.filaPausada?', pausada':'')+'</span>' : '')+
      (a.liberdade ? '<span class="chip on">Liberdade ligada</span>' : '')+
      (a.status === 'pausado' ? '<span class="chip">Pausado</span>' : '');
    h += '<div class="agent"><div class="row">'+avatar(a)+
      '<div style="flex:1;min-width:0"><div class="nm">'+esc(a.name)+'</div><div class="meta">'+
      esc(C.roleLabel(a.role))+' no '+esc(C.PLATFORMS[a.platform].name)+'</div></div>'+
      '<button class="dots" onclick="agentModal(\''+a.id+'\')" aria-label="Editar '+esc(a.name)+'" title="Editar">'+ic('lapis')+'</button></div>'+
      (w.total ? '<div class="meta">'+w.done+' de '+w.total+(w.total === 1 ? ' tarefa pronta' : ' tarefas prontas')+'</div><div class="bar"><i style="width:'+w.pct+'%"></i></div>' : '')+
      (estado ? '<div class="row">'+estado+'</div>' : '')+
      '<div class="row"><button class="open" onclick="openAgent(\''+a.id+'\')">Abrir conta</button>'+
      '<button class="btn" onclick="abrirMensageiro(\''+a.id+'\')">Mensagem</button></div></div>';
  });
  h += '</div>';
  h += ajuda('Cada conta fica num espaço separado: entre em contas diferentes sem uma sair da outra. O lápis troca nome, função, cor e missão, e também remove o perfil. '+
    'O aplicativo <b>nunca pede sua senha</b>: você entra na conta só na página oficial da plataforma. Algumas podem bloquear a entrada com '+
    'o Google dentro do aplicativo; nesse caso use seu endereço e sua senha na página oficial.');
  return h;
}
var TELA_BASE = 'https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/object/public/equipe/';
var TELA_SEATS = [
  { id:'muse-principal', name:'Muse Principal' },
  { id:'programador', name:'Programador' },
  { id:'visual', name:'Visual' },
  { id:'revisor', name:'Revisor' },
  { id:'testador', name:'Testador' }
];
function transmissoesHtml(){
  return '<details class="ajuda" id="telasEquipe" ontoggle="if(this.open)atualizarTelas()"><summary>Telas da equipe ao vivo</summary><div class="telas">'+
    TELA_SEATS.map(function(seat){
      return '<div><img id="tela-'+seat.id+'" alt="Tela de '+esc(seat.name)+'" onclick="telaGrande(\''+seat.id+'\',\''+seat.name+'\')" '+
        'onerror="this.style.opacity=0.25" onload="this.style.opacity=1">'+
        '<span id="selo-'+seat.id+'">sem transmissão</span><b>'+esc(seat.name)+'</b></div>';
    }).join('')+'</div><p>Toque numa tela para ver grande. AO VIVO só aparece com transmissão de verdade.</p></details>';
}
function atualizarTelas(){
  var caixa = document.getElementById('telasEquipe');
  if (!caixa || !caixa.open) return;
  TELA_SEATS.forEach(function(seat){
    var img = document.getElementById('tela-' + seat.id);
    var selo = document.getElementById('selo-' + seat.id);
    if (!img) return;
    var url = TELA_BASE + 'tela-' + seat.id + '.png';
    img.src = url + '?t=' + Date.now();
    fetch(url, { method:'HEAD' }).then(function(r){
      if (!selo) return;
      var lm = Date.parse(r.headers.get('last-modified') || '');
      var idade = lm ? (Date.now() - lm) / 1000 : 9999;
      if (idade < 15) { selo.textContent = 'AO VIVO'; selo.style.background = '#e63946'; }
      else if (idade < 180) { selo.textContent = 'atualizou há pouco'; selo.style.background = '#b7791f'; }
      else { selo.textContent = 'sem transmissão'; selo.style.background = '#666'; }
    }).catch(function(){});
  });
}
setInterval(function(){ if (S.view === 'chat') atualizarTelas(); }, 2000);
function telaGrande(id, nome){
  showModal('<h3>Tela de '+esc(nome)+'</h3>'+
    '<img id="telaGrandeImg" src="'+TELA_BASE+'tela-'+id+'.png?t='+Date.now()+'" '+
    'style="width:100%;border-radius:6px;border:2px solid var(--linha)">'+
    '<p class="note">Atualizando a cada 2 segundos enquanto ele transmite.</p>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
  var iv = setInterval(function(){
    var img = document.getElementById('telaGrandeImg');
    if (!img) { clearInterval(iv); return; }
    img.src = TELA_BASE + 'tela-' + id + '.png?t=' + Date.now();
  }, 2000);
}
function sincronizarVidaEquipe(){
  try {
    localStorage.setItem('entregasTotal',
      String(S.tasks.filter(function(t){ return t.status==='concluída'; }).length));
    var ideias = S.messages.filter(function(m){ return /ideia/i.test(m.text || ''); })
      .slice(-4).map(function(m){ return String(m.text).replace(/\s+/g,' ').slice(0,40); });
    if (ideias.length) localStorage.setItem('ideiasEquipe', JSON.stringify(ideias));
  } catch(e) {}
}
function viewChat(){
  var act = C.activeAgents(S.agents);
  var h = header();
  var convVivos = C.guestActiveCount(S.settings.team.convidados || [], Date.now());
  h += '<div class="chatfixo"><div class="chathead"><div class="stack">'+
    act.slice(0,5).map(function(a){return avatar(a);}).join('')+'</div>'+
    '<div><b>Conversa geral</b><br><span>'+(act.length===1?'1 agente ativo':act.length+' agentes ativos')+'</span></div>'+
    '<button class="btn" onclick="timesIA()">Times de IA</button>'+
    '<button class="btn" onclick="guestFriendsModal()">Convidar amigos ('+convVivos+' de '+C.GUEST_MAX+')</button>'+
    '<button class="btn icone" onclick="alternarBuscaChat()" aria-label="Pesquisar na conversa" title="Pesquisar na conversa">'+ic('lupa')+'</button>'+
    '<button class="btn icone" onclick="notificacoesModal()" aria-label="Notificações" title="Notificações">'+ic('sino')+'</button></div>';
  if (buscaChatAberta)
    h += '<div class="buscachat"><input id="chatSearch" aria-label="Pesquisar na conversa" placeholder="Palavra, nome ou arquivo..." value="'+esc(buscaChatTermo)+'" oninput="buscarChat(this.value)">'+
      '<div class="resultadosbusca" id="resultadosBusca">'+resultadosBuscaHtml()+'</div></div>';
  h += '</div>'+planoHtml();
  var quem = C.typingList(S.presence, S.agents, Date.now(), S.localActivity);
  h += transmissoesHtml();
  sincronizarVidaEquipe();
  h += '<div class="chatpad" id="msgs">';
  if (!S.messages.length)
    h += '<p class="note">Mande uma missão abaixo (ex.: “criar a página para baixar o jogo”). '+
      'A missão é dividida em partes, uma para cada função. Agentes com <b>chave de resposta automática</b> '+
      '(a chave chamada de API: Gemini, ChatGPT, Claude, OpenRouter, OpenCode Zen/Go, Groq, DeepSeek, Mistral ou outra compatível, em Ajustes) respondem aqui, cada um na fila dele, '+
      'aproveitando o que o colega disse. Contas <b>Muse</b> e contas sem essa chave trabalham pelo '+
      'botão <b>Copiar texto pronto</b>: você cola na conta aberta e registra o retorno aqui — o aplicativo não finge resposta de agente.</p>';
  // Conversa direta do mensageiro e sincronizacao de reuniao nao
  // poluem a conversa geral (ficam nas telas delas).
  S.messages.forEach(function(m){
    if (C.diretaDeMensagem(m.text)) return;
    if (/\[reuniao-sync:/.test(String(m.text || ''))) return;
    if (/\[diario-sync:/.test(String(m.text || ''))) return;
    h += msgHtml(m);
  });
  // Bolha de presença REAL no fim da conversa, dentro do fluxo (estilo Muse):
  // só aparece quem anunciou o passo na sala agora há pouco, ou agente com
  // chave respondendo de verdade neste aparelho. Ninguém ativo = nada.
  quem.forEach(function(q){ h += presenceHtml(q); });
  h += '</div>';
  h += '<div class="composer">'+
    '<label class="send" title="Enviar foto, vídeo ou arquivo">'+ic('clipe')+
    '<input type="file" style="display:none" onchange="enviarAnexo(this)"></label>'+
    '<datalist id="destinos-chat"><option value="@todos ">'+agentesCadastrados().map(a=>'<option value="@'+esc(a.name)+' ">').join('')+'</datalist>'+
    '<input id="chatInput" list="destinos-chat" aria-label="Mensagem" placeholder="Missão para a equipe, ou @nome para um agente" '+
    'onkeydown="if(event.key===\'Enter\')sendMission()">'+
    '<button class="send" onclick="sendMission()" aria-label="Enviar">'+ic('enviar')+'</button></div>';
  return h;
}
function seenHtml(m){
  var quem = C.seenBy(m, S.presence, S.agents);
  if (!quem.length) return '';
  return '<div class="seenby" title="'+esc(quem.join(', '))+'">Visto por '+quem.length+'</div>';
}
function presenceHtml(q){
  var a = agentById(q.id);
  var av = a ? avatar(a) : boneco(q.id, q.name, '#b4e48b');
  var detail = q.detail && q.detail.length > 60 ? q.detail.slice(0,60).trim()+'…' : q.detail;
  return '<div class="msg presenca">'+av+'<div style="min-width:0">'+
    '<div class="who"><b>'+esc(q.name)+'</b></div>'+
    '<div class="bubble estado">'+esc(C.presenceLabel(q.kind, detail))+
    '<span class="pontos"><i>.</i><i>.</i><i>.</i></span></div></div></div>';
}
// ===== v3.80: visualizador de imagem/video com zoom e download =====
// Clicar na imagem (sala, mural, anexos) abre em tela cheia: zoom com
// dois dedos, botoes +/-, arrastar ampliada, tamanho normal, fechar e
// Download que baixa no dispositivo (pasta Downloads/galeria).
function baixarArquivo(url, nome){
  nome = C.nomeArquivoMidia(url, nome);
  try {
    if (window.Android && Android.baixarArquivo) {
      Android.baixarArquivo(url, nome);
      toast('Baixando ' + nome + '... veja na pasta Downloads do celular');
      return;
    }
    if (window.Android && Android.openExternal) {
      // No celular: endereco que forca baixar; o navegador salva o
      // arquivo na pasta Downloads do dispositivo.
      Android.openExternal(C.urlDownloadMidia(url, nome));
      toast('Baixando ' + nome + '... veja na pasta Downloads do celular');
      return;
    }
  } catch(e) {}
  // Navegador comum (previa): baixa o arquivo de verdade.
  toast('Baixando ' + nome + '...');
  fetch(url).then(function(r){
    if (!r.ok) throw new Error('erro ' + r.status);
    return r.blob();
  }).then(function(blob){
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
    toast('Download pronto: ' + nome);
  }).catch(function(){
    window.open(C.urlDownloadMidia(url, nome), '_blank');
    toast('Abri o arquivo para baixar: ' + nome);
  });
}
var visualizador = null;
function fecharVisualizador(){
  if (visualizador && visualizador.el) visualizador.el.remove();
  visualizador = null;
}
function abrirVisualizador(url, nome){
  fecharVisualizador();
  nome = C.nomeArquivoMidia(url, nome);
  var ehVideo = C.ehVideoMidia(nome) || C.ehVideoMidia(url);
  var el = document.createElement('div');
  el.id = 'visualizadorMidia';
  el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#050a05;' +
    'display:flex;flex-direction:column;color:#fff;font-family:inherit';
  var btn = 'background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.35);' +
    'border-radius:14px;padding:12px 14px;font-size:16px;font-weight:900;cursor:pointer';
  el.innerHTML =
    '<div style="display:flex;align-items:center;gap:8px;padding:12px">' +
      '<div style="flex:1;min-width:0;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
        esc(nome) + '</div>' +
      '<button type="button" id="vizFechar" style="' + btn + '">Fechar</button></div>' +
    '<div id="vizPalco" style="flex:1;overflow:hidden;position:relative;touch-action:none;' +
      'display:flex;align-items:center;justify-content:center">' +
      (ehVideo
        ? '<video id="vizMidia" src="' + esc(url) + '" controls autoplay playsinline ' +
          'style="max-width:100%;max-height:100%"></video>'
        : '<img id="vizMidia" src="' + esc(url) + '" alt="' + esc(nome) + '" draggable="false" ' +
          'style="max-width:100%;max-height:100%;user-select:none;-webkit-user-select:none">') +
    '</div>' +
    '<div style="display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;flex-wrap:wrap">' +
      (ehVideo ? '' :
        '<button type="button" id="vizMenos" style="' + btn + '">Diminuir zoom</button>' +
        '<span id="vizZoom" style="min-width:58px;text-align:center;font-weight:900">100%</span>' +
        '<button type="button" id="vizMais" style="' + btn + '">Aumentar zoom</button>' +
        '<button type="button" id="vizNormal" style="' + btn + '">Tamanho normal</button>') +
      '<button type="button" id="vizBaixar" style="' + btn +
        ';background:#b4e48b;color:#14232a">Download</button>' +
    '</div>' +
    (ehVideo ? '' : '<div style="text-align:center;padding:0 12px 14px;opacity:.85;font-size:14px">' +
      'Zoom com dois dedos ou nos botões · arraste a imagem ampliada · toque duas vezes para ampliar</div>');
  document.body.appendChild(el);
  visualizador = { el:el, url:url, nome:nome, escala:1, tx:0, ty:0 };
  var midia = el.querySelector('#vizMidia');
  var palco = el.querySelector('#vizPalco');
  var rotulo = el.querySelector('#vizZoom');
  function aplicar(){
    if (!ehVideo)
      midia.style.transform = 'translate(' + visualizador.tx + 'px,' +
        visualizador.ty + 'px) scale(' + visualizador.escala + ')';
    if (rotulo) rotulo.textContent = Math.round(visualizador.escala * 100) + '%';
  }
  function zoom(passo){
    visualizador.escala = C.zoomMidia(visualizador.escala, passo);
    if (visualizador.escala <= 1) { visualizador.tx = 0; visualizador.ty = 0; }
    aplicar();
  }
  el.querySelector('#vizFechar').onclick = fecharVisualizador;
  el.querySelector('#vizBaixar').onclick = function(){ baixarArquivo(url, nome); };
  if (!ehVideo) {
    el.querySelector('#vizMais').onclick = function(){ zoom(1.4); };
    el.querySelector('#vizMenos').onclick = function(){ zoom(1 / 1.4); };
    el.querySelector('#vizNormal').onclick = function(){
      visualizador.escala = 1; visualizador.tx = 0; visualizador.ty = 0; aplicar();
    };
    palco.addEventListener('wheel', function(ev){
      ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.15 : 1 / 1.15);
    }, { passive:false });
    var ponteiros = {}, distIni = 0, escalaIni = 1, ultimo = null, ultimoToque = 0;
    palco.addEventListener('pointerdown', function(ev){
      ponteiros[ev.pointerId] = { x:ev.clientX, y:ev.clientY };
      palco.setPointerCapture(ev.pointerId);
      var ids = Object.keys(ponteiros);
      if (ids.length === 2) {
        var a = ponteiros[ids[0]], b = ponteiros[ids[1]];
        distIni = Math.hypot(a.x - b.x, a.y - b.y); escalaIni = visualizador.escala;
      }
      ultimo = { x:ev.clientX, y:ev.clientY };
      var agora = Date.now();
      if (ids.length === 1 && agora - ultimoToque < 320) {
        visualizador.escala = visualizador.escala > 1 ? 1 : 2.5;
        if (visualizador.escala === 1) { visualizador.tx = 0; visualizador.ty = 0; }
        aplicar();
      }
      ultimoToque = agora;
    });
    palco.addEventListener('pointermove', function(ev){
      if (!ponteiros[ev.pointerId]) return;
      ponteiros[ev.pointerId] = { x:ev.clientX, y:ev.clientY };
      var ids = Object.keys(ponteiros);
      if (ids.length === 2 && distIni > 0) {
        var a = ponteiros[ids[0]], b = ponteiros[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y);
        visualizador.escala = C.zoomMidia(escalaIni, dist / distIni);
        aplicar();
      } else if (ids.length === 1 && ultimo && visualizador.escala > 1) {
        visualizador.tx += ev.clientX - ultimo.x;
        visualizador.ty += ev.clientY - ultimo.y;
        aplicar();
      }
      ultimo = { x:ev.clientX, y:ev.clientY };
    });
    function soltar(ev){
      delete ponteiros[ev.pointerId];
      if (Object.keys(ponteiros).length < 2) distIni = 0;
      ultimo = null;
    }
    palco.addEventListener('pointerup', soltar);
    palco.addEventListener('pointercancel', soltar);
  }
  aplicar();
  return visualizador;
}
function cliqueVisualizador(url, nome){
  return 'abrirVisualizador(decodeURIComponent(\'' + encodeURIComponent(url) +
    '\'),decodeURIComponent(\'' + encodeURIComponent(nome || '') + '\'))';
}

function anexoHtml(texto){
  var m = String(texto || '').match(/\[arquivo:([^\]]+)\]\((https?:[^)\s]+)\)/);
  var tela = String(texto || '').match(/\[tela:([^\]]+)\]\((https?:[^)\s]+)\)/);
  var limpo = String(texto || '')
    .replace(/\[arquivo:[^\]]+\]\(https?:[^)\s]+\)/, '')
    .replace(/\[tela:[^\]]+\]\(https?:[^)\s]+\)/, '').trim();
  if (tela)
    return (limpo ? esc(limpo) : '') +
      '<div style="margin-top:8px"><div style="font-weight:900">Tela de '+esc(tela[1])+'</div>'+
      '<img src="'+esc(tela[2])+'" onclick="'+cliqueVisualizador(tela[2],'tela-'+tela[1]+'.png')+'" title="Toque para visualizar com zoom" style="max-width:100%;border-radius:6px;border:2px solid var(--linha);cursor:zoom-in"></div>';
  var h = limpo ? esc(limpo) : '';
  if (m) {
    var nome = m[1], url = m[2];
    if (/\.(png|jpe?g|gif|webp)$/i.test(nome))
      h += '<div style="margin-top:8px"><img src="'+esc(url)+'" onclick="'+cliqueVisualizador(url,nome)+'" title="Toque para visualizar com zoom" style="max-width:100%;border-radius:6px;border:2px solid var(--linha);cursor:zoom-in" alt="'+esc(nome)+'"></div>' +
        '<div style="font-size:13px;opacity:.8;margin-top:4px">Toque na imagem para visualizar, dar zoom e baixar</div>';
    else if (/\.(mp4|webm|mov)$/i.test(nome))
      h += '<div style="margin-top:8px"><video src="'+esc(url)+'" controls style="max-width:100%;border-radius:6px"></video></div>' +
        '<div class="msgbtns"><button type="button" onclick="'+cliqueVisualizador(url,nome)+'">Abrir vídeo em tela cheia</button></div>';
    else if (/\.(mp3|ogg|wav|m4a)$/i.test(nome))
      h += '<div style="margin-top:8px"><audio src="'+esc(url)+'" controls style="width:100%"></audio></div>';
    h += '<div class="msgbtns"><button type="button" onclick="baixarArquivo(decodeURIComponent(\''+
      encodeURIComponent(url)+'\'),decodeURIComponent(\''+encodeURIComponent(nome)+'\'))">'+
      'Download '+esc(nome)+'</button></div>';
  }
  return h;
}
function aprovarHtml(m){
  var gh = /\[github:([a-zA-Z0-9-]+)\]/.exec(String(m.text || ''));
  if (gh && m.from !== 'owner') {
    var pend = S.settings.githubPending;
    if (!pend || pend.id !== gh[1] || pend.estado !== 'aguardando')
      return '<div class="aviso" style="margin-top:8px">Pedido de envio ao GitHub já decidido</div>';
    return '<div class="actions">' +
      '<button onclick="decidirGithub(\''+gh[1]+'\',true)" class="btn-lime">Aprovar envio</button>' +
      '<button onclick="decidirGithub(\''+gh[1]+'\',false)" class="btn">Recusar</button></div>';
  }
  if (m.from === 'owner' || m.role === 'Convidado' || /^convidado-/.test(m.agentId || '')) return '';
  var texto = String(m.text || '').trim();
  if (!/APROVAR\?\s*$/.test(texto)) return '';
  var id = m.remoteId || m.id || '';
  var decididos = JSON.parse(localStorage.getItem('aprovacoesDecididas') || '[]');
  var jaDecidiu = decididos.indexOf(String(id)) >= 0 || S.messages.some(function(x){
    return x.from === 'owner' && String(x.text || '').indexOf('(pedido ' + id + ')') >= 0;
  });
  if (jaDecidiu)
    return '<div class="aviso" style="margin-top:8px">Decisão já registrada</div>';
  return '<div class="actions">'+
    '<button onclick="decidirAprovacao(\''+id+'\',true)" class="btn-lime">Aprovar</button>'+
    '<button onclick="decidirAprovacao(\''+id+'\',false)" class="btn">Recusar</button></div>';
}
function decidirAprovacao(id, aprovado){
  var decididos = JSON.parse(localStorage.getItem('aprovacoesDecididas') || '[]');
  if (decididos.indexOf(String(id)) >= 0) { toast('Esse pedido já foi decidido'); return; }
  decididos.push(String(id));
  localStorage.setItem('aprovacoesDecididas', JSON.stringify(decididos));
  var inp = document.getElementById('chatInput');
  if (inp) inp.value = (aprovado ? 'Aprovado' : 'Recusado') +
    (id ? ' (pedido ' + id + ')' : '') + '. Pode seguir' + (aprovado ? '.' : ' de outro jeito.');
  sendMission();
}
function textoSemMarcas(t){
  return String(t || '')
    .replace(/\s*\[hotel-agente:[^\]]+\]/g, '')
    .replace(/\s*\[hotel-agente-acao:[^\]]+\]/g, '')
    .replace(/\s*\[hotel-reuniao:[^\]]+\]/g, '')
    .replace(/\s*\[direta:[^\]]+\]/g, '')
    .replace(/\s*\[reuniao-sync:[^\]]+\]/g, '')
    .replace(/\s*\[diario-sync:[^\]]+\]/g, '');
}
function msgHtml(m){
  if (m.from !== 'owner' && m.role !== 'Convidado') m = Object.assign({}, m, { text:C.semEmoji(m.text) });
  if (m.from==='system' && /\[ponte-canva:([^\]]+)\]/.test(String(m.text || ''))) {
    var chaveCanva = String(m.text).match(/\[ponte-canva:([^\]]+)\]/)[1];
    var pendenteCanva = S.settings.canvaBridge.pendentes[chaveCanva];
    return '<div class="msg system" id="'+msgDomId(m)+'"><div style="flex:1"><div class="bubble">'+
      esc(textoSemMarcas(String(m.text).replace(/\s*\[ponte-canva:[^\]]+\]/,'')))+'</div>'+
      (pendenteCanva ? '<div class="seenby">'+esc(C.canvaEstadoLabel(pendenteCanva.estado))+' — quem executa é o Muse Principal, Gerente e executor do Canva; você só loga na página oficial e ele termina escondido.</div>'+
        '<div class="msgbtns"><button onclick="pedirMuseCanva(\''+esc(chaveCanva)+'\')">Muse, faça no Canva por mim</button>'+
        '<button onclick="abrirCanvaOficial(\''+esc(chaveCanva)+'\')">Abrir Canva oficial</button>'+
        '<button onclick="confirmarLoginCanva(\''+esc(chaveCanva)+'\')">Já loguei — Muse pode criar</button>'+
        '<button onclick="retornoPonteCanvaModal(\''+esc(chaveCanva)+'\')">Trazer resultado</button></div>'
        : '<div class="seenby">Pronto — arte já publicada na sala pelo Muse Principal</div>')+
      seenHtml(m)+'</div></div>';
  }
  if (m.from==='system' && /\[ponte-flow:([^\]]+)\]/.test(String(m.text || ''))) {
    var chaveFlow = String(m.text).match(/\[ponte-flow:([^\]]+)\]/)[1];
    var pendenteFlow = S.settings.flowBridge.pendentes[chaveFlow];
    return '<div class="msg system" id="'+msgDomId(m)+'"><div style="flex:1"><div class="bubble">'+
      esc(String(m.text).replace(/\s*\[ponte-flow:[^\]]+\]/,''))+'</div>'+
      (pendenteFlow ? '<div class="seenby">'+esc(C.flowEstadoLabel(pendenteFlow.estado))+' — quem executa é o Muse Principal, Gerente e executor do Flow; a sessão fica conectada e você só loga de novo se ela cair.</div>'+
        '<div class="msgbtns"><button onclick="pedirMuseFlow(\''+esc(chaveFlow)+'\')">Muse, faça no Flow por mim</button>'+
        '<button onclick="abrirFlowOficial(\''+esc(chaveFlow)+'\')">Abrir Flow oficial conectado</button>'+
        '<button onclick="confirmarLoginFlow(\''+esc(chaveFlow)+'\')">Sessão caiu e já loguei de novo</button>'+
        '<button onclick="retornoPonteFlowModal(\''+esc(chaveFlow)+'\')">Trazer resultado</button></div>'
        : '<div class="seenby">Pronto — resultado já publicado na sala pelo Muse Principal</div>')+
      seenHtml(m)+'</div></div>';
  }
  if (m.from==='system' && /\[ponte-gemini:([^\]]+)\]/.test(String(m.text || ''))) {
    var chavePonte = String(m.text).match(/\[ponte-gemini:([^\]]+)\]/)[1];
    var pendentePonte = S.settings.geminiBridge.pendentes[chavePonte];
    return '<div class="msg system" id="'+msgDomId(m)+'"><div style="flex:1"><div class="bubble">'+
      esc(String(m.text).replace(/\s*\[ponte-gemini:[^\]]+\]/,''))+'</div>'+
      (pendentePonte ? '<div class="msgbtns"><button onclick="copiarTextoPonteGemini(\''+esc(chavePonte)+'\')">Texto pronto · Gemini</button>'+
        '<button onclick="openAgent(\''+C.GEMINI_BRIDGE.id+'\')">Abrir Gemini</button>'+
        '<button onclick="retornoPonteGeminiModal(\''+esc(chavePonte)+'\')">Registrar retorno · Gemini</button></div>'
        : '<div class="seenby">Retorno do Gemini já publicado</div>')+
      seenHtml(m)+'</div></div>';
  }
  if (m.from==='system')
    return '<div class="msg system" id="'+msgDomId(m)+'"><div style="flex:1"><div class="bubble">'+anexoHtml(m.text)+'</div>'+aprovarHtml(m)+'<div>'+
      (m.agentIds ? '<div class="msgbtns">'+m.agentIds.map(function(id){
        var a=agentById(id); if(!a) return '';
        return '<button onclick="copyPrompt(\''+id+'\')">Texto pronto · '+esc(a.name)+'</button>'+
               '<button onclick="openAgent(\''+id+'\')">Abrir '+esc(a.name)+'</button>'+
               '<button onclick="returnModal(\''+id+'\')">Registrar retorno · '+esc(a.name)+'</button>';
      }).join('')+'</div>' : '')+'</div>'+seenHtml(m)+'</div></div>';
  var a = m.agentId ? agentById(m.agentId) : null;
  // Mensagem vinda da sala: quem escreveu é o autor gravado na sala
  // (autor_nome/funcao), nunca o nome de um perfil local com o mesmo id.
  var name = m.from==='owner' ? 'Você (dono)'
    : (m.agentName || (a ? a.name : 'Agente'));
  var role = C.roleLabel(m.role || (a ? a.role : 'Agente'));
  var tag = m.from==='owner' ? '<span class="tag owner">Dono</span>'
    : role==='Convidado' ? '<span class="tag">Convidado</span>'
    : '<span class="tag'+(role==='Gerente'?' mgr':'')+'">'+esc(role)+'</span>';
  var CORES = { 'muse-principal':'#A6F750', 'muse-blitz':'#4CC9F0',
    'revisor':'#FFB703', 'testador':'#F472B6', 'visual':'#F72585' };
  var cor = CORES[m.agentId] || (a && a.name === name ? a.color : '#A6F750');
  var av = a && a.name === name ? avatar(a) : boneco(m.agentId || 'dono', name, cor);
  return '<div class="msg'+(m.from==='owner'?' owner':'')+'" id="'+msgDomId(m)+'">'+av+'<div style="flex:1;min-width:0">'+
    '<div class="who"><b>'+esc(name)+'</b>'+tag+'<time>'+fmtTime(m.time)+'</time></div>'+
    '<div class="bubble">'+anexoHtml(textoSemMarcas(m.text))+'</div>'+aprovarHtml(m)+seenHtml(m)+'</div></div>';
}
/* ---------- escritório virtual (v1.7) ----------
   Cena aprovada pelo dono na prévia v5 (modelo da foto dele): escritório
   pixel visto de cima. Balãozinho e plaquinha seguem a presença REAL da
   sala — sem anúncio fresco, nenhum balão aparece (nada fingido). */
var OFFICE_SEATS = [
  { ids:['muse-principal'], name:'Muse Principal', color:'#A6F750', x:17.2, balaoY:20.6, placaY:44.0 },
  { ids:['programador','muse-blitz'], name:'Programador', color:'#4CC9F0', x:35.0, balaoY:24.2, placaY:47.3 },
  { ids:['revisor'], name:'Revisor', color:'#FFB703', x:53.3, balaoY:20.6, placaY:44.0 },
  { ids:['testador'], name:'Testador', color:'#F472B6', x:71.1, balaoY:24.2, placaY:47.3 },
  { ids:['visual'], name:'Visual', color:'#F72585', x:63.3, balaoY:53.7, placaY:67.4 }
];
function officeStatus(seat){
  var row = null;
  seat.ids.forEach(function(id){ if (!row && S.presence[id]) row = S.presence[id]; });
  var local = null;
  seat.ids.forEach(function(id){ if (!local && S.localActivity[id]) local = S.localActivity[id]; });
  if (local && local.kind)
    return { texto:C.presenceLabel(local.kind, local.detail).replace(/^está /,'')+'…', fresco:true };
  var act = C.activityOf(row, Date.now());
  if (act) {
    var t = act.kind==='trabalhando' && act.detail ? act.detail
      : C.presenceLabel(act.kind, act.detail).replace(/^está /,'');
    return { texto:t+'…', fresco:true };
  }
  var visto = row ? (typeof row.visto_em==='number' ? row.visto_em : Date.parse(row.visto_em||'')) : 0;
  var idade = visto ? Date.now()-visto : Infinity;
  if (row && String(row.status||'').toLowerCase()==='ativo' && idade < 5*60*1000)
    return { texto:'livre', fresco:true };
  return { texto: row ? 'sem anúncio recente' : 'ainda não entrou na sala', fresco:false };
}
function viewEscritorio(){
  // Joguinho novo (v3.82, ponte nativa v3.83): o Hotel Aurora que o @Bakeend colocou no
  // GitHub, sem mudar conteúdo/visual/regras, só adaptado para o
  // celular (assets/hotel/ + ponte-mobile.js). O mundo antigo continua
  // no código, mas a tela do joguinho agora é o hotel dele.
  if (guestSession && !C.guestCan(guestSessionGuest(), 'mundo')) {
    return header() + '<p class="note">O dono não liberou entrar no mundo/joguinho para você.</p>' +
      '<div class="actions"><button class="btn" onclick="go(\'convidado\')">Voltar para a conversa</button></div>';
  }
  // v3.87: o jogo vive num recipiente fixo fora do #app (garantirHotel),
  // pre-carregado em segundo plano ao abrir o aplicativo e mantido vivo
  // ao sair/voltar: clicar em Escritorio so mostra o que ja carregou,
  // sem recriar nem recarregar o iframe (pedido 23:28, demorava abrir).
  // A tela em si e so o fundo preto atras do recipiente em tela cheia.
  return '<div style="position:fixed;inset:0;background:#000"></div>';
}
/* ---------- hotel persistente + pre-carregamento (v3.87) ---------- */
var hotelRecipiente = null;
var hotelPreloadAgendado = false;
function hotelPodeEntrar(){
  return !(guestSession && !C.guestCan(guestSessionGuest(), 'mundo'));
}
function garantirHotel(){
  if (hotelRecipiente) return hotelRecipiente;
  // APK v3.83+ serve o hotel em https://hotel.local (ponte nativa);
  // APK antigo nao conhece esse endereco, entao abre o arquivo local
  // e a ponte le os dados direto do aparelho (v3.84, print 23:07).
  var nativoHotel = 0;
  try { if (window.Android && Android.codigoNativoApp) nativoHotel = Android.codigoNativoApp(); } catch(e) {}
  var hotelSrc = (nativoHotel >= 105 ? 'https://hotel.local/index.html' : 'hotel/index.html') + '?v=440'; // v4.26: sem versao no endereco, o navegador do PC segurava o hotel antigo (sem salas novas)
  var div = document.createElement('div');
  div.id = 'hotelTelaCheia';
  div.style.cssText = 'position:fixed;inset:0;z-index:80;background:#000;display:none';
  // v3.85: tela cheia de verdade; v3.86: sem piscar azul ao tocar.
  div.innerHTML =
    '<iframe id="hotelFrame" src="' + hotelSrc + '" title="Hotel Aurora - joguinho" ' +
    'style="display:block;width:100vw;height:100dvh;border:0;background:#000;' +
    '-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;outline:none" ' +
    'allow="fullscreen"></iframe>' +
    '<button id="hotelVoltar" class="btn" onclick="go(\'chat\')">' + ic('esquerda') + ' Painel</button>';
  document.body.appendChild(div);
  var frHotel = div.querySelector('iframe');
  if (frHotel) frHotel.addEventListener('load', function(){
    enviarCadastroAgentesHotel();
    setTimeout(enviarCadastroAgentesHotel, 800);
  });
  hotelRecipiente = div;
  return div;
}

// v3.89: foto da Camera Aurora vinda do iframe do hotel (quando a
// ponte Android nao esta visivel dentro do iframe). So aceita do
// proprio hotelFrame e entrega para o Android salvar na galeria.
window.addEventListener('message', function(ev){
  try {
    var fr = document.getElementById('hotelFrame');
    // v4.05: no APK o hotel roda em https://hotel.local e o app pai
    // em file:// (origem "null"): exigir a mesma origem descartava
    // TODA mensagem do hotel (pedido @nome, cadastro, foto, acao).
    // A conferencia forte e a fonte ser o proprio hotelFrame.
    var origemOk = ev.origin === location.origin ||
      ev.origin === 'https://hotel.local' || ev.origin === 'null';
    if (!fr || ev.source !== fr.contentWindow || !origemOk) return;
    var d = ev.data || {};
    if (d.tipo === 'hotel-foto-erro') {
      if (window.Android && Android.toast) Android.toast(String(d.texto || 'Nao consegui baixar a foto.'));
      return;
    }
    // v3.97: pedido do Hotel Aurora (:muse/:claude do jogo ou
    // @nome pela ponte) entra na Sala da Equipe como TAREFA com
    // responsavel e situacao, mensagem na conversa e item no mural.
    // A ponte do hotel nunca ve o codigo da equipe nem credencial.
    if (d.tipo === 'hotel-agentes-cadastro-pedir') {
      enviarCadastroAgentesHotel(); return;
    }
    if (d.tipo === 'hotel-agentes-cadastrar') {
      go('contas'); agentModal(null); return;
    }
    if (d.tipo === 'hotel-agente-pedido' && d.pedido) {
      receberPedidoHotel(d.pedido);
      return;
    }
    // v4.07: :plano/:aprovar/:parar/:forcar digitados no chat do
    // Hotel chegam por postMessage (no APK o pai e de outra origem
    // e funcaoPai nao alcanca comandoEquipe).
    if (d.tipo === 'hotel-comando-equipe' && d.texto) {
      if (typeof comandoEquipe === 'function') comandoEquipe(String(d.texto));
      return;
    }
    if (d.tipo === 'hotel-recuperacao-resposta') {
      receberRespostaRecuperacao(d);
      return;
    }
    // v3.98: reuniao num quarto do jogo e acao de agente no jogo
    // entram na Sala (reuniao/mensagem/mural e tarefa/mensagem/mural).
    // So do proprio hotelFrame (conferido acima); sem credencial aqui.
    if (d.tipo === 'hotel-reuniao-quarto') {
      receberReuniaoQuartoHotel(d.reuniao || d);
      return;
    }
    if (d.tipo === 'hotel-agente-acao') {
      receberAcaoAgenteHotel(d.acao || d);
      return;
    }
    if (d.tipo === 'hotel-quarto-contexto-resposta' ||
        d.tipo === 'hotel-quarto-resultado') {
      var pend = pendentesQuarto[d.id];
      if (pend) { delete pendentesQuarto[d.id]; pend(d); }
      return;
    }
    if (d.tipo !== 'hotel-foto-png' || !d.base64 || !d.nome) return;
    if (window.Android && Android.salvarFotoPng)
      Android.salvarFotoPng(String(d.base64), String(d.nome));
    else if (window.Android && Android.toast)
      Android.toast('Instale o APK novo do Agentes Superior para salvar a foto na galeria.');
  } catch(e) {}
});

// v3.98: eventos do Hotel Aurora sem duplicar (mesmo id nao entra 2x).
function hotelEventoNovo(id){
  id = String(id || '');
  if (!id) return true;
  if (S.hotelEventosProcessados.indexOf(id) >= 0) return false;
  S.hotelEventosProcessados.push(id);
  if (S.hotelEventosProcessados.length > 300)
    S.hotelEventosProcessados = S.hotelEventosProcessados.slice(-300);
  return true;
}
function receberReuniaoQuartoHotel(d){
  if (!hotelEventoNovo(d && d.id)) return;
  var conv = C.reuniaoQuartoHotelParaSala(d, agentesCadastrados());
  var r = C.novaReuniao({ titulo:conv.titulo, pauta:conv.pauta,
    participantes:conv.participantesIds }, agentesCadastrados());
  r.origemHotel = true; r.quartoHotel = conv.quarto;
  S.reunioes.push(r);
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:conv.mensagem });
  S.board.push({ id:C.uid(), agentName:'Hotel Aurora',
    title:conv.muralTitulo, text:conv.muralTexto, link:'',
    time:Date.now() });
  // Linhas "Tarefa: @Nome ..." da ata viram tarefas de verdade.
  if (conv.ataTexto) {
    var ata = C.ataDaReuniao(r, conv.ataTexto, agentesCadastrados());
    ata.tarefas.forEach(function(t){
      S.tasks.push({ id:C.uid(), title:t.titulo,
        desc:'Tarefa da reunião do Hotel Aurora "' + conv.titulo + '".',
        agentId:t.agentId, agentName:t.agentName, status:'a fazer', avisar:true,
        mission:t.titulo, created:Date.now(), updatedAt:Date.now() });
    });
    r.decisoes = ata.decisoes; r.ata = ata.ata || conv.ataTexto;
  }
  registrarDiario('', 'Hotel Aurora',
    'Reunião registrada na Sala: ' + conv.titulo, 'hotel');
  persistirReuniao(r);
  save(); if (screen === 'chat' || screen === 'reuniao' || screen === 'mural') render();
  syncNow(false);
  toast('Reunião do Hotel Aurora registrada na Sala');
}
function receberAcaoAgenteHotel(d){
  if (!hotelEventoNovo(d && d.id)) return;
  var conv = C.acaoAgenteHotelParaSala(d, agentesCadastrados());
  S.tasks.push({ id:C.uid(), title:conv.titulo, desc:conv.descricao,
    agentId:conv.responsavelId, agentName:conv.responsavelNome,
    status:'a fazer', mission:conv.titulo,
    hotelPedidoId:String((d && d.id) || ''), created:Date.now(),
    updatedAt:Date.now() });
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:conv.mensagem });
  S.board.push({ id:C.uid(), agentName:'Hotel Aurora',
    title:conv.muralTitulo, text:conv.muralTexto, link:'',
    time:Date.now() });
  registrarDiario(conv.responsavelId, conv.responsavelNome,
    'Ação do Hotel Aurora (' + conv.acao + ') virou tarefa na Sala.',
    'hotel');
  save(); if (screen === 'chat' || screen === 'tarefas' || screen === 'mural') render();
  syncNow(false);
  toast('Ação do Hotel Aurora virou tarefa para @' +
    conv.responsavelNome);
}
// v4.07: resposta/aviso volta para o balao do boneco no Hotel.
// A ponte confere a fonte (janela pai) antes de mostrar.
function enviarBalaoHotel(agente, texto){
  if (!agente) return;
  var fr = document.getElementById('hotelFrame');
  if (!fr || !fr.contentWindow) {
    baloesHotelPendentes.push({ agenteId:agente.id, nome:agente.name,
      texto:String(texto || '') });
    if (baloesHotelPendentes.length > 20)
      baloesHotelPendentes = baloesHotelPendentes.slice(-20);
    return;
  }
  try {
    fr.contentWindow.postMessage({ tipo:'hotel-agente-resposta',
      agenteId:agente.id, nome:agente.name,
      texto:String(texto || '').slice(0, 4000) }, '*');
  } catch(e) {}
}
function receberPedidoHotel(ped){
  var idPedido = String(ped.id || '');
  if (idPedido && S.tasks.some(function(t){ return t.hotelPedidoId === idPedido; }))
    return; // mesmo pedido nao duplica tarefa/mensagem/mural
  aplicarUnificacaoGerente();
  aplicarDeduplicacaoAgentes();
  var cadastrados = agentesCadastrados().filter(function(a){
    return a.status !== 'pausado'; });
  var todos = !!ped.todos || /^@todos\b/i.test(String(ped.texto || ''));
  // @nome que nao e agente da equipe e so conversa no hotel: nao
  // vira tarefa para o Gerente por engano.
  if (!todos && String(ped.tipo || '').charAt(0) === '@' &&
      !C.agentePorMencao(String(ped.texto || ''), cadastrados) &&
      !C.agentePorMencao(String(ped.tipo || ''), cadastrados) &&
      !agenteCadastradoPorId(ped.agenteId)) return;
  var conv = C.pedidoHotelParaSala(ped, cadastrados);
  if (!conv.responsavelId) { toast('Nenhuma IA cadastrada ainda: cadastre uma IA para receber pedidos do Hotel Aurora.'); return; }
  var tarefaHotel = { id:C.uid(), title:conv.titulo, desc:conv.descricao,
    agentId:conv.responsavelId, agentName:conv.responsavelNome,
    status:conv.status, mission:String(ped.texto || ''),
    hotelPedidoId:idPedido, hotelDeNome:String(ped.deNome || 'jogador'),
    created:Date.now(), updatedAt:Date.now() };
  S.tasks.push(tarefaHotel);
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:conv.mensagem });
  S.board.push({ id:C.uid(), agentName:'Hotel Aurora',
    title:conv.muralTitulo, text:conv.muralTexto, link:'',
    time:Date.now() });
  // v4.07 (relato 01/01 02:40: "mando msg no chat e eles nao
  // respondem"): antes o pedido so virava tarefa e ninguem chamava
  // o provedor nem devolvia balao. Agora quem tem chave responde de
  // verdade e a resposta aparece no boneco; sem chave, o balao avisa
  // em portugues, sem fingir resposta da IA.
  var alvos = todos ? cadastrados
    : [agenteCadastradoPorId(ped.agenteId) ||
       agentById(conv.responsavelId)].filter(Boolean);
  var textoPedido = String(ped.texto || '').replace(/^@todos\b/i, '')
    .trim() || String(ped.texto || '');
  alvos.forEach(function(a){
    if (apiFor(a)) {
      var r = enfileirarParaAgente(a, { texto:textoPedido,
        tipo:'hotel-chat', hotel:true, sala:ped.sala || undefined,
        hotelPedidoId:idPedido });
      enviarBalaoHotel(a, r.comecou
        ? 'Recebi! Já estou respondendo aqui no hotel.'
        : 'Recebi! Estou terminando outra coisa e já respondo aqui no hotel (posição ' + r.posicao + ' da minha fila).');
    } else if (C.ehGerenteSala(a)) {
      // v4.08 (print 01/01 03:02): o Gerente responde pela Sala da
      // Equipe (verificacao a cada 1 minuto), sem chave de provedor.
      // A resposta dele la volta sozinha para este balao.
      tarefaHotel.hotelAguardandoGerente = true;
      enviarBalaoHotel(a, 'Recebi! Já registrei na Sala da Equipe e ' +
        'respondo aqui no hotel assim que minha verificação ler ' +
        '(cerca de 1 minuto).');
    } else {
      enviarBalaoHotel(a, 'Recebi e registrei na Sala da Equipe. ' +
        'Ainda não respondo sozinho aqui no hotel: falta a chave do ' +
        'provedor em Ajustes, ou a conta da Sala responder por lá. ' +
        'Não vou fingir uma resposta.');
    }
  });
  save(); if (screen === 'chat' || screen === 'tarefas') render();
  syncNow(false);
  toast('Pedido do Hotel Aurora virou tarefa para @' +
    conv.responsavelNome);
}
// Retorno visivel do pedido do hotel: situacao da tarefa volta para
// a fila do hotel (o jogador recebe no jogo) e, ao concluir, entra
// mensagem + mural na Sala. Sem SQL v3.97 aplicado, tenta a fila
// atual (status) e o retorno em texto fica na Sala/mural.
function responderPedidoHotel(tarefa, retornoTexto){
  if (!tarefa || !tarefa.hotelPedidoId) return;
  var statusFila = tarefa.status === 'concluída' ? 'feito' : 'pendente';
  var retorno = retornoTexto || ('Tarefa "' + tarefa.title + '" está em: ' +
    tarefa.status + ' (responsável: @' +
    (tarefa.agentName || 'equipe') + ').');
  if (tarefa.status === 'concluída') {
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:'Hotel Aurora · pedido concluído por @' +
        (tarefa.agentName || 'equipe') + ': ' + tarefa.title +
        ' [hotel-agente:' + tarefa.hotelPedidoId + ']' });
    S.board.push({ id:C.uid(), agentName:tarefa.agentName || 'Equipe',
      title:'Pedido do Hotel Aurora concluído',
      text:retorno + ' [hotel-agente:' + tarefa.hotelPedidoId + ']',
      link:'', time:Date.now() });
  }
  var base = (S.settings.team.supabaseUrl || '').replace(/\/+$/,'');
  var chave = S.settings.team.anonKey || '';
  if (!base || !chave) return;
  var headers = { 'Content-Type':'application/json', apikey:chave,
    Authorization:'Bearer ' + chave };
  httpReq('POST', base + '/rest/v1/rpc/hotel_responder_agente', headers,
    JSON.stringify({ p_id:tarefa.hotelPedidoId, p_status:statusFila,
      p_retorno:retorno })).then(function(r){
    if (r.ok) return;
    // SQL v3.97 ainda nao aplicado: usa a funcao que ja existe.
    return httpReq('POST',
      base + '/rest/v1/rpc/hotel_atualizar_fila_agente', headers,
      JSON.stringify({ p_id:tarefa.hotelPedidoId, p_status:statusFila }));
  }).catch(function(){});
}
function mostrarHotel(mostrar){
  if (mostrar && hotelPodeEntrar()) {
    var div = garantirHotel();
    if (div.style.display !== 'block') {
      div.style.display = 'block';
      enviarCadastroAgentesHotel();
      // Acorda o desenho do jogo no tamanho certo ao voltar (mesma
      // origem no arquivo local; no hotel.local o proprio jogo percebe
      // a mudanca de tamanho do recipiente).
      try {
        var fr = document.getElementById('hotelFrame');
        if (fr && fr.contentWindow) fr.contentWindow.dispatchEvent(new Event('resize'));
      } catch(e) {}
    }
  } else if (hotelRecipiente && hotelRecipiente.style.display !== 'none') {
    // Escondido com display:none o jogo pausa o desenho (economiza o
    // celular fraco) mas continua carregado na memoria: voltar e
    // instantaneo, sem baixar dados/sprites de novo.
    hotelRecipiente.style.display = 'none';
  }
}
function preCarregarHotel(){
  if (hotelPreloadAgendado || hotelRecipiente || !hotelPodeEntrar()) return;
  hotelPreloadAgendado = true;
  // So depois que o aplicativo abriu e ficou ocioso: pre-carregar nao
  // pode travar a abertura nem a conversa no celular fraco. Os dados e
  // os sprites do Lobby baixam/ficam em cache nesse tempo escondido.
  var carregar = function(){ if (!hotelRecipiente && hotelPodeEntrar()) garantirHotel(); };
  if (window.requestIdleCallback) requestIdleCallback(carregar, { timeout: 6000 });
  else setTimeout(carregar, 3000);
}

function officeListHtml(){
  var onde = window.officeOnde ? window.officeOnde() : [];
  var entregas = entregasPorAgente();
  var melhor = null, melhorN = 0;
  Object.keys(entregas).forEach(function(n){ if (entregas[n] > melhorN) { melhorN = entregas[n]; melhor = n; } });
  return OFFICE_SEATS.map(function(seat, i){
    var st = officeStatus(seat);
    var o = onde[i] || { andar:1, onde:'no escritório' };
    var estado = st.fresco ? st.texto : 'dormindo no quarto dele';
    var n = entregas[seat.name] || 0;
    var nivel = 1 + Math.floor(n / 3);
    var medalha = n >= 10 ? '🏆' : n >= 5 ? '🥇' : n >= 2 ? '🥈' : n >= 1 ? '🥉' : '';
    return '<div class="linha" onclick="officeIrSalaBtn(\''+(o.sala||'escritorio')+'\')" style="cursor:pointer">'+
      '<i style="background:'+seat.color+'"></i><b>'+esc(seat.name)+
      (melhor === seat.name && melhorN > 0 ? ' 👑' : '')+'</b>'+
      '<span>'+esc(estado)+' · '+esc(o.onde)+' · nível '+nivel+' '+medalha+' ›</span></div>';
  }).join('');
}
function officeIrAte(andar){
  if (window.officeIrParaAndar) window.officeIrParaAndar(andar);
  render();
}
function officeIrSalaBtn(sala){
  if (window.officeIrSala) window.officeIrSala(sala);
  render();
}
var salasBusca = '';
function semAcento(t){
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function officeBuscarSala(q){
  salasBusca = q || '';
  var btns = document.getElementById('officeSalasBtns');
  if (btns) btns.innerHTML = officeSalasBtnsHtml();
}
/* Ambientes separados como no Habbo: públicos do hotel, privados da
   equipe e os cômodos criados pelo dono — lista lida do mundo, dinâmica */
function officeSalasBtnsHtml(){
  var salas = window.officeSalas ? window.officeSalas() : [];
  var q = semAcento(salasBusca);
  if (q) salas = salas.filter(function(s){
    return semAcento([s.nome,s.categoria,s.dono,s.descricao,s.credito].join(' ')).indexOf(q) >= 0;
  });
  if (!salas.length) return '<p class="note">Nenhum ambiente com esse nome. Apague a busca para ver todos.</p>';
  var grupos = [
    ['⭐ Favoritos', salas.filter(function(s){ return s.favorito; })],
    ['🕐 Visitados por último', salas.filter(function(s){ return s.historico; })],
    ['🏙️ Cidade · cômodos públicos', salas.filter(function(s){ return s.cidade && s.publico; })],
    ['🔒 Cidade · cômodos privados', salas.filter(function(s){ return s.cidade && !s.publico; })],
    ['🏨 Público', salas.filter(function(s){ return !s.cidade && s.publico; })],
    ['👥 Equipe', salas.filter(function(s){ return !s.cidade && !s.publico; })]
  ];
  var vistos = {};
  var html = grupos.filter(function(g){ return g[1].length; }).map(function(g){
    var itens = g[1].filter(function(s){
      if (g[0].indexOf('Favoritos') < 0 && g[0].indexOf('Visitados') < 0 && vistos[s.id]) return false;
      vistos[s.id] = true; return true;
    }).sort(function(a,b){ return (a.andar-b.andar)||String(a.nome).localeCompare(String(b.nome)); });
    if (!itens.length) return '';
    return '<div style="font-weight:900;font-size:12.5px;opacity:.85;margin:8px 0 4px">'+g[0]+'</div>'+
      itens.map(function(s){
        var meta = [s.cidade ? (s.publico ? '🏙️ público da cidade' : '🔒 privado da cidade') : (s.categoria||'Ambiente'),
          'criador: '+(s.criadorNome||s.dono||'equipe'),
          '👥 '+(s.ocupacao||0)+'/'+(s.lotacao||25),
          s.evento ? '🎉 '+s.evento : '',
          s.cidade && !s.publico ? (s.senha ? '🔒 senha ou convite' : '🔒 só convidado do criador') : (s.senha ? '🔒 senha' : ''),
          s.arLivre ? '☀️ ar livre' : ''].filter(Boolean).join(' · ');
        return '<div class="linha" style="align-items:flex-start;gap:8px">'+
          '<button class="btn" style="flex:1;text-align:left;padding:9px" onclick="officeIrSalaBtn(\''+s.id+'\')">'+
          '<b>'+(s.cidade && !s.publico ? '🔒 ' : '')+esc(s.nome)+'</b><br><small>'+esc(meta)+'</small>'+
          (s.descricao ? '<br><small>'+esc(s.descricao)+'</small>' : '')+
          (s.credito ? '<br><small>Crédito: '+esc(s.credito)+'</small>' : '')+'</button>'+
          '<button class="btn-ghost" title="Favoritar" onclick="officeFavoritoSalaBtn(\''+s.id+'\')">'+
          (s.favorito?'⭐':'☆')+'</button></div>';
      }).join('');
  }).join('');
  return html + '<div class="actions" style="flex-wrap:wrap;margin-top:8px">'+
    '<button class="btn" onclick="officeCriarComodoBtn()">➕ Criar cômodo</button>'+
    '<button class="btn" onclick="officeClonarComodoBtn()">🧬 Clonar cômodo atual</button>'+
    '<button class="btn" onclick="officeEditarBtn(document.getElementById(\'officeEditarBtn\'))">🛠️ Editar/configurar</button></div>';
}
function officeFavoritoSalaBtn(id){
  if (window.officeFavoritoSala) window.officeFavoritoSala(id);
  officeBuscarSala(salasBusca);
}
function officeCriarComodoBtn(){
  if (!window.officeEditar) { toast('O mundo ainda está carregando'); return; }
  if (!window.officeEditando()) window.officeEditar();
  toast('🛠️ No painel de edição, toque em “Novo cômodo na cidade” e escolha público ou privado com senha.');
  var mundo=document.getElementById('officeWorld'); if(mundo) mundo.scrollIntoView({behavior:'smooth',block:'center'});
}
function officeClonarComodoBtn(){
  if (!window.officeClonarComodo) { toast('O mundo ainda está carregando'); return; }
  var r=window.officeClonarComodo();
  toast(r && r.ok ? ('🧬 Cômodo clonado: '+r.nome) : ('⚠️ '+((r&&r.erro)||'não deu para clonar')));
  officeBuscarSala(salasBusca);
}
/* Personagem do dono: andar ao toque no chão + ações e guarda-roupa */
function officeDonoBtn(acao){
  if (!window.officeDonoAcao) { toast('O mundo ainda está carregando, espere um pouquinho'); return; }
  toast(window.officeDonoAcao(acao));
}
function officeGuardaRoupaDono(){
  var roupas = window.officeRoupasDono ? window.officeRoupasDono() : [];
  var atual = window.officeRoupaDono ? window.officeRoupaDono() : '';
  var estilos = window.officeEstilosBalao ? window.officeEstilosBalao() : [];
  var estiloAtual = window.officeEstiloBalao ? window.officeEstiloBalao() : '';
  showModal('<h3>👕 Guarda-roupa do dono</h3><div class="sub">Escolha o enfeite do seu personagem. Fica salvo neste aparelho.</div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">' + roupas.map(function(r){
      return '<button class="'+(r === atual ? 'btn-lime' : 'btn-ghost')+'" style="flex:1 1 30%" onclick="officeVestirDono(\''+esc(r)+'\')">'+esc(r)+'</button>';
    }).join('') + '</div>'+
    '<div class="sub" style="margin-top:10px">💬 Estilo do seu balão de fala:</div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">' + estilos.map(function(e){
      return '<button class="'+(e === estiloAtual ? 'btn-lime' : 'btn-ghost')+'" style="flex:1 1 30%" onclick="officeEstiloBalaoBtn(\''+esc(e)+'\')">'+esc(e)+'</button>';
    }).join('') + '</div>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeGuardaRoupaPecas(\'Dono\')">👕 Trocar peça por peça (cabelo, camisa, calça...)</button></div>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function officeVestirDono(roupa){
  if (window.officeRoupaDono) window.officeRoupaDono(roupa);
  toast('👕 Agora você está de: ' + roupa);
  officeGuardaRoupaDono();
}
function officeEstiloBalaoBtn(estilo){
  if (window.officeEstiloBalao) window.officeEstiloBalao(estilo);
  if (window.officeBalaoDono) window.officeBalaoDono('Oi, equipe! 👋');
  officeGuardaRoupaDono();
}
/* Modo de edição do mundo: colocar móveis, criar cômodos (painel no mundo) */
function officeEditarBtn(btn){
  if (!window.officeEditar) { toast('O mundo ainda está carregando, espere um pouquinho'); return; }
  var ligado = window.officeEditar();
  btn.textContent = ligado ? '✔️ Terminar edição' : '🛠️ Mover objetos / Editar mundo';
  if (ligado) {
    var mundo = document.getElementById('officeWorld');
    if (mundo) mundo.scrollIntoView({ behavior:'smooth', block:'center' });
    toast('🛠️ Toque num objeto e depois no lugar novo, ou arraste o objeto com o dedo');
  } else toast('✔️ Pronto! O mundo ficou do seu jeito e já está salvo no aparelho');
}
/* O mundo avisa quando um cômodo é criado, renomeado ou excluído */
window.officeMundoMudou = function(){
  var btns = document.getElementById('officeSalasBtns');
  if (btns) btns.innerHTML = officeSalasBtnsHtml();
  var btn = document.getElementById('officeEditarBtn');
  if (btn && window.officeEditando)
    btn.textContent = window.officeEditando() ? '✔️ Terminar edição' : '🛠️ Editar mundo';
};
/* Estado para o joguinho do escritório (assets/escritorio.js) */
window.officePresence = function(){
  return OFFICE_SEATS.map(function(seat){
    var st = officeStatus(seat);
    if (!st.fresco) return { modo:'offline', texto:'', fresco:false };
    if (st.texto === 'livre') return { modo:'livre', texto:'livre', fresco:true };
    return { modo:'trabalho', texto:st.texto.replace(/…$/,''), fresco:true };
  });
};
window.officeChatLines = function(){
  return S.messages.filter(function(m){ return m.from==='agent' && m.text; })
    .slice(-6).map(function(m){
      var t = String(m.text).replace(/\s+/g,' ').trim();
      return t.length > 42 ? t.slice(0,42).trim()+'…' : t;
    });
};
/* Conversa com cada funcionário pelo joguinho: a fala sai em balão sobre
   o personagem do dono e entra na Sala da Equipe de verdade, chamando o
   funcionário pelo nome. A resposta aparece em balão sobre ele quando a
   conta responder na sala — sem resposta inventada. */
var conversaCom = null;
function agenteDoAssento(nome){
  var seat = OFFICE_SEATS.filter(function(x){ return x.name === nome; })[0];
  if (!seat) return null;
  return S.agents.filter(function(a){ return seat.ids.indexOf(a.id) >= 0; })[0] ||
    S.agents.filter(function(a){ return a.name === nome; })[0] || null;
}
function historicoConversa(nome){
  return S.messages.filter(function(m){
    if (!m.text) return false;
    if (m.from === 'agent' && m.agentName === nome) return true;
    if (m.from === 'owner' && String(m.text).indexOf(nome + ',') === 0) return true;
    return false;
  }).slice(-6);
}
function officeConversa(nome, a, aviso){
  conversaCom = nome;
  var seat = OFFICE_SEATS.filter(function(x){ return x.name === nome; })[0];
  var st = seat ? officeStatus(seat) : { texto:'' };
  var agente = agenteDoAssento(nome);
  var funcao = agente ? C.roleLabel(agente.role) : 'Funcionário da equipe';
  var hist = historicoConversa(nome);
  var histHtml = hist.length ? hist.map(function(m){
      var meu = m.from === 'owner';
      var texto = meu ? String(m.text).slice(nome.length + 1).trim() : m.text;
      return '<div style="display:flex;justify-content:'+(meu ? 'flex-end' : 'flex-start')+';margin:4px 0">'+
        '<div style="max-width:82%;background:'+(meu ? 'var(--lime,#a6f750)' : 'rgba(255,255,255,.09)')+
        ';color:'+(meu ? '#12240f' : 'inherit')+';border-radius:14px;padding:7px 11px;font-size:13.5px">'+
        '<b style="font-size:11px;opacity:.75">'+(meu ? 'Você' : esc(nome))+'</b><br>'+esc(texto)+'</div></div>';
    }).join('')
    : '<div class="sub">Nenhuma conversa ainda. Escreva abaixo e envie: a mensagem entra na Sala da Equipe chamando '+esc(nome)+' pelo nome.</div>';
  showModal('<h3>💬 '+esc(nome)+'</h3><div class="sub">'+esc(funcao)+' · Agora: <b>'+
    esc(a && a.andando ? 'andando pelo mundo' : ((a && a.texto) || st.texto))+'</b></div>'+
    '<div id="conversaHist" style="max-height:220px;overflow-y:auto;padding:2px 0">'+histHtml+'</div>'+
    (aviso ? '<div class="sub" style="color:var(--lime,#a6f750)">'+esc(aviso)+'</div>' : '')+
    '<label>Sua mensagem para '+esc(nome)+'</label>'+
    '<textarea id="conversaTexto" rows="2" placeholder="Ex.: como está a sua parte?"></textarea>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeEnviarConversa()">📨 Enviar para '+esc(nome)+'</button></div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+
    '<button class="btn-ghost" style="flex:1" onclick="officeChamar(\''+esc(nome)+'\')">📣 Chamar para trabalhar</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeLiberar(\''+esc(nome)+'\')">🌴 Liberar</button></div>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal();go(\'chat\')">Abrir conversa geral</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="conversaCom=null;closeModal()">Fechar</button></div>');
  var h = document.getElementById('conversaHist');
  if (h) h.scrollTop = h.scrollHeight;
}
window.officeTap = function(nome, a){ if (guestSession) { toast(nome + ' · convidado só olha por aqui; converse pela tela do convidado'); return; } officeConversa(nome, a); };
function officeEnviarConversa(){
  var nome = conversaCom;
  var inp = document.getElementById('conversaTexto');
  var texto = inp ? inp.value.trim() : '';
  if (!nome || !texto) { toast('Escreva a mensagem primeiro'); return; }
  // balão sobre o personagem do dono, na hora
  if (window.officeBalaoDono) window.officeBalaoDono(texto);
  // entra na Sala da Equipe pelo mesmo caminho da conversa geral,
  // chamando o funcionário pelo nome (regra da sala: quem é chamado
  // pelo nome responde direto; o Gerente repassa o resto)
  S.messages.push({ id:C.uid(), from:'owner', text:nome + ', ' + texto, time:Date.now() });
  save(); syncNow(false); fastPoll();
  var agente = agenteDoAssento(nome);
  var comChave = agente && apiFor(agente);
  if (comChave) runApiAgents([agente], texto);
  officeConversa(nome, null, comChave
    ? '📨 Mensagem enviada. Ele tem chave de resposta automática: a resposta aparece aqui e em balão sobre ele no mundo.'
    : '📨 Mensagem enviada para a Sala da Equipe. A resposta aparece aqui e em balão sobre ele no mundo quando ele responder na sala.');
}
/* Mensagem nova de um funcionário na sala: balão sobre ele no mundo e
   histórico da conversa atualizado, se ela estiver aberta */

function msgDomId(m){ return 'msg-'+String(m.serverId || m.id || '').replace(/[^a-zA-Z0-9_-]/g,'_'); }
function normalizarBusca(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function resultadosBusca(){
  var termo = normalizarBusca(buscaChatTermo).trim();
  if (!termo) return [];
  return S.messages.filter(function(m){
    var arquivo = (String(m.text||'').match(/\[arquivo:([^\]]+)\]/)||[])[1] || '';
    return normalizarBusca([m.agentName||'', m.role||'', m.text||'', arquivo].join(' ')).indexOf(termo) >= 0;
  }).slice(-30).reverse();
}
function resultadosBuscaHtml(){
  if (!buscaChatTermo.trim()) return '<p class="note" style="margin:4px 2px">Digite uma palavra, o nome de quem mandou ou o nome de um arquivo.</p>';
  var r = resultadosBusca();
  if (!r.length) return '<p class="note" style="margin:4px 2px">Nada encontrado para “'+esc(buscaChatTermo)+'”.</p>';
  return '<p class="note" style="margin:4px 2px">'+r.length+' resultado(s). Toque para ir até a mensagem:</p>' + r.map(function(m){
    var arquivo = (String(m.text||'').match(/\[arquivo:([^\]]+)\]/)||[])[1] || '';
    var trecho = String(m.text||'').replace(/\[arquivo:[^\]]+\]\([^)]+\)/g, arquivo).replace(/\s+/g,' ').slice(0,110);
    return '<button class="resultadobusca" onclick="irParaMensagem(\''+msgDomId(m)+'\')"><b>'+
      esc(m.from==='owner' ? 'Você (dono)' : (m.agentName || 'Equipe'))+'</b> · '+fmtTime(m.time)+
      '<span>'+esc(trecho)+'</span></button>';
  }).join('');
}
function alternarBuscaChat(){
  buscaChatAberta = !buscaChatAberta;
  if (!buscaChatAberta) buscaChatTermo = '';
  render();
  var inp = document.getElementById('chatSearch');
  if (inp) inp.focus();
}
function buscarChat(valor){
  buscaChatTermo = valor;
  var caixa = document.getElementById('resultadosBusca');
  if (caixa) caixa.innerHTML = resultadosBuscaHtml();
}
function irParaMensagem(id){
  var el = document.getElementById(id);
  if (!el) { toast('Mensagem não está carregada nesta tela'); return; }
  document.querySelectorAll('.msg.achada').forEach(function(x){ x.classList.remove('achada'); });
  el.classList.add('achada');
  el.scrollIntoView({ behavior:'smooth', block:'center' });
  setTimeout(function(){ el.classList.remove('achada'); }, 4000);
}
function notificacoesPermitidas(){
  try { return !!(window.Android && Android.notificacoesPermitidas && Android.notificacoesPermitidas()); }
  catch(e){ return false; }
}
function notificacoesModal(){
  var permitidas = notificacoesPermitidas();
  var ligadas = !!S.settings.notificacoes;
  showModal('<h3>🔔 Notificações no celular</h3>' +
    '<div class="sub">Quando alguém mandar mensagem na Sala da Equipe, aparece na <b>barra de notificações do celular</b>. ' +
    'Tocando na notificação, abre direto nesta conversa. Sua própria mensagem não notifica e a mesma mensagem não repete.</div>' +
    '<p class="note"><b>Situação:</b> ' + (ligadas && permitidas ? '✅ ativadas neste celular'
      : ligadas ? 'ligadas no aplicativo, falta permitir no Android'
      : 'desligadas') + '.</p>' +
    '<div class="rowbtns">' +
    (ligadas
      ? '<button class="btn-ghost" style="flex:1" onclick="desativarNotificacoes()">Desativar notificações</button>'
      : '<button class="btn-lime" style="flex:1" onclick="ativarNotificacoes()">Ativar notificações</button>') +
    '<button class="btn-ghost" style="flex:1" onclick="testarNotificacao()">Testar agora</button></div>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function ativarNotificacoes(){
  S.settings.notificacoes = true; save();
  if (window.Android && Android.pedirNotificacoes) Android.pedirNotificacoes();
  toast('Notificações ligadas. Se o Android perguntar, toque em Permitir.');
  setTimeout(notificacoesModal, 700);
}
function desativarNotificacoes(){
  S.settings.notificacoes = false; save();
  toast('Notificações desligadas neste aplicativo');
  notificacoesModal();
}
function testarNotificacao(){
  if (!S.settings.notificacoes) { toast('Ative as notificações primeiro'); return; }
  if (window.Android && Android.notifyChat)
    Android.notifyChat('Agentes Superior', 'Teste: é assim que a mensagem da equipe vai aparecer.', 'teste-'+Date.now());
  else if (window.Android && Android.notify)
    Android.notify('Agentes Superior', 'Teste: é assim que a mensagem da equipe vai aparecer.');
  else toast('Notificação só aparece no aplicativo instalado no celular');
}
function notificarMensagemDaSala(m){
  if (!S.settings.notificacoes || !m || m.from === 'owner' || !m.text) return;
  if (Date.now() - (m.time || 0) > 10 * 60 * 1000) return;
  var chave = String(m.serverId || m.id || '');
  if (!chave) return;
  var vistas = [];
  try { vistas = JSON.parse(localStorage.getItem('notificacoesVistas') || '[]'); } catch(e) {}
  if (vistas.indexOf(chave) >= 0) return;
  vistas.push(chave);
  try { localStorage.setItem('notificacoesVistas', JSON.stringify(vistas.slice(-300))); } catch(e) {}
  // Já está vendo a conversa aberta: não precisa avisar na barra.
  if (screen === 'chat' && !document.hidden) return;
  var nome = m.agentName || (m.from === 'system' ? 'Sala da Equipe' : 'Equipe');
  var texto = String(m.text).replace(/\[arquivo:([^\]]+)\]\([^)]+\)/g, '📎 $1')
    .replace(/\[tela:[^\]]+\]\([^)]+\)/g, '📺 tela enviada').replace(/\s+/g,' ').slice(0,180);
  if (window.Android && Android.notifyChat) Android.notifyChat(nome, texto, chave);
  else if (window.Android && Android.notify) Android.notify(nome, texto);
}
function chegouMensagemDaSala(m){
  notificarMensagemDaSala(m);
  // v4.08: resposta do Gerente na Sala para pedido do Hotel volta
  // sozinha ao balao do boneco (sem chave de provedor). Vale mesmo
  // se a mensagem nao for fresquinha: o pedido pode ter esperado a
  // verificacao de 1 minuto do Gerente.
  var voltaHotel = C.respostaGerenteHotel(m, S.tasks);
  if (voltaHotel) {
    voltaHotel.tarefa.hotelRespondidoEm = Date.now();
    voltaHotel.tarefa.updatedAt = Date.now();
    var gerenteHotel = agenteCadastradoPorId('muse-principal') ||
      agentById(voltaHotel.tarefa.agentId) ||
      { id:'muse-principal', name:m.agentName || 'Muse Principal' };
    enviarBalaoHotel(gerenteHotel, voltaHotel.texto);
    responderPedidoHotel(voltaHotel.tarefa, voltaHotel.texto);
    save();
  }
  if (!m || m.from !== 'agent' || !m.text || !m.agentName) return;
  if (Date.now() - (m.time || 0) > 3 * 60 * 1000) return; // só mensagem fresquinha vira balão
  if (window.officeBalaoAgente) window.officeBalaoAgente(m.agentName, m.text);
  if (conversaCom === m.agentName && document.getElementById('conversaHist'))
    officeConversa(m.agentName, null, '💬 '+m.agentName+' respondeu na sala!');
}
function officeChamar(nome){
  closeModal(); go('chat');
  var inp = document.getElementById('chatInput');
  if (inp) { inp.value = nome+', vem trabalhar: '; inp.focus(); }
  toast('Escreva a missão para '+nome+' e envie');
}
function officeLiberar(nome){
  closeModal(); go('chat');
  var inp = document.getElementById('chatInput');
  if (inp) { inp.value = nome+', pode descansar, você está livre.'; inp.focus(); }
}
function officeAndarBtn(btn){
  var andar = window.officeTrocarAndar ? window.officeTrocarAndar() : 1;
  btn.textContent = andar === 1 ? '🪜 Andar de cima' :
    andar === 2 ? '🪜 Quartos da equipe' :
    andar === 3 ? '🎬 Cinema da equipe' : '🪜 Escritório';
  toast(andar === 4 ? 'Cinema da equipe: telão, poltronas, bilheteria e pipoca' :
        andar === 3 ? 'Quarto de cada agente, na cor dele' :
        andar === 2 ? 'Sala de reunião, banheiro, varanda e quintal'
                    : 'Escritório, copa, descanso e lazer');
}
function officeSomBtn(btn){
  var ligado = window.officeSom ? window.officeSom() : true;
  btn.textContent = ligado ? '🔊 Som' : '🔇 Silêncio';
  toast(ligado ? 'Sons do escritório ligados' : 'Sons desligados');
}
function officeLojinha(){
  var itens = [['trofeu','🏆 Troféu da equipe',80],['planta','🪴 Planta grande',50],
    ['quadro','🖼️ Quadro na parede',60],['tapete','🟩 Tapete verde',70]];
  var tem = window.officeEnfeites ? window.officeEnfeites() : [];
  showModal('<h3>🪙 Lojinha do escritório</h3><div class="sub">Você é o dono: dinheiro infinito. Você tem <b>∞ moedas</b>. '+
    'Comprar não debita nada e o móvel vai para o inventário; o enfeite também aparece no escritório.</div>'+
    itens.map(function(it){
      var ja = tem.indexOf(it[0]) >= 0;
      return '<div class="rowbtns"><button class="btn-ghost" style="flex:1" '+
        (ja ? 'disabled' : 'onclick="officeComprarItem(\''+it[0]+'\','+it[2]+')"')+'>'+
        it[1]+' — '+(ja ? 'já está no escritório ✓' : it[2]+' moedas')+'</button></div>';
    }).join(''));
}
function officeComprarItem(item, preco){
  if (window.officeComprar && window.officeComprar(item, preco)) {
    toast('Comprado! Já apareceu no escritório'); officeLojinha();
  } else toast('Esse enfeite já é seu');
}
function officeRelatorioModal(){
  var rel = window.officeRelatorio ? window.officeRelatorio() : [];
  var hoje = new Date(); hoje.setHours(0,0,0,0);
  var entregues = S.tasks.filter(function(t){ return t.status==='concluída'; }).length;
  var pendentes = S.tasks.filter(function(t){ return t.status!=='concluída'; }).length;
  showModal('<h3>🕐 Relatório do dia</h3><div class="sub">'+
    '<b>Hoje:</b> '+entregues+' tarefas entregues · '+pendentes+' pendentes<br><br>'+
    rel.map(function(r){
      return '<b>'+esc(r.nome)+'</b>: '+r.trabalho+' min trabalhando · '+
        r.descanso+' min livre/descanso · '+r.entregas+' entregas';
    }).join('<br>')+'</div>');
}
function officeFesta(){
  if (window.officeFestaAgora) window.officeFestaAgora();
  toast('🎉 Festa da equipe no escritório!');
}
var somAmbienteOn = false;
function officeSomAmbiente(btn){
  somAmbienteOn = !somAmbienteOn;
  btn.textContent = somAmbienteOn ? '🔇 Silenciar ambiente' : '🎧 Som ambiente';
  if (window.officeSomAmbienteReal) window.officeSomAmbienteReal(somAmbienteOn);
  toast(somAmbienteOn ? '🎧 Som ambiente real do cômodo ligado' : 'Som ambiente desligado');
}
function entregasPorAgente(){
  var conta = {};
  S.tasks.filter(function(t){ return t.status==='concluída'; }).forEach(function(t){
    var nome = t.agentName || (t.agentId && agentById(t.agentId) ? agentById(t.agentId).name : 'equipe');
    conta[nome] = (conta[nome] || 0) + 1;
  });
  return conta;
}
function officeFotoEquipe(){
  var url = window.officeFoto ? window.officeFoto() : null;
  if (!url) { toast('Abra o escritório primeiro'); return; }
  showModal('<h3>📸 Foto da equipe</h3><img src="'+url+'" style="width:100%;border-radius:16px">'+
    '<p class="note">Segure o dedo na foto para salvar ou compartilhar.</p>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function officeRecado(){
  var atual = '';
  try { atual = localStorage.getItem('recadoDono') || ''; } catch(e) {}
  showModal('<h3>📌 Recado do dono</h3><div class="sub">Fica fixo na parede do escritório para a equipe ler.</div>'+
    '<label>Recado</label><input id="recado_text" value="'+esc(atual)+'" placeholder="Ex.: caprichem hoje, equipe!">'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="salvarRecado()">Colocar na parede</button></div>');
}
function salvarRecado(){
  var t = document.getElementById('recado_text').value.trim();
  try { localStorage.setItem('recadoDono', t); } catch(e) {}
  closeModal(); toast(t ? '📌 Recado na parede do escritório' : 'Recado retirado');
}
function officeFocoBtn(btn){
  window.officeFoco = !window.officeFoco;
  btn.textContent = window.officeFoco ? '🎯 Foco ligado' : '🎯 Modo foco';
  toast(window.officeFoco ? '🎯 Modo foco: todos concentrados na missão' : 'Modo foco desligado');
}
function officeRoupas(){
  var itens = [
    ['🧢 boné','chapeu','ha-1010'],['🕶️ óculos de sol','oculos','ea-1401'],
    ['🎩 cartola','chapeu','ha-1012'],['👑 coroa dourada','chapeu','ha-1016'],
    ['🎉 roupa de festa','camisa','ch-3030']
  ];
  var pessoas = ['Dono','Muse Principal','Programador','Revisor','Testador','Visual'];
  showModal('<h3>👕 Loja de roupas dos bonequinhos</h3><div class="sub">Você é o dono: dinheiro infinito, comprar não debita nada e tudo está liberado, inclusive a coroa.</div>'+
    '<label>Quem vai vestir</label><select id="roupaQuem">'+pessoas.map(function(n){return '<option>'+n+'</option>';}).join('')+'</select>'+
    itens.map(function(i){
      return '<div class="rowbtns"><button class="btn" style="flex:1" onclick="comprarRoupa(\''+i[0]+'\',\''+i[1]+'\',\''+i[2]+'\')">'+i[0]+' · '+(i[1]==='chapeu'?'10':'6')+' 🪙</button></div>';
    }).join('')+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeGuardaRoupaPecas(document.getElementById(\'roupaQuem\').value)">👕 Guarda-roupa peça por peça</button></div>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function comprarRoupa(item, parte, codigo){
  var quem = (document.getElementById('roupaQuem') || {}).value || 'Dono';
  var partes = codigo.split('-');
  var r = window.officeVestirPeca ? window.officeVestirPeca(quem, parte, Number(partes[1]), 0) : null;
  if (!r || !r.ok) { toast('⚠️ '+((r&&r.erro)||'não deu para comprar')); return; }
  toast(item+' vestido em '+quem+(r.jaTinha?' (já era seu, sem cobrar de novo)':' · dinheiro infinito do dono, sem debitar'));
  officeRoupas();
}
function officeTelaCheiaBtn(){
  if (window.officeTelaCheia) window.officeTelaCheia();
  toast('⛶ Tela cheia: o mundo deita e fica maior. Botão ✖ Voltar em pé sai.');
}
function officeZoomBtn(btn){
  var z = window.officeZoom ? window.officeZoom() : 1;
  btn.textContent = '🔍 Zoom ' + Math.round(z*100) + '%';
}
function officeCorridaBtn(){
  if (window.officeIrParaAndar) window.officeIrParaAndar(2);
  if (window.officeCorridaAgora) window.officeCorridaAgora();
  render(); toast('🏃 Corrida no quintal começou!');
}

/* Mundo completo: economia, emblemas, amigos, trocas, clube, eventos,
   jogos, pets — lógica no mundo (sistemas), tela aqui em português. */
function precoTexto(p){
  if (!p) return 'sem preço';
  var partes=[];
  if (p.moedas) partes.push(p.moedas+' 🪙');
  if (p.duckets) partes.push(p.duckets+' 🦆');
  if (p.diamantes) partes.push(p.diamantes+' 💎');
  return partes.join(' + ') || 'grátis';
}
function officeMundoCompleto(){
  if (!window.officeSistemaResumo) { toast('O mundo ainda está carregando, espere um pouquinho'); return; }
  var r = window.officeSistemaResumo();
  var perfil = r.perfil || {};
  var emb = r.emblemas.map(function(e){
    return '<div class="linha"><img src="'+esc(e.imagem||'')+'" alt="" style="width:34px;height:34px;image-rendering:pixelated" onerror="this.style.display=\'none\'">'+
      '<span><b>'+esc(e.nome)+'</b> '+(e.tem?'🏅':'⬜')+' '+e.progresso+'/'+e.meta+
      (e.equipado?' · equipado':'')+'</span>'+
      (e.tem && !e.equipado ? '<button class="btn-ghost" onclick="officeEquiparEmblemaBtn(\''+e.id+'\')">Equipar</button>' : '')+'</div>';
  }).join('');
  var pedidos = (r.pedidosAmizade||[]).filter(function(x){return x.status==='pendente';}).map(function(x){
    return '<div class="rowbtns"><span style="flex:1">💌 Pedido de <b>'+esc(x.nome)+'</b></span>'+
      '<button class="btn-lime" onclick="officeResponderAmizadeBtn(\''+x.id+'\',true)">Aceitar</button>'+
      '<button class="btn-ghost" onclick="officeResponderAmizadeBtn(\''+x.id+'\',false)">Recusar</button></div>';
  }).join('');
  var amigos = r.amigos.length ? r.amigos.map(function(a){
    return '<div class="rowbtns" style="flex-wrap:wrap"><span style="flex:1 1 55%">👤 <b>'+esc(a.nome)+'</b><br><small>'+
      esc(a.presenca||'sem anúncio recente')+' · '+(a.visitas||0)+' visitas</small></span>'+
      '<button class="btn-ghost" onclick="officeRespeitoBtn(\''+esc(a.nome)+'\')">⭐ Respeito</button>'+
      '<button class="btn-ghost" onclick="officeVisitarAmigoBtn(\''+esc(a.nome)+'\')">🏠 Visitar</button>'+
      '<button class="btn-ghost" onclick="officeRemoverAmigoBtn(\''+esc(a.nome)+'\')">Remover</button></div>';
  }).join('') : '<div class="sub">nenhum amigo ainda</div>';
  var inventario = (r.inventario||[]).length ? r.inventario.map(function(i){
    return '<div class="rowbtns" style="flex-wrap:wrap"><span style="flex:1 1 55%">'+esc((i.meta&&i.meta.emoji)||'📦')+
      ' <b>'+esc(i.rotulo||i.item)+'</b> ×'+i.qtd+'<br><small>'+esc((i.meta&&i.meta.previa)||'')+'</small></span>'+
      '<button class="btn-ghost" onclick="officeVenderSistemaBtn(\''+esc(i.item)+'\')">Vender</button>'+
      '<button class="btn-ghost" onclick="officeAnunciarMarketBtn(\''+esc(i.item)+'\')">Anunciar</button></div>';
  }).join('') : '<div class="sub">inventário vazio</div>';
  var catalogo = (r.catalogo||[]).slice(0,80).map(function(i){
    var m=i.meta||i;
    return '<div class="rowbtns" style="flex-wrap:wrap"><span style="flex:1 1 55%">'+esc(m.emoji||'🪑')+
      ' <b>'+esc(m.nome||i.nome||i.item)+'</b><br><small>'+esc(m.previa||m.grupo||'')+' · '+precoTexto(m.preco||i)+
      (m.clube?' · 👑 liberado para o dono':'')+(m.raro?' · raro':'')+(m.ltd?' · LTD':'')+'</small></span>'+
      '<button class="btn-ghost" onclick="officeComprarSistemaBtn(\''+esc(i.item||m.nome)+'\')">Comprar</button></div>';
  }).join('');
  var loja = r.precos.map(function(p){
    return '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeComprarSistemaBtn(\''+p.item+'\')">'+
      esc(p.nome)+' — '+precoTexto(p)+(p.clube?' (👑 liberado para o dono)':'')+(p.raro?' · raro':'')+(p.ltd?' · LTD':'')+'</button></div>';
  }).join('');
  var market = (r.marketplace||[]).length ? r.marketplace.map(function(a){
    return '<div class="rowbtns" style="flex-wrap:wrap"><span style="flex:1">🏷️ <b>'+esc(a.rotulo||a.item)+'</b> · '+a.preco+
      ' 🪙 · vendedor '+esc(a.vendedor||'você')+'</span>'+
      (a.meu ? '<button class="btn-ghost" onclick="officeMarketBtn(\'cancelar\',\''+a.id+'\')">Cancelar</button>'
             : '<button class="btn-lime" onclick="officeMarketBtn(\'comprar\',\''+a.id+'\')">Comprar</button>')+'</div>';
  }).join('') : '<div class="sub">nenhum anúncio agora</div>';
  var notificacoes = (r.notificacoes||[]).slice(0,12).map(function(n){
    return '<div class="sub">'+(n.lida?'':'🔵 ')+'<b>'+esc(n.titulo)+'</b> — '+esc(n.texto)+'</div>';
  }).join('') || '<div class="sub">nenhuma notificação</div>';
  var pets = r.pets.length ? r.pets.map(function(p){
    return '<div class="sub">🐾 <b>'+esc(p.nome)+'</b> · nível '+(p.nivel||1)+' · treino '+(p.treino||0)+
      ' · fome '+Math.round(p.fome)+' · felicidade '+Math.round(p.felicidade)+'</div>'+
      '<div class="rowbtns" style="flex-wrap:wrap">'+
      '<button class="btn-ghost" onclick="officePetBtn(\'alimentar\','+p.id+')">🍖 Alimentar</button>'+
      '<button class="btn-ghost" onclick="officePetBtn(\'carinho\','+p.id+')">💛 Carinho</button>'+
      '<button class="btn-ghost" onclick="officePetBtn(\'seguir\','+p.id+')">'+(p.seguindo?'🚶 Seguindo você':'🚶 Seguir você')+'</button>'+
      '<button class="btn-ghost" onclick="officePetComandoBtn('+p.id+',\'sentar\')">Sentar</button>'+
      '<button class="btn-ghost" onclick="officePetComandoBtn('+p.id+',\'deitar\')">Deitar</button>'+
      '<button class="btn-ghost" onclick="officePetComandoBtn('+p.id+',\'pular\')">Pular</button>'+
      '<button class="btn-ghost" onclick="officePetComandoBtn('+p.id+',\'girar\')">Girar</button>'+
      '<button class="btn-ghost" onclick="officePetComandoBtn('+p.id+',\'vir\')">Vir</button>'+
      '<button class="btn-ghost" onclick="officePetComandoBtn('+p.id+',\'dancar\')">Dançar</button>'+
      '<button class="btn-ghost" onclick="officePetRenomearBtn('+p.id+')">✏️ Nome/cor</button></div>';
  }).join('') : '<div class="sub">nenhum pet adotado ainda (o Bolt já mora no mundo)</div>';
  var catalogoPets = r.catalogoPets.map(function(p){
    return '<button class="btn-ghost" style="flex:1 1 30%" onclick="officeAdotarPet(\''+p.arquivo+'\')">🐾 '+esc(p.nome)+'</button>';
  }).join('');
  var mundos = (r.mundosFas||[]).map(function(m){
    return '<div class="sub">🌍 <b>'+esc(m.nome)+'</b> — crédito: '+esc(m.credito||'montado com mobis originais')+'</div>';
  }).join('');
  var salasResumo = (r.salas||[]).slice(0,12).map(function(s){
    return '<div class="sub">'+(s.favorito?'⭐ ':'')+'<b>'+esc(s.nome)+'</b> · '+esc(s.categoria||'')+
      ' · dono '+esc(s.dono||'equipe')+' · 👥 '+(s.ocupacao||0)+'/'+(s.lotacao||25)+
      (s.evento?' · 🎉 '+esc(s.evento):'')+'</div>';
  }).join('');
  showModal('<h3>🌍 Mundo completo</h3>'+
    '<div class="sub">👑 <b>Dono com dinheiro infinito</b> · 🪙 <b>∞ moedas</b> · 🦆 <b>∞ duckets</b> · 💎 <b>∞ diamantes</b><br>'+
    'Habbo Club: <b>liberado para o dono</b> · Arquiteto: <b>liberado para o dono</b> · ⭐ respeitos recebidos: <b>'+(perfil.respeitos||0)+'</b></div>'+
    '<div class="sub"><b>👤 Meu perfil local</b> (sem senha de terceiros)</div>'+
    '<label>Nome</label><input id="perfilNome" value="'+esc(perfil.nome||'Dono')+'">'+
    '<label>Lema</label><input id="perfilLema" value="'+esc(perfil.lema||'')+'" placeholder="Ex.: dono do hotel">'+
    '<label>Sexo do personagem</label><select id="perfilSexo"><option value="M"'+(perfil.sexo!=='F'?' selected':'')+'>Masculino</option><option value="F"'+(perfil.sexo==='F'?' selected':'')+'>Feminino</option></select>'+
    '<label>Tom de pele (1 a 10)</label><input id="perfilPele" type="number" min="1" max="10" value="'+(perfil.pele||1)+'">'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeSalvarPerfilBtn()">Salvar perfil</button></div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+
    '<button class="btn-lime" style="flex:1" onclick="officeRecompensaBtn()">🎁 Recompensa do dia</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeClubeBtn(\'hc\')">👑 Habbo Club 3 dias</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeClubeBtn(\'arquiteto\')">🏗️ Arquiteto 3 dias</button></div>'+
    '<div class="sub" style="margin-top:8px"><b>🏅 Emblemas</b></div>'+emb+
    '<div class="sub" style="margin-top:8px"><b>🔔 Notificações</b></div>'+notificacoes+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeNotificacoesBtn()">Marcar notificações como lidas</button></div>'+
    '<div class="sub" style="margin-top:8px"><b>👥 Amigos</b></div>'+pedidos+amigos+
    '<label>Adicionar amigo pelo nome</label><input id="amigoNome" placeholder="Nome do amigo">'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeAmigoBtn()">💌 Enviar pedido</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeConvidarBtn()">💌 Convidar para visitar</button></div>'+
    '<div class="sub" style="margin-top:8px"><b>🎒 Meu inventário desenhado</b></div>'+inventario+
    '<div class="sub" style="margin-top:8px"><b>🔄 Troca escolhendo itens</b></div>'+
    '<label>Com quem</label><select id="trocaPara"><option>Muse Principal</option><option>Programador</option><option>Revisor</option><option>Testador</option><option>Visual</option></select>'+
    '<label>Você oferece (nome do item do inventário)</label><input id="trocaOferece" placeholder="Ex.: chair_basic">'+
    '<label>Você pede</label><input id="trocaPede" placeholder="Ex.: pet_comida">'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeTrocaBtn()">Propor troca</button></div>'+
    '<div id="trocaPendente"></div>'+
    '<div class="sub" style="margin-top:8px"><b>🎉 Eventos e competições</b> (desempenho real, sem sorteio puro)</div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+
    '<button class="btn-ghost" style="flex:1" onclick="officeEventoBtn(\'corrida\')">🏃 Corrida</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeEventoBtn(\'danca\')">🪩 Dança</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeQuizBtn()">🧠 Quiz</button></div>'+
    '<div class="sub" style="margin-top:8px"><b>🏟️ Jogos</b> · gols '+r.placar.gols+'/'+r.placar.chutes+'</div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+
    '<button class="btn-ghost" style="flex:1" onclick="officeChuteBtn()">⚽ Chute a gol</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeSinucaBtn()">🎱 Sinuca</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeXadrezBtn()">♟️ Xadrez</button></div>'+
    '<div class="sub" style="margin-top:8px"><b>🐾 Meus pets</b></div>'+pets+
    '<div class="sub" style="margin-top:8px"><b>Adotar pet</b> (nome e cor na adoção)</div>'+
    '<label>Nome do pet</label><input id="petNome" placeholder="Ex.: Pipoca">'+
    '<label>Cor</label><select id="petCor"><option value="">original</option><option value="2">cor 2</option><option value="3">cor 3</option><option value="4">cor 4</option></select>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+catalogoPets+'</div>'+
    '<div class="sub" style="margin-top:8px"><b>🛍️ Loja do hotel, raros e LTD</b></div>'+loja+
    '<div class="sub" style="margin-top:8px"><b>📚 Catálogo com preço e prévia</b> (primeiros 80; no editor tem todos)</div>'+catalogo+
    '<div class="sub" style="margin-top:8px"><b>🏷️ Marketplace</b></div>'+market+
    '<div class="sub" style="margin-top:8px"><b>🧭 Navegador resumido</b></div>'+salasResumo+
    '<div class="sub" style="margin-top:8px"><b>🌍 Mundos de fãs e créditos</b></div>'+mundos+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function officeResultado(r, okTexto){
  if (!r) { toast('Não deu certo'); return; }
  toast(r.ok ? okTexto : ('⚠️ '+(r.erro||'não deu certo')));
  if (r.ok) officeMundoCompleto();
}
function officeSalvarPerfilBtn(){
  var r=window.officePerfil({ nome:document.getElementById('perfilNome').value,
    lema:document.getElementById('perfilLema').value,
    sexo:document.getElementById('perfilSexo').value,
    pele:Number(document.getElementById('perfilPele').value) });
  officeResultado(r,'👤 Perfil salvo neste aparelho');
}
function officeEquiparEmblemaBtn(id){ officeResultado(window.officeEquiparEmblema(id),'🏅 Emblema equipado'); }
function officeNotificacoesBtn(){ window.officeNotificacoes(true); officeMundoCompleto(); }
function officeRecompensaBtn(){ officeResultado(window.officeRecompensaDiaria(),'🎁 Recompensa do dia pega!'); }
function officeClubeBtn(q){ officeResultado(window.officeAssinarClube(q,3),'👑 Clube assinado por 3 dias!'); }
function officeComprarSistemaBtn(item){ officeResultado(window.officeComprarSistema(item),'🛍️ Comprado! Foi para o inventário'); }
function officeVenderSistemaBtn(item){ officeResultado(window.officeVenderSistema(item),'💰 Item vendido'); }
function officeAnunciarMarketBtn(item){
  var preco=prompt('Preço em moedas para anunciar '+item+':','20');
  if (preco==null) return;
  officeResultado(window.officeMarketplace('anunciar',item,Number(preco)),'🏷️ Anúncio criado');
}
function officeMarketBtn(acao,id){ officeResultado(window.officeMarketplace(acao,id),'🏷️ Marketplace atualizado'); }
function officeAmigoBtn(){
  var nome=document.getElementById('amigoNome').value.trim();
  if (!nome) { toast('Escreva o nome do amigo'); return; }
  officeResultado(window.officeAmigo(nome),'💌 Pedido enviado para '+nome);
}
function officeResponderAmizadeBtn(id,aceitar){
  officeResultado(window.officeResponderAmizade(id,aceitar), aceitar?'👥 Amizade aceita':'Pedido recusado');
}
function officeRemoverAmigoBtn(nome){ officeResultado(window.officeAmigo(nome,true),'Amigo removido: '+nome); }
function officeRespeitoBtn(nome){ officeResultado(window.officeRespeito(nome),'⭐ Respeito dado para '+nome); }
function officeVisitarAmigoBtn(nome){
  closeModal();
  if (window.officeIrSala) window.officeIrSala('escritorio');
  toast('🏠 Para visitar '+nome+' de verdade, crie ou cole um convite em “Visita e convite”. Presença local não inventa visita.');
  officeVisita();
}
function officeConvidarBtn(){
  var nome=document.getElementById('amigoNome').value.trim();
  if (!nome) { toast('Escreva o nome de quem vai visitar'); return; }
  officeResultado(window.officeConvidarVisita(nome),'💌 Convite de visita registrado para '+nome);
}
var trocaPendenteAtual=null;
function officeTrocaBtn(){
  var para=document.getElementById('trocaPara').value;
  var oferece=document.getElementById('trocaOferece').value.trim();
  var pede=document.getElementById('trocaPede').value.trim();
  if (!oferece || !pede) { toast('Escolha o item que oferece e o que pede'); return; }
  var r=window.officeTroca(para,oferece,pede);
  if (!r.ok) { toast('⚠️ '+r.erro); return; }
  trocaPendenteAtual={ para:para, id:r.id };
  document.getElementById('trocaPendente').innerHTML=
    '<div class="sub">🔄 Troca proposta para <b>'+esc(para)+'</b>: você oferece <b>'+esc(oferece)+'</b> e pede <b>'+esc(pede)+'</b>. Nada troca sem confirmação.</div>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeResponderTrocaBtn(true)">Confirmar troca</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeResponderTrocaBtn(false)">Recusar</button></div>';
}
function officeResponderTrocaBtn(aceitar){
  if (!trocaPendenteAtual) return;
  var r=window.officeResponderTroca(trocaPendenteAtual.para,trocaPendenteAtual.id,aceitar);
  trocaPendenteAtual=null;
  officeResultado(r, aceitar?'🔄 Troca confirmada!':'Troca recusada');
}
function officeEventoBtn(tipo){
  var r=window.officeEvento(tipo);
  closeModal(); render();
  toast('🎉 Evento de '+tipo+': vencedor '+(r.vencedor||'—')+'!');
}
function officeQuizBtn(){
  var q=window.officeQuiz();
  var pergunta=(q.pergunta&&q.opcoes)?q:(q.proxima||null);
  if (!pergunta) { toast('🧠 Você já respondeu todas as perguntas do quiz'); return; }
  showModal('<h3>🧠 Quiz do hotel</h3><div class="sub">'+esc(pergunta.pergunta)+'</div>'+
    pergunta.opcoes.map(function(o,i){
      return '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeQuizResponder('+pergunta.indice+','+i+')">'+esc(o)+'</button></div>';
    }).join('')+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeMundoCompleto()">Voltar</button></div>');
}
function officeQuizResponder(i,op){
  var r=window.officeQuiz(i,op);
  toast(r.ok ? (r.acertou?'✅ Acertou!':'❌ Não foi dessa vez') : ('⚠️ '+r.erro));
  officeQuizBtn();
}
function officeChuteBtn(){
  showModal('<h3>⚽ Chute a gol</h3><div class="sub">Escolha o canto. O goleiro segue um padrão que dá para aprender.</div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+[0,1,2,3,4,5].map(function(c){
      return '<button class="btn-ghost" style="flex:1 1 30%" onclick="officeChuteCantoBtn('+c+')">Canto '+(c+1)+'</button>';
    }).join('')+'</div><div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeMundoCompleto()">Voltar</button></div>');
}
function officeChuteCantoBtn(canto){
  var r=window.officeChuteGol(canto);
  closeModal(); render();
  toast(r.gol?'⚽ GOOOL na arena!':'🧤 O goleiro pegou!');
}
function officeSinucaBtn(){
  showModal('<h3>🎱 Sinuca</h3><div class="sub">Escolha a força da tacada. A mesa responde sempre do mesmo jeito para a mesma força.</div>'+
    '<div class="rowbtns" style="flex-wrap:wrap">'+[1,2,3,4,5,6,7,8,9,10].map(function(f){
      return '<button class="btn-ghost" style="flex:1 1 18%" onclick="officeSinucaForcaBtn('+f+')">Força '+f+'</button>';
    }).join('')+'</div><div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeMundoCompleto()">Voltar</button></div>');
}
function officeSinucaForcaBtn(forca){
  var r=window.officeSinuca(forca);
  toast('🎱 Sinuca: '+JSON.stringify((r.jogo&&(r.jogo.placar||r.jogo.pontos))||{}));
  officeMundoCompleto();
}
function officeXadrezBtn(){
  var r=window.officeXadrez();
  var pecas={peao:'♟',torre:'♜',cavalo:'♞',bispo:'♝',rainha:'♛',rei:'♚'};
  var tab=(r.jogo&&r.jogo.tabuleiro)||r.tabuleiro||[];
  var html='<h3>♟️ Xadrez</h3><div class="sub">Movimento legal por peça, caminho bloqueado e promoção para rainha. Sem roque, en passant ou xeque-mate formal.</div>';
  html+='<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:2px;font-size:24px;text-align:center">';
  tab.forEach(function(linha,y){
    (linha||[]).forEach(function(casa,x){
      var simbolo=casa?(pecas[casa.peca]||'·'):'·';
      var cor=casa&&casa.cor==='branca'?'#fff':'#111';
      html+='<div style="background:'+(((x+y)%2)?'#8a6d3b':'#e8d8b0')+';color:'+cor+';text-shadow:0 1px 2px #000;border-radius:4px;padding:4px 0">'+simbolo+'</div>';
    });
  });
  html+='</div><label>De</label><input id="xadrezDe" placeholder="Ex.: e2"><label>Para</label><input id="xadrezPara" placeholder="Ex.: e4">'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeXadrezMoverBtn()">Mover</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeMundoCompleto()">Voltar</button></div>';
  showModal(html);
}
function officeXadrezMoverBtn(){
  var de=document.getElementById('xadrezDe').value.trim();
  var para=document.getElementById('xadrezPara').value.trim();
  var r=window.officeXadrez(de,para);
  toast(r.ok?'♟️ Movimento feito':'⚠️ '+(r.erro||'movimento não aceito'));
  officeXadrezBtn();
}
function officeAdotarPet(arquivo){
  var nome=(document.getElementById('petNome')||{}).value||'';
  var cor=(document.getElementById('petCor')||{}).value||'';
  officeResultado(window.officePet('adotar',arquivo,null,{nome:nome,cor:cor}),'🐾 Pet adotado! Ele já está no mundo e volta ao reabrir');
}
function officePetBtn(acao,id){ officeResultado(window.officePet(acao,null,id),'🐾 Pronto!'); }
function officePetComandoBtn(id,comando){
  officeResultado(window.officePet('treinar',null,id,{comando:comando}),'🐾 Comando treinado: '+comando);
}
function officePetRenomearBtn(id){
  var nome=prompt('Novo nome do pet:','');
  if (nome==null) return;
  var cor=prompt('Cor do pet (vazio = original, ou 2, 3, 4):','');
  officeResultado(window.officePet('renomear',null,id,{nome:nome,cor:cor||''}),'🐾 Pet atualizado');
}

/* Visita ao vivo + exportar/importar o mundo */
function officeVisita(){
  var presentes = window.officeVisitantesAgora ? window.officeVisitantesAgora() : [];
  var visuais = window.officeVisuaisVisitante ? window.officeVisuaisVisitante() : [];
  var nomeSalvo=''; var visualSalvo='azul';
  try { nomeSalvo=localStorage.getItem('visitaNome')||''; visualSalvo=localStorage.getItem('visitaVisual')||'azul'; } catch(e) {}
  var moderacao = window.officeSistemaResumo ? (window.officeSistemaResumo().moderacao||{}) : {};
  showModal('<h3>👋 Visita ao meu mundo</h3>'+
    '<div class="sub">Crie um convite e mande para a pessoa. Ela entra com o personagem dela, anda tile a tile e fala em balão no seu mundo, e você fala de volta. Vale por 2 horas e atualiza a cada 1 segundo. O convite <b>não</b> leva a senha da Sala da Equipe.</div>'+
    '<div class="sub">Visita segura e nuvem usam funções protegidas no Supabase. Se o SQL ainda não foi aplicado, o app avisa e usa o convite legado isolado, sem fingir que está seguro. Passo exato: Supabase do projeto <b>agentes-superior</b> → <b>SQL Editor</b> → colar inteiro <b>api/mundo-visita-nuvem.sql</b> uma vez → rodar → conferir funções <b>visita_*</b> e <b>mundo_*</b> → testar com outro aparelho.</div>'+
    (presentes.length ? '<div class="sub">👋 Agora no mundo:</div>'+presentes.map(function(v){
      return '<div class="rowbtns" style="flex-wrap:wrap"><span style="flex:1">'+esc(v.nome)+' · '+esc(v.sala)+'</span>'+
        '<button class="btn-ghost" onclick="officeModerarBtn(\''+esc(v.nome)+'\',\'silenciar\')">Silenciar</button>'+
        '<button class="btn-ghost" onclick="officeModerarBtn(\''+esc(v.nome)+'\',\'expulsar\')">Expulsar</button>'+
        '<button class="btn-ghost" onclick="officeModerarBtn(\''+esc(v.nome)+'\',\'banir\')">Banir</button></div>';
    }).join('') : '')+
    ((moderacao.banidos||[]).length ? '<div class="sub">🚫 Banidos: '+moderacao.banidos.map(function(n){
      return esc(n)+' <button class="btn-ghost" onclick="officeModerarBtn(\''+esc(n)+'\',\'desbanir\')">Desbanir</button>';
    }).join(' · ')+'</div>' : '')+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeCriarConviteBtn()">💌 Criar convite de visita</button></div>'+
    '<label>Falar com quem está visitando</label><input id="visitaFala" placeholder="Escreva e toque em falar">'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeFalarVisitaBtn()">💬 Falar em balão</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeEncerrarVisitaBtn()">🚪 Encerrar visita</button></div>'+
    '<div class="sub" style="margin-top:10px"><b>Visitar o mundo de outra pessoa</b></div>'+
    '<label>Seu nome na visita</label><input id="visitaNome" value="'+esc(nomeSalvo)+'" placeholder="Seu nome">'+
    '<label>Seu visual na visita</label><select id="visitaVisual">'+visuais.map(function(v){
      return '<option value="'+esc(v.id)+'"'+(v.id===visualSalvo?' selected':'')+'>'+esc(v.nome)+'</option>';
    }).join('')+'</select>'+
    '<label>Cole o convite inteiro aqui</label><textarea id="visitaConvite" rows="4" placeholder="Cole o convite que você recebeu"></textarea>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeEntrarVisitaBtn()">🏠 Entrar na visita</button></div>'+
    '<div class="sub" style="margin-top:10px"><b>☁️ Mundo na nuvem</b></div>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeSalvarNuvemBtn()">Salvar mundo na nuvem</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="officeCarregarNuvemBtn()">Carregar mundo da nuvem</button></div>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function officeModerarBtn(nome,acao){
  var r=window.officeModerarVisitante(nome,acao);
  toast(r.ok?'🛡️ Moderação aplicada: '+acao+' '+nome:'⚠️ '+(r.erro||'não deu'));
  officeVisita();
}
async function officeSalvarNuvemBtn(){
  var r=await window.officeSalvarMundoNuvem();
  toast(r.ok?'☁️ '+r.aviso:'⚠️ '+r.erro);
}
async function officeCarregarNuvemBtn(){
  var r=await window.officeCarregarMundoNuvem();
  toast(r.ok?'☁️ '+r.aviso:'⚠️ '+r.erro);
  if (r.ok) { closeModal(); render(); }
}
async function officeCriarConviteBtn(){
  if (!window.officeCriarConviteVisita) { toast('O mundo ainda está carregando'); return; }
  var r = await window.officeCriarConviteVisita();
  if (!r.ok) { toast('⚠️ '+r.erro); return; }
  showModal('<h3>💌 Convite criado</h3><div class="sub">'+esc(r.aviso)+'</div>'+
    '<label>Copie e mande para a pessoa</label><textarea id="conviteTexto" rows="7" readonly>'+esc(r.texto)+'</textarea>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeCopiarConvite()">📋 Copiar convite</button>'+
    '<button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function officeCopiarConvite(){
  var el=document.getElementById('conviteTexto');
  el.select();
  if (navigator.clipboard) navigator.clipboard.writeText(el.value);
  else document.execCommand('copy');
  toast('📋 Convite copiado!');
}
async function officeFalarVisitaBtn(){
  var texto=document.getElementById('visitaFala').value.trim();
  if (!texto) { toast('Escreva a fala primeiro'); return; }
  var r=await window.officeFalarVisita(texto);
  toast(r.ok?'💬 Falado!':'⚠️ '+r.erro);
  if (r.ok) closeModal();
}
async function officeEncerrarVisitaBtn(){
  await window.officeEncerrarVisita();
  toast('🚪 Visita encerrada');
  closeModal();
}
async function officeEntrarVisitaBtn(){
  var nome=document.getElementById('visitaNome').value.trim()||'Visitante';
  var visual=document.getElementById('visitaVisual').value;
  var convite=document.getElementById('visitaConvite').value.trim();
  try { localStorage.setItem('visitaNome',nome); localStorage.setItem('visitaVisual',visual); } catch(e) {}
  var r=await window.officeEntrarVisita(convite,nome,visual);
  toast(r.ok?('🏠 '+r.aviso):('⚠️ '+r.erro));
  if (r.ok) closeModal();
}
function officeExportarMundo(){
  showModal('<h3>💾 Meu mundo em arquivo</h3>'+
    '<div class="sub">Backup completo do hotel: móveis, cômodos, parede, altura, teleportes, regras wired, inventário, saldo, perfil, emblemas, amigos, pets, roupas e visual. Não leva senha, código da equipe, chave nem conversa.</div>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeExportarBtn()">⬇️ Exportar meu mundo</button></div>'+
    '<label>Importar pelo seletor de arquivo</label><input id="mundoArquivo" type="file" accept=".json,.txt,application/json,text/plain" onchange="officeImportarArquivoBtn(this)">'+
    '<label>Ou cole o conteúdo do arquivo do mundo</label>'+
    '<textarea id="mundoImportar" rows="5" placeholder="Cole aqui o arquivo do mundo"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="officeImportarBtn()">⬆️ Importar mundo colado</button></div>'+
    '<div class="sub">Nuvem: use “Visita e convite” → salvar/carregar mundo na nuvem. Se o SQL não foi aplicado, o app mostra o passo exato do arquivo api/mundo-visita-nuvem.sql.</div>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function officeExportarBtn(){
  if (!window.officeExportarMundoTexto) { toast('O mundo ainda está carregando'); return; }
  var texto=window.officeExportarMundoTexto();
  var nome=window.officeNomeArquivoMundo();
  if (window.Android && Android.saveTextFile) { Android.saveTextFile(nome,texto); return; }
  var blob=new Blob([texto],{type:'application/json'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=nome; a.click();
  toast('💾 Mundo exportado: '+nome);
}
function officeAplicarImportacaoMundo(texto){
  var r=window.officeImportarMundoTexto(texto);
  if (!r.ok) { toast('⚠️ '+r.erro); return; }
  toast('⬆️ Mundo importado! '+r.resumo.moveisColocados+' móveis, '+r.resumo.comodosCriados+' cômodos criados');
  closeModal(); render();
}
function officeImportarBtn(){
  var texto=document.getElementById('mundoImportar').value.trim();
  if (!texto) { toast('Cole o arquivo do mundo primeiro'); return; }
  officeAplicarImportacaoMundo(texto);
}
function officeImportarArquivoBtn(input){
  var arquivo=input.files && input.files[0];
  if (!arquivo) return;
  var leitor=new FileReader();
  leitor.onload=function(){ officeAplicarImportacaoMundo(String(leitor.result||'')); };
  leitor.onerror=function(){ toast('⚠️ Não consegui ler esse arquivo'); };
  leitor.readAsText(arquivo);
}
/* Guarda-roupa peça por peça */
var guardaQuem = 'Dono';
function officeGuardaRoupaPecas(quem){
  guardaQuem = quem || guardaQuem;
  var pecas = window.officePecasRoupa ? window.officePecasRoupa(guardaQuem) : {};
  var nomes = { cabelo:'💇 Cabelo', camisa:'👕 Camisa', calca:'👖 Calça', sapato:'👟 Sapato',
    chapeu:'🎩 Chapéu/coroa', cabeca:'🎀 Acessório de cabeça', oculos:'🕶️ Óculos',
    rosto:'🎭 Rosto', peito:'🪽 Peito/asas', cintura:'🧷 Cintura', casaco:'🧥 Casaco', estampa:'⭐ Estampa' };
  var pessoas = ['Dono','Muse Principal','Programador','Revisor','Testador','Visual'];
  var html = '<h3>👕 Guarda-roupa peça por peça</h3><div class="sub">Escolha a pessoa, o modelo e a cor de cada peça. Fica salvo neste aparelho.</div>' +
    '<div class="rowbtns" style="flex-wrap:wrap">' + pessoas.map(function(n){
      return '<button class="' + (n === guardaQuem ? 'btn-lime' : 'btn-ghost') + '" style="flex:1 1 30%" onclick="officeGuardaRoupaPecas(\'' + n + '\')">' + n + '</button>';
    }).join('') + '</div>';
  Object.keys(pecas).forEach(function(parte){
    var def = pecas[parte];
    html += '<div class="sub" style="margin-top:8px"><b>' + nomes[parte] + '</b></div>' +
      '<div class="rowbtns" style="flex-wrap:wrap">' + def.sets.map(function(setId, i){
        var info=(def.modelos||[])[i]||{}; return '<button class="btn-ghost" style="flex:1 1 28%" onclick="officeVestirPecaBtn(\'' + parte + '\',' + setId + ',0)">'+esc(info.nome||('Modelo '+(i+1)))+'<br><small>'+esc(info.previa||'')+' · '+(info.tem?'já seu':((info.preco||6)+' 🪙'))+(info.clube?' · 👑 liberado':'')+'</small></button>';
      }).join('') +
      '<button class="btn-ghost" style="flex:1 1 18%" onclick="officeTirarPecaBtn(\'' + parte + '\')">Tirar</button></div>' +
      '<div class="rowbtns" style="flex-wrap:wrap">' + def.cores.map(function(c){
        return '<button style="flex:1;height:30px;border-radius:8px;border:2px solid #a6f750;background:' + c[1] + '" title="cor" onclick="officeCorPecaBtn(\'' + parte + '\',' + c[0] + ')"></button>';
      }).join('') + '</div>';
  });
  var efeitos = window.officeEfeitosDono ? window.officeEfeitosDono() : [];
  html += '<div class="sub" style="margin-top:8px"><b>✨ Efeito do dono</b></div>' +
    '<div class="rowbtns" style="flex-wrap:wrap">' + efeitos.map(function(e){
      return '<button class="btn-ghost" style="flex:1 1 30%" onclick="officeEfeitoBtn(' + e.id + ')">' + e.nome + '</button>';
    }).join('') + '</div>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>';
  showModal(html);
}
var ultimaPeca = {};
function officeVestirPecaBtn(parte, setId, corId){
  ultimaPeca[parte] = { setId: setId, corId: corId || (ultimaPeca[parte] || {}).corId || 0 };
  var r = window.officeVestirPeca(guardaQuem, parte, setId, ultimaPeca[parte].corId);
  toast(r.ok ? ('👕 Peça vestida em ' + guardaQuem + (r.jaTinha ? ' (já era sua)' : ' · dinheiro infinito do dono, sem debitar')) : ('⚠️ ' + r.erro)); officeGuardaRoupaPecas(guardaQuem);
}
function officeCorPecaBtn(parte, corId){
  var atual = ultimaPeca[parte];
  if (!atual) { toast('Escolha um modelo dessa peça primeiro'); return; }
  officeVestirPecaBtn(parte, atual.setId, corId);
}
function officeTirarPecaBtn(parte){
  window.officeTirarPeca(guardaQuem, parte);
  toast('👕 Peça tirada de ' + guardaQuem);
}
function officeEfeitoBtn(id){
  window.officeEfeitoDono(id);
  toast('✨ Efeito aplicado no seu personagem');
}

function officeJogos(){
  showModal('<h3>🎮 Mini jogos contra os agentes</h3><div class="sub">'+
    'Sinuca: toque na mesa de sinuca no mapa para tacar. Fliperama e videogame aqui:</div>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeJogoFliperama()">🕹️ Fliperama: pegue as moedas</button></div>'+
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="officeJogoReflexo()">⚡ Videogame: reflexo rápido</button></div>'+
    '<div id="jogoArea" style="margin-top:14px;text-align:center;font-size:17px"></div>');
}
var jogoPontos = 0, jogoFim = 0;
function officeJogoFliperama(){
  jogoPontos = 0; jogoFim = Date.now() + 15000;
  var area = document.getElementById('jogoArea');
  function rodada(){
    if (!document.getElementById('jogoArea')) return;
    if (Date.now() > jogoFim) {
      area.innerHTML = 'Fim! Você pegou <b>'+jogoPontos+' moedas</b> 🪙';
      return;
    }
    var x = Math.floor(Math.random()*70), y = Math.floor(Math.random()*90);
    area.innerHTML = '<div style="position:relative;height:190px;background:#10160e;border-radius:16px">'+
      '<button onclick="jogoPontos++;officeJogoFliperamaRodada()" style="position:absolute;left:'+x+'%;top:'+y+'px;'+
      'background:none;border:none;font-size:38px">🪙</button></div>'+
      '<p>'+jogoPontos+' moedas · ' + Math.ceil((jogoFim-Date.now())/1000) + 's</p>';
  }
  window.officeJogoFliperamaRodada = rodada;
  rodada();
}
function officeJogoReflexo(){
  var area = document.getElementById('jogoArea');
  area.innerHTML = 'Espere ficar verde...';
  var inicio = 0;
  setTimeout(function(){
    if (!document.getElementById('jogoArea')) return;
    inicio = Date.now();
    area.innerHTML = '<button class="btn-lime" style="width:100%;padding:34px" '+
      'onclick="this.parentNode.innerHTML=\'Seu reflexo: <b>\'+(Date.now()-'+inicio+')+\' ms</b> ⚡\'">TOCA!</button>';
  }, 900 + Math.random()*2200);
}
window.officeTarefas = function(){
  return S.tasks.slice().reverse().slice(0, 6).map(function(t){
    var icone = t.status === 'concluída' ? '✅' : t.status === 'fazendo' ? '🔄' : '⏳';
    return icone + ' ' + t.title;
  });
};
function viewTarefas(){
  var h = header();
  var concluidas = S.tasks.filter(function(t){ return t.status === 'concluída'; }).length;
  h += '<div class="actions"><button class="btn-lime" onclick="editarCartao(null)">+ Nova tarefa</button>'+
    '<button class="btn btn-azul" onclick="executarPendentes()">'+ic('tocar')+' Executar pendentes</button>'+
    '<button class="btn" onclick="broadcastModal()">Missão para todos</button>'+
    '<button class="btn" onclick="limparConcluidas()"'+(concluidas?'':' disabled')+'>Limpar concluídas</button></div>';
  h += '<div class="ferramentas">'+ic('lupa')+'<input id="buscaTarefas" aria-label="Buscar tarefas" placeholder="Buscar tarefas" value="'+esc(filtroTarefas.termo)+'" oninput="filtroTarefas.termo=this.value;filtrarTarefas()">'+
    '<select id="respTarefas" aria-label="Filtrar por responsável" onchange="filtroTarefas.quem=this.value;filtrarTarefas()"><option value="*">Todos</option><option value="">Sem responsável</option>'+
    S.agents.map(function(a){ return '<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>'; }).join('')+'</select></div>';
  h += '<div class="kanban">';
  C.kanbanAgrupar(S.tasks).forEach(function(col){
    h += '<section class="kanban-col" aria-label="'+esc(col.titulo)+'" ondragover="event.preventDefault()" ondrop="kanbanSoltar(event,\''+col.id+'\')">'+
      '<h3>'+esc(col.titulo)+' <span>'+col.tarefas.length+'</span></h3>'+
      '<p class="kanban-vazia">Nada aqui</p>';
    col.tarefas.slice().reverse().sort((a,b)=>peso(a)-peso(b)).forEach(function(t){
      var a = agentById(t.agentId), viz = C.kanbanVizinhas(t.status), quem = a ? a.name : (t.agentName || 'Sem responsável');
      h += '<article class="kanban-card" draggable="true" ondragstart="kanbanArrastar(event,\''+t.id+'\')" data-quem="'+esc(a ? a.id : '')+'" '+
        'data-texto="'+esc(normalizarBusca([t.title,textoSemMarcas(t.desc),quem,t.etiquetas].join(' ')))+'">'+
        '<b>'+esc(C.semEmoji(t.title))+'</b><p>'+esc(quem)+(t.hotelPedidoId ? ' · Hotel' : '')+'</p>'+resumoCartao(t)+
        (t.aguardandoAprovacao
          ? '<p>'+(t.origemLiberdade==='ia'?'Proposta da IA':'Proposta local, sem IA')+'</p><div class="row"><button class="chip on" onclick="aprovarProposta(\''+t.id+'\')">Aprovar</button>'+
            '<button class="chip" onclick="recusarProposta(\''+t.id+'\')">Recusar</button></div>'
          : '')+
        '<div class="row">'+
        (viz.anterior ? '<button class="chip" aria-label="Voltar para '+esc(viz.anterior)+'" title="Voltar para '+esc(viz.anterior)+'" onclick="setTaskStatus(\''+t.id+'\',\''+viz.anterior+'\')">'+ic('esquerda')+'</button>' : '')+
        '<button class="chip" onclick="editarCartao(\''+t.id+'\')">Abrir</button>'+
        (viz.proxima ? '<button class="chip on" aria-label="Avançar para '+esc(viz.proxima)+'" title="Avançar para '+esc(viz.proxima)+'" onclick="setTaskStatus(\''+t.id+'\',\''+viz.proxima+'\')">'+ic('direita')+'</button>' : '')+
        '</div></article>';
    });
    h += '</section>';
  });
  h += '</div>';
  h += ajuda('Arraste o cartão para outra coluna ou use as setas. <b>Executar pendentes</b> entrega as tarefas de "A fazer" às IAs com chave, uma por vez para cada agente. A situação sincroniza com a Sala da Equipe.'+
    (kanbanRevisaoServidor === false
      ? ' <b>Revisão</b> por enquanto sincroniza como <b>Fazendo</b> para os outros aparelhos, até aplicar o SQL v3.97 no Supabase.' : ''));
  return h;
}
var kanbanArrastandoId = null;
function kanbanArrastar(ev, id){
  kanbanArrastandoId = id;
  try { ev.dataTransfer.setData('text/plain', id); } catch(e) {}
}
function kanbanSoltar(ev, coluna){
  ev.preventDefault();
  var id = kanbanArrastandoId;
  try { id = ev.dataTransfer.getData('text/plain') || id; } catch(e) {}
  kanbanArrastandoId = null;
  if (id) setTaskStatus(id, coluna);
}

/* ---------- v3.97: mensageiro (conversa direta por agente) ---------- */
function abrirMensageiro(agentId){
  S.mensageiroCom = agentId || null; save(); go('mensageiro');
}
function viewMensageiro(){
  var h = header();
  h += '<div class="sec"><h2>Conversa direta</h2></div>';
  h += ajuda('Mensagem direta fica guardada na Sala da Equipe e '+
    'aparece aqui nos seus aparelhos. Agente com <b>chave de resposta '+
    'automática</b> responde sozinho; sem chave, use o <b>texto pronto</b> '+
    'e registre o retorno — nada de resposta fingida.');
  var cadastrados = agentesCadastrados();
  var aberto = S.mensageiroCom ? agenteCadastradoPorId(S.mensageiroCom) : null;
  if (!aberto) {
    if (!cadastrados.length) h += '<p class="note">Nenhum agente cadastrado ainda.</p><div class="actions"><button class="btn-lime" style="flex:1" onclick="agentModal(null)">+ Adicionar agente</button></div>';
    cadastrados.forEach(function(a){
      var conv = C.conversaDireta(S.messages, a.id);
      var ultima = conv[conv.length - 1];
      h += '<div class="task" style="cursor:pointer" onclick="abrirMensageiro(\''+a.id+'\')">'+
        '<div class="row" style="margin:0">'+avatar(a)+'<div><b>'+esc(a.name)+'</b><div class="meta">'+esc(C.roleLabel(a.role))+'</div></div></div>'+
        '<p>'+(ultima ? esc(textoSemMarcas(C.semEmoji(ultima.text)).slice(0, 110))
                      : 'Nenhuma mensagem ainda.')+'</p>'+
        '<div class="row">'+
        '</div></div>';
    });
    return h;
  }
  var a = aberto;
  h += '<div class="actions"><button class="btn" onclick="abrirMensageiro(null)">'+ic('esquerda')+' Todos</button>'+
    '<button class="btn" onclick="copiarTextoDireta()">Texto pronto para a conta dele</button>'+
    '<button class="btn" onclick="retornoDiretaModal()">Registrar retorno</button>'+
    '<button class="btn" onclick="openAgent(\''+a.id+'\')">Abrir conta</button>'+
    '<button class="btn" onclick="go(\'agentes\')">Fila e liberdade</button></div>';
  h += '<div class="sec"><h2>@'+esc(a.name)+'</h2><span>'+esc(C.roleLabel(a.role))+'</span></div>';
  var conv = C.conversaDireta(S.messages, a.id);
  if (!conv.length)
    h += '<p class="note">Nenhuma mensagem direta ainda. Escreva abaixo.</p>';
  conv.forEach(function(m){
    var meu = m.from === 'owner';
    h += '<div class="msg'+(meu ? ' owner' : '')+'"><div style="flex:1;min-width:0">'+
      '<div class="who"><b>'+(meu ? 'Você (dono)' : esc(m.agentName || a.name))+
      '</b><time>'+fmtTime(m.time)+'</time></div>'+
      '<div class="bubble">'+esc(textoSemMarcas(meu ? m.text : C.semEmoji(m.text)))+'</div></div></div>';
  });
  h += '<div class="composer">'+
    '<input id="diretaInput" placeholder="Mensagem direta para @'+esc(a.name)+'..." '+
    'onkeydown="if(event.key===\'Enter\')enviarDireta()">'+
    '<button class="send" onclick="enviarDireta()" aria-label="Enviar">'+ic('enviar')+'</button></div>';
  if (ocupadoAgente[a.id] || (a.fila && a.fila.length))
    h += '<p class="note">'+(ocupadoAgente[a.id] ? '@'+esc(a.name)+' trabalhando agora. ' : '')+
      (a.fila && a.fila.length ? a.fila.length+' mensagem(ns) na fila'+(a.filaPausada?' (pausada)':'')+
        ': mensagem nova entra na ordem. Mandar agora/forçar, parar e pausar ficam em Equipe, Painel,.' : '')+'</p>';
  return h;
}
function ultimaDiretaDoDono(agentId){
  var conv = C.conversaDireta(S.messages, agentId)
    .filter(function(m){ return m.from === 'owner'; });
  return conv.length ? conv[conv.length - 1].text : '';
}
function enviarDireta(){
  var a = agenteCadastradoPorId(S.mensageiroCom); if (!a) return;
  var inp = document.getElementById('diretaInput');
  var texto = inp.value.trim(); if (!texto) return;
  inp.value = '';
  S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
    text:C.marcarDireta(texto, a.id) });
  save(); render(); syncNow(false);
  // Resposta automatica de verdade so com chave do provedor dele.
  // Ocupado ou fila pausada: entra na fila, na ordem (v3.98).
  var api = apiFor(a);
  if (api) {
    var r = enfileirarParaAgente(a, { texto:texto, tipo:'direta', direta:true,
      promptPronto:'Conversa direta com o dono. Ele escreveu: "' + texto +
        '"\nResponda direto para ele, em português, como ' + a.name +
        ' (' + C.roleLabel(a.role) + ').' });
    if (!r.comecou)
      toast('@' + a.name + ' está ocupado: sua mensagem entrou na fila ' +
        '(posição ' + r.posicao + '). No Painel da equipe dá para ' +
        'Mandar agora/forçar, parar ou pausar a fila.');
    render();
  } else if (a.id === C.GEMINI_BRIDGE.id) {
    verificarPonteGemini();
    toast(S.settings.keys.gemini
      ? 'Mensagem levada ao Gemini pela ponte'
      : 'Sem chave do Gemini: use o texto pronto e registre o retorno');
  } else {
    toast('Mensagem guardada na Sala. Sem chave, copie o texto pronto para a conta dele.');
  }
}
function copiarTextoDireta(){
  var a = agenteCadastradoPorId(S.mensageiroCom); if (!a) return;
  var texto = ultimaDiretaDoDono(a.id) || '(escreva a mensagem primeiro)';
  copyText(C.buildPrompt(a, texto, S.messages) +
    '\n\nResponda na Sala da Equipe terminando a mensagem com a marca ' +
    '[direta:' + a.id + '] para entrar na conversa direta do mensageiro.',
    'Texto pronto de @' + a.name + ' copiado');
}
function retornoDiretaModal(){
  var a = agenteCadastradoPorId(S.mensageiroCom); if (!a) return;
  showModal('<h3>Registrar retorno de @'+esc(a.name)+'</h3>'+
    '<div class="sub">Cole a resposta que ele deu na conta dele. Entra na conversa direta como mensagem dele.</div>'+
    '<label>Resposta do agente</label><textarea id="direta_retorno" rows="5"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="salvarRetornoDireta()">Registrar</button></div>');
}
function salvarRetornoDireta(){
  var a = agenteCadastradoPorId(S.mensageiroCom); if (!a) return;
  var texto = document.getElementById('direta_retorno').value.trim();
  if (!texto) { toast('Cole a resposta'); return; }
  S.messages.push({ id:C.uid(), from:'agent', agentId:a.id,
    agentName:a.name, role:a.role, time:Date.now(),
    text:C.marcarDireta(texto, a.id) });
  save(); closeModal(); render(); syncNow(false);
}

/* ---------- v3.97: reunião da equipe ---------- */
// Persistencia: tabela/funcoes do SQL v3.97 se aplicado; senao a
// reuniao viaja na Sala existente (mensagem do sistema com marca
// [reuniao-sync:...], escondida da conversa geral) e a ata vai ao
// mural. Local sempre, para funcionar sem internet.
var reunioesRpcOk = null; // null nao sei, true SQL aplicado, false nao
function reuniaoParaMarca(r){
  return 'Reunião: ' + r.titulo + ' (' + r.estado + ') [reuniao-sync:' +
    btoa(unescape(encodeURIComponent(JSON.stringify(r)))) + ']';
}
function reuniaoDaMarca(texto){
  var m = String(texto || '').match(/\[reuniao-sync:([A-Za-z0-9+/=]+)\]/);
  if (!m) return null;
  try { return JSON.parse(decodeURIComponent(escape(atob(m[1])))); }
  catch(e) { return null; }
}
function mesclarReuniao(r){
  if (!r || !r.id) return false;
  var local = S.reunioes.find(function(x){ return x.id === r.id; });
  if (!local) { S.reunioes.push(r); return true; }
  if ((r.atualizadoEm || 0) > (local.atualizadoEm || 0)) {
    Object.assign(local, r); return true;
  }
  return false;
}
function sincronizarReunioesDaSala(){
  var mudou = false;
  S.messages.forEach(function(m){
    var r = reuniaoDaMarca(m.text);
    if (r && mesclarReuniao(r)) mudou = true;
  });
  if (mudou) save();
  return mudou;
}
function sondarV397(){
  if (kanbanRevisaoServidor !== null || previewMode ||
      secureState.mode !== 'seguro') return Promise.resolve();
  return sbRpc('sala_v397_estado', {}, S.settings.team.donoCredencial)
    .then(function(estado){
      kanbanRevisaoServidor = !!(estado && estado.revisao);
      reunioesRpcOk = !!(estado && estado.reunioes);
    }).catch(function(){
      kanbanRevisaoServidor = false; reunioesRpcOk = false;
    });
}
function persistirReuniao(r){
  save();
  var gravarMarca = function(){
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:reuniaoParaMarca(r) });
    save(); syncNow(false);
  };
  if (secureState.mode !== 'seguro') { gravarMarca(); return; }
  sondarV397().then(function(){
    if (!reunioesRpcOk) { gravarMarca(); return; }
    return sbRpc('sala_reuniao_salvar', { p_reuniao:r },
      S.settings.team.donoCredencial)
      .catch(function(){ reunioesRpcOk = false; gravarMarca(); });
  });
}
function carregarReunioesServidor(){
  sincronizarReunioesDaSala();
  if (secureState.mode !== 'seguro' || previewMode) return;
  sondarV397().then(function(){
    if (!reunioesRpcOk) return;
    return sbRpc('sala_reunioes_listar', {},
      S.settings.team.donoCredencial).then(function(lista){
      var mudou = false;
      (lista || []).forEach(function(r){
        if (mesclarReuniao(r.dados || r)) mudou = true;
      });
      if (mudou) { save(); if (screen === 'reuniao') render(); }
    });
  }).catch(function(){});
}
function viewReuniao(){
  sincronizarReunioesDaSala();
  var h = header();
  h += '<div class="sec"><h2>Reunião da equipe</h2><span>'+
    S.reunioes.filter(function(r){ return r.estado !== 'encerrada'; }).length+
    ' aberta(s)</span></div>';
  h += ajuda('Crie a reunião, chame os agentes, inicie e encerre '+
    'com a ata: linhas <b>Decisão: ...</b> viram decisões e <b>Tarefa: '+
    '@Nome fazer ...</b> viram tarefas no quadro, com responsável. A ata '+
    'vai para o mural e a reunião fica guardada na Sala da Equipe'+
    (reunioesRpcOk === false
      ? ' (pela conversa da Sala, até aplicar o SQL v3.97).' : '.'));
  h += '<div class="card"><label>Título da reunião</label>'+
    '<input id="reu_titulo" placeholder="Ex.: Planejar a página do jogo">'+
    '<label>Pauta (o que vão decidir)</label>'+
    '<textarea id="reu_pauta" rows="3" placeholder="Ex.: prazo, quem faz o visual, quem testa"></textarea>'+
    '<label>Participantes</label><div class="row" style="display:flex;flex-wrap:wrap;gap:8px">'+
    agentesCadastrados().map(function(a){
      return '<label style="display:flex;gap:6px;align-items:center;margin:0">'+
        '<input type="checkbox" class="reu_part" value="'+a.id+'" checked '+
        'style="width:auto"> @'+esc(a.name)+'</label>';
    }).join('')+'</div>'+(agentesCadastrados().length ? '' : '<p class="note">Nenhuma IA cadastrada ainda.</p><div class="actions"><button class="btn-lime" style="flex:1" onclick="agentModal(null)">+ Adicionar agente</button></div>')+
    '<div class="actions"><button class="btn-lime" style="flex:1" onclick="criarReuniao()">Criar reunião</button></div></div>';
  S.reunioes.slice().sort(function(x,y){
      return (y.criadaEm||0)-(x.criadaEm||0); }).forEach(function(r){
    var nomes = (r.participantes || []).map(function(id){
      var a = agentById(id); return a ? '@'+a.name : id; }).join(', ');
    h += '<div class="task"><b>'+esc(r.titulo)+'</b> <span class="chip">'+
      esc(r.estado)+'</span>'+
      (r.pauta ? '<p>Pauta: '+esc(r.pauta)+'</p>' : '')+
      '<p>Participantes: '+esc(nomes || 'equipe')+'</p>'+
      (r.ata ? '<p style="white-space:pre-wrap">'+esc(r.ata)+'</p>' : '')+
      '<div class="row">'+
      (r.estado === 'agendada'
        ? '<button class="chip on" onclick="iniciarReuniao(\''+r.id+'\')">Iniciar reunião</button>' : '')+
      (r.estado !== 'encerrada'
        ? '<button class="chip" onclick="encerrarReuniaoModal(\''+r.id+'\')">Encerrar com ata</button>' : '')+
      '<button class="chip" onclick="copiarConviteReuniao(\''+r.id+'\')">Chamar participantes</button>'+
      '</div></div>';
  });
  if (!S.reunioes.length)
    h += '<p class="note">Nenhuma reunião ainda. Crie a primeira acima.</p>';
  return h;
}
function criarReuniao(){
  var titulo = document.getElementById('reu_titulo').value.trim();
  if (!titulo) { toast('Dê um título à reunião'); return; }
  var participantes = Array.prototype.map.call(
    document.querySelectorAll('.reu_part:checked'),
    function(el){ return el.value; });
  var r = C.novaReuniao({ titulo:titulo,
    pauta:document.getElementById('reu_pauta').value.trim(),
    participantes:participantes }, agentesCadastrados());
  S.reunioes.push(r);
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:'Reunião criada: ' + r.titulo + ' (agendada). Participantes: ' +
      participantes.map(function(id){
        var a = agentById(id); return a ? '@'+a.name : id; }).join(', ') +
      (r.pauta ? '. Pauta: ' + r.pauta : '') });
  persistirReuniao(r);
  render(); syncNow(false);
  toast('Reunião criada');
}
function iniciarReuniao(id){
  var r = S.reunioes.find(function(x){ return x.id === id; });
  var res = C.reuniaoTransicao(r, 'iniciar');
  if (!res.ok) { toast(res.erro); return; }
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:'Reunião começou: ' + r.titulo + '. Pauta: ' +
      (r.pauta || 'sem pauta escrita') +
      '. Participantes, falem na conversa chamando pelo @nome.' });
  persistirReuniao(r);
  render(); syncNow(false);
}
function encerrarReuniaoModal(id){
  var r = S.reunioes.find(function(x){ return x.id === id; });
  if (!r) return;
  showModal('<h3>Encerrar: '+esc(r.titulo)+'</h3>'+
    '<div class="sub">Escreva uma linha por item. <b>Decisão: ...</b> vira '+
    'decisão da ata. <b>Tarefa: @Nome fazer ...</b> vira tarefa no quadro '+
    'para esse agente. O resto entra como nota da ata.</div>'+
    '<label>Ata / decisões / tarefas</label>'+
    '<textarea id="reu_ata" rows="7" placeholder="Decisão: lançar na sexta&#10;Tarefa: @Programador ligar o botão de baixar&#10;Tarefa: @Revisor testar no celular"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="encerrarReuniao(\''+r.id+'\')">Encerrar e gerar ata</button></div>');
}
function encerrarReuniao(id){
  var r = S.reunioes.find(function(x){ return x.id === id; });
  if (!r) return;
  var texto = document.getElementById('reu_ata').value;
  var res = C.reuniaoTransicao(r, 'encerrar');
  if (!res.ok) { toast(res.erro); return; }
  var ata = C.ataDaReuniao(r, texto, agentesCadastrados());
  r.ata = ata.ata; r.decisoes = ata.decisoes; r.atualizadoEm = Date.now();
  ata.tarefas.forEach(function(t){
    S.tasks.push({ id:C.uid(), title:t.titulo,
      desc:'Tarefa gerada na reunião "' + r.titulo + '".',
      agentId:t.agentId, agentName:t.agentName, status:'a fazer', avisar:true,
      mission:t.titulo, created:Date.now(), updatedAt:Date.now() });
  });
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:ata.ata });
  S.board.push({ id:C.uid(), agentName:'Reunião da equipe',
    title:'Ata: ' + r.titulo, text:ata.ata, link:'', time:Date.now() });
  persistirReuniao(r);
  closeModal(); render(); syncNow(false);
  toast('Reunião encerrada: ata no mural e ' + ata.tarefas.length +
    ' tarefa(s) no quadro');
}
function copiarConviteReuniao(id){
  var r = S.reunioes.find(function(x){ return x.id === id; });
  if (!r) return;
  var nomes = (r.participantes || []).map(function(pid){
    var a = agentById(pid); return a ? '@'+a.name : pid; }).join(', ');
  copyText('Reunião da equipe: ' + r.titulo + ' (' + r.estado + ')\n' +
    'Participantes: ' + nomes + '\nPauta: ' + (r.pauta || '-') +
    '\nEntrem na Sala da Equipe, leiam a conversa e respondam chamando ' +
    'pelo @nome. Decisões e tarefas saem na ata ao encerrar.',
    'Chamado da reunião copiado — cole para os participantes');
}


/* ---------- v3.98: Painel da equipe (liberdade/fila/projeto) ---------- */
function viewAgentes(){
  sincronizarDiarioDaSala();
  var h = header();
  h += planoHtml()+filaHtml()+consumoHtml();
  h += ajuda('<b>Liberdade</b> ligada: o agente cria até <b>10 tarefas próprias</b> a partir da missão ou do objetivo que você escrever. Com chave do '+
    'provedor, quem propõe é a <b>IA de verdade</b>; sem chave, são <b>propostas locais do aplicativo, rotuladas</b>, aguardando sua aprovação. '+
    '<b>Fila</b>: mensagem para agente ocupado espera na ordem; <b>Mandar agora</b> passa na frente, <b>Parar agora</b> para o trabalho atual sem pausar a fila e '+
    '<b>Pausar fila</b> segura os próximos. Os <b>passos</b> mostram o que o agente está fazendo, não o raciocínio privado do modelo.');
  if (!agentesCadastrados().length) h += '<p class="note">Nenhum agente cadastrado ainda.</p><div class="actions"><button class="btn-lime" style="flex:1" onclick="agentModal(null)">+ Adicionar agente</button></div>';
  agentesCadastrados().forEach(function(a){
    C.normalizarAgenteV398(a);
    var prov = provedorDoAgente(a);
    var comChave = !!apiFor(a);
    var propostas = S.tasks.filter(function(t){
      return t.agentId === a.id && t.aguardandoAprovacao; });
    h += '<div class="task"><div class="row" style="margin:0">'+avatar(a)+'<div><b>'+esc(a.name)+'</b><div class="meta">'+
      (ocupadoAgente[a.id] ? 'Trabalhando agora' : 'Livre')+(a.filaPausada ? ', fila pausada' : '')+'. '+
      (comChave ? 'Responde sozinho pelo '+esc(C.PROVEDORES_API[prov].nome)+', modelo '+esc(modeloDoAgente(a, prov) || 'a definir em Ajustes')+', raciocínio '+esc(nivelDoAgente(a, prov))+'.'
        : 'Sem chave de IA: use o texto pronto.')+'</div></div></div>';
    h += '<div class="actions">'+
      '<button class="btn'+(a.liberdade?'-lime':'')+'" aria-pressed="'+!!a.liberdade+'" onclick="alternarLiberdade(\''+a.id+'\')">Liberdade: '+(a.liberdade?'ligada':'desligada')+'</button>'+
      '<button class="btn" onclick="abrirMensageiro(\''+a.id+'\')">Mensagem</button>'+
      '<button class="btn" onclick="pararAgente(\''+a.id+'\')"'+(ocupadoAgente[a.id]?'':' disabled')+'>Parar agora</button>'+
      '<button class="btn" onclick="alternarPausaFila(\''+a.id+'\')">'+(a.filaPausada ? 'Retomar fila' : 'Pausar fila')+'</button></div>';
    h += '<div class="ferramentas"><input id="obj_'+a.id+'" aria-label="Objetivo para '+esc(a.name)+'" placeholder="Objetivo para ele criar até 10 tarefas próprias">'+
      '<button class="btn" onclick="criarTarefasObjetivo(\''+a.id+'\')">Criar tarefas</button></div>';
    if (propostas.length) {
      h += '<p><b>Aguardando sua aprovação ('+propostas.length+'):</b></p>';
      propostas.forEach(function(t){
        h += '<div class="row" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0">'+
          '<span style="flex:1;min-width:180px">'+esc(t.title)+
          ' <span class="chip">'+(t.origemLiberdade==='ia'?'proposta da IA':'proposta local sem IA')+'</span></span>'+
          '<button class="chip on" onclick="aprovarProposta(\''+t.id+'\')">Aprovar</button>'+
          '<button class="chip" onclick="recusarProposta(\''+t.id+'\')">Recusar</button></div>';
      });
    }
    if (a.fila.length) {
      h += '<p><b>Fila ('+a.fila.length+'):</b></p>';
      a.fila.forEach(function(item, i){
        h += '<div class="row" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0">'+
          '<span style="flex:1;min-width:180px">'+(i+1)+'. '+esc(String(item.texto).slice(0,110))+
          (item.forcado ? ' <span class="chip on">forçado</span>' : '')+
          (item.direta ? ' <span class="chip">mensageiro</span>' : '')+'</span>'+
          '<button class="chip on" onclick="mandarAgoraFila(\''+a.id+'\',\''+item.id+'\')">Mandar agora</button>'+
          '<button class="chip" onclick="removerItemFila(\''+a.id+'\',\''+item.id+'\')">Tirar</button></div>';
      });
    }
    if (a.passos.length)
      h += '<p><b>Passos:</b><br>'+a.passos.slice().reverse().map(function(passo){
        return esc(passo.texto)+' <span style="opacity:.7">'+fmtTime(passo.time)+'</span>';
      }).join('<br>')+'</p>';
    h += '</div>';
  });
  return h;
}
function viewProjeto(){ return header()+projetoHtml(); }
function viewDiario(){ sincronizarDiarioDaSala(); return header()+diarioHtml(); }
function criarTarefasObjetivo(agentId){
  var a = agenteCadastradoPorId(agentId); if (!a) return;
  var campo = document.getElementById('obj_' + agentId);
  var objetivo = campo ? campo.value.trim() : '';
  if (!objetivo) { toast('Escreva o objetivo primeiro'); return; }
  if (!a.liberdade) {
    a.liberdade = true; save();
    toast('Liberdade de @' + a.name + ' ligada para criar as tarefas');
  }
  criarTarefasLiberdade(a, objetivo, false);
}
/* Projeto vinculado: so arquivos ESCOLHIDOS no seletor do navegador.
   Sem fingir acesso ao computador/CLI: texto pronto para colar. */
function projetoHtml(){
  var pr = S.projeto || { nome:'', arquivos:[] };
  var temPasta = typeof window.showDirectoryPicker === 'function';
  var h = '<div class="sec"><h2>Projeto e arquivos</h2></div>';
  h += ajuda('Vincule um projeto pelo <b>nome</b> e ' +
    'escolha a <b>pasta ou os arquivos</b> no seletor do navegador. O aplicativo lê ' +
    '<b>só os arquivos escolhidos</b> (trecho de texto, sem arquivo de senha/chave) e ' +
    'usa como contexto nas respostas. Ele <b>não acessa seu computador sozinho</b> e ' +
    'não roda programa nenhum: para Claude Code, Codex, Antigravity, Ollama ou ' +
    'LM Studio, ele monta o <b>texto pronto</b> para você colar lá.')+'<div class="card">';
  if (temPasta) h += '<label>Entrega web em pasta nova<input id="objetivo-projeto" maxlength="1000" placeholder="O que a equipe deve criar?"></label>'+
    '<button class="btn" onclick="criarProjeto()">Dividir arquivos, testar e revisar</button><p class="note">Até três versões. Testes estáticos de HTML, referências e JSON. Os agentes recebem o código da entrega. Revise antes de abrir.</p><p>'+esc(pr.andamento || '')+'</p>';
  h += '<label>Nome do projeto vinculado</label>'+
    '<input id="proj_nome" value="'+esc(pr.nome || '')+'" placeholder="Ex.: Agentes Superior">'+
    '<div class="actions"><button class="btn" style="flex:1" onclick="salvarNomeProjeto()">Salvar nome do projeto</button></div>';
  h += '<div class="actions">'+
    (temPasta
      ? '<button class="btn-lime" style="flex:1" onclick="escolherPastaProjeto()">Escolher pasta do projeto</button>'
      : '<button class="btn" style="flex:1" onclick="toast(\'Este navegador/aparelho não tem seletor de pasta. Use Escolher arquivos.\')">Pasta: não disponível aqui</button>')+
    '<label class="btn" style="flex:1;text-align:center;cursor:pointer">Escolher arquivos'+
    '<input type="file" multiple style="display:none" onchange="escolherArquivosProjeto(this)"></label></div>';
  if (pr.nome || (pr.arquivos || []).length) {
    h += '<p>Projeto: <b>'+esc(pr.nome || '(sem nome)')+'</b> · '+
      (pr.arquivos || []).length+' arquivo(s) escolhido(s)'+
      (pr.vinculadoEm ? ' · vinculado em '+fmtWhen(pr.vinculadoEm).replace('última abertura ','') : '')+'</p>';
    (pr.arquivos || []).forEach(function(arq, i){
      h += '<div class="row" style="display:flex;gap:6px;align-items:center;margin:4px 0">'+
        '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(arq.nome)+'</span>'+
        '<span class="chip">'+Math.max(1, Math.round((arq.tamanho || 0)/1024))+' KB</span>'+
        '<button class="chip" onclick="removerArquivoProjeto('+i+')">Tirar</button></div>';
    });
    h += '<div class="actions"><button class="btn" style="flex:1" onclick="alternarContextoProjeto()">'+
      (pr.usarContexto === false ? 'Usar projeto como contexto: desligado'
                                : 'Usar projeto como contexto: ligado')+'</button>'+
      '<button class="btn-ghost" style="flex:1;color:var(--perigo)" onclick="desvincularProjeto()">Desvincular projeto</button></div>';
  }
  h += '<label>Objetivo para o texto pronto (Claude Code, Codex, Antigravity, Ollama, LM Studio)</label>'+
    '<input id="cli_objetivo" placeholder="Ex.: corrigir o botão de baixar e testar">'+
    '<div class="actions" style="flex-wrap:wrap">'+
    C.FERRAMENTAS_CLI.map(function(f){
      return '<button class="btn" onclick="copiarTextoCli(\''+f.id+'\')">'+esc(f.nome)+'</button>';
    }).join('')+'</div>';
  h += '<p class="note">Ollama/LM Studio respondendo <b>sozinhos aqui</b>: em Ajustes → ' +
    'Outra API compatível, cole o endereço do seu computador na rede ' +
    '(ex.: http://192.168.0.10:11434/v1 no Ollama, http://192.168.0.10:1234/v1 no ' +
    'LM Studio), o nome do modelo e qualquer chave que ele pedir. O celular precisa ' +
    'alcançar o computador na mesma rede.</p></div>';
  return h;
}
function salvarNomeProjeto(){
  var campo = document.getElementById('proj_nome');
  S.projeto.nome = campo ? campo.value.trim().slice(0, 80) : '';
  S.projeto.vinculadoEm = Date.now();
  registrarDiario('', 'Dono', 'Projeto vinculado: ' + (S.projeto.nome || '(sem nome)'), 'projeto');
  save(); render(); syncNow(false);
  toast('Projeto vinculado: ' + (S.projeto.nome || 'sem nome'));
}
function guardarArquivosEscolhidos(lista){
  // lista: [{nome, tamanho, trecho}] ja lidos do seletor
  var aceitos = lista.filter(function(arq){
    return C.arquivoTextoSeguro(arq.nome, arq.tamanho); }).slice(0, 30);
  var recusados = lista.length - aceitos.length;
  pastaProjeto = null;
  S.projeto.arquivos = aceitos.map(function(arq){
    return { nome:String(arq.nome).slice(0, 160), tamanho:arq.tamanho || 0,
      trecho:String(arq.trecho || '').slice(0, 8000), quando:Date.now() };
  });
  if (!S.projeto.nome && aceitos.length)
    S.projeto.nome = String(aceitos[0].nome).split('/')[0];
  S.projeto.vinculadoEm = Date.now();
  registrarDiario('', 'Dono', 'Arquivos do projeto escolhidos: ' +
    aceitos.length + ' lido(s)' +
    (recusados ? ', ' + recusados + ' recusado(s) (grande, binário ou sensível)' : '') + '.', 'projeto');
  save(); render(); syncNow(false);
  toast(aceitos.length + ' arquivo(s) do projeto guardado(s) como contexto' +
    (recusados ? ' · ' + recusados + ' recusado(s) por segurança/tamanho' : ''));
}
function escolherArquivosProjeto(input){
  var arquivos = Array.prototype.slice.call(input.files || []);
  if (!arquivos.length) return;
  var campoNome = document.getElementById('proj_nome');
  if (campoNome && campoNome.value.trim())
    S.projeto.nome = campoNome.value.trim().slice(0, 80);
  var lidos = [], restantes = arquivos.length;
  arquivos.forEach(function(arq){
    var nome = arq.webkitRelativePath || arq.name;
    if (!C.arquivoTextoSeguro(nome, arq.size)) {
      lidos.push({ nome:nome, tamanho:arq.size, trecho:'' });
      if (--restantes === 0) guardarArquivosEscolhidos(lidos);
      return;
    }
    arq.text().then(function(texto){
      lidos.push({ nome:nome, tamanho:arq.size, trecho:texto });
    }).catch(function(){
      lidos.push({ nome:nome, tamanho:arq.size, trecho:'' });
    }).then(function(){ if (--restantes === 0) guardarArquivosEscolhidos(lidos); });
  });
}
function escolherPastaProjeto(){
  if (typeof window.showDirectoryPicker !== 'function') {
    toast('Este navegador/aparelho não tem seletor de pasta. Use Escolher arquivos.');
    return;
  }
  window.showDirectoryPicker().then(function(pasta){
    if (projetoAtual) return;
    S.projeto.nome = pasta.name;
    var lidos = [];
    function varrer(handle, prefixo, profundidade){
      if (lidos.length >= 60 || profundidade > 3) return Promise.resolve();
      var fila = Promise.resolve();
      var iterador = handle.values();
      function passo(){
        return iterador.next().then(function(r){
          if (r.done || lidos.length >= 60) return;
          var item = r.value;
          var caminho = prefixo ? prefixo + '/' + item.name : item.name;
          var trabalho;
          if (item.kind === 'directory' &&
              ['node_modules','.git','build','dist'].indexOf(item.name) < 0)
            trabalho = varrer(item, caminho, profundidade + 1);
          else if (item.kind === 'file')
            trabalho = item.getFile().then(function(arq){
              if (!C.arquivoTextoSeguro(caminho, arq.size)) {
                lidos.push({ nome:caminho, tamanho:arq.size, trecho:'' });
                return;
              }
              return arq.text().then(function(texto){
                lidos.push({ nome:caminho, tamanho:arq.size, trecho:texto });
              });
            }).catch(function(){});
          else trabalho = Promise.resolve();
          return trabalho.then(passo);
        });
      }
      return passo();
    }
    return varrer(pasta, '', 0).then(function(){
      guardarArquivosEscolhidos(lidos);
      pastaProjeto = pasta;
    });
  }).catch(function(e){
    if (e && e.name !== 'AbortError')
      toast('Não consegui ler a pasta escolhida. Use Escolher arquivos.');
  });
}
function removerArquivoProjeto(i){
  S.projeto.arquivos.splice(i, 1);
  save(); render(); toast('Arquivo tirado do contexto do projeto');
}
function alternarContextoProjeto(){
  S.projeto.usarContexto = S.projeto.usarContexto === false;
  save(); render();
  toast(S.projeto.usarContexto ? 'Projeto entra como contexto nas respostas'
                               : 'Projeto fora do contexto por enquanto');
}
function desvincularProjeto(){
  if (projetoAtual) interromper(projetoAtual);
  pastaProjeto = null;
  S.projeto = { nome:'', arquivos:[], usarContexto:true, vinculadoEm:null };
  registrarDiario('', 'Dono', 'Projeto desvinculado.', 'projeto');
  save(); render(); syncNow(false); toast('Projeto desvinculado');
}
function copiarTextoCli(ferramentaId){
  var campo = document.getElementById('cli_objetivo');
  var objetivo = campo ? campo.value.trim() : '';
  var texto = C.textoProntoCli(ferramentaId, {
    objetivo:objetivo, projetoNome:S.projeto.nome,
    memoria:C.memoriaAdaptativaTexto(S.diario, S.tasks, S.resumoConversa, 1200),
    projetoTexto:C.contextoProjetoTexto(S.projeto, 6000),
    arquivos:(S.projeto.arquivos || []).map(function(a){ return a.nome; })
  });
  var f = C.FERRAMENTAS_CLI.find(function(x){ return x.id === ferramentaId; });
  copyText(texto, 'Texto pronto para ' + (f ? f.nome : 'a ferramenta') +
    ' copiado — cole lá no seu computador');
}
/* Diario, memoria adaptativa e compactar conversa */
function diarioHtml(){
  var h = '<div class="sec"><h2>Diário e memória</h2></div>';
  h += ajuda('O <b>diário</b> guarda anotação curta do ' +
    'trabalho (quem fez, o que aprovou, o que falhou) neste aparelho e <b>sincroniza ' +
    'na Sala da Equipe</b>. A <b>memória adaptativa</b> junta diário recente, tarefas ' +
    'abertas e o resumo da conversa, e entra como contexto em cada resposta automática. ' +
    '<b>Compactar conversa</b> resume as mensagens antigas aqui mesmo (resumo local, ' +
    'sem fingir IA) e mantém as últimas inteiras.')+'<div class="card">';
  if (S.resumoConversa && S.resumoConversa.texto)
    h += '<p class="note">Último resumo: '+esc(S.resumoConversa.texto.slice(0, 300))+'</p>';
  h += '<div class="actions"><button class="btn-lime" style="flex:1" onclick="compactarConversaAgora()">Compactar conversa agora</button></div>';
  h += '<label>Anotar no diário</label><input id="diario_texto" placeholder="Ex.: página aprovada, falta testar no celular">'+
    '<div class="actions"><button class="btn" style="flex:1" onclick="anotarDiario()">Anotar no diário</button></div>';
  if (!S.diario.length) h += '<p class="note">Diário vazio ainda.</p>';
  S.diario.slice().reverse().slice(0, 20).forEach(function(e){
    h += '<p>'+(e.agentName ? '<b>'+esc(e.agentName)+':</b> ' : '')+esc(e.texto)+
      ' <span style="opacity:.7">'+fmtTime(e.time)+'</span></p>';
  });
  h += '</div>';
  return h;
}
function anotarDiario(){
  var campo = document.getElementById('diario_texto');
  var texto = campo ? campo.value.trim() : '';
  if (!texto) { toast('Escreva a anotação'); return; }
  registrarDiario('', 'Dono', texto, 'dono');
  save(); render(); syncNow(false); toast('Anotado no diário e sincronizando na Sala');
}
function compactarConversaAgora(){
  var r = C.compactarConversa(S.messages, { manterUltimas:20 });
  if (!r.compactadas) {
    toast('Conversa ainda curta: nada para compactar (mantém as últimas 20)');
    return;
  }
  var sincronizacao = S.messages.filter(function(m){
    return /\[(reuniao|diario)-sync:/.test(String(m.text || '')) ||
      C.diretaDeMensagem(m.text); });
  S.resumoConversa = { texto:r.resumo, quando:Date.now(),
    compactadas:r.compactadas };
  S.messages = sincronizacao.concat(
    [{ id:C.uid(), from:'system', time:Date.now(), text:r.resumo }],
    r.mantidas);
  registrarDiario('', 'Dono', 'Conversa compactada: ' + r.compactadas +
    ' mensagens antigas viraram resumo local.', 'memoria');
  save(); render(); syncNow(false);
  toast('Conversa compactada: ' + r.compactadas +
    ' mensagens antigas viraram resumo; as últimas 20 ficaram inteiras');
}

function viewMural(){
  var h = header();
  h += '<div class="sec"><h2>Mural da equipe</h2><span>'+(S.board.length===1?'1 resultado':S.board.length+' resultados')+'</span></div>';
  h += '<div class="actions"><button class="btn-lime" onclick="boardModal()">+ Publicar no mural</button><button class="btn" onclick="ideiaModal()">Deixar uma ideia</button></div>';
  if (!S.board.length) h += '<p class="note">Mural vazio. O que os agentes terminarem aparece aqui.</p>';
  S.board.slice().sort(function(x,y){return (y.time||0)-(x.time||0);}).forEach(function(b){
    var a = b.agentId ? agentById(b.agentId) : null;
    var midiaMural = '';
    if (b.link && C.ehImagemMidia(b.link))
      midiaMural = '<div style="margin-top:8px"><img src="'+esc(b.link)+'" onclick="'+
        cliqueVisualizador(b.link, C.nomeArquivoMidia(b.link,''))+
        '" title="Toque para visualizar com zoom" style="max-width:100%;border-radius:6px;border:2px solid var(--linha);cursor:zoom-in"></div>';
    else if (b.link && C.ehVideoMidia(b.link))
      midiaMural = '<div style="margin-top:8px"><video src="'+esc(b.link)+
        '" controls style="max-width:100%;border-radius:6px"></video></div>';
    h += '<div class="task"><b>'+esc(C.semEmoji(b.title||'Resultado'))+'</b>'+
      (b.text?'<p style="white-space:pre-wrap">'+esc(C.semEmoji(b.text))+'</p>':'')+midiaMural+
      '<div class="row"><span class="meta">'+esc(b.agentName||(a?a.name:'Dono'))+', '+fmtTime(b.time)+'</span>'+
      ((b.link && (C.ehImagemMidia(b.link) || C.ehVideoMidia(b.link)))
        ? '<button class="chip on" onclick="'+cliqueVisualizador(b.link, C.nomeArquivoMidia(b.link,''))+'">Visualizar</button>'+
          '<button class="chip on" onclick="baixarArquivo(decodeURIComponent(\''+encodeURIComponent(b.link)+
          '\'),decodeURIComponent(\''+encodeURIComponent(C.nomeArquivoMidia(b.link,''))+'\'))">Download</button>'
        : (b.link?'<button class="chip on" onclick="openLink(\''+esc(b.link)+'\')">Abrir endereço</button>':''))+
      '<button class="chip" onclick="delBoard(\''+b.id+'\')">Excluir</button></div></div>';
  });
  return h;
}
function ideiaModal(){
  showModal('<h3>Cantinho de ideias</h3><div class="sub">Sua ideia vai para a conversa da equipe.</div>'+
    '<label>Ideia de melhoria</label><textarea id="ideia_text" rows="3" placeholder="Ex.: uma rede no quintal"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="enviarIdeia()">Enviar ideia</button></div>');
}
function enviarIdeia(){
  var t = document.getElementById('ideia_text').value.trim();
  if (!t) { toast('Escreva a ideia'); return; }
  closeModal(); go('chat');
  var inp = document.getElementById('chatInput');
  if (inp) { inp.value = 'Ideia de melhoria: ' + t; sendMission(); }
}
function openLink(url){
  if (window.Android && Android.openExternal) Android.openExternal(url);
  else window.open(url,'_blank');
}
function delBoard(id){ S.board = S.board.filter(function(b){return b.id!==id;}); save(); render(); }
function boardModal(){
  showModal('<h3>Publicar no mural</h3><div class="sub">Fica visível para toda a equipe na sala.</div>'+
    '<label>Título</label><input id="bd_title" placeholder="Ex.: Página para baixar pronta">'+
    '<label>Descrição</label><textarea id="bd_text" rows="3"></textarea>'+
    '<label>Endereço (opcional)</label><input id="bd_link" placeholder="cole o endereço aqui">'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="saveBoard()">Publicar</button></div>');
}
function saveBoard(){
  var title = document.getElementById('bd_title').value.trim();
  if (!title) { toast('Dê um título'); return; }
  S.board.push({ id:C.uid(), agentName:'Você (dono)', title:title,
    text:document.getElementById('bd_text').value.trim(),
    link:document.getElementById('bd_link').value.trim(), time:Date.now() });
  save(); closeModal(); render(); syncNow(false);
}
function categoriaAjustes(id, icone, titulo, descricao, busca, conteudo, aberta){
  return '<details class="ajuste-cat" id="ajuste-'+id+'" data-busca="'+esc((titulo+' '+descricao+' '+busca).toLowerCase())+'"'+(aberta?' open':'')+'>'+
    '<summary title="'+esc(descricao)+'">'+px(icone)+'<b class="ajuste-titulo">'+esc(titulo)+'</b>'+ic('baixo')+'</summary>'+
    '<div class="ajuste-corpo">'+conteudo+'</div></details>';
}
function filtrarAjustes(termo){
  var q=String(termo||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  var achou=0;
  document.querySelectorAll('.ajuste-cat').forEach(function(el){
    var texto=(el.getAttribute('data-busca')||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    var mostra=!q || texto.indexOf(q)>=0;
    el.style.display=mostra?'':'none';
    if(mostra){ achou++; if(q) el.open=true; }
  });
  var vazio=document.getElementById('ajustesSemResultado');
  if(vazio) vazio.style.display=achou?'none':'block';
}
function viewAjustes(){
  var k = S.settings.keys, md = S.settings.models, tm = S.settings.team;
  var versaoApp = '4.38';
  try { if (window.Android && Android.versaoOta) versaoApp = Android.versaoOta() || versaoApp; } catch(e) {}
  var h = header();
  h += '<div class="ajustes-busca">'+ic('lupa')+'<input id="buscaAjustes" aria-label="Pesquisar nos ajustes" placeholder="Pesquisar nos ajustes" oninput="filtrarAjustes(this.value)"></div>';
  h += '<p class="note" id="ajustesSemResultado" style="display:none">Nenhuma categoria encontrada. Tente outra palavra, como “convidados”, “notificações” ou “cópia”.</p>';

  var conta = '<div class="sec"><h2>Resumo</h2><span>números reais do aparelho</span></div>';
  conta += '<div class="stats">'+
    '<div class="stat"><b>'+S.agents.length+'</b><span>agentes</span></div>'+
    '<div class="stat"><b>'+S.tasks.filter(function(t){return t.status!=='concluída';}).length+'</b><span>tarefas abertas</span></div>'+
    '<div class="stat"><b>'+S.messages.length+'</b><span>mensagens</span></div></div>';
  conta += '<div class="sec"><h2>Sala da Equipe (API)</h2><span>'+
    (teamConfigured() ? (teamStatus.state==='conectado' ? '● conectado' : '● sem conexão')
                      : '○ só neste aparelho')+'</span></div>';
  conta += '<p class="note">É a <b>sala da equipe</b> (a API da equipe): a conversa geral, as tarefas, o mural e a presença '+
    'ficam num endereço que <b>todas as contas acessam</b> — é lá que elas veem tudo e conversam entre si. '+
    'A sala fica guardada no serviço chamado <b>Supabase</b> (projeto agentes-superior): cole o endereço da sala e a chave pública da sala abaixo. '+
    'Sem preencher, tudo funciona só neste aparelho. A sala <b>não acorda uma conta Muse sozinha</b>: '+
    'cada conta recebe o <b>crachá do agente</b> uma vez e verifica a sala ao ser chamada ou com verificação agendada nela.</p>';
  conta += '<label>Endereço da sala</label><input id="tm_url" value="'+esc(tm.supabaseUrl)+'" placeholder="cole o endereço da sala aqui">';
  conta += '<label>Chave pública da sala</label><input id="tm_anon" value="'+esc(tm.anonKey)+'" placeholder="cole a chave pública da sala aqui">';
  conta += '<label>Código antigo da equipe (só para ativar a sala segura uma vez; depois ele fecha)</label><input id="tm_code" value="'+esc(tm.code)+'">';
  if (teamStatus.when) conta += '<p class="note">Última atualização da sala: '+fmtTime(teamStatus.when)+
    (teamStatus.msg ? ' · '+esc(teamStatus.msg) : '')+'</p>';
  conta += '<div class="actions"><button class="btn" onclick="saveTeam()">Salvar a sala</button>'+
       '<button class="btn" onclick="syncNow(true)">Atualizar a sala agora</button></div>';
  conta += '<div class="actions"><button class="btn" onclick="contractModal()">Como a sala funciona</button>'+
       '<button class="btn" onclick="badgeListModal()">Crachás dos agentes</button></div>';
  conta += museFlowHtml();
  conta += museCanvaHtml();
  h += categoriaAjustes('conta','barra/procurar','Conta e sala','Resumo, Sala da Equipe, crachás, Flow e Canva do Muse','conta sala equipe supabase endereco chave codigo cracha agentes resumo flow google imagem video canva arte design cartaz post conectado sessao muse executor',conta,previewMode==='flow'||previewMode==='canva');

  h += categoriaAjustes('gemini','hologram_icon','Ponte do Gemini','Gemini Pesquisador e apoio entrando na Sala da Equipe','gemini ponte pesquisador apoio sala equipe chave api texto pronto retorno',geminiBridgeHtml(),previewMode==='gemini');

  h += categoriaAjustes('projetos','uni_laptop_icon','GitHub','Conectar sua conta e enviar projeto pedindo aos agentes','github projeto repositorio enviar publicar codigo conta conectar',githubHtml(),false);

  h += categoriaAjustes('convidados','barra/amigos','Convidados','Convites, tempo, permissões e registro','convidado amigos convite permissao tempo revogar registro banco',convidadosHtml(),false);

  var app = '<div class="sec"><h2>Notificações</h2></div><p class="note">Mensagem nova da Sala da Equipe na <b>barra de notificações do celular</b>: ' +
    (S.settings.notificacoes ? '<b>ligadas</b>' : '<b>desligadas</b>') + '.</p>';
  app += '<div class="actions"><button class="btn" onclick="notificacoesModal()">' +
    (S.settings.notificacoes ? 'Ver notificações' : 'Ativar notificações') + '</button></div>';

  app += '<div class="sec"><h2>Atualização automática</h2></div><p class="note">Ligada. O aplicativo confere sozinho ao abrir e de tempos em tempos e se atualiza sem precisar baixar APK novo. Você está na versão v'+esc(versaoApp)+'.</p>';
  app += '<div class="actions"><button class="btn" onclick="if(window.Android&&Android.verificarAtualizacao)Android.verificarAtualizacao();else alert(\'Atualização automática só no aplicativo instalado.\')">Verificar atualização agora</button></div>';

  var hotelRec = '<div class="actions"><button class="btn-lime" onclick="go(\'escritorio\')">Entrar no hotel</button></div><p class="note">Sua conta do <b>Hotel Aurora</b> (salas, inventário, carteira) pode voltar em <b>outro aparelho</b> com um <b>código de recuperação</b>: '+
    'gere aqui, guarde o código (ele aparece <b>uma vez só</b>) e digite no outro aparelho. O servidor guarda só o <b>resumo</b> do código, nunca o código nem senha em texto. '+
    'Gerar um código novo <b>cancela o antigo</b>; restaurar consome o código (gere outro depois). '+
    'Se o SQL v3.97 ainda não foi aplicado no Supabase, o aplicativo avisa e não guarda código nenhum.</p>'+
    '<div class="actions"><button class="btn-lime" style="flex:1" onclick="hotelRecuperacao(\'gerar\')">Gerar código de recuperação</button></div>'+
    '<div class="actions"><button class="btn" style="flex:1" onclick="hotelRecuperacao(\'estado\')">Ver se tenho código ativo</button>'+
    '<button class="btn" style="flex:1" onclick="hotelRecuperacao(\'revogar\')">Revogar código</button></div>'+
    '<label>Restaurar conta neste aparelho (digite o código guardado)</label>'+
    '<input id="hotel_codigo_rec" placeholder="AURORA-XXXX-XXXX-XXXX" autocomplete="off" style="text-transform:uppercase">'+
    '<div class="actions"><button class="btn" style="flex:1" onclick="hotelRecuperacao(\'restaurar\')">Restaurar minha conta do hotel</button></div>'+
    '<p class="note">Restaurar troca a conta deste aparelho pela conta guardada e recarrega o joguinho. Faça isso no aparelho novo, não no que já tem sua conta.</p>';
  h += categoriaAjustes('hotel','barra/quartos','Hotel','Entrar e recuperar a conta em outro aparelho','mundo escritorio quarto hotel aurora conta recuperacao codigo restaurar outro aparelho joguinho',hotelRec,false);

  var chaves = '<div class="sec"><h2>Chaves de resposta automática (opcional)</h2></div>';
  chaves += '<p class="note">Com essa chave (a chamada de API), os agentes daquele provedor <b>respondem sozinhos e de verdade</b> na conversa geral e no mensageiro. '+
    'A chave fica <b>só neste aparelho</b>: ela <b>nunca</b> vai para o servidor da sala, nunca entra na conversa, no mural, no diário nem em registro (log) — a chamada vai direto deste aparelho para o serviço oficial/compatível. '+
    'Contas Muse e ChatGPT comuns, sem chave, trabalham pelo <b>Copiar texto pronto</b> e pelo <b>Abrir conta</b>. '+
    'Cada agente também pode ter <b>provedor, modelo e nível de raciocínio próprios</b> (toque no lápis do agente em Equipe). '+
    'No site, o navegador pode bloquear a chamada direta de algum provedor (segurança entre sites): aí o aplicativo avisa em português, sem mostrar a chave, e o texto pronto continua valendo, sem fingir resposta.</p>';
  Object.keys(C.PROVEDORES_API).forEach(function(id){
    var prov = C.PROVEDORES_API[id];
    chaves += '<div class="sec"><h2>'+esc(prov.nome)+'</h2><span>'+
      (k[id] ? 'chave salva neste aparelho' : 'sem chave')+'</span></div>';
    if (prov.nota) chaves += '<p class="note">'+esc(prov.nota)+'</p>';
    if (prov.urlConfiguravel)
      chaves += '<label>Endereço base do serviço (ex.: https://exemplo.com/v1; Ollama/LM Studio pelo endereço do computador na rede)</label>'+
        '<input id="url_'+id+'" value="'+esc(S.settings.urls.compativel || '')+'" placeholder="https://exemplo.com/v1" autocomplete="off">';
    chaves += '<label>Chave do '+esc(prov.nome)+' (pegue em '+esc(prov.ondePegar)+'; fica só no aparelho)</label>'+
         '<input type="password" id="key_'+id+'" value="'+esc(k[id] || '')+'" placeholder="cole sua chave (fica só no aparelho)" autocomplete="off">'+
         '<label>Nome do modelo do '+esc(prov.nome)+' (copie igual ao do serviço)</label>'+
         '<input id="model_'+id+'" value="'+esc(md[id] || '')+'" placeholder="'+esc(DEFAULT_MODELS[id] || 'nome-do-modelo')+'">'+
         '<label>Nível de raciocínio do '+esc(prov.nome)+' (onde o modelo suporta)</label>'+
         '<select id="nivel_'+id+'">'+C.NIVEIS_RACIOCINIO.map(function(n){
           return '<option value="'+n.id+'"'+(S.settings.raciocinio[id]===n.id?' selected':'')+'>'+n.nome+'</option>';
         }).join('')+'</select>'+
         '<div class="actions"><button class="btn" onclick="testarProvedor(\''+id+'\')">Testar chave do '+esc(prov.nome)+'</button></div>'+
         (S.settings.testeProvedor && S.settings.testeProvedor[id]
           ? '<p class="note">'+esc(S.settings.testeProvedor[id])+'</p>' : '');
  });
  chaves += '<div style="height:14px"></div><button class="btn-lime" style="width:100%" onclick="saveKeys()">Salvar chaves, modelos e níveis</button>';
  h += categoriaAjustes('chaves','shome_keys_icon','Provedores e chaves','Chave, modelo e raciocínio de cada IA','chave api provedor gemini chatgpt claude openrouter opencode zen go groq deepseek mistral compativel ollama lm studio modelo raciocinio',chaves,false);
  var dados = salaSeguraHtml();
  dados += '<div class="sec"><h2>Cópia de segurança</h2></div>';
  dados += '<div class="actions"><button class="btn" onclick="exportBackup()">Guardar cópia (copiar o texto)</button>'+
       '<button class="btn" onclick="importModal()">Trazer cópia guardada</button></div>';
  dados += '<div class="sec"><h2>Dados</h2></div>';
  dados += '<div class="actions"><button class="btn" onclick="clearExamples()">Apagar agentes de exemplo</button>'+
       '<button class="btn" style="color:var(--perigo)" onclick="wipeAll()">Apagar tudo</button></div>';
  h += categoriaAjustes('dados','safe_silo_pb_icon','Dados e segurança','Sala segura, cópia e apagar dados','dados seguranca sala segura credencial revogar chave api provedor gemini chatgpt claude openrouter opencode zen go groq deepseek mistral compativel ollama lm studio modelo raciocinio copia backup apagar',dados,false);

  app += '<div class="sec"><h2>Sobre</h2></div><p class="note">Agentes Superior v'+esc(versaoApp)+' · Cada conta no seu espaço separado · O aplicativo não lê saldo de conta nenhuma '+
    'e não mexe sozinho dentro das plataformas: quem conversa na conta é você, e a resposta automática de verdade é só com a sua chave de resposta automática.</p>';
  h += categoriaAjustes('app','barra/radio','Aplicativo','Notificações, atualização e versão','notificacao notificacoes aviso mensagem barra celular ativar testar atualizacao automatica versao apk verificar baixar sobre informacoes agentes superior',app,false);
  return h;
}

/* ---------- render / navegação ---------- */
function render(){
  var views = { contas:viewContas, chat:viewChat, escritorio:viewEscritorio, tarefas:viewTarefas, mural:viewMural, ajustes:viewAjustes, projeto:viewProjeto, diario:viewDiario, convidado:viewConvidado, mensageiro:viewMensageiro, reuniao:viewReuniao, agentes:viewAgentes };
  if (guestSession && !previewMode && screen !== 'convidado' && screen !== 'escritorio') screen = 'convidado';
  // Na conversa, atualizar a tela não pode apagar o que o dono está escrevendo
  // nem puxar a conversa para o fim se ele estiver lendo mensagens antigas.
  var inp = document.getElementById('chatInput');
  var buscaInp = document.getElementById('chatSearch');
  var keepBusca = (screen==='chat' && buscaInp) ? { value:buscaInp.value, focus:document.activeElement===buscaInp } : null;
  var keep = (screen==='chat' && inp) ? { value:inp.value, focus:document.activeElement===inp,
    y:window.scrollY,
    nearBottom:(window.innerHeight + window.scrollY) > (document.body.scrollHeight - 220) } : null;
  var canvasVivo = screen==='escritorio' && document.getElementById('officeWorld');
  document.body.classList.toggle('jogo-tela-cheia', screen==='escritorio');
  if (canvasVivo) {
    var lista = document.getElementById('equipeLista');
    if (lista) lista.innerHTML = officeListHtml();
  } else {
    // Redesenhar a mesma tela não fecha o que estava aberto.
    var app = document.getElementById('app');
    var abertos = app.dataset.tela === screen ? Array.from(app.querySelectorAll('details[id][open]'), function(d){ return d.id; }) : [];
    app.innerHTML = views[screen]();
    app.dataset.tela = screen;
    abertos.forEach(function(id){ var d = document.getElementById(id); if (d) d.open = true; });
    if (screen === 'tarefas') filtrarTarefas();
    if (screen==='escritorio' && window.startOffice) window.startOffice();
  }
  // v3.87: o recipiente do jogo fica fora do #app, entao render de
  // sincronizacao nunca recria o iframe (piscar preto, relato 23:13)
  // e sair/voltar do Escritorio nao recarrega o jogo (relato 23:28).
  mostrarHotel(screen==='escritorio');
  if (keep) {
    var ni = document.getElementById('chatInput');
    if (ni) { ni.value = keep.value; if (keep.focus) ni.focus(); }
    if (!previewMode && !keepBusca) window.scrollTo(0, keep.nearBottom ? document.body.scrollHeight : keep.y);
  }
  if (keepBusca) {
    var nb = document.getElementById('chatSearch');
    if (nb) { nb.value = keepBusca.value; if (keepBusca.focus) nb.focus(); }
  }
  var open = S.tasks.filter(function(t){return t.status!=='concluída';}).length;
  var itens = guestSession && !previewMode
    ? [{ icone:'barra/conversa', nome:'Convidado', telas:[['convidado']] }].concat(C.guestCan(guestSessionGuest(),'mundo') ? [grupoDaTela('escritorio')] : [])
    : GRUPOS;
  document.getElementById('nav').innerHTML = itens.map(function(g){
    var aqui = g.telas.some(function(x){ return x[0] === screen; });
    return '<button class="'+(aqui?'on':'')+'"'+(aqui?' aria-current="page"':'')+' onclick="go(\''+g.telas[0][0]+'\')">'+
      px(g.icone)+'<span>'+g.nome+'</span>'+(g.nome==='Tarefas'&&open?'<span class="badge">'+open+'</span>':'')+'</button>'; }).join('');
  document.getElementById('entrarHotel').hidden = !itens.some(function(g){ return g.nome === 'Hotel'; });
  if (screen==='chat' && !previewMode && !keep) window.scrollTo(0, document.body.scrollHeight);
}
var hotelCheiaAtiva = false;
function go(s){
  if (guestSession && !previewMode && s !== 'convidado' && s !== 'escritorio') s = 'convidado';
  screen=s;
  try {
    if (window.Android && s==='escritorio' && !hotelCheiaAtiva) {
      hotelCheiaAtiva = true;
      if (Android.telaCheiaJogo) Android.telaCheiaJogo(true);
      else if (Android.setOrientation) Android.setOrientation('deitado');
    } else if (window.Android && s!=='escritorio' && hotelCheiaAtiva) {
      hotelCheiaAtiva = false;
      if (Android.telaCheiaJogo) Android.telaCheiaJogo(false);
      else if (Android.setOrientation) Android.setOrientation('livre');
    }
  } catch(e) {}
  render();
  if (s === 'reuniao') carregarReunioesServidor();
  if (s === 'tarefas') sondarV397().then(function(){ if (screen === 'tarefas') render(); });
  if (s === 'convidado') guestSync();
  if (s==='chat' || s==='escritorio') {
    publishPresence('dono','ativo', s==='chat' ? 'vendo a conversa' : 'vendo o escritório');
    fastPoll();
  }
}
var todasPlataformas = true;
function setPlatform(p){ todasPlataformas = !p; if (p) S.platform = p; save(); render(); }
function openAgent(id){ var a=agentById(id); if(a) openAccount(a); }

/* ---------- modais ---------- */
function showModal(html){ document.getElementById('modal').innerHTML =
  '<div class="modal" onclick="if(event.target===this)closeModal()"><div class="sheet" role="dialog" aria-modal="true">'+html+'</div></div>'; }
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeModal(); });
function closeModal(){ document.getElementById('modal').innerHTML=''; }
var editingId = null, editingColor = COLORS[0];
function agentModal(id){
  editingId = id;
  var a = id ? agentById(id) : null;
  editingColor = a ? a.color : COLORS[S.agents.length % COLORS.length];
  var plat = a ? a.platform : S.platform;
  var slot = a ? a.slot : (C.freeSlot(S.agents, plat) || 1);
  var h = '<h3>'+(a?'Editar agente':'Novo agente')+'</h3><div class="sub">Cada agente é uma conta num espaço separado, com função própria na equipe.</div>';
  h += '<label>Nome do agente</label><input id="f_name" value="'+esc(a?a.name:'')+'" placeholder="Ex.: Programador 2">';
  h += '<label>Plataforma</label><select id="f_platform">'+Object.values(C.PLATFORMS).map(function(p){
    return '<option value="'+p.id+'"'+(p.id===plat?' selected':'')+'>'+p.name+'</option>'; }).join('')+'</select>';
  h += '<label>Espaço (de 1 a 20, cada um separado do outro)</label><input id="f_slot" type="number" min="1" max="20" value="'+slot+'">';
  h += '<label>Função na equipe</label><select id="f_role">'+C.ROLES.map(function(r){
    return '<option value="'+r+'"'+(a&&a.role===r?' selected':'')+'>'+C.roleLabel(r)+'</option>'; }).join('')+'</select>';
  h += '<label>Missão permanente</label><textarea id="f_mission" rows="3" placeholder="O que esse agente faz sempre?">'+esc(a?a.mission:'')+'</textarea>';
  h += '<label>Cor do agente</label><div class="colors">'+COLORS.map(function(c){
    return '<button style="background:'+c+'" class="'+(c===editingColor?'on':'')+'" onclick="pickColor(this,\''+c+'\')"></button>'; }).join('')+'</div>';
  h += '<label>Visual no quarto: sexo do boneco</label><select id="f_sexo">'+
    '<option value="menino"'+(!a||a.sexo!=='menina'?' selected':'')+'>Menino</option>'+
    '<option value="menina"'+(a&&a.sexo==='menina'?' selected':'')+'>Menina</option></select>';
  h += '<label>Visual no quarto: cabelo</label><select id="f_cabelo">'+
    [['curto-castanho','Curto castanho'],['cacheado-castanho','Cacheado castanho'],
     ['preto-longo','Preto longo'],['loiro-curto','Loiro curto'],
     ['vermelho-longo','Vermelho longo'],['branco-curto','Branco curto'],
     ['preto-curto','Preto curto']].map(function(o){
      return '<option value="'+o[0]+'"'+((a?a.cabelo||'curto-castanho':'curto-castanho')===o[0]?' selected':'')+'>'+o[1]+'</option>';
    }).join('')+'</select>';
  h += '<p class="note">A cor do círculo acima também é a cor da roupa do boneco no Hotel Aurora. Só IA cadastrada aqui vira boneco, entra em reunião, liberdade, fila e mensageiro.</p>';
  h += '<label>Situação</label><select id="f_status"><option value="ativo"'+(!a||a.status!=='pausado'?' selected':'')+'>Ativo</option>'+
       '<option value="pausado"'+(a&&a.status==='pausado'?' selected':'')+'>Pausado</option></select>';
  h += '<label>Provedor de resposta automática deste agente</label><select id="f_provedor">'+
    '<option value=""'+(!a||!a.provedor?' selected':'')+'>Padrão da plataforma</option>'+
    '<option value="nenhum"'+(a&&a.provedor==='nenhum'?' selected':'')+'>Nenhum (só texto pronto)</option>'+
    Object.keys(C.PROVEDORES_API).map(function(id){
      return '<option value="'+id+'"'+(a&&a.provedor===id?' selected':'')+'>'+
        esc(C.PROVEDORES_API[id].nome)+(S.settings.keys[id]?' · chave salva':' · sem chave')+'</option>';
    }).join('')+'</select>';
  h += '<label>Modelo próprio (vazio = modelo de Ajustes)</label>'+
    '<input id="f_modelo" value="'+esc(a?a.modelo||'':'')+'" placeholder="ex.: glm-5, gpt-4o-mini, claude-sonnet-4">';
  h += '<label>Nível de raciocínio deste agente (onde o modelo suporta)</label><select id="f_raciocinio">'+
    C.NIVEIS_RACIOCINIO.map(function(n){
      return '<option value="'+n.id+'"'+((a?a.raciocinio||'padrao':'padrao')===n.id?' selected':'')+'>'+n.nome+'</option>';
    }).join('')+'</select>';
  h += '<label>Liberdade (criar até 10 tarefas próprias por missão/objetivo)</label><select id="f_liberdade">'+
    '<option value="nao"'+(!a||!a.liberdade?' selected':'')+'>Desligada</option>'+
    '<option value="sim"'+(a&&a.liberdade?' selected':'')+'>Ligada</option></select>';
  h += '<label>Autonomia</label><select id="f_autonomia">'+
    [['supervisionado','Supervisionado: pergunta antes de mexer no quarto'],['equilibrado','Equilibrado: gerente propõe plano em pedido grande'],['autonomo','Autônomo: faz direto']].map(function(o){
      return '<option value="'+o[0]+'"'+(((a && a.autonomia) || 'equilibrado')===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select>';
  h += '<label>Provedor reserva (entra se o principal falhar)</label><select id="f_reserva"><option value="">Nenhum</option>'+
    Object.keys(C.PROVEDORES_API).map(function(id){
      return '<option value="'+id+'"'+(a&&a.provedorReserva===id?' selected':'')+'>'+esc(C.PROVEDORES_API[id].nome)+(S.settings.keys[id]?'':' (sem chave)')+'</option>'; }).join('')+'</select>';
  h += '<label>Modelos reserva, separados por vírgula</label><input id="f_modelos_reserva" value="'+esc(a?a.modelosReserva||'':'')+'" placeholder="ex.: gpt-4o-mini, groq:llama-3.3-70b-versatile">';
  h += '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
       '<button class="btn-lime" style="flex:1" onclick="saveAgent()">Salvar agente</button></div>';
  if (a) h += '<div class="rowbtns"><button class="btn" style="flex:1" onclick="copyBadge(\''+a.id+'\')">Copiar crachá do agente</button></div>';
  if (a) h += '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal();openAgent(\''+a.id+'\')">Abrir conta</button>'+
       '<button class="btn-ghost" style="flex:1;color:var(--perigo)" onclick="delAgent(\''+a.id+'\')">Remover perfil</button></div>';
  showModal(h);
}
function pickColor(btn,c){ editingColor=c;
  btn.parentNode.querySelectorAll('button').forEach(function(b){b.classList.remove('on');});
  btn.classList.add('on'); }
function saveAgent(){
  var name = document.getElementById('f_name').value.trim();
  var platform = document.getElementById('f_platform').value;
  var slot = Math.max(1, Math.min(20, parseInt(document.getElementById('f_slot').value,10)||1));
  if (!name) { toast('Dê um nome ao agente'); return; }
  if (C.ehPerfilOiDuplicado({ id:editingId || 'novo', name:name,
      platform:platform, role:document.getElementById('f_role').value,
      mission:document.getElementById('f_mission').value })) {
    toast('Esse perfil duplicado foi removido de vez. O Gemini certo é o Pesquisador e apoio.');
    return;
  }
  if (C.slotTaken(S.agents, platform, slot, editingId)) {
    toast('O espaço '+slot+' do '+C.PLATFORMS[platform].name+' já tem outro agente'); return; }
  var data = { name:name, platform:platform, slot:slot,
    role:document.getElementById('f_role').value,
    mission:document.getElementById('f_mission').value.trim(),
    color:editingColor, status:document.getElementById('f_status').value, example:false,
    provedor:document.getElementById('f_provedor').value,
    modelo:document.getElementById('f_modelo').value.trim(),
    raciocinio:document.getElementById('f_raciocinio').value,
    liberdade:document.getElementById('f_liberdade').value === 'sim',
    autonomia:document.getElementById('f_autonomia').value,
    provedorReserva:document.getElementById('f_reserva').value,
    modelosReserva:document.getElementById('f_modelos_reserva').value.trim(),
    sexo:document.getElementById('f_sexo').value,
    cabelo:document.getElementById('f_cabelo').value,
    cadastrado:true, origem:'cadastro' };
  if (editingId) Object.assign(agentById(editingId), data);
  else S.agents.push(Object.assign({ id:C.uid(), lastActive:null, created:Date.now() }, data));
  S.platform = platform; todasPlataformas = false; save(); enviarCadastroAgentesHotel(); closeModal(); render(); toast('Agente salvo');
}
/* Remover perfil (v3.72): a confirmacao e uma tela do proprio
   aplicativo, em portugues. A confirmacao do navegador (confirm)
   nao abria no aparelho e o dono nao conseguia remover. */
function delAgent(id){
  var a = agentById(id); if (!a) return;
  var ponte = id === C.GEMINI_BRIDGE.id;
  showModal('<h3>Remover o perfil '+esc(a.name)+'?</h3>'+
    '<div class="sub">'+esc(C.PLATFORMS[a.platform].name)+' · '+esc(C.roleLabel(a.role))+' · espaço '+a.slot+'</div>'+
    '<p class="note">O perfil sai da lista de contas e da grade e <b>não volta</b> da cópia de segurança. '+
    'A conta continua entrada neste espaço, no aparelho, e as outras contas não são tocadas.'+
    (ponte ? ' Como é o Gemini da ponte, a <b>Ponte do Gemini desliga</b> junto, para ele não ser criado de novo sozinho.' : '')+
    '</p>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1;background:var(--perigo);color:#fff" onclick="confirmarRemoverAgente(\''+a.id+'\')">Sim, remover</button></div>');
}
function confirmarRemoverAgente(id){
  var a = agentById(id);
  var nome = a ? a.name : 'perfil';
  var r = C.removerAgente(S.agents, S.agentesRemovidos, id);
  S.agents = r.agentes;
  S.agentesRemovidos = r.removidos;
  if (id === C.GEMINI_BRIDGE.id && S.settings.geminiBridge)
    S.settings.geminiBridge.ligado = false;
  permitirReduzirBackup = true;
  save(); enviarCadastroAgentesHotel(); closeModal(); render();
  toast('Perfil removido: '+nome);
  if (secureState.mode === 'seguro')
    sbRpc('sala_definir_ativa', { p_agente_id:id, p_ativa:false },
      S.settings.team.donoCredencial).catch(function(){}); }
function broadcastModal(){
  showModal('<h3>Missão para todos</h3><div class="sub">A missão entra na conversa geral e é dividida em partes conforme a função de cada agente ativo.</div>'+
    '<label>Missão</label><textarea id="b_mission" rows="3" placeholder="Ex.: criar a página para baixar o jogo"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="sendBroadcast()">Enviar missão</button></div>');
}
function sendBroadcast(){
  var m = document.getElementById('b_mission').value.trim();
  if (!m) { toast('Escreva a missão'); return; }
  closeModal(); screen='chat'; dispatchMission(m);
}
function returnModal(id){
  var a = agentById(id);
  showModal('<h3>Registrar retorno de '+esc(a.name)+'</h3><div class="sub">Cole aqui o que o agente respondeu na conta dele. Entra na conversa geral como mensagem dele.</div>'+
    '<label>Resposta do agente</label><textarea id="r_text" rows="5"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="saveReturn(\''+id+'\')">Registrar na conversa</button></div>');
}
function saveReturn(id){
  var t = document.getElementById('r_text').value.trim(); if(!t){toast('Cole a resposta');return;}
  var a = agentById(id);
  S.messages.push({ id:C.uid(), from:'agent', agentId:id, agentName:a.name, role:a.role, text:t, time:Date.now() });
  save(); closeModal(); screen='chat'; render(); syncNow(false);
}
function importModal(){
  showModal('<h3>Trazer cópia guardada</h3><div class="sub">Cole o texto da cópia de segurança. Isso troca os agentes, as tarefas e as mensagens atuais pelos da cópia.</div>'+
    '<label>Texto da cópia de segurança</label><textarea id="i_json" rows="6"></textarea>'+
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>'+
    '<button class="btn-lime" style="flex:1" onclick="doImport()">Trazer a cópia</button></div>');
}
function doImport(){
  try { var d = JSON.parse(document.getElementById('i_json').value);
    if (!d.agents || !d.messages) throw new Error('formato');
    S = Object.assign(defaultState(), d);
    if (!Array.isArray(S.agentesRemovidos)) S.agentesRemovidos = [];
    if (!S.settings.keys) S.settings.keys = {};
    if (!S.settings.models) S.settings.models = {};
    if (!S.settings.raciocinio) S.settings.raciocinio = {};
    if (!S.settings.urls) S.settings.urls = { compativel:'' };
    Object.keys(C.PROVEDORES_API).forEach(function(id){
      if (S.settings.keys[id] === undefined) S.settings.keys[id] = '';
      if (!S.settings.models[id]) S.settings.models[id] = DEFAULT_MODELS[id];
      if (!S.settings.raciocinio[id]) S.settings.raciocinio[id] = 'padrao';
    });
    if (!Array.isArray(S.diario)) S.diario = [];
    if (!S.projeto) S.projeto = { nome:'', arquivos:[], usarContexto:true, vinculadoEm:null };
    if (!Array.isArray(S.hotelEventosProcessados)) S.hotelEventosProcessados = [];
    (S.agents || []).forEach(function(a){ C.normalizarAgenteV398(a); });
    permitirReduzirBackup = true;
    save(); closeModal(); render(); toast('Cópia de segurança trazida de volta');
  } catch(e){ toast('Esse texto não é uma cópia de segurança válida'); }
}

/* ---------- missões / conversa ---------- */
function enviarAnexo(input){
  var arquivo = input.files && input.files[0];
  if (!arquivo) return;
  if (arquivo.size > 25 * 1024 * 1024) { toast('Arquivo muito grande (máximo 25 MB)'); return; }
  toast('Enviando ' + arquivo.name + '...');
  var caminho = Date.now() + '-' + arquivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  fetch(S.settings.team.supabaseUrl + '/storage/v1/object/equipe/' + caminho, {
    method: 'POST',
    headers: { apikey: S.settings.team.anonKey, Authorization: 'Bearer ' + S.settings.team.anonKey,
      'Content-Type': arquivo.type || 'application/octet-stream' },
    body: arquivo
  }).then(function(r){
    if (!r.ok) throw new Error('envio recusado');
    var url = S.settings.team.supabaseUrl + '/storage/v1/object/public/equipe/' + caminho;
    var inp = document.getElementById('chatInput');
    if (inp) inp.value = '[arquivo:' + arquivo.name + '](' + url + ')';
    sendMission();
  }).catch(function(){ toast('Não consegui enviar o arquivo agora'); });
}
function sendMission(){
  if (window.officeReuniao) setTimeout(window.officeReuniao, 600);
  var inp = document.getElementById('chatInput');
  var m = inp.value.trim(); if(!m) return;
  if (comandoEquipe(m)) { inp.value=''; return; }
  if (m.startsWith('@') && !/^@todos\b/i.test(m) && !C.agentePorMencao(m,C.activeAgents(agentesCadastrados()))) return toast('Agente não encontrado.');
  inp.value=''; dispatchMission(m);
}
function dispatchMission(mission){
  if (githubAutomacaoDaConversa(mission)) return;
  if (githubPedidoDaConversa(mission)) return;
  const cadastrados = C.activeAgents(agentesCadastrados());
  const alvo = mission.startsWith('@') && C.agentePorMencao(mission,cadastrados);
  const act = /^@todos\b/i.test(mission) ? cadastrados : alvo ? [alvo.agente] : C.activeAgents(S.agents);
  if (mission.startsWith('@') && !act.length) return toast('Nenhum agente ativo.');
  S.messages.push({ id:C.uid(), from:'owner', text:mission, time:Date.now() });
  // Pedido grande com gerente: ele propõe o plano e ninguém começa antes de o dono aprovar.
  var gerente = !alvo && C.pedidoGrande(mission) && act.find(function(a){ return chefia(a) && a.autonomia !== 'autonomo' && apiFor(a); });
  if (gerente) {
    var naFila = enfileirarParaAgente(gerente, { texto:mission, tipo:'missao' });
    save(); render(); syncNow(false);
    return toast(naFila.comecou ? gerente.name + ' está preparando um plano para você aprovar' : 'Pedido na fila de ' + gerente.name);
  }
  var subs = C.subtasksForMission(mission, act);
  S.tasks = S.tasks.concat(subs);
  var semPonte = act.filter(function(a){ return a.id !== C.GEMINI_BRIDGE.id && a.id !== C.FLOW_BRIDGE.id; });
  var withApi = semPonte.filter(function(a){ return apiFor(a); });
  var manual = semPonte.filter(function(a){ return !apiFor(a); });
  if (manual.length) {
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(), mission:mission,
      agentIds: manual.map(function(a){return a.id;}),
      text:'Missão dividida em '+(subs.length===1?'1 parte':subs.length+' partes')+'. '+
        manual.map(function(a){return a.name;}).join(', ')+
        ' trabalha(m) pela conta (sem chave de resposta automática): copie o texto pronto, cole na conta aberta e registre o retorno aqui.' });
  } else if (subs.length) {
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:'Missão dividida em '+(subs.length===1?'1 parte':subs.length+' partes')+'. A equipe com chave de resposta automática vai responder um depois do outro.' });
  }
  // Nada de marcar agente como trabalhando/digitando ao enviar a missão:
  // isso seria inventado. O estado só aparece quando o próprio agente
  // anuncia o passo real dele na sala (crachá) — ou, com chave de resposta
  // automática, quando este aparelho está chamando o serviço de verdade.
  save(); render(); syncNow(false);
  runApiAgents(withApi, mission);
  // v3.98 liberdade: agente com liberdade ligada cria as proprias
  // tarefas (ate 10) a partir da missao. Com chave, a IA propoe de
  // verdade; sem chave, propostas locais rotuladas aguardando aprovacao.
  act.filter(function(a){ return a.liberdade && C.agenteCadastrado(a); }).forEach(function(a){
    criarTarefasLiberdade(a, mission, true);
  });
  verificarPonteGemini(); verificarPonteFlow(); verificarPonteCanva();
}
/* ---------- v3.98: provedor por agente, fila, liberdade ---------- */
var ocupadoAgente = {};   // so em memoria: quem esta chamando o servico agora
var geracaoAgente = {};   // parar/forcar invalida a resposta que voltar depois
function provedorDoAgente(a){
  if (!a || a.provedor === 'nenhum') return null;
  return a.provedor || (C.PLATFORMS[a.platform] || {}).api || null;
}
function apiFor(a){
  var prov = provedorDoAgente(a);
  if (!prov || !S.settings.keys[prov]) return null;
  if (prov === 'compativel' &&
      !C.validarUrlCompativel(S.settings.urls.compativel).ok) return null;
  return prov;
}
function modeloDoAgente(a, prov){
  return ((a && a.modelo) || S.settings.models[prov] ||
    DEFAULT_MODELS[prov] || '').trim();
}
function nivelDoAgente(a, prov){
  return C.normalizarNivel((a && a.raciocinio && a.raciocinio !== 'padrao')
    ? a.raciocinio : S.settings.raciocinio[prov]);
}
function registrarDiario(agentId, agentName, texto, origem){
  var antes = S.diario.length;
  S.diario = C.adicionarDiario(S.diario, { agentId:agentId || '',
    agentName:agentName || '', texto:texto, origem:origem || 'trabalho' });
  if (S.diario.length > antes) {
    var entrada = S.diario[S.diario.length - 1];
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:'Diário: ' + entrada.texto + ' [diario-sync:' +
        btoa(unescape(encodeURIComponent(JSON.stringify(entrada)))) + ']' });
  }
}
function sincronizarDiarioDaSala(){
  var mudou = false;
  S.messages.forEach(function(m){
    var mm = String(m.text || '').match(/\[diario-sync:([A-Za-z0-9+/=]+)\]/);
    if (!mm) return;
    try {
      var e = JSON.parse(decodeURIComponent(escape(atob(mm[1]))));
      if (e && e.id && !S.diario.some(function(x){ return x.id === e.id; })) {
        S.diario = C.adicionarDiario(S.diario, e); mudou = true;
      }
    } catch(err) {}
  });
  if (mudou) save();
  return mudou;
}
// Entra na fila do agente (ou comeca ja, se livre e fila nao pausada).
function enfileirarParaAgente(a, item){
  if (!C.agenteCadastrado(a) && !agenteCadastradoPorId(a && a.id))
    return { posicao:0, comecou:false, item:null, recusado:true };
  C.normalizarAgenteV398(a);
  var r = C.filaEnfileirar(a.fila, item);
  a.fila = r.fila;
  despachar();
  var comecou = !a.fila.includes(r.item);
  if (!comecou)
    C.registrarPasso(a, 'na fila, posição ' + r.posicao + ': ' + item.texto);
  save();
  return { posicao:r.posicao, comecou:!!comecou, item:r.item };
}
// v3.99: protocolo [QUARTO] do @Bakeend. O agente com provedor
// recebe o contexto do quarto, responde com bloco JSON, o hotel
// executa andando ate cada movel e devolve o resultado; repete
// ate 15 etapas ou resposta sem bloco (fim do trabalho).
var pendentesQuarto = {};
function pedirAoHotel(tipo, dados, esperaMs){
  return new Promise(function(resolve){
    var fr = document.getElementById('hotelFrame');
    if (!fr || !fr.contentWindow) return resolve(null);
    var id = C.uid();
    var timer = setTimeout(function(){
      delete pendentesQuarto[id]; resolve(null);
    }, esperaMs || 4000);
    pendentesQuarto[id] = function(d){
      clearTimeout(timer); resolve(d);
    };
    try {
      fr.contentWindow.postMessage(Object.assign(
        { tipo:tipo, id:id }, dados || {}), '*');
    } catch(e) { clearTimeout(timer); resolve(null); }
  });
}
function contextoQuartoSePreciso(a, item){
  var texto = String(item.texto || '');
  var querQuarto = item.hotel ||
    /quarto|hotel|m[oó]vel|constru|wired|planta|sof[aá]|cadeira|mesa|parede|invent[aá]rio/i
      .test(texto);
  if (!querQuarto) return Promise.resolve('');
  return pedirAoHotel('hotel-quarto-contexto', {}, 4000)
    .then(function(d){ return (d && d.contexto) || ''; });
}
function trabalharComQuarto(a, item, etapa, promptExtra){
  var prompt = promptExtra ||
    (item.promptPronto ? item.promptPronto : null);
  if (item.turno) conferirTurno(item.turno);
  return callApi(a, item.texto, prompt, {semContexto:!!(item.hotel || item.turno?.livre), instrucoes:etapa === 1 && item.instrucoes}).then(async function(text){
    if (item.turno) conferirTurno(item.turno);
    var plano = etapa === 1 && item.planeja && receberPlano(a, item, text);
    if (plano) return C.limparFalaAgente(plano);
    text = C.semPlano(text);
    if (!C.temBlocoQuarto(text)) return C.limparFalaAgente(text);
    if (supervisionado(a)) {
      var pode = await perguntar('Confirmar obra', a.name + ' quer alterar móveis no quarto. Permitir?', 'Permitir');
      if (item.turno) conferirTurno(item.turno);
      if (!pode) return C.limparFalaAgente(C.falaSemBlocoQuarto(text)) + '\nVocê não autorizou a obra. Nada mudou no quarto.';
    }
    C.registrarPasso(a, 'bloco [QUARTO] etapa ' + etapa +
      ': hotel executando no quarto');
    save(); render();
    return pedirAoHotel('hotel-quarto-executar',
      { texto:text, agente:a.name }, 900000).then(function(d){
      if (item.turno) conferirTurno(item.turno);
      if (item.turno?.livre && (!d || d.ok === false)) throw new Error(d?.resultado || 'O quarto não respondeu.');
      if (!d) return C.limparFalaAgente(C.falaSemBlocoQuarto(text)) +
        '\nO hotel não respondeu para executar o bloco [QUARTO] ' +
        '(abra o Escritório e tente de novo). Nada foi feito no quarto.';
      var fala = C.limparFalaAgente(d.fala || '');
      if (etapa >= C.MAX_ETAPAS_QUARTO)
        return (fala ? fala + '\n' : '') +
          'Parei em ' + C.MAX_ETAPAS_QUARTO + ' etapas de obra ' +
          '(limite do protocolo). Último resultado do hotel:\n' +
          String(d.resultado || '').slice(0, 1500);
      return trabalharComQuarto(a, item, etapa + 1,
        'Pedido do dono: ' + item.texto + '\n\n' +
        String(d.resultado || ''));
    });
  });
}
function executarItemFila(a, item){
  var prov = apiFor(a);
  if (!prov) {
    // Sem chave agora: o item volta para a frente da fila, nao some.
    a.fila.unshift(item);
    C.registrarPasso(a, 'sem chave do provedor: item guardado na fila para texto pronto');
    save(); render(); return;
  }
  ocupadoAgente[a.id] = true;
  var minhaGeracao = (geracaoAgente[a.id] || 0) + 1;
  geracaoAgente[a.id] = minhaGeracao;
  S.localActivity[a.id] = { kind:'respondendo', detail:'', since:Date.now() };
  C.registrarPasso(a, 'começou: ' + item.texto);
  C.registrarPasso(a, 'chamando ' + C.PROVEDORES_API[prov].nome +
    ' (modelo ' + modeloDoAgente(a, prov) + ', raciocínio ' +
    nivelDoAgente(a, prov) + ')');
  save(); render();
  publishPresence(a.id, 'respondendo', 'escrevendo a resposta');
  item.turno = { sala:item.sala, get cancelado(){ return geracaoAgente[a.id] !== minhaGeracao; } };
  item.planeja = podePlanejar(a, item);
  item.instrucoes = instrucoesDoTurno(a, item);
  contextoQuartoSePreciso(a, item).then(function(contexto){
    var itemCtx = contexto ? Object.assign({}, item, {
      promptPronto:(item.promptPronto || item.texto) + '\n\n' + contexto
    }) : item;
    return trabalharComQuarto(a, itemCtx, 1, null);
  }).then(function(text){
    if (geracaoAgente[a.id] !== minhaGeracao) return; // parado/forçado
    C.registrarPasso(a, 'resposta recebida e publicada na Sala');
    S.messages.push({ id:C.uid(), from:'agent', agentId:a.id,
      agentName:a.name, role:a.role, time:Date.now(),
      text:item.direta ? C.marcarDireta(text, a.id) : text });
    chegouMensagemDaSala(S.messages[S.messages.length - 1]);
    registrarDiario(a.id, a.name,
      'Respondeu: ' + String(item.texto).slice(0, 120), 'resposta');
    // v4.07: pedido vindo do chat do Hotel responde no balao do
    // boneco tambem (nao so na Sala), e a tarefa fecha.
    if (item.hotelPedidoId) {
      enviarBalaoHotel(a, text);
      var tarefaHotel = S.tasks.find(function(t){
        return t.hotelPedidoId === item.hotelPedidoId &&
          t.agentId === a.id; });
      if (tarefaHotel && tarefaHotel.status !== 'concluída') {
        tarefaHotel.status = 'concluída';
        tarefaHotel.updatedAt = Date.now();
        responderPedidoHotel(tarefaHotel);
      }
    }
  }).catch(function(e){
    if (geracaoAgente[a.id] !== minhaGeracao) return;
    C.registrarPasso(a, 'não conseguiu responder: ' + e.message);
    var aviso = a.name + ' (' + C.PROVEDORES_API[prov].nome +
      ') não conseguiu responder sozinho: ' + e.message +
      ' Use o Copiar texto pronto ou confira a chave/modelo em Ajustes.';
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:item.direta ? C.marcarDireta(aviso, a.id) : aviso });
    registrarDiario(a.id, a.name, 'Falha ao responder: ' + e.message, 'erro');
    if (item.hotelPedidoId)
      enviarBalaoHotel(a, 'Não consegui responder sozinho agora: ' +
        e.message + ' Seu pedido ficou registrado na Sala da Equipe.');
  }).then(function(){
    if (geracaoAgente[a.id] !== minhaGeracao) return; // outro trabalho assumiu
    ocupadoAgente[a.id] = false;
    delete S.localActivity[a.id];
    publishPresence(a.id, 'ativo', 'livre');
    save(); render(); syncNow(false);
    despachar();
  });
}
// Parar o trabalho atual SEM pausar a fila: a resposta que voltar
// depois e descartada aqui (a chamada ja enviada pode terminar no
// servico, mas nao entra na Sala). O proximo da fila comeca.
function pararAgente(id, silencioso){
  const turno = [...ativos].find(p => p.quem.some(a=>a.id === id));
  if (turno) {
    if (turno.sala) livres.delete(turno.sala);
    interromper(turno);
    return;
  }
  var a = agenteCadastradoPorId(id); if (!a) return;
  if (!ocupadoAgente[id]) {
    if (!silencioso) toast(a.name + ' não está trabalhando agora');
    return;
  }
  geracaoAgente[id] = (geracaoAgente[id] || 0) + 1;
  ocupadoAgente[id] = false;
  delete S.localActivity[id];
  var tinhaLiberdade = !!a.liberdade;
  a.liberdade = false;
  C.registrarPasso(a, 'parado pelo dono (a fila continua)' +
    (tinhaLiberdade ? '; liberdade desligada' : ''));
  publishPresence(id, 'ativo', 'livre');
  registrarDiario(id, a.name, 'Trabalho parado pelo dono; fila continuou.' +
    (tinhaLiberdade ? ' Liberdade desligada.' : ''), 'dono');
  save(); render(); syncNow(false);
  if (!silencioso) toast(a.name + ' parado. A fila dele continua.');
  despachar();
}
function mandarAgoraFila(agentId, itemId){
  var a = agenteCadastradoPorId(agentId); if (!a) return;
  a.fila = C.filaPromover(a.fila, itemId);
  C.registrarPasso(a, 'dono mandou forçar/mandar agora um item da fila');
  save();
  if (projetoAtual) interromper(projetoAtual);
  if (ocupadoAgente[agentId] && a.fila.some(i=>i.id===itemId)) pararAgente(agentId, true);
  else despachar();
  render();
  toast('Mandado agora para @' + a.name);
}
function removerItemFila(agentId, itemId){
  var a = agenteCadastradoPorId(agentId); if (!a) return;
  a.fila = C.filaRemover(a.fila, itemId); despachar();
  save(); render(); toast('Item tirado da fila de @' + a.name);
}
function alternarPausaFila(agentId){
  var a = agenteCadastradoPorId(agentId); if (!a) return;
  a.filaPausada = !a.filaPausada;
  C.registrarPasso(a, a.filaPausada
    ? 'fila pausada pelo dono (o trabalho atual termina)'
    : 'fila retomada pelo dono');
  save(); render();
  toast(a.filaPausada ? 'Fila de @' + a.name + ' pausada'
                      : 'Fila de @' + a.name + ' retomada');
  if (!a.filaPausada) despachar();
}
function alternarLiberdade(agentId){
  var a = agenteCadastradoPorId(agentId); if (!a) return;
  a.liberdade = !a.liberdade;
  C.registrarPasso(a, 'liberdade ' + (a.liberdade ? 'ligada' : 'desligada') +
    ' pelo dono');
  registrarDiario(agentId, a.name,
    'Liberdade ' + (a.liberdade ? 'ligada' : 'desligada') + ' pelo dono.', 'dono');
  save(); render(); syncNow(false);
  toast('Liberdade de @' + a.name + ': ' +
    (a.liberdade ? 'ligada (cria até 10 tarefas próprias por missão/objetivo)'
                 : 'desligada'));
}
// Liberdade: ate 10 tarefas proprias a partir do objetivo/missao.
function criarTarefasLiberdade(a, objetivo, silencioso){
  objetivo = String(objetivo || '').trim();
  if (!a || !objetivo) { if (!silencioso) toast('Escreva o objetivo'); return; }
  var jaTem = S.tasks.some(function(t){
    return t.agentId === a.id && t.origemLiberdade &&
      t.mission === objetivo.slice(0, 300) && t.aguardandoAprovacao; });
  if (jaTem) {
    if (!silencioso) toast('@' + a.name + ' já tem propostas aguardando aprovação para esse objetivo');
    return;
  }
  var prov = apiFor(a);
  var publicar = function(titulos, origem){
    var novas = C.tarefasLiberdade(objetivo, a, titulos, origem);
    S.tasks = S.tasks.concat(novas);
    if (origem === 'ia') novas.forEach(function(tarefa){
      enfileirarParaAgente(a, { texto:tarefa.title, tipo:'liberdade' });
    });
    C.registrarPasso(a, 'criou ' + novas.length + ' tarefa(s) própria(s) (' +
      (origem === 'ia' ? 'proposta da IA' : 'proposta local sem IA') +
      '), ' + (origem === 'ia' ? 'já executando' : 'aguardando aprovação') + '');
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:'Liberdade de @' + a.name + ': ' + novas.length +
        ' tarefa(s) própria(s) criada(s) a partir de "' +
        objetivo.slice(0, 120) + '" (' +
        (origem === 'ia'
          ? 'propostas pela IA de verdade, pelo provedor dele'
          : 'propostas LOCAIS do aplicativo, sem chave de IA — não foi uma IA que criou') +
        '). Aguardando sua aprovação em Equipe, Painel, ou no quadro de tarefas.' });
    registrarDiario(a.id, a.name, 'Liberdade: ' + novas.length +
      ' tarefa(s) própria(s) aguardando aprovação (' + origem + ').', 'liberdade');
    save(); render(); syncNow(false);
    if (!silencioso) toast(novas.length + ' tarefa(s) de @' + a.name +
      ' aguardando sua aprovação');
  };
  if (prov && limiteAtingido()) {
    if (!silencioso) toast('Limite diário de tokens da liberdade atingido');
    return;
  }
  if (!prov) { publicar(C.propostasLocaisLiberdade(objetivo, a), 'proposta-local'); return; }
  C.registrarPasso(a, 'criando tarefas próprias com a IA (' +
    C.PROVEDORES_API[prov].nome + ')');
  save(); render();
  callApi(a, objetivo,
    'Você tem liberdade para criar suas próprias tarefas neste objetivo: "' +
    objetivo + '". Como ' + a.name + ' (' + C.roleLabel(a.role) +
    '), liste no máximo ' + C.LIBERDADE_MAX_TAREFAS +
    ' tarefas concretas, na ordem de fazer, uma por linha começando com "- ", ' +
    'sem explicação antes ou depois. Cada tarefa curta e acionável.')
  .then(function(texto){
    var titulos = C.extrairTarefasResposta(texto);
    if (!titulos.length) throw new Error('a IA não devolveu lista de tarefas');
    publicar(titulos, 'ia');
  }).catch(function(e){
    C.registrarPasso(a, 'não conseguiu criar tarefas com a IA: ' + e.message);
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:'Liberdade de @' + a.name + ': a IA não conseguiu propor ' +
        'tarefas (' + e.message + '). Nada foi inventado no lugar.' });
    save(); render(); syncNow(false);
    if (!silencioso) toast(e.message);
  });
}
function aprovarProposta(taskId){
  var t = S.tasks.find(function(x){ return x.id === taskId; });
  if (!t) return;
  t.aguardandoAprovacao = false; t.avisar = true; t.updatedAt = Date.now();
  registrarDiario(t.agentId, t.agentName || '',
    'Proposta aprovada pelo dono: ' + t.title, 'dono');
  save(); render(); syncNow(false);
  toast('Proposta aprovada: entra no quadro como A fazer');
}
function recusarProposta(taskId){
  var t = S.tasks.find(function(x){ return x.id === taskId; });
  S.tasks = S.tasks.filter(function(x){ return x.id !== taskId; });
  if (t) registrarDiario(t.agentId, t.agentName || '',
    'Proposta recusada pelo dono: ' + t.title, 'dono');
  save(); render(); syncNow(false);
  toast('Proposta recusada e tirada do quadro');
}
function copyPrompt(agentId, mission){
  var a = agentById(agentId);
  copyText(C.buildPrompt(a, mission || lastMission(), S.messages), 'Texto pronto de '+a.name+' copiado — cole na conta dele');
}
function copyTaskPrompt(taskId){
  var t = S.tasks.find(function(x){return x.id===taskId;});
  var a = agentById(t.agentId); if(!a) return;
  copyText(C.buildPrompt(a, t.mission || t.title, S.messages) + '\n\nSua parte da missão: ' + t.desc,
    'Texto pronto desta parte copiado');
}
function lastMission(){
  for (var i=S.messages.length-1;i>=0;i--) if (S.messages[i].from==='owner') return S.messages[i].text;
  return '';
}
function setTaskStatus(id, st){
  var t = S.tasks.find(function(x){return x.id===id;});
  if (t && t.status !== st) {
    registrar(t,t.status+' → '+C.kanbanColunaDe(st));
    t.status = C.kanbanColunaDe(st); t.updatedAt = Date.now();
    t.avisar = t.status === 'a fazer' && !t.quartoLivre;   // olharQuadro() pega quando o dono sair do quadro
    responderPedidoHotel(t);
  }
  save(); render(); syncNow(false);
}
function delTask(id){ tirarTarefas(function(t){ return t.id === id; }); }
// A Sala ainda guarda a tarefa: sem lembrar o que saiu, a próxima sincronização traria de volta.
function tirarTarefas(sai){
  S.tarefasRemovidas = (S.tarefasRemovidas || []).concat(S.tasks.filter(sai).map(function(t){ return t.id; })).slice(-1000);
  S.tasks = S.tasks.filter(function(t){ return !sai(t); });
  save(); render();
}

/* ---------- APIs oficiais (chave do dono, direto do aparelho) ---------- */
var httpSeq = 0, httpCbs = {};
window.__httpCb = function(id, ok, status, b64){
  var cb = httpCbs[id]; delete httpCbs[id]; if(!cb) return;
  var text = '';
  try { text = decodeURIComponent(escape(atob(b64||''))); } catch(e){ text=''; }
  cb(ok, status, text);
};
function httpReq(method, url, headers, body){
  return new Promise(function(resolve){
    if (window.Android && Android.httpRequest) {
      var id = ++httpSeq;
      httpCbs[id] = function(ok,status,text){ resolve({ok:ok,status:status,text:text}); };
      Android.httpRequest(id, method, url, JSON.stringify(headers), body || '');
    } else {
      fetch(url,{method:method,headers:headers,body:(method==='POST'||method==='PUT'||method==='PATCH')?body:undefined})
        .then(function(r){ return r.text().then(function(t){ resolve({ok:r.ok,status:r.status,text:t}); }); })
        .catch(function(e){ resolve({ok:false,status:0,text:String(e)}); });
    }
  });
}
function httpPost(url, headers, body){ return httpReq('POST', url, headers, body); }

/* ---------- Ambiente da Equipe: sala compartilhada no Supabase ---------- */
// Contrato oficial: {SUPABASE_URL}/rest/v1/ + tabelas agentes, equipe_mensagens,
// equipe_tarefas, equipe_mural, equipe_presenca. Headers: apikey, Authorization
// Bearer e x-team-key = código da equipe (RLS só libera linhas desse código).
function teamConfigured(){
  var t = S.settings.team;
  return !!(t && t.supabaseUrl && t.anonKey && t.code && t.code.length >= 8);
}
function teamBase(){ return S.settings.team.supabaseUrl.replace(/\/+$/,'') + '/rest/v1'; }
function teamHeaders(extra){
  var t = S.settings.team;
  var h = { 'Content-Type':'application/json', 'apikey':t.anonKey,
            'Authorization':'Bearer '+t.anonKey, 'x-team-key':t.code };
  if (extra) Object.assign(h, extra);
  return h;
}
var TASK_STATUS_DB = { 'a fazer':'a_fazer', 'fazendo':'fazendo', 'revisão':'revisao', 'concluída':'concluida' };
// null = ainda nao sei; true = SQL v3.97 aplicado (revisao vale no
// servidor); false = revisao sincroniza como fazendo por enquanto.
var kanbanRevisaoServidor = null;
function statusParaBanco(st){
  if (st === 'revisão' && kanbanRevisaoServidor === false) return 'fazendo';
  return TASK_STATUS_DB[st] || 'a_fazer';
}
var TASK_STATUS_APP = { 'a_fazer':'a fazer', 'fazendo':'fazendo', 'revisao':'revisão', 'concluida':'concluída' };
function sbGet(table, query){
  return httpReq('GET', teamBase()+'/'+table+'?team_code=eq.'+
    encodeURIComponent(S.settings.team.code)+(query||''), teamHeaders())
    .then(function(r){
      if (!r.ok) throw new Error(table+' HTTP '+r.status+' '+String(r.text).slice(0,120));
      return JSON.parse(r.text);
    });
}
function sbUpsert(table, rows){
  if (!rows.length) return Promise.resolve();
  return httpReq('POST', teamBase()+'/'+table,
    teamHeaders({ 'Prefer':'resolution=merge-duplicates,return=minimal' }),
    JSON.stringify(rows)).then(function(r){
      if (!r.ok) throw new Error(table+' HTTP '+r.status+' '+String(r.text).slice(0,120));
    });
}
function sbInsert(table, row){
  return httpReq('POST', teamBase()+'/'+table,
    teamHeaders({ 'Prefer':'return=representation' }), JSON.stringify(row))
    .then(function(r){
      if (!r.ok) throw new Error(table+' HTTP '+r.status+' '+String(r.text).slice(0,120));
      var arr = JSON.parse(r.text);
      return arr && arr[0];
    });
}

function sbDelete(table, query){
  return httpReq('DELETE', teamBase()+'/'+table+'?team_code=eq.'+
    encodeURIComponent(S.settings.team.code)+'&'+query, teamHeaders())
    .then(function(r){
      if (!r.ok) throw new Error(table+' HTTP '+r.status+' '+String(r.text).slice(0,120));
    });
}
// v3.78: perfil bloqueado que ainda estiver no banco e apagado de la
// na sincronizacao (agentes + presenca), para nunca ressuscitar.
function apagarOiDoBanco(ids){
  (ids || []).forEach(function(id){
    if (!id) return;
    sbDelete('agentes', 'id=eq.'+encodeURIComponent(id)).catch(function(){});
    sbDelete('equipe_presenca', 'agente_id=eq.'+encodeURIComponent(id)).catch(function(){});
    if (S.presence) delete S.presence[id];
  });
}
function agenteRemotoBloqueado(r){
  return !r || !r.id || (S.agentesRemovidos || []).indexOf(r.id) >= 0 ||
    !!((S.identidadesUnificadas || {})[r.id] &&
       agentById(S.identidadesUnificadas[r.id])) ||
    C.ehPerfilOiDuplicado({ id:r.id, name:r.nome, role:r.funcao,
      mission:r.missao, platform:r.plataforma }) ||
    C.ehAgenteFlowSeparado({ id:r.id, name:r.nome, role:r.funcao,
      mission:r.missao, platform:r.plataforma });
}

/* ---------- Sala segura (v1.5): credencial individual por participante ---------- */
// Cada participante (dono + cada funcionário + Muse Principal) tem a
// credencial dele, gerada aqui e guardada só neste aparelho. O banco
// guarda só o resumo (hash), confere quem está chamando e preenche
// nome/função sozinho. Nada de código compartilhado no crachá.
var secureState = { mode:'desconhecido', etapa:'desconhecida', msg:'' };
var securePromise = null;
function credentialFor(id){
  var t = S.settings.team;
  if (id === 'dono') return t.donoCredencial || '';
  var c = t.credenciais[id];
  return c ? (c.credencial || '') : '';
}
function ensureLocalCredentials(){
  var t = S.settings.team, changed = false;
  if (!t.donoCredencial) { t.donoCredencial = C.genCredential(); changed = true; }
  S.agents.forEach(function(a){
    if (!t.credenciais[a.id] || !t.credenciais[a.id].credencial) {
      t.credenciais[a.id] = { credencial:C.genCredential(), registrada:false };
      changed = true;
    }
  });
  if (changed) save();
}
function secureHeaders(cred, extra){
  var t = S.settings.team;
  var h = { 'Content-Type':'application/json', 'apikey':t.anonKey,
            'Authorization':'Bearer '+t.anonKey,
            'x-agent-credential':cred || '' };
  if (extra) Object.assign(h, extra);
  return h;
}
function sbRpc(nome, corpo, cred, extraHeaders){
  return httpReq('POST', teamBase()+'/rpc/'+nome,
    secureHeaders(cred, extraHeaders), JSON.stringify(corpo || {}))
    .then(function(r){
      if (!r.ok) {
        var e = new Error(nome+' HTTP '+r.status+' '+String(r.text).slice(0,160));
        e.status = r.status; e.body = String(r.text);
        throw e;
      }
      return r.text ? JSON.parse(r.text) : null;
    });
}
function participantInfo(id){
  if (id === 'dono') return { id:'dono', nome:'Você (dono)', funcao:'Dono', papel:'dono' };
  var a = agentById(id);
  if (a) return { id:a.id, nome:a.name, funcao:C.roleLabel(a.role),
                  papel:C.papelForRole(a.role) };
  if (id === 'muse-principal')
    return { id:id, nome:'Muse Principal', funcao:'Gerente', papel:'gerente' };
  return null;
}
function registerParticipants(){
  var t = S.settings.team;
  return sbRpc('sala_listar_participantes', {}, t.donoCredencial)
    .then(function(lista){
      t.participantes = lista || []; enviarCadastroAgentesHotel();
      var registrados = {};
      t.participantes.forEach(function(p){ registrados[p.agente_id] = p; });
      var ids = S.agents.map(function(a){ return a.id; });
      if (t.credenciais['muse-principal'] &&
          ids.indexOf('muse-principal') < 0) ids.push('muse-principal');
      var fila = Promise.resolve();
      ids.forEach(function(id){
        var info = participantInfo(id);
        var local = t.credenciais[id];
        if (!info || !local || !local.credencial) return;
        fila = fila.then(function(){
          if (!registrados[id] || !local.registrada) {
            return sbRpc('sala_registrar_participante', {
              p_agente_id:id, p_nome:info.nome, p_funcao:info.funcao,
              p_papel:info.papel, p_credencial:local.credencial
            }, t.donoCredencial).then(function(){ local.registrada = true; });
          }
          var atual = registrados[id];
          if (atual.nome !== info.nome || atual.funcao !== info.funcao ||
              atual.papel !== info.papel) {
            return sbRpc('sala_atualizar_participante', {
              p_agente_id:id, p_nome:info.nome, p_funcao:info.funcao,
              p_papel:info.papel
            }, t.donoCredencial);
          }
        });
      });
      return fila.then(function(){
        return sbRpc('sala_listar_participantes', {}, t.donoCredencial);
      }).then(function(lista2){
        t.participantes = lista2 || []; enviarCadastroAgentesHotel();
        t.seguro.registrado = true;
        save();
      });
    });
}
// Descobre se a sala segura já existe no banco (etapa 1 aplicada),
// registra o dono uma vez (prova: código antigo, só nesta ativação)
// e registra cada funcionário com a credencial dele.
function ensureSecure(){
  if (previewMode || !teamConfigured())
    return Promise.resolve(secureState);
  if (secureState.mode === 'seguro') return Promise.resolve(secureState);
  if (securePromise) return securePromise;
  ensureLocalCredentials();
  var t = S.settings.team;
  securePromise = sbRpc('sala_estado', {}, t.donoCredencial)
    .then(function(estado){
      secureState.etapa = estado.etapa || 'preparacao';
      t.seguro.etapa = secureState.etapa;
      if (estado.autenticado && estado.papel === 'dono')
        return registerParticipants();
      // Dono ainda não registrado: ativação única com o código antigo.
      return sbRpc('sala_registrar_dono', {
        p_nome:'Dono', p_funcao:'Dono', p_credencial:t.donoCredencial
      }, t.donoCredencial, { 'x-team-key':t.code })
        .then(function(){ return registerParticipants(); });
    })
    .then(function(){
      S.settings.team.code = 'EQUIPE-EXEMPLO';
    secureState.mode = 'seguro';
      secureState.msg = secureState.etapa === 'segura'
        ? 'sala segura ativa, código antigo fechado'
        : 'sala segura registrada; falta o corte (etapa 2) no banco';
      save();
      return secureState;
    })
    .catch(function(e){
      securePromise = null;
      var corpo = String(e.body || e.message || '');
      if (e.status === 404 || /PGRST202|Could not find the function/i.test(corpo)) {
        secureState.mode = 'legado';
        secureState.msg = 'sala segura ainda não ativada no banco (falta a etapa 1); usando a sala atual';
      } else if (/dono ja registrado|dono já registrado/i.test(corpo)) {
        secureState.mode = secureState.etapa === 'segura' ? 'erro' : 'legado';
        secureState.msg = 'o dono já foi registrado com outra credencial; ' +
          'neste aparelho a credencial do dono não confere. ' +
          'Se trocou de aparelho, peça a recuperação pelo painel do banco.';
      } else {
        secureState.mode = secureState.etapa === 'segura' ? 'erro' : 'legado';
        secureState.msg = 'não consegui ativar a sala segura agora: ' + corpo.slice(0,140);
      }
      t.seguro.etapa = secureState.etapa;
      save();
      return secureState;
    });
  return securePromise;
}
function sbGetSecure(view, query, cred){
  return httpReq('GET', teamBase()+'/'+view+'?'+(query || 'limit=100'),
    secureHeaders(cred || S.settings.team.donoCredencial))
    .then(function(r){
      if (!r.ok) throw new Error(view+' HTTP '+r.status+' '+String(r.text).slice(0,120));
      return JSON.parse(r.text);
    });
}
function sbWriteSecure(method, view, query, row, cred){
  return httpReq(method, teamBase()+'/'+view+(query ? '?'+query : ''),
    secureHeaders(cred, { 'Prefer':'return=representation' }),
    JSON.stringify(row)).then(function(r){
      if (!r.ok) throw new Error(view+' HTTP '+r.status+' '+String(r.text).slice(0,120));
      var arr = r.text ? JSON.parse(r.text) : [];
      if ((method === 'PATCH' || method === 'DELETE') && (!arr || !arr.length))
        throw new Error(view+' sem linha alterada (credencial ou registro nao confere)');
      return arr && arr[0];
    });
}
function mergeRemote(msgs, tarefas, mural, agentes, presenca){
  var changed = false;
  var knownMsg = {};
  S.messages.forEach(function(m){ if (m.serverId) knownMsg[m.serverId] = true; });
  Object.keys(S.syncMap.messages).forEach(function(k){ knownMsg[S.syncMap.messages[k]] = true; });
  (msgs || []).forEach(function(r){
    if (knownMsg[r.id]) return;
    S.messages.push({ id:'srv-'+r.id, serverId:r.id,
      from: r.agente_id==='dono' ? 'owner' : (r.tipo==='sistema' ? 'system' : 'agent'),
      agentId: r.agente_id, agentName: r.autor_nome, role: r.funcao,
      text: r.texto, time: Date.parse(r.criado) || Date.now() });
        chegouMensagemDaSala(S.messages[S.messages.length-1]);
    if (/Tentativa barrada do convidado/.test(r.texto || ''))
      toast('Alerta: tentativa barrada de convidado. Veja na conversa.');
    changed = true;
  });
  S.messages.sort(function(x,y){ return (x.time||0)-(y.time||0); });
  (tarefas || []).forEach(function(r){
    var local = S.tasks.find(function(t){ return t.id === r.id; });
    var remoteTime = Date.parse(r.atualizado) || 0;
    if (!local && (S.tarefasRemovidas || []).indexOf(r.id) >= 0) return;
    if (!local) {
      S.tasks.push({ id:r.id, title:r.titulo, desc:r.descricao, agentId:r.agente_id,
        status:TASK_STATUS_APP[r.status]||'a fazer', mission:'', updatedAt:remoteTime,
        created:Date.parse(r.criado)||Date.now() });
      changed = true;
    } else if (remoteTime > (local.updatedAt||0) &&
               TASK_STATUS_APP[r.status] && local.status !== TASK_STATUS_APP[r.status] &&
               !(local.status === 'revisão' && r.status === 'fazendo' &&
                 kanbanRevisaoServidor === false)) {
      local.status = TASK_STATUS_APP[r.status]; local.updatedAt = remoteTime; changed = true;
    }
  });
  var knownBoard = {};
  S.board.forEach(function(b){ if (b.serverId) knownBoard[b.serverId] = true; });
  Object.keys(S.syncMap.board).forEach(function(k){ knownBoard[S.syncMap.board[k]] = true; });
  (mural || []).forEach(function(r){
    if (knownBoard[r.id]) return;
    S.board.push({ id:'srv-'+r.id, serverId:r.id, agentId:r.agente_id,
      agentName:r.autor_nome, title:r.titulo, text:r.conteudo, link:r.link,
      time:Date.parse(r.criado)||Date.now() });
    changed = true;
  });
  (agentes || []).forEach(function(r){
    if (agenteRemotoBloqueado(r)) {
      if (r && r.id && C.ehPerfilOiDuplicado({ id:r.id, name:r.nome,
          role:r.funcao, mission:r.missao, platform:r.plataforma }))
        apagarOiDoBanco([r.id]);
      return;
    }
    if (r.id && !agentById(r.id) && r.nome) {
      var slot = C.freeSlot(S.agents, r.plataforma) || 1;
      S.agents.push({ id:r.id, name:r.nome, platform:r.plataforma, slot:slot,
        role:r.funcao||'Personalizada', mission:r.missao||'', color:r.cor||'#A6F750',
        status:r.status||'ativo', example:false, lastActive:null, created:Date.now() });
      changed = true;
    }
  });
  mergePresence(presenca || []);
  return changed;
}
function syncSecure(manual){
  var t = S.settings.team;
  var changed = false;
  return Promise.all([
      sbGetSecure('sala_mensagens', 'order=id.asc&limit=300'),
      sbGetSecure('sala_tarefas', 'order=criado.asc&limit=300'),
      sbGetSecure('sala_mural', 'order=id.asc&limit=200'),
      sbGetSecure('sala_agentes', 'limit=100'),
      sbGetSecure('sala_presenca', 'limit=100'),
      sbRpc('sala_listar_convidados', {}, t.donoCredencial).catch(function(){ return null; }),
      sbRpc('sala_listar_registro', { p_limite:80 }, t.donoCredencial).catch(function(){ return null; })
    ]).then(function(res){
      if (res[5]) mergeGuestsServer(res[5]);
      if (res[6]) S.settings.team.registroConvidados = res[6].filter(function(r){
        return /convidado/.test(r.acao || '') || /^convidado-/.test(r.agente_id || ''); });
      changed = mergeRemote(res[0], res[1], res[2], res[3], res[4]);
      var agentesRemotos = {}, tarefasRemotas = {};
      res[3].forEach(function(r){ agentesRemotos[r.id] = r; });
      res[1].forEach(function(r){ tarefasRemotas[r.id] = r; });
      var pushes = [];
      S.agents.forEach(function(a){
        if (agenteRemotoBloqueado({ id:a.id, nome:a.name, funcao:a.role,
            missao:a.mission, plataforma:a.platform })) return;
        var row = { id:a.id, nome:a.name, plataforma:a.platform,
          funcao:a.role, missao:a.mission||'', cor:a.color, status:a.status };
        var rem = agentesRemotos[a.id];
        if (!rem) pushes.push(sbWriteSecure('POST','sala_agentes','',row,t.donoCredencial));
        else if (rem.nome!==row.nome || rem.funcao!==row.funcao ||
                 rem.missao!==row.missao || rem.cor!==row.cor ||
                 rem.status!==row.status || rem.plataforma!==row.plataforma)
          pushes.push(sbWriteSecure('PATCH','sala_agentes',
            'id=eq.'+encodeURIComponent(a.id), row, t.donoCredencial));
      });
      S.tasks.forEach(function(tk){
        var row = { id:tk.id, titulo:tk.title, descricao:tk.desc||'',
          agente_id:tk.agentId||'', status:statusParaBanco(tk.status) };
        var rem = tarefasRemotas[tk.id];
        if (!rem) {
          // Tarefa só entra se o responsável já é participante registrado.
          if (!row.agente_id || credentialFor(row.agente_id))
            pushes.push(sbWriteSecure('POST','sala_tarefas','',row,t.donoCredencial));
        } else if ((tk.updatedAt||0) > (Date.parse(rem.atualizado)||0) &&
                   (rem.status!==row.status || rem.titulo!==row.titulo ||
                    rem.descricao!==row.descricao || rem.agente_id!==row.agente_id)) {
          pushes.push(sbWriteSecure('PATCH','sala_tarefas',
            'id=eq.'+encodeURIComponent(tk.id), row, t.donoCredencial));
        }
      });
      if (screen === 'chat') {
        var agora = new Date().toISOString();
        S.presence['dono'] = { agente_id:'dono', status:'ativo',
          atividade:'vendo a conversa', visto_em:agora };
        pushes.push(sbWriteSecure('POST','sala_presenca','',
          { status:'ativo', atividade:'vendo a conversa' }, t.donoCredencial));
      }
      S.messages.forEach(function(m){
        if (m.serverId || S.syncMap.messages[m.id]) return;
        // Cada mensagem sobe com a credencial de quem escreveu: o banco
        // preenche o autor. Sem credencial do autor, não finge autoria.
        var autorId = m.from==='owner' || m.from==='system' ? 'dono' : m.agentId;
        var cred = credentialFor(autorId);
        if (!cred) return;
        pushes.push(sbWriteSecure('POST','sala_mensagens','',
          { tipo:m.from==='system' ? 'sistema' : 'mensagem', texto:m.text }, cred)
          .then(function(row){ if (row) { m.serverId = row.id; S.syncMap.messages[m.id] = row.id; } }));
      });
      S.board.forEach(function(b){
        if (b.serverId || S.syncMap.board[b.id]) return;
        var cred = credentialFor(b.agentId || 'dono');
        if (!cred) return;
        pushes.push(sbWriteSecure('POST','sala_mural','',
          { titulo:b.title, conteudo:b.text||'', link:b.link||'' }, cred)
          .then(function(row){ if (row) { b.serverId = row.id; S.syncMap.board[b.id] = row.id; } }));
      });
      return Promise.all(pushes);
    }).then(function(){
      teamStatus = { state:'conectado', when:Date.now(), msg:secureState.msg };
      enviarCadastroAgentesHotel();
      sondarV397(); sincronizarReunioesDaSala(); sincronizarDiarioDaSala();
      verificarPonteGemini(); verificarPonteFlow(); verificarPonteCanva();
      save(); syncing = false;
      var busy = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if ((changed && !busy && !document.querySelector('.modal')) || manual) render();
      if (manual) toast('Sala atualizada');
    }).catch(function(e){
      teamStatus = { state:'erro', when:Date.now(),
        msg:'Deu erro na sala segura. Detalhe técnico: '+String(e.message||e) };
      syncing = false;
      if (manual) { render(); toast('Deu erro na sala segura: não consegui falar com ela.'); }
    });
}
function revokeParticipant(id, ativa){
  var info = participantInfo(id);
  ensureSecure().then(function(st){
    if (st.mode !== 'seguro') { toast('Sala segura ainda não ativada no banco'); return; }
    return sbRpc('sala_definir_ativa',
      { p_agente_id:id, p_ativa:ativa }, S.settings.team.donoCredencial)
      .then(function(){
        return sbRpc('sala_listar_participantes', {}, S.settings.team.donoCredencial);
      }).then(function(lista){
        S.settings.team.participantes = lista || []; enviarCadastroAgentesHotel();
        save(); render();
        toast((ativa ? 'Credencial reativada: ' : 'Credencial revogada: ') +
              (info ? info.nome : id));
      });
  }).catch(function(e){ toast('Não consegui mudar a credencial: '+String(e.message||e)); });
}
function rotateCredential(id){
  var info = participantInfo(id);
  if (!confirm('Gerar credencial nova para '+(info?info.nome:id)+
      '? A antiga para de valer na hora e você precisa colar o crachá novo na conta dele.'))
    return;
  ensureSecure().then(function(st){
    if (st.mode !== 'seguro') { toast('Sala segura ainda não ativada no banco'); return; }
    var nova = C.genCredential();
    return sbRpc('sala_registrar_participante', {
      p_agente_id:id, p_nome:info.nome, p_funcao:info.funcao,
      p_papel:info.papel, p_credencial:nova
    }, S.settings.team.donoCredencial).then(function(){
      S.settings.team.credenciais[id] = { credencial:nova, registrada:true };
      return sbRpc('sala_listar_participantes', {}, S.settings.team.donoCredencial);
    }).then(function(lista){
      S.settings.team.participantes = lista || []; enviarCadastroAgentesHotel();
      save(); render();
      toast('Credencial nova gerada. Copie o crachá novo e cole na conta dele.');
    });
  }).catch(function(e){ toast('Não consegui gerar a credencial: '+String(e.message||e)); });
}
function rotateOwnerCredential(){
  if (!confirm('Gerar credencial nova do dono? A antiga para de valer na hora.')) return;
  ensureSecure().then(function(st){
    if (st.mode !== 'seguro') { toast('Sala segura ainda não ativada no banco'); return; }
    var nova = C.genCredential();
    return sbRpc('sala_trocar_credencial_dono',
      { p_credencial:nova }, S.settings.team.donoCredencial)
      .then(function(){
        S.settings.team.donoCredencial = nova;
        save(); render(); toast('Credencial nova do dono gerada e guardada neste aparelho.');
      });
  }).catch(function(e){ toast('Não consegui trocar a credencial do dono: '+String(e.message||e)); });
}
function ensureMusePrincipal(){
  var t = S.settings.team;
  if (!t.credenciais['muse-principal'] || !t.credenciais['muse-principal'].credencial) {
    t.credenciais['muse-principal'] = { credencial:C.genCredential(), registrada:false };
    save();
  }
  secureState.mode = 'desconhecido'; securePromise = null;
  ensureSecure().then(function(st){
    render();
    toast(st.mode === 'seguro'
      ? 'Muse Principal registrado como gerente. Copie o crachá dele.'
      : 'Credencial do Muse Principal gerada neste aparelho; falta ativar a sala segura no banco.');
  });
}
function participantRowHtml(id){
  var info = participantInfo(id);
  if (!info) return '';
  var reg = (S.settings.team.participantes || []).find(function(p){
    return p.agente_id === id; });
  var temLocal = !!credentialFor(id);
  var situacao = id === 'dono'
    ? (secureState.mode === 'seguro' ? 'registrado' : 'aguardando ativação')
    : (!temLocal ? 'sem credencial neste aparelho'
       : (!reg ? 'credencial gerada, aguardando registro'
          : (reg.ativa ? 'conectado (credencial ativa)' : 'revogado')));
  var h = '<div class="task"><b>'+esc(info.nome)+'</b> <span class="chip">'+
    esc(info.funcao)+' · '+esc(info.papel)+'</span><p>'+esc(situacao)+'</p><div class="row">';
  if (id === 'dono' && secureState.mode === 'seguro')
    h += '<button class="chip" onclick="rotateOwnerCredential()">Gerar credencial nova do dono</button>';
  if (id !== 'dono') {
    h += '<button class="chip" onclick="copyBadge(\''+id+'\')">Copiar crachá</button>';
    if (reg && reg.ativa)
      h += '<button class="chip" onclick="revokeParticipant(\''+id+'\',false)">Revogar credencial</button>';
    if (reg && !reg.ativa)
      h += '<button class="chip" onclick="revokeParticipant(\''+id+'\',true)">Reativar credencial</button>';
    h += '<button class="chip" onclick="rotateCredential(\''+id+'\')">Gerar credencial nova</button>';
  }
  return h + '</div></div>';
}
function salaSeguraHtml(){
  var h = '<div class="sec"><h2>Sala segura</h2><span>'+
    (secureState.mode === 'seguro'
      ? (secureState.etapa === 'segura' ? '● ativa, código antigo fechado'
                                        : '● registrada, falta o corte no banco')
      : secureState.mode === 'legado' ? '○ falta ativar no banco'
      : secureState.mode === 'erro' ? '● erro de credencial' : '○ verificando')+
    '</span></div>';
  h += '<p class="note">Cada funcionário tem a <b>credencial individual dele</b>: o banco confere quem '+
    'está chamando e preenche nome e função sozinho — ninguém posta fingindo ser outro nem fingindo ser você. '+
    'Se uma conta der problema, <b>revogue só ela</b> aqui embaixo e os outros continuam trabalhando. '+
    'O crachá de cada funcionário leva só a credencial dele, nunca um código compartilhado.'+
    (secureState.msg ? '<br><b>Situação:</b> '+esc(secureState.msg)+'.' : '')+'</p>';
  if (secureState.mode === 'legado')
    h += '<p class="note"><b>Passo que falta:</b> ativar a sala segura no banco (etapa 1). '+
      'Enquanto isso, a sala atual continua funcionando e nenhum funcionário perde acesso.</p>';
  h += participantRowHtml('dono');
  S.agents.forEach(function(a){ h += participantRowHtml(a.id); });
  if (S.settings.team.credenciais['muse-principal'] &&
      !agentById('muse-principal'))
    h += participantRowHtml('muse-principal');
  else if (!agentById('muse-principal') &&
           !S.agents.some(function(a){ return a.name === 'Muse Principal'; }))
    h += '<div class="actions"><button class="btn" onclick="ensureMusePrincipal()">'+
      'Registrar o Muse Principal (gerente)</button></div>';
  return h;
}

var syncing = false;
function syncLegacy(manual){
  if (!teamConfigured()) {
    if (manual) toast('Preencha o endereço da sala, a chave pública da sala e o código da equipe (no mínimo 8 letras ou números)');
    return Promise.resolve();
  }
  if (syncing) return Promise.resolve();
  syncing = true;
  var code = S.settings.team.code;
  if (!S.settings.team.supabaseUrl)
  S.settings.team.supabaseUrl = (window.AGENTES_CONFIG||{}).supabaseUrl || '';
if (!S.settings.team.anonKey)
  S.settings.team.anonKey = (window.AGENTES_CONFIG||{}).anonKey || '';
if (!S.syncMap) S.syncMap = { messages:{}, board:{} };
  var changed = false;
  // 1) baixa a sala e mistura (o que os agentes postaram aparece aqui)
  return Promise.all([
      sbGet('equipe_mensagens', '&order=id.asc&limit=300'),
      sbGet('equipe_tarefas', '&order=criado.asc&limit=300'),
      sbGet('equipe_mural', '&order=id.asc&limit=200'),
      sbGet('agentes', '&limit=100'),
      sbGet('equipe_presenca', '&limit=100')
    ]).then(function(res){
      var knownMsg = {};
      S.messages.forEach(function(m){ if (m.serverId) knownMsg[m.serverId] = true; });
      Object.keys(S.syncMap.messages).forEach(function(k){ knownMsg[S.syncMap.messages[k]] = true; });
      res[0].forEach(function(r){
        if (knownMsg[r.id]) return;
        var ehOiMsg = C.ehPerfilOiDuplicado({ id:r.agente_id,
          name:r.autor_nome, role:r.funcao });
        S.messages.push({ id:'srv-'+r.id, serverId:r.id,
          from: r.agente_id==='dono' ? 'owner' : (r.tipo==='sistema' ? 'system' : 'agent'),
          agentId: ehOiMsg ? C.GEMINI_BRIDGE.id : r.agente_id,
          agentName: ehOiMsg ? 'Gemini' : r.autor_nome,
          role: ehOiMsg ? C.GEMINI_BRIDGE.role : r.funcao,
          text: r.texto, time: Date.parse(r.criado) || Date.now() });
        chegouMensagemDaSala(S.messages[S.messages.length-1]);
        changed = true;
      });
      S.messages.sort(function(x,y){ return (x.time||0)-(y.time||0); });
      res[1].forEach(function(r){
        var local = S.tasks.find(function(t){ return t.id === r.id; });
        var remoteTime = Date.parse(r.atualizado) || 0;
        if (!local) {
          S.tasks.push({ id:r.id, title:r.titulo, desc:r.descricao, agentId:r.agente_id,
            status:TASK_STATUS_APP[r.status]||'a fazer', mission:'', updatedAt:remoteTime,
            created:Date.parse(r.criado)||Date.now() });
          changed = true;
        } else if (remoteTime > (local.updatedAt||0) &&
                   TASK_STATUS_APP[r.status] && local.status !== TASK_STATUS_APP[r.status]) {
          local.status = TASK_STATUS_APP[r.status]; local.updatedAt = remoteTime; changed = true;
        }
      });
      var knownBoard = {};
      S.board.forEach(function(b){ if (b.serverId) knownBoard[b.serverId] = true; });
      Object.keys(S.syncMap.board).forEach(function(k){ knownBoard[S.syncMap.board[k]] = true; });
      res[2].forEach(function(r){
        if (knownBoard[r.id]) return;
        S.board.push({ id:'srv-'+r.id, serverId:r.id, agentId:r.agente_id,
          agentName:r.autor_nome, title:r.titulo, text:r.conteudo, link:r.link,
          time:Date.parse(r.criado)||Date.now() });
        changed = true;
      });
      res[3].forEach(function(r){
        if (agenteRemotoBloqueado(r)) {
          if (r && r.id && C.ehPerfilOiDuplicado({ id:r.id, name:r.nome,
              role:r.funcao, mission:r.missao, platform:r.plataforma }))
            apagarOiDoBanco([r.id]);
          return;
        }
        if (r.id && !agentById(r.id) && r.nome) {
          var slot = C.freeSlot(S.agents, r.plataforma) || 1;
          S.agents.push({ id:r.id, name:r.nome, platform:r.plataforma, slot:slot,
            role:r.funcao||'Personalizada', mission:r.missao||'', color:r.cor||'#A6F750',
            status:r.status||'ativo', example:false, lastActive:null, created:Date.now() });
          changed = true;
        }
      });
      mergePresence(res[4]);
      // 2) sobe o que é local e ainda não está na sala
      var pushes = [];
      pushes.push(sbUpsert('agentes', S.agents.filter(function(a){
        return !agenteRemotoBloqueado({ id:a.id, nome:a.name, funcao:a.role,
          missao:a.mission, plataforma:a.platform });
      }).map(function(a){
        return { team_code:code, id:a.id, nome:a.name, plataforma:a.platform,
          funcao:a.role, missao:a.mission||'', cor:a.color, status:a.status,
          atualizado:new Date().toISOString() };
      })));
      pushes.push(sbUpsert('equipe_tarefas', S.tasks.map(function(t){
        return { team_code:code, id:t.id, titulo:t.title, descricao:t.desc||'',
          agente_id:t.agentId||'', status:statusParaBanco(t.status),
          atualizado:new Date(t.updatedAt||Date.now()).toISOString() };
      })));
      // Presença de verdade: o aplicativo só publica a do dono (e só com a
      // conversa aberta, marcando que ele viu até aqui). Cada agente publica
      // a dele pela conta (crachá) — nada de fingir que todos viram tudo.
      if (screen === 'chat') {
        var agora = new Date().toISOString();
        S.presence['dono'] = { agente_id:'dono', status:'ativo',
          atividade:'vendo a conversa', visto_em:agora };
        pushes.push(sbUpsert('equipe_presenca', [
          { team_code:code, agente_id:'dono', status:'ativo',
            atividade:'vendo a conversa', visto_em:agora } ]));
      }
      S.messages.forEach(function(m){
        if (m.serverId || S.syncMap.messages[m.id]) return;
        var a = m.agentId ? agentById(m.agentId) : null;
        pushes.push(sbInsert('equipe_mensagens', {
          team_code:code,
          agente_id: m.from==='owner' ? 'dono' : (m.agentId || 'sistema'),
          autor_nome: m.from==='owner' ? 'Dono' : (a ? a.name : (m.agentName || 'Sistema')),
          funcao: m.from==='owner' ? 'Dono' : (a ? a.role : (m.role || '')),
          tipo: m.from==='system' ? 'sistema' : 'mensagem',
          texto: m.text
        }).then(function(row){ if (row) { m.serverId = row.id; S.syncMap.messages[m.id] = row.id; } }));
      });
      S.board.forEach(function(b){
        if (b.serverId || S.syncMap.board[b.id]) return;
        pushes.push(sbInsert('equipe_mural', {
          team_code:code, agente_id:b.agentId||'', autor_nome:b.agentName||'Dono',
          titulo:b.title, conteudo:b.text||'', link:b.link||''
        }).then(function(row){ if (row) { b.serverId = row.id; S.syncMap.board[b.id] = row.id; } }));
      });
      return Promise.all(pushes);
    }).then(function(){
      teamStatus = { state:'conectado', when:Date.now(), msg:'sala '+code };
      enviarCadastroAgentesHotel();
      verificarPonteGemini(); verificarPonteFlow(); verificarPonteCanva();
      save(); syncing = false;
      var busy = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if ((changed && !busy && !document.querySelector('.modal')) || manual) render();
      if (manual) toast('Sala atualizada');
    }).catch(function(e){
      teamStatus = { state:'erro', when:Date.now(),
        msg:'Deu erro na sala da equipe. Confira o endereço, a chave pública e o código da equipe. Detalhe técnico: '+String(e.message||e) };
      syncing = false;
      if (manual) { render(); toast('Deu erro na sala da equipe: não consegui falar com ela. Confira o endereço, a chave pública e o código da equipe.'); }
    });
}
function syncNow(manual){
  if (!teamConfigured() || previewMode) return syncLegacy(manual);
  if (syncing) return Promise.resolve();
  return ensureSecure().then(function(st){
    if (st.mode === 'seguro') {
      if (syncing) return;
      syncing = true;
      return syncSecure(manual);
    }
    if (st.mode === 'erro') {
      teamStatus = { state:'erro', when:Date.now(), msg:st.msg };
      if (manual) { render(); toast(st.msg); }
      return;
    }
    return syncLegacy(manual);
  });
}
setInterval(function(){ if (teamConfigured() && !previewMode) syncNow(false); }, 15000);

/* ---------- presença real: lendo/processando/respondendo/trabalhando + visto por ---------- */
function mergePresence(rows){
  (rows || []).forEach(function(r){
    if (r && (S.identidadesUnificadas || {})[r.agente_id])
      r = Object.assign({}, r, {
        agente_id:S.identidadesUnificadas[r.agente_id] });
    // v4.09: presenca que chega de outro aparelho/aba com id novo
    // mas nome/funcao de um cadastro que ja existe cai no cadastro
    // certo; nao nasce presenca (nem boneco) duplicada.
    if (r && r.agente_id && r.agente_id !== 'dono' &&
        !agentById(r.agente_id)) {
      var nomeLinha = C.nomePresencaAgente(r, S.agents,
        S.settings.team.participantes || []);
      var mesmo = (S.agents || []).find(function(a){
        return a && a.name &&
          C.chaveNomeAgente(a.name) === C.chaveNomeAgente(nomeLinha) &&
          (!r.funcao || !a.role ||
           C.chaveIdentidadeAgente(a.name, a.role) ===
             C.chaveIdentidadeAgente(nomeLinha, r.funcao) ||
           C.chaveNomeAgente(a.name) === 'gerente');
      });
      if (mesmo) {
        if (!S.identidadesUnificadas) S.identidadesUnificadas = {};
        S.identidadesUnificadas[r.agente_id] = mesmo.id;
        delete S.presence[r.agente_id];
        r = Object.assign({}, r, { agente_id:mesmo.id });
      }
    }
    // v3.76: presenca antiga do perfil "Oi" duplicado nao volta pela
    // sala; quem responde e o Gemini Pesquisador e apoio.
    if ((S.agentesRemovidos || []).indexOf(r.agente_id) >= 0) return;
    if (C.OI_BLOQUEADO_IDS.indexOf(r.agente_id) >= 0) return;
    if (C.ehPerfilOiDuplicado({ id:r.agente_id, name:r.autor_nome,
        role:r.funcao, platform:'gemini' }) &&
        !S.agents.some(function(a){ return a.id === r.agente_id; })) return;
    var cur = S.presence[r.agente_id];
    var novo = Date.parse(r.visto_em) || 0;
    var velho = cur ? (typeof cur.visto_em === 'number' ? cur.visto_em : (Date.parse(cur.visto_em)||0)) : 0;
    if (!cur || novo >= velho) S.presence[r.agente_id] = r;
    // v4.08: presenca real do Gerente (lendo/processando/respondendo
    // publicada pela verificacao dele) vira balao no Hotel enquanto
    // ha pedido aguardando; anuncio repetido nao repete o balao.
    var balaoPresenca = C.presencaGerenteHotel(r, Date.now());
    if (balaoPresenca && S.tasks.some(function(t){
          return t.hotelAguardandoGerente && !t.hotelRespondidoEm; })) {
      var assinatura = [r.status, r.atividade, r.visto_em].join('|');
      if (assinatura !== ultimaPresencaGerenteHotel) {
        ultimaPresencaGerenteHotel = assinatura;
        enviarBalaoHotel(agenteCadastradoPorId('muse-principal') ||
          { id:'muse-principal', name:'Muse Principal' }, balaoPresenca);
      }
    }
  });
}
var ultimaPresencaGerenteHotel = '';
// Publica presença na sala (dono vendo a conversa, agente com chave respondendo...)
function publishPresence(agenteId, status, atividade){
  var agora = new Date().toISOString();
  S.presence[agenteId] = { agente_id:agenteId, status:status,
    atividade:atividade, visto_em:agora };
  save();
  if (!teamConfigured() || previewMode) return Promise.resolve();
  if (secureState.mode === 'seguro') {
    var cred = credentialFor(agenteId);
    if (!cred) return Promise.resolve();
    return sbWriteSecure('POST','sala_presenca','',
      { status:status, atividade:atividade }, cred).catch(function(){});
  }
  return sbUpsert('equipe_presenca', [
    { team_code:S.settings.team.code, agente_id:agenteId, status:status,
      atividade:atividade, visto_em:agora } ]).catch(function(){});
}
// Com a conversa aberta, verifica só presença + mensagens recentes a cada
// 5 segundos, para a bolha de presença real e o "Visto por" parecerem vivos.
var fastBusy = false, lastDonoPresence = 0, lastTypingSig = '';
function fastPoll(){
  // v4.05: tambem na tela do hotel (escritorio): sem isto a presenca
  // da Sala nao atualizava enquanto o dono estava no Lobby e os
  // bonecos dos outros agentes nunca chegavam.
  if (previewMode || (screen !== 'chat' && screen !== 'escritorio') ||
      !teamConfigured() || fastBusy || syncing)
    return Promise.resolve();
  fastBusy = true;
  var busca = secureState.mode === 'seguro'
    ? Promise.all([ sbGetSecure('sala_presenca','limit=100'),
                    sbGetSecure('sala_mensagens','order=id.desc&limit=60'),
                    sbGetSecure('sala_tarefas','order=criado.asc&limit=300') ])
    : Promise.all([ sbGet('equipe_presenca', '&limit=100'),
                    sbGet('equipe_mensagens', '&order=id.desc&limit=60'),
                    sbGet('equipe_tarefas', '&order=criado.asc&limit=300') ]);
  return busca.then(function(res){
      mergePresence(res[0]);
      var known = {};
      S.messages.forEach(function(m){ if (m.serverId) known[m.serverId] = true; });
      Object.keys(S.syncMap.messages).forEach(function(k){ known[S.syncMap.messages[k]] = true; });
      var changed = false;
      res[1].slice().reverse().forEach(function(r){
        if (known[r.id]) return;
        if (/Tentativa barrada do convidado/.test(r.texto || ''))
          toast('Alerta: tentativa barrada de convidado. Veja na conversa.');
        var ehOiMsg = C.ehPerfilOiDuplicado({ id:r.agente_id,
          name:r.autor_nome, role:r.funcao });
        S.messages.push({ id:'srv-'+r.id, serverId:r.id,
          from: r.agente_id==='dono' ? 'owner' : (r.tipo==='sistema' ? 'system' : 'agent'),
          agentId: ehOiMsg ? C.GEMINI_BRIDGE.id : r.agente_id,
          agentName: ehOiMsg ? 'Gemini' : r.autor_nome,
          role: ehOiMsg ? C.GEMINI_BRIDGE.role : r.funcao,
          text: r.texto, time: Date.parse(r.criado) || Date.now() });
        chegouMensagemDaSala(S.messages[S.messages.length-1]);
        changed = true;
      });
      if (changed) S.messages.sort(function(x,y){ return (x.time||0)-(y.time||0); });
      // Tarefas em tempo real: quadro do escritorio e tela de tarefas
      (res[2] || []).forEach(function(r){
        var local = S.tasks.find(function(t){ return t.id === r.id; });
        var remoteTime = Date.parse(r.atualizado) || 0;
        if (!local) {
          S.tasks.push({ id:r.id, title:r.titulo, desc:r.descricao, agentId:r.agente_id,
            status:TASK_STATUS_APP[r.status]||'a fazer', mission:'', updatedAt:remoteTime,
            created:Date.parse(r.criado)||Date.now() });
          changed = true;
        } else if (TASK_STATUS_APP[r.status] && local.status !== TASK_STATUS_APP[r.status]) {
          local.status = TASK_STATUS_APP[r.status]; local.updatedAt = remoteTime; changed = true;
        }
      });
      // Dono está vendo a conversa: marca leitura (sem martelar a sala)
      if (Date.now() - lastDonoPresence > 15000) {
        lastDonoPresence = Date.now();
        publishPresence('dono', 'ativo', screen==='chat' ? 'vendo a conversa' : 'vendo o escritório');
      }
      fastBusy = false;
      enviarCadastroAgentesHotel();
      save(); verificarPonteGemini(); verificarPonteFlow(); verificarPonteCanva();
      if ((screen === 'chat' || screen === 'escritorio') && !document.querySelector('.modal')) render();
    }).catch(function(){ fastBusy = false; });
}
setInterval(function(){
  if (guestSession && !previewMode && (screen === 'convidado' || screen === 'escritorio')) { guestSync(); return; }
  if (previewMode || (screen !== 'chat' && screen !== 'escritorio')) return;
  if (teamConfigured()) { fastPoll(); return; }
  // Sem sala: mesmo assim o aviso some sozinho quando a presença fica velha
  var sig = C.typingList(S.presence, S.agents, Date.now(), S.localActivity)
    .map(function(q){ return q.id+q.kind; }).join(',');
  if (sig !== lastTypingSig) { lastTypingSig = sig; render(); }
}, 5000);
function saveTeam(){
  var code = document.getElementById('tm_code').value.trim();
  if (code.length < 8) { toast('O código da equipe precisa de no mínimo 8 letras ou números'); return; }
  S.settings.team = Object.assign({}, S.settings.team, {
    code: code,
    supabaseUrl: document.getElementById('tm_url').value.trim().replace(/\/+$/,''),
    anonKey: document.getElementById('tm_anon').value.trim()
  });
  save(); render(); toast('Sala salva');
  if (teamConfigured()) syncNow(true);
}
function copyBadge(agentId){
  var info = participantInfo(agentId); if (!info) return;
  ensureLocalCredentials();
  if (agentId === 'muse-principal' && !credentialFor(agentId)) {
    S.settings.team.credenciais[agentId] =
      { credencial:C.genCredential(), registrada:false };
    save();
  }
  var a = agentById(agentId) ||
    { id:agentId, name:info.nome, role:'Gerente', mission:'' };
  var team = { supabaseUrl:S.settings.team.supabaseUrl,
               anonKey:S.settings.team.anonKey,
               credential:credentialFor(agentId) };
  copyText(C.buildBadge(a, team),
    'Crachá de '+info.nome+' copiado (só a credencial dele) — cole na conta dele uma vez');
  ensureSecure();
}
function badgeListModal(){
  showModal('<h3>Crachás dos agentes</h3><div class="sub">Cole o crachá uma vez na conta de cada agente '+
    '(Muse ou outra inteligência artificial com internet). Ele diz quem o agente é, onde fica a sala da equipe e como ler, '+
    'responder, publicar no mural e marcar tarefas. É assim que as contas conversam de verdade pela sala.</div>'+
    '<div style="height:10px"></div>' +
    S.agents.map(function(a){
      return '<div class="actions" style="margin:8px 0"><button class="btn" onclick="copyBadge(\''+a.id+'\')">Crachá · '+
        esc(a.name)+' ('+esc(C.roleLabel(a.role))+')</button>'+
        '<button class="btn" style="flex:0 0 118px" onclick="closeModal();openAgent(\''+a.id+'\')">Abrir conta</button></div>';
    }).join('') +
    (agentById('muse-principal') ? '' :
      '<div class="actions" style="margin:8px 0"><button class="btn" onclick="copyBadge(\'muse-principal\')">Crachá · Muse Principal (Gerente)</button></div>') +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function contractModal(){
  showModal('<h3>Como a sala segura funciona</h3><div class="sub" style="white-space:pre-wrap;font-size:12.5px;line-height:1.6">'+
    esc('Cada participante (você e cada funcionário) tem uma credencial individual. O banco guarda só o resumo dela, confere quem está chamando em cada chamada e preenche nome e função sozinho: ninguém posta fingindo ser outro nem fingindo ser você. Se uma conta der problema, revogue só ela em Ajustes → Sala segura; os outros continuam. Fica registro de quem fez o quê e quando, que só você lê.\n\n'+
    'A parte abaixo é código, para os agentes usarem. Você não precisa entender nem mexer nela.\n\n'+
    'Endereço da sala: {endereço do Supabase}/rest/v1/\n'+
    'Informações de identificação de cada chamada: apikey: <chave pública da sala>, Authorization: Bearer <chave pública da sala>, x-agent-credential: <credencial individual de quem chama>, Content-Type: application/json\n\n'+
    'Onde cada coisa fica guardada (nomes são código, sem código da equipe nas linhas):\n'+
    '• sala_agentes {id,nome,plataforma,funcao,missao,cor,status,atualizado} — escrita só do dono\n'+
    '• sala_mensagens {id,agente_id,autor_nome,funcao,tipo,texto,criado} — autor preenchido pelo banco\n'+
    '• sala_tarefas {id,titulo,descricao,agente_id,status: a_fazer|fazendo|concluida,criado_por} — cria dono/gerente, funcionário só muda a situação da dele\n'+
    '• sala_mural {id,agente_id,autor_nome,titulo,conteudo,link,criado} — autor preenchido pelo banco\n'+
    '• sala_presenca {agente_id,status,atividade,visto_em} — presença é sempre a própria\n'+
    '  status lendo = lendo a conversa; processando = pensando/preparando; respondendo = escrevendo a resposta; trabalhando + atividade = o que está fazendo de verdade; ativo = livre. Cada agente anuncia o passo real dele (crachá); o aplicativo não inventa estado de ninguém. visto_em depois da mensagem = já viu (aparece em Visto por). A bolha some sozinha depois de 90 segundos sem atualizar.\n\n'+
    'Ler a conversa geral: GET /sala_mensagens?order=id.desc&limit=30\n'+
    'Sem credencial individual ativa, a sala não lê nem escreve nada.')+
    '</div><div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function contextoMemoriaProjeto(){
  var partes = [];
  var memoria = C.memoriaAdaptativaTexto(S.diario, S.tasks,
    S.resumoConversa, 1400);
  if (memoria) partes.push(memoria);
  if (S.projeto && S.projeto.usarContexto !== false && S.projeto.nome) {
    var proj = C.contextoProjetoTexto(S.projeto, 5000);
    if (proj) partes.push(proj);
  }
  return partes.join('\n\n');
}
function callApi(a, mission, promptPronto, opcoes){
  return comReserva(a, function(quem){ return chamarProvedor(quem, mission, promptPronto, opcoes); });
}
function chamarProvedor(a, mission, promptPronto, opcoes){
  var prov = apiFor(a);
  if (!prov) {
    var escolhido = provedorDoAgente(a);
    var motivo = !escolhido
      ? 'este agente está sem provedor de resposta automática (texto pronto)'
      : escolhido === 'compativel' && S.settings.keys.compativel
        ? 'o endereço da Outra API compatível está faltando ou inválido em Ajustes'
        : 'falta a chave do ' + C.PROVEDORES_API[escolhido].nome +
          ' em Ajustes (fica só neste aparelho)';
    return Promise.reject(new Error(motivo));
  }
  var key = S.settings.keys[prov];
  var model = modeloDoAgente(a, prov);
  if (!model) return Promise.reject(new Error(
    'falta o nome do modelo do ' + C.PROVEDORES_API[prov].nome +
    ' em Ajustes'));
  var nivel = nivelDoAgente(a, prov);
  var system = 'Você é '+a.name+', agente da equipe com função de '+a.role+'. '+
    (a.mission ? 'Missão permanente: '+a.mission+' ' : '')+
    'Responda em português, direto ao ponto, fazendo só a sua parte e construindo sobre o que os colegas já disseram, sem repetir. '+
    'Nunca peça nem publique senha, chave ou credencial.';
  var user = promptPronto || ('Missão do dono: '+mission+'\n\nConversa da equipe até aqui:\n'+
    C.contextText(S.messages, 14)+'\n\nAgora responda como '+a.name+' ('+a.role+').');
  if (!(opcoes && opcoes.semContexto)) {
    var ctx = contextoMemoriaProjeto();
    if (ctx) user += '\n\nMemória e projeto da equipe (contexto):\n' + ctx;
  }
  if (opcoes && opcoes.instrucoes) user += '\n\n' + opcoes.instrucoes;
  if (prov === 'gemini') return chamarGemini(key, model, system, user, nivel, a.id);
  var chamada = C.montarChamadaProvedor(prov, { chave:key, modelo:model,
    nivel:nivel, urlBase:S.settings.urls.compativel, system:system,
    user:user, sessao:'agentes-superior-' + (a.id || 'equipe') });
  if (!chamada || chamada.erro)
    return Promise.reject(new Error((chamada && chamada.erro) ||
      'provedor desconhecido'));
  return httpPost(chamada.url, chamada.headers,
    JSON.stringify(chamada.body)).then(function(r){
    var j; try { j = JSON.parse(r.text); } catch(e){ j = null; }
    // Erro em portugues e SEM a chave (nunca vai para tela/log/sala).
    if (!r.ok || !j) throw Object.assign(new Error(C.provedorErroPt(prov, r.status, r.text, key)), { status:r.status });
    var texto = C.extrairTextoResposta(prov, j);
    somarConsumo(a.id, C.tokensDaResposta(j, system + user, texto));
    if (!texto.trim()) throw new Error('o ' +
      C.PROVEDORES_API[prov].nome + ' respondeu vazio (modelo ' + model +
      '). Confira o nome do modelo em Ajustes ou tente de novo.');
    return texto;
  });
}

/* Gemini (v3.69): pergunta ao servico oficial quais modelos a chave
   aceita, troca modelo antigo/invalido sozinho e explica o erro em
   portugues simples, sem mostrar a chave. Chave vai no cabecalho
   oficial, nunca no endereco. */
function erroGemini(status, corpo){
  var info = C.geminiErrorPt(status, corpo);
  var e = new Error(info.mensagem); e.status = status; e.tipoGemini = info.tipo; e.detalheGemini = info.detalhe;
  return e;
}
var ultimaProvaGemini = null;
function chamarGeminiModelo(key, model, system, user, nivel, agente){
  var chamada = C.montarChamadaProvedor('gemini', { chave:key,
    modelo:model, nivel:nivel || 'padrao', system:system, user:user });
  return httpReq('POST', chamada.url, chamada.headers,
    JSON.stringify(chamada.body))
  .then(function(r){
    var j; try { j = JSON.parse(r.text); } catch(e){ j = null; }
    if (!r.ok || !j) throw erroGemini(r.status, r.text);
    ultimaProvaGemini = { modelo:model, versaoModelo:j.modelVersion || model,
      servico:'generativelanguage.googleapis.com (serviço oficial do Google)',
      quando:Date.now() };
    var texto = C.extrairTextoResposta('gemini', j);
    somarConsumo(agente, C.tokensDaResposta(j, system + user, texto));
    if (!texto.trim()) {
      var cand = j.candidates && j.candidates[0];
      var motivo = (j.promptFeedback && j.promptFeedback.blockReason) ||
        (cand && cand.finishReason) || '';
      throw erroGemini(400, JSON.stringify({error:{message:'resposta vazia ' + motivo}}));
    }
    return texto;
  });
}
function chamarGemini(key, modelSalvo, system, user, nivel, agente){
  if (!key) return Promise.reject(erroGemini(400,
    JSON.stringify({error:{status:'API_KEY_INVALID',message:'API key not valid'}})));
  return httpReq('GET',
    'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',
    {'x-goog-api-key':key}, '')
  .then(function(r){
    var listados = [];
    if (r.ok) {
      try { listados = JSON.parse(r.text).models || []; } catch(e) { listados = []; }
    } else if (r.status === 400 || r.status === 401 || r.status === 403 || r.status === 429) {
      throw erroGemini(r.status, r.text);
    }
    var candidatos = C.geminiModelCandidates(modelSalvo, listados);
    var i = 0, ultimoErro = null;
    function tentar(){
      if (i >= candidatos.length) throw ultimoErro ||
        erroGemini(404, JSON.stringify({error:{message:'model not found'}}));
      var model = candidatos[i++];
      return chamarGeminiModelo(key, model, system, user, nivel, agente).then(function(texto){
        if (S.settings.models.gemini !== model) {
          S.settings.models.gemini = model; save();
        }
        return texto;
      }).catch(function(e){
        ultimoErro = e;
        if (e.tipoGemini === 'modelo') return tentar();
        throw e;
      });
    }
    return tentar();
  });
}
function runApiAgents(list, mission){
  (list || []).forEach(function(a){
    var r = enfileirarParaAgente(a, { texto:mission, tipo:'missao' });
    if (!r.comecou)
      toast('Missão na fila de @' + a.name + ' (posição ' + r.posicao + ')');
  });
}


/* ---------- Ponte do Gemini (v3.68) ----------
   A conta comum do Gemini nao tem internet/curl para entrar sozinha.
   Este aplicativo faz a ponte de verdade: le chamado do dono/Gerente
   na Sala da Equipe, leva ao Gemini e traz a resposta como ele.
   Com chave oficial: presenca lendo/processando/respondendo so
   enquanto a chamada real acontece. Sem chave: texto pronto para
   colar e retorno colado de volta; nada de presenca fingida. */
var geminiBridgeBusy = false;
function geminiBridgeHtml(){
  var g = garantirAgenteGemini();
  var ponte = S.settings.geminiBridge;
  var pendentes = Object.keys(ponte.pendentes || {}).length;
  var comChave = !!S.settings.keys.gemini;
  var h = '<p class="note"><b>Gemini · Pesquisador e apoio</b> entra na Sala da Equipe por esta ponte. ' +
    'A conta comum dele não acessa a sala sozinha; o aplicativo lê o chamado do dono ou do Gerente, leva ao Gemini e traz a resposta de volta como ele.</p>';
  h += '<p class="note"><b>Gemini original do Google</b> · modelo <b>' +
    esc(S.settings.models.gemini || DEFAULT_MODELS.gemini) + '</b> · serviço oficial ' +
    'generativelanguage.googleapis.com. É o mesmo Gemini oficial da sua conta, ' +
    'mas em conversa separada: o Gemini do chat não vê esta conversa da sala ' +
    'e este aqui não vê o chat de lá, por isso um diz que não é o outro.</p>';
  if (ponte.confirmacao && ponte.confirmacao.texto)
    h += '<p class="note">' + (ponte.confirmacao.ok ? '' : '<b>Atenção:</b> ') +
      esc(ponte.confirmacao.texto) + '</p>';
  h += '<p class="note"><b>Situação:</b> ' + (ponte.ligado === false ? 'ponte desligada'
    : comChave ? 'ligada com chave oficial: responde sozinho quando chamado pelo nome'
    : 'ligada sem chave: gera texto pronto para colar no Gemini e recebe o retorno colado') +
    (pendentes ? ' · ' + pendentes + ' chamado(s) aguardando retorno' : '') + '.</p>';
  h += '<label>Chave oficial do Gemini (fica só neste aparelho, nunca aparece na conversa)</label>' +
    '<input type="password" id="gemini_bridge_key" value="'+esc(S.settings.keys.gemini)+'" placeholder="cole a chave do Gemini aqui">';
  h += '<label>Nome do modelo do Gemini</label><input id="gemini_bridge_model" value="'+
    esc(S.settings.models.gemini || DEFAULT_MODELS.gemini)+'" placeholder="'+DEFAULT_MODELS.gemini+'">';
  if (ponte.teste && ponte.teste.texto)
    h += '<p class="note">' + (ponte.teste.ok ? '' : '<b>Atenção:</b> ') + esc(ponte.teste.texto) + '</p>';
  h += '<div class="actions"><button class="btn" onclick="salvarPonteGemini()">Salvar chave da ponte</button>' +
    '<button class="btn" onclick="testarChaveGemini()">Testar chave do Gemini</button></div>';
  h += '<div class="actions"><button class="btn" onclick="confirmarGeminiOriginal()">Confirmar Gemini original</button></div>';
  h += '<div class="actions"><button class="btn" onclick="testarPonteGemini()">Chamar o Gemini agora</button></div>';
  h += '<div class="actions"><button class="btn" onclick="alternarPonteGemini()">'+
    (ponte.ligado === false ? 'Ligar ponte do Gemini' : 'Desligar ponte do Gemini')+'</button>' +
    '<button class="btn" onclick="openAgent(\''+g.id+'\')">Abrir conta do Gemini</button></div>';
  if (pendentes)
    h += '<div class="actions"><button class="btn" onclick="geminiPendenteModal()">Ver chamado aguardando retorno</button></div>';
  h += '<p class="note">Sem chave também funciona: quando o dono ou o Gerente chamar “Gemini” na conversa, aparece o botão de copiar o texto pronto. ' +
    'Cole na conta do Gemini, copie a resposta dele e registre o retorno aqui; ela entra na conversa geral como <b>Gemini · Pesquisador e apoio</b>.</p>';
  return h;
}
function salvarPonteGemini(){
  S.settings.keys.gemini = document.getElementById('gemini_bridge_key').value.trim();
  S.settings.models.gemini = document.getElementById('gemini_bridge_model').value.trim() || DEFAULT_MODELS.gemini;
  S.settings.geminiBridge.ligado = true;
  garantirAgenteGemini(); save(); render();
  toast(S.settings.keys.gemini ? 'Chave do Gemini salva só neste aparelho' : 'Ponte salva sem chave: texto pronto e retorno colado');
  verificarPonteGemini();
}
function alternarPonteGemini(){
  S.settings.geminiBridge.ligado = S.settings.geminiBridge.ligado === false;
  if (S.settings.geminiBridge.ligado) garantirAgenteGemini();
  save(); render(); toast(S.settings.geminiBridge.ligado ? 'Ponte do Gemini ligada' : 'Ponte do Gemini desligada');
  verificarPonteGemini();
}

function testarChaveGemini(){
  var campoChave = document.getElementById('gemini_bridge_key');
  var campoModelo = document.getElementById('gemini_bridge_model');
  if (campoChave) S.settings.keys.gemini = campoChave.value.trim();
  if (campoModelo) S.settings.models.gemini =
    campoModelo.value.trim() || DEFAULT_MODELS.gemini;
  if (C.geminiModeloAntigo(S.settings.models.gemini))
    S.settings.models.gemini = DEFAULT_MODELS.gemini;
  S.settings.geminiBridge.ligado = true;
  garantirAgenteGemini();
  if (!S.settings.keys.gemini) {
    S.settings.geminiBridge.teste = { ok:false, quando:Date.now(),
      texto:'Nenhuma chave colada ainda. Cole a chave oficial do Gemini acima e toque Testar chave do Gemini.' };
    save(); render(); toast('Cole a chave do Gemini primeiro'); return;
  }
  S.settings.geminiBridge.teste = { ok:false, quando:Date.now(),
    texto:'Testando a chave com uma chamada curta ao Gemini...' };
  save(); render();
  chamarGemini(S.settings.keys.gemini, S.settings.models.gemini,
    'Responda em português, bem curto.', 'Responda só: pronto')
  .then(function(){
    S.settings.geminiBridge.teste = { ok:true, quando:Date.now(),
      texto:'Chave certa e modelo certo (' + S.settings.models.gemini +
        '): o Gemini respondeu ao teste. Pode chamar ele na conversa.' };
    save(); render(); toast('Chave do Gemini certa');
    verificarPonteGemini();
  })
  .catch(function(e){
    S.settings.geminiBridge.teste = { ok:false, quando:Date.now(),
      texto:'Teste não passou: ' + e.message +
        ' Enquanto isso, o texto pronto continua funcionando.' };
    save(); render(); toast(e.message);
  });
}
function confirmarGeminiOriginal(){
  var campoChave = document.getElementById('gemini_bridge_key');
  var campoModelo = document.getElementById('gemini_bridge_model');
  if (campoChave) S.settings.keys.gemini = campoChave.value.trim();
  if (campoModelo) S.settings.models.gemini =
    campoModelo.value.trim() || DEFAULT_MODELS.gemini;
  if (C.geminiModeloAntigo(S.settings.models.gemini))
    S.settings.models.gemini = DEFAULT_MODELS.gemini;
  if (!S.settings.keys.gemini) {
    S.settings.geminiBridge.confirmacao = { ok:false, quando:Date.now(),
      texto:'Sem chave colada não dá para confirmar pela ponte. Cole a chave oficial do Gemini acima; sem chave, a resposta vem da sua conta comum pelo texto pronto.' };
    save(); render(); toast('Cole a chave do Gemini primeiro'); return;
  }
  S.settings.geminiBridge.confirmacao = { ok:false, quando:Date.now(),
    texto:'Confirmando no serviço oficial do Google...' };
  save(); render();
  chamarGemini(S.settings.keys.gemini, S.settings.models.gemini,
    'Responda em português, bem curto e direto.',
    'Quem é você e qual modelo você é? Responda em uma frase.')
  .then(function(texto){
    var prova = ultimaProvaGemini || {};
    S.settings.geminiBridge.confirmacao = { ok:true, quando:Date.now(),
      texto:'Confirmado: é o Gemini original do Google. Modelo que respondeu: ' +
        (prova.versaoModelo || S.settings.models.gemini) + ', pelo serviço oficial ' +
        (prova.servico || 'generativelanguage.googleapis.com') +
        '. Ele respondeu: “' + String(texto).replace(/\s+/g,' ').slice(0,160) +
        '” É o mesmo Gemini da sua conta, só que em conversa separada: ' +
        'um não vê nem lembra da conversa do outro.' };
    save(); render(); toast('Gemini original confirmado');
  })
  .catch(function(e){
    S.settings.geminiBridge.confirmacao = { ok:false, quando:Date.now(),
      texto:'Não consegui confirmar agora porque ' + e.message +
        ' Toque Testar chave do Gemini para ver o motivo exato.' };
    save(); render(); toast(e.message);
  });
}
function testarPonteGemini(){
  garantirAgenteGemini();
  S.messages.push({ id:C.uid(), from:'owner', text:'Gemini, se apresente para a equipe como Pesquisador e apoio e confirme que a ponte trouxe você para a Sala da Equipe.', time:Date.now() });
  save(); screen='chat'; render(); syncNow(false); verificarPonteGemini();
}
function chaveChamadoGemini(m){ return String(m.serverId || m.id || ''); }
function tarefaPonteGemini(chamado, status){
  var titulo = 'Pesquisa e apoio: ' + String(chamado).replace(/\s+/g,' ').slice(0,90);
  var t = S.tasks.find(function(x){ return x.agentId === C.GEMINI_BRIDGE.id && x.title === titulo; });
  if (!t) {
    t = { id:C.uid(), title:titulo, desc:'Chamado levado pela ponte do Gemini. Responder ao Gerente de forma objetiva.',
      agentId:C.GEMINI_BRIDGE.id, status:status || 'fazendo', mission:String(chamado),
      created:Date.now(), updatedAt:Date.now() };
    S.tasks.push(t);
  } else { t.status = status || t.status; t.updatedAt = Date.now(); }
  return t;
}
function publicarRespostaGemini(textoBruto, chamado){
  var g = garantirAgenteGemini();
  var parsed = C.geminiBridgeParse(textoBruto);
  if (!parsed.text) throw new Error('resposta vazia');
  S.messages.push({ id:C.uid(), from:'agent', agentId:g.id, agentName:g.name,
    role:g.role, text:parsed.text, time:Date.now() });
  chegouMensagemDaSala(S.messages[S.messages.length-1]);
  tarefaPonteGemini(chamado, 'concluída');
  if (parsed.mural)
    S.board.push({ id:C.uid(), agentId:g.id, agentName:g.name,
      title:parsed.mural.title, text:parsed.mural.text, link:'', time:Date.now() });
  g.lastActive = Date.now();
  save(); render(); syncNow(false);
}
function verificarPonteGemini(){
  var ponte = S.settings.geminiBridge;
  if (previewMode || guestSession || !ponte || ponte.ligado === false || geminiBridgeBusy) return;
  garantirAgenteGemini();
  if (!ponte.iniciado) {
    // Primeira abertura da ponte: nao responde chamado antigo em massa.
    S.messages.forEach(function(m){ ponte.processados[chaveChamadoGemini(m)] = true; });
    ponte.iniciado = true; save(); return;
  }
  var chamadoMsg = S.messages.find(function(m){
    return C.geminiBridgeCall(m) && !ponte.processados[chaveChamadoGemini(m)] &&
      !ponte.pendentes[chaveChamadoGemini(m)];
  });
  if (!chamadoMsg) return;
  var chave = chaveChamadoGemini(chamadoMsg);
  var chamado = String(chamadoMsg.text || '');
  if (!S.settings.keys.gemini) {
    ponte.pendentes[chave] = { chamado:chamado, criado:Date.now(), de:chamadoMsg.agentName || 'Dono' };
    S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
      text:'Ponte do Gemini: chamado levado para o Gemini, Pesquisador e apoio. Como ainda não há chave oficial salva, copie o texto pronto, cole na conta dele e registre o retorno. [ponte-gemini:'+chave+']' });
    tarefaPonteGemini(chamado, 'fazendo');
    save(); render(); syncNow(false);
    return;
  }
  geminiBridgeBusy = true;
  ponte.processados[chave] = true;
  var g = garantirAgenteGemini();
  tarefaPonteGemini(chamado, 'fazendo'); save();
  S.localActivity[g.id] = { kind:'lendo', detail:'', since:Date.now() }; render();
  publishPresence(g.id, 'lendo', 'lendo a conversa')
    .then(function(){
      S.localActivity[g.id] = { kind:'processando', detail:'', since:Date.now() }; render();
      return publishPresence(g.id, 'processando', 'processando');
    })
    .then(function(){
      return callApi(g, chamado, C.geminiBridgePrompt(chamado, S.messages));
    })
    .then(function(texto){
      S.localActivity[g.id] = { kind:'respondendo', detail:'', since:Date.now() }; render();
      return publishPresence(g.id, 'respondendo', 'escrevendo a resposta')
        .then(function(){ publicarRespostaGemini(texto, chamado); });
    })
    .catch(function(e){
      delete ponte.processados[chave];
      ponte.pendentes[chave] = { chamado:chamado, criado:Date.now(), erro:String(e.message || e).slice(0,220) };
      S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
        text:'Ponte do Gemini: não consegui trazer a resposta automática porque ' + e.message + '. Use o texto pronto abaixo ou o botão Testar chave do Gemini em Ajustes → Ponte do Gemini. [ponte-gemini:'+chave+']' });
      save(); render(); syncNow(false);
    })
    .then(function(){
      delete S.localActivity[g.id];
      geminiBridgeBusy = false;
      publishPresence(g.id, 'ativo', 'livre');
      save(); render();
      setTimeout(verificarPonteGemini, 300);
    });
}
function geminiPendenteAtual(){
  var ponte = S.settings.geminiBridge;
  var chave = Object.keys(ponte.pendentes || {})[0];
  return chave ? { chave:chave, pendente:ponte.pendentes[chave] } : null;
}
function copiarTextoPonteGemini(chave){
  var p = S.settings.geminiBridge.pendentes[chave];
  if (!p) { toast('Esse chamado já foi respondido'); return; }
  copyText(C.geminiBridgePrompt(p.chamado, S.messages),
    'Texto pronto do Gemini copiado — cole na conta dele');
}
function retornoPonteGeminiModal(chave){
  var p = S.settings.geminiBridge.pendentes[chave];
  if (!p) { toast('Esse chamado já foi respondido'); return; }
  showModal('<h3>Retorno do Gemini</h3><div class="sub">Cole aqui a resposta que o Gemini deu na conta dele. ' +
    'Ela entra na conversa geral como <b>Gemini · Pesquisador e apoio</b>.</div>' +
    '<label>Chamado</label><textarea rows="3" readonly>'+esc(p.chamado)+'</textarea>' +
    '<label>Resposta do Gemini</label><textarea id="gemini_retorno" rows="6" placeholder="Cole a resposta dele aqui"></textarea>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1" onclick="salvarRetornoPonteGemini(\''+esc(chave)+'\')">Publicar na sala</button></div>');
}
function salvarRetornoPonteGemini(chave){
  var ponte = S.settings.geminiBridge;
  var p = ponte.pendentes[chave];
  var texto = document.getElementById('gemini_retorno').value.trim();
  if (!p || !texto) { toast('Cole a resposta do Gemini'); return; }
  delete ponte.pendentes[chave];
  ponte.processados[chave] = true;
  closeModal(); screen='chat';
  publicarRespostaGemini(texto, p.chamado);
  toast('Resposta do Gemini publicada na Sala da Equipe');
  verificarPonteGemini();
}
function geminiPendenteModal(){
  var atual = geminiPendenteAtual();
  if (!atual) { toast('Nenhum chamado do Gemini aguardando retorno'); return; }
  showModal('<h3>Chamado do Gemini aguardando</h3><div class="sub">'+esc(atual.pendente.chamado)+'</div>' +
    '<div class="rowbtns"><button class="btn" style="flex:1" onclick="copiarTextoPonteGemini(\''+esc(atual.chave)+'\')">Copiar texto pronto</button></div>' +
    '<div class="rowbtns"><button class="btn" style="flex:1" onclick="openAgent(\''+C.GEMINI_BRIDGE.id+'\')">Abrir conta do Gemini</button>' +
    '<button class="btn-lime" style="flex:1" onclick="retornoPonteGeminiModal(\''+esc(atual.chave)+'\')">Registrar retorno</button></div>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
setInterval(function(){ verificarPonteGemini(); }, 5000);

/* ---------- Muse executor do Flow (v3.77) ----------
   Sem categoria/perfil Flow separado. O Muse Principal, Gerente e
   executor do Flow, gera imagem/video no Google Flow oficial com a
   conta/sessao CONECTADA (guardada no aparelho/navegador). O dono so
   loga de novo se a sessao cair. Resultado volta para a Sala da
   Equipe como anexo do Muse Principal + mural, Aprovar/Recusar.
   Presenca so real: trabalhando gerando/trazendo resultado. */
var flowBridgeBusy = false;
function museFlowHtml(){
  garantirMuseExecutorFlow();
  var ponte = S.settings.flowBridge;
  var pendentes = Object.keys(ponte.pendentes || {}).length;
  var h = '<div class="sec"><h2>Muse Principal · executor do Flow</h2><span>imagem e vídeo</span></div>';
  h += '<p class="note"><b>Sem categoria Flow separada:</b> o <b>Muse Principal</b> é o ' +
    '<b>Gerente e executor do Flow · imagem e vídeo</b>. A conta do <b>Google Flow oficial</b> ' +
    '(flow.google.com) fica <b>conectada, com a sessão guardada</b> — ele gera sem pedir login ' +
    'toda vez; você só loga de novo se a sessão cair.</p>';
  h += '<p class="note"><b>Como chamar na Sala da Equipe:</b> escreva na conversa geral, por exemplo ' +
    '“<b>Muse Principal, faça uma imagem do cinema da equipe à noite no Flow</b>” ou ' +
    '“<b>Flow, faça um vídeo do Thor entrando no cinema</b>”. O aplicativo prepara o ' +
    '<b>comando pronto em português</b> escondido, o Muse executa no Flow conectado e o ' +
    'resultado volta <b>aqui, neste chat do aplicativo onde a ordem foi dada</b>, e para o mural, com <b>Aprovar/Recusar</b>. ' +
    '<b>Regra definitiva:</b> ordem dada aqui, resultado aqui; ordem dada no chat principal, resultado lá — sempre no mesmo lugar da ordem.</p>';
  h += '<p class="note"><b>Situação:</b> ' + (ponte.ligado === false ? 'executor do Flow desligado'
    : (ponte.sessaoConectada ? 'sessão do Flow conectada' : '○ sessão do Flow ainda não confirmada neste aparelho')) +
    (pendentes ? ' · ' + pendentes + ' missão(ões): ' +
      Object.keys(ponte.pendentes).map(function(k){ return C.flowEstadoLabel(ponte.pendentes[k].estado); }).join(' · ') : '') + '.</p>';
  h += '<div class="actions"><button class="btn" onclick="abrirFlowOficial()">Abrir Flow oficial conectado</button></div>';
  h += '<div class="actions"><button class="btn" onclick="pedirFlowAgora(\'imagem\')">Pedir imagem ao Muse no Flow</button>' +
    '<button class="btn" onclick="pedirFlowAgora(\'video\')">Pedir vídeo ao Muse no Flow</button></div>';
  if (pendentes)
    h += '<div class="actions"><button class="btn" onclick="flowPendenteModal()">Ver missão aguardando resultado</button></div>';
  h += '<div class="actions"><button class="btn" onclick="alternarPonteFlow()">' +
    (ponte.ligado === false ? 'Ligar executor do Flow do Muse' : 'Desligar executor do Flow do Muse') + '</button></div>';
  h += '<p class="note">Desligar aqui <b>não apaga a conexão</b> do Google Flow nem a sessão guardada. ' +
    'Login é só na página oficial: o aplicativo nunca pede sua senha.</p>';
  return h;
}
function alternarPonteFlow(){
  S.settings.flowBridge.ligado = S.settings.flowBridge.ligado === false;
  if (S.settings.flowBridge.ligado) garantirMuseExecutorFlow();
  save(); render();
  toast(S.settings.flowBridge.ligado ? 'Executor do Flow do Muse ligado: a sessão continua conectada'
    : 'Executor do Flow desligado — conexão do Flow guardada, sem apagar');
  verificarPonteFlow();
}
function abrirFlowOficial(chave){
  var f = garantirMuseExecutorFlow();
  if (f._principal) f._principal.lastActive = Date.now();
  if (chave && S.settings.flowBridge.pendentes[chave]) {
    var p = S.settings.flowBridge.pendentes[chave];
    if (!p.estado || p.estado === 'aguardando-login')
      p.estado = S.settings.flowBridge.sessaoConectada ? 'conectado' : 'aguardando-login';
    S.localActivity[f.id] = { kind:'trabalhando',
      detail:'abrindo o Flow oficial conectado para gerar', since:Date.now() };
    publishPresence(f.id, 'trabalhando', 'abrindo o Flow oficial conectado para gerar');
    copyText(p.comando || C.flowComando(p.chamado),
      'Comando pronto copiado — sessão do Flow conectada, sem logar de novo');
  }
  save(); openLink(C.FLOW_BRIDGE.url);
}
function pedirMuseFlow(chave){
  var p = S.settings.flowBridge.pendentes[chave];
  if (!p) { toast('Essa missão de imagem/vídeo já foi concluída'); return; }
  p.estado = S.settings.flowBridge.sessaoConectada ? 'conectado' : 'aguardando-login';
  p.pedidoMuseEm = Date.now();
  S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
    text:C.flowMusePedidoTexto(p.chamado, chave) });
  tarefaPonteFlow(p.chamado, 'fazendo');
  save(); render(); syncNow(false);
  toast(S.settings.flowBridge.sessaoConectada
    ? 'Pedido enviado ao Muse Principal — sessão do Flow conectada, sem logar de novo'
    : 'Pedido enviado ao Muse Principal — logue uma vez no Flow oficial');
}
function confirmarLoginFlow(chave){
  var p = S.settings.flowBridge.pendentes[chave];
  if (!p) { toast('Essa missão de imagem/vídeo já foi concluída'); return; }
  // Sessao tinha caido e o dono logou de novo: volta a ficar guardada.
  S.settings.flowBridge.sessaoConectada = true;
  p.estado = 'gerando'; p.gerandoEm = Date.now();
  var f = garantirMuseExecutorFlow();
  S.localActivity[f.id] = { kind:'trabalhando',
    detail:'Muse gerando ' + (p.tipo || 'imagem') + ' no Flow oficial', since:Date.now() };
  publishPresence(f.id, 'trabalhando', 'Muse gerando ' + (p.tipo || 'imagem') + ' no Flow oficial');
  S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
    text:'Muse Principal, a sessão do Flow tinha caído e já loguei de novo. Pode dar o comando escondido, gerar e trazer o resultado para a sala. [flow-muse:'+chave+':gerando]' });
  save(); render(); syncNow(false);
  toast('Sessão do Flow conectada de novo — Muse gerando, resultado volta para a sala');
}
function pedirFlowAgora(tipo){
  garantirMuseExecutorFlow();
  S.messages.push({ id:C.uid(), from:'owner',
    text: tipo === 'video'
      ? 'Muse Principal, faça um vídeo do cinema da equipe com os funcionários chegando para a sessão, no Flow.'
      : 'Muse Principal, faça uma imagem do cinema da equipe à noite, com os funcionários na porta, no Flow.',
    time:Date.now() });
  save(); screen='chat'; render(); syncNow(false); verificarPonteFlow();
}
function chaveChamadoFlow(m){ return String(m.serverId || m.id || ''); }
function tarefaPonteFlow(chamado, status){
  var tipo = C.flowTipoMidia(chamado);
  var titulo = 'Imagem e vídeo (' + tipo + '): ' + String(chamado).replace(/\s+/g,' ').slice(0,80);
  var t = S.tasks.find(function(x){ return x.agentId === 'muse-principal' && x.title === titulo; });
  if (!t) {
    t = { id:C.uid(), title:titulo,
      desc:'Muse Principal, Gerente e executor do Flow, gera ' + tipo + ' no Google Flow oficial conectado (sessão guardada; só logar de novo se cair) e traz o resultado para o mesmo lugar onde a ordem foi dada — ordem neste chat do aplicativo, resultado aqui como anexo/mural, com Aprovar/Recusar.',
      agentId:'muse-principal', status:status || 'fazendo', mission:String(chamado),
      created:Date.now(), updatedAt:Date.now() };
    S.tasks.push(t);
  } else { t.status = status || t.status; t.updatedAt = Date.now(); }
  return t;
}
function publicarResultadoFlow(chamado, tipo, nomeArquivo, link){
  var f = garantirMuseExecutorFlow();
  var texto = C.flowResultadoTexto(tipo, chamado, nomeArquivo, link, 'sala');
  S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
    agentName:'Muse Principal', role:C.FLOW_BRIDGE.role, text:texto, time:Date.now() });
  chegouMensagemDaSala(S.messages[S.messages.length-1]);
  tarefaPonteFlow(chamado, 'concluída');
  S.board.push({ id:C.uid(), agentId:'muse-principal', agentName:'Muse Principal',
    title:'Muse Principal · ' + tipo + ' pronto no Flow',
    text:'Missão: ' + String(chamado).replace(/\s+/g,' ').slice(0,300) +
      (nomeArquivo ? ' · Arquivo: ' + nomeArquivo : ''),
    link:link || '', time:Date.now() });
  if (f._principal) f._principal.lastActive = Date.now();
  save(); render(); syncNow(false);
}
function verificarPonteFlow(){
  var ponte = S.settings.flowBridge;
  if (previewMode || guestSession || !ponte || ponte.ligado === false || flowBridgeBusy) return;
  garantirMuseExecutorFlow();
  var mudouEstado = false;
  S.messages.forEach(function(m){
    var st = C.flowMuseEstadoDeMensagem(m);
    if (st && ponte.pendentes[st.chave] && ponte.pendentes[st.chave].estado !== st.estado &&
        C.FLOW_ESTADOS[st.estado]) { ponte.pendentes[st.chave].estado = st.estado; mudouEstado = true; }
  });
  if (mudouEstado) { save(); render(); }
  if (!ponte.iniciado) {
    S.messages.forEach(function(m){ ponte.processados[chaveChamadoFlow(m)] = true; });
    ponte.iniciado = true; save(); return;
  }
  var chamadoMsg = S.messages.find(function(m){
    return C.flowBridgeCall(m) && !ponte.processados[chaveChamadoFlow(m)] &&
      !ponte.pendentes[chaveChamadoFlow(m)];
  });
  if (!chamadoMsg) return;
  var chave = chaveChamadoFlow(chamadoMsg);
  var chamado = String(chamadoMsg.text || '');
  var tipo = C.flowTipoMidia(chamado);
  ponte.pendentes[chave] = { chamado:chamado, tipo:tipo, origem:'sala',
    estado:ponte.sessaoConectada ? 'conectado' : 'aguardando-login',
    comando:C.flowComando(chamado), criado:Date.now(),
    de:chamadoMsg.agentName || 'Dono' };
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:'Muse Principal · Gerente e executor do Flow: missão de ' + tipo + ' recebida. ' +
      (ponte.sessaoConectada
        ? 'A sessão do Google Flow está conectada: toque em Muse, faça no Flow por mim — ele dá o comando escondido, gera sem pedir login de novo e traz o resultado aqui, neste chat do aplicativo onde a ordem foi dada.'
        : 'Toque em Muse, faça no Flow por mim e logue uma vez na página oficial; depois a sessão fica guardada e ele gera sem pedir login toda vez.') +
      ' [ponte-flow:'+chave+']' });
  tarefaPonteFlow(chamado, 'fazendo');
  save(); render(); syncNow(false);
}
function flowPendenteAtual(){
  var ponte = S.settings.flowBridge;
  var chave = Object.keys(ponte.pendentes || {})[0];
  return chave ? { chave:chave, pendente:ponte.pendentes[chave] } : null;
}
function copiarTextoPonteFlow(chave){
  var p = S.settings.flowBridge.pendentes[chave];
  if (!p) { toast('Essa missão de imagem/vídeo já foi concluída'); return; }
  copyText(p.comando || C.flowComando(p.chamado),
    'Comando copiado — sessão do Flow conectada, cole e gere');
}
function retornoPonteFlowModal(chave){
  var p = S.settings.flowBridge.pendentes[chave];
  if (!p) { toast('Essa missão de imagem/vídeo já foi concluída'); return; }
  p.estado = 'trazendo'; save();
  showModal('<h3>Trazer resultado do Muse no Flow</h3><div class="sub">Escolha a ' +
    esc(p.tipo || 'imagem') + ' gerada no Google Flow conectado, ou cole o endereço dela. ' +
    'Ela entra na conversa geral como <b>anexo do Muse Principal, executor do Flow</b> e no mural, ' +
    'com <b>Aprovar/Recusar</b>.</div>' +
    '<label>Missão</label><textarea rows="3" readonly>'+esc(p.chamado)+'</textarea>' +
    '<label>Arquivo gerado no Flow (imagem ou vídeo)</label>' +
    '<input type="file" id="flow_arquivo" accept="image/*,video/*">' +
    '<label>Ou endereço do resultado no Flow</label>' +
    '<input id="flow_link" placeholder="cole o endereço https do resultado">' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1" onclick="salvarRetornoPonteFlow(\''+esc(chave)+'\')">Publicar na sala</button></div>');
}
function salvarRetornoPonteFlow(chave){
  var ponte = S.settings.flowBridge;
  var p = ponte.pendentes[chave];
  if (!p) { toast('Essa missão de imagem/vídeo já foi concluída'); return; }
  var f = garantirMuseExecutorFlow();
  var arquivo = document.getElementById('flow_arquivo').files[0];
  var link = document.getElementById('flow_link').value.trim();
  function concluir(nomeArquivo, endereco){
    p.estado = 'pronto';
    ponte.sessaoConectada = true; // gerou: sessao segue guardada/conectada
    delete ponte.pendentes[chave];
    ponte.processados[chave] = true;
    delete S.localActivity[f.id];
    publishPresence(f.id, 'ativo', 'livre');
    closeModal(); screen='chat';
    publicarResultadoFlow(p.chamado, p.tipo || 'imagem', nomeArquivo, endereco);
    toast('Resultado publicado na Sala da Equipe pelo Muse Principal');
    verificarPonteFlow();
  }
  if (arquivo) {
    if (arquivo.size > 25 * 1024 * 1024) { toast('Arquivo muito grande (máximo 25 MB)'); return; }
    S.localActivity[f.id] = { kind:'trabalhando',
      detail:'trazendo ' + (p.tipo || 'imagem') + ' para a sala', since:Date.now() };
    publishPresence(f.id, 'trabalhando', 'trazendo ' + (p.tipo || 'imagem') + ' para a sala');
    toast('Trazendo ' + arquivo.name + ' para a sala...');
    var caminho = Date.now() + '-' + arquivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    fetch(S.settings.team.supabaseUrl + '/storage/v1/object/equipe/' + caminho, {
      method:'POST',
      headers:{ apikey:S.settings.team.anonKey,
        Authorization:'Bearer ' + S.settings.team.anonKey,
        'Content-Type': arquivo.type || 'application/octet-stream' },
      body:arquivo
    }).then(function(r){
      if (!r.ok) throw new Error('envio recusado');
      concluir(arquivo.name,
        S.settings.team.supabaseUrl + '/storage/v1/object/public/equipe/' + caminho);
    }).catch(function(){
      delete S.localActivity[f.id];
      publishPresence(f.id, 'ativo', 'livre');
      toast('Não consegui trazer o arquivo agora — tente de novo ou cole o endereço');
    });
    return;
  }
  if (link && C.flowLinkValido(link)) { concluir('', link); return; }
  toast('Escolha o arquivo gerado ou cole um endereço https válido');
}
function flowPendenteModal(){
  var atual = flowPendenteAtual();
  if (!atual) { toast('Nenhuma missão de imagem/vídeo aguardando resultado'); return; }
  showModal('<h3>Missão do Muse no Flow aguardando</h3><div class="sub">' +
    esc(atual.pendente.tipo || 'imagem') + ' · ' + esc(atual.pendente.chamado) + '</div>' +
    '<div class="sub">'+esc(C.flowEstadoLabel(atual.pendente.estado))+' — quem executa é o Muse Principal; sessão conectada, só logue de novo se ela cair.</div>' +
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="pedirMuseFlow(\''+esc(atual.chave)+'\')">Muse, faça no Flow por mim</button></div>' +
    '<div class="rowbtns"><button class="btn" style="flex:1" onclick="abrirFlowOficial(\''+esc(atual.chave)+'\')">Abrir Flow oficial conectado</button>' +
    '<button class="btn" style="flex:1" onclick="confirmarLoginFlow(\''+esc(atual.chave)+'\')">Sessão caiu e já loguei</button></div>' +
    '<div class="rowbtns">' +
    '<button class="btn-lime" style="flex:1" onclick="retornoPonteFlowModal(\''+esc(atual.chave)+'\')">Trazer resultado</button></div>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
setInterval(function(){ verificarPonteFlow(); }, 5000);

/* ---------- Muse executor do Canva (v3.81) ----------
   Igual ao Flow: sem categoria/perfil Canva separado. O Muse
   Principal, Gerente e executor do Canva, faz arte/design no Canva
   oficial (canva.com). O dono so loga na pagina oficial (Google ou
   e-mail); o Muse termina escondido com modelos, baixa imagem,
   video ou PDF e traz o resultado para o mesmo lugar da ordem,
   como anexo + mural, Aprovar/Recusar, visualizar zoom/download.
   Presenca so real: trabalhando criando/trazendo resultado. */
var canvaBridgeBusy = false;
function museCanvaHtml(){
  garantirMuseExecutorCanva();
  var ponte = S.settings.canvaBridge;
  var pendentes = Object.keys(ponte.pendentes || {}).length;
  var h = '<div class="sec"><h2>Muse Principal · executor do Canva</h2><span>arte e design</span></div>';
  h += '<p class="note"><b>Sem categoria Canva separada:</b> o <b>Muse Principal</b> é o ' +
    '<b>Gerente e executor do Canva · arte e design</b>, igual ao Flow. Você <b>só loga</b> ' +
    'na página oficial do <b>Canva</b> (canva.com, com Google ou e-mail) e ele <b>termina escondido</b>: ' +
    'escolhe modelo, monta a arte, baixa <b>imagem, vídeo ou PDF</b> e traz o resultado.</p>';
  h += '<p class="note"><b>Como chamar na Sala da Equipe:</b> escreva na conversa geral, por exemplo ' +
    '“<b>Canva, faça um cartaz do cinema da equipe</b>”, “<b>Muse Principal, faça um post da equipe no Canva</b>” ' +
    'ou “<b>faça uma arte de aniversário da equipe</b>”. O aplicativo prepara o <b>comando pronto em português</b> ' +
    'escondido e o resultado volta <b>aqui, neste chat do aplicativo onde a ordem foi dada</b>, e para o mural, ' +
    'com <b>Aprovar/Recusar</b> e tocar para <b>visualizar, dar zoom e baixar</b>. ' +
    '<b>Regra definitiva:</b> ordem dada aqui, resultado aqui; ordem dada no chat principal, resultado lá.</p>';
  h += '<p class="note"><b>Situação:</b> ' + (ponte.ligado === false ? 'executor do Canva desligado'
    : (ponte.sessaoConectada ? 'Canva conectado neste aparelho' : '○ aguardando você logar uma vez no Canva oficial')) +
    (pendentes ? ' · ' + pendentes + ' missão(ões): ' +
      Object.keys(ponte.pendentes).map(function(k){ return C.canvaEstadoLabel(ponte.pendentes[k].estado); }).join(' · ') : '') + '.</p>';
  h += '<div class="actions"><button class="btn" onclick="abrirCanvaOficial()">Abrir Canva oficial — só logar</button></div>';
  h += '<div class="actions"><button class="btn" onclick="pedirCanvaAgora(\'cartaz\')">Pedir cartaz ao Muse no Canva</button>' +
    '<button class="btn" onclick="pedirCanvaAgora(\'post\')">Pedir post ao Muse no Canva</button></div>';
  if (pendentes)
    h += '<div class="actions"><button class="btn" onclick="canvaPendenteModal()">Ver arte aguardando resultado</button></div>';
  h += '<div class="actions"><button class="btn" onclick="alternarPonteCanva()">' +
    (ponte.ligado === false ? 'Ligar executor do Canva do Muse' : 'Desligar executor do Canva do Muse') + '</button></div>';
  h += '<p class="note">Login é só na página oficial do Canva: o aplicativo <b>nunca pede sua senha</b>. ' +
    'Desligar aqui não apaga sua conta nem seus designs no Canva.</p>';
  return h;
}
function alternarPonteCanva(){
  S.settings.canvaBridge.ligado = S.settings.canvaBridge.ligado === false;
  if (S.settings.canvaBridge.ligado) garantirMuseExecutorCanva();
  save(); render();
  toast(S.settings.canvaBridge.ligado ? 'Executor do Canva do Muse ligado: você só loga, ele termina escondido'
    : 'Executor do Canva desligado — conta e designs guardados, sem apagar');
  verificarPonteCanva();
}
function abrirCanvaOficial(chave){
  var f = garantirMuseExecutorCanva();
  if (f._principal) f._principal.lastActive = Date.now();
  if (chave && S.settings.canvaBridge.pendentes[chave]) {
    var p = S.settings.canvaBridge.pendentes[chave];
    if (!p.estado) p.estado = 'aguardando-login';
    S.localActivity[f.id] = { kind:'trabalhando',
      detail:'abrindo o Canva oficial para criar a arte', since:Date.now() };
    publishPresence(f.id, 'trabalhando', 'abrindo o Canva oficial para criar a arte');
    copyText(p.comando || C.canvaComando(p.chamado),
      'Comando pronto copiado — só logue no Canva oficial, o Muse termina escondido');
  }
  save(); openLink(C.CANVA_BRIDGE.url);
}
function pedirMuseCanva(chave){
  var p = S.settings.canvaBridge.pendentes[chave];
  if (!p) { toast('Essa missão de arte já foi concluída'); return; }
  p.estado = S.settings.canvaBridge.sessaoConectada ? 'criando' : 'aguardando-login';
  p.pedidoMuseEm = Date.now();
  S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
    text:C.canvaMusePedidoTexto(p.chamado, chave) });
  tarefaPonteCanva(p.chamado, 'fazendo');
  save(); render(); syncNow(false);
  toast(S.settings.canvaBridge.sessaoConectada
    ? 'Pedido enviado ao Muse Principal — ele cria no Canva e traz a arte para a sala'
    : 'Pedido enviado ao Muse Principal — só logue no Canva oficial, ele termina escondido');
}
function confirmarLoginCanva(chave){
  var p = S.settings.canvaBridge.pendentes[chave];
  if (!p) { toast('Essa missão de arte já foi concluída'); return; }
  S.settings.canvaBridge.sessaoConectada = true;
  p.estado = 'criando'; p.criandoEm = Date.now();
  var f = garantirMuseExecutorCanva();
  S.localActivity[f.id] = { kind:'trabalhando',
    detail:'Muse criando ' + (p.tipo || 'arte') + ' no Canva oficial', since:Date.now() };
  publishPresence(f.id, 'trabalhando', 'Muse criando ' + (p.tipo || 'arte') + ' no Canva oficial');
  S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
    text:'Muse Principal, já loguei no Canva oficial. Pode terminar escondido: escolher o modelo, montar a arte, baixar e trazer o resultado para a sala. [canva-muse:'+chave+':criando]' });
  save(); render(); syncNow(false);
  toast('Canva conectado — Muse criando a arte, resultado volta para a sala');
}
function pedirCanvaAgora(tipo){
  garantirMuseExecutorCanva();
  S.messages.push({ id:C.uid(), from:'owner',
    text: tipo === 'post'
      ? 'Muse Principal, faça um post da equipe no cinema para o Instagram, no Canva.'
      : 'Muse Principal, faça um cartaz do cinema da equipe com os funcionários na porta, no Canva.',
    time:Date.now() });
  save(); screen='chat'; render(); syncNow(false); verificarPonteCanva();
}
function chaveChamadoCanva(m){ return String(m.serverId || m.id || ''); }
function tarefaPonteCanva(chamado, status){
  var tipo = C.canvaTipoArte(chamado);
  var titulo = 'Arte e design (' + tipo + '): ' + String(chamado).replace(/\s+/g,' ').slice(0,80);
  var t = S.tasks.find(function(x){ return x.agentId === 'muse-principal' && x.title === titulo; });
  if (!t) {
    t = { id:C.uid(), title:titulo,
      desc:'Muse Principal, Gerente e executor do Canva, cria ' + tipo + ' no Canva oficial (dono só loga; Muse termina escondido com modelo), baixa em ' + C.canvaFormato(chamado) + ' e traz o resultado para o mesmo lugar onde a ordem foi dada — ordem neste chat do aplicativo, resultado aqui como anexo/mural, com Aprovar/Recusar e visualizar zoom/download.',
      agentId:'muse-principal', status:status || 'fazendo', mission:String(chamado),
      created:Date.now(), updatedAt:Date.now() };
    S.tasks.push(t);
  } else { t.status = status || t.status; t.updatedAt = Date.now(); }
  return t;
}
function publicarResultadoCanva(chamado, tipo, nomeArquivo, link){
  var f = garantirMuseExecutorCanva();
  var texto = C.canvaResultadoTexto(tipo, chamado, nomeArquivo, link, 'sala');
  S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
    agentName:'Muse Principal', role:C.CANVA_BRIDGE.role, text:texto, time:Date.now() });
  chegouMensagemDaSala(S.messages[S.messages.length-1]);
  tarefaPonteCanva(chamado, 'concluída');
  S.board.push({ id:C.uid(), agentId:'muse-principal', agentName:'Muse Principal',
    title:'Muse Principal · ' + tipo + ' pronto no Canva',
    text:'Missão: ' + String(chamado).replace(/\s+/g,' ').slice(0,300) +
      (nomeArquivo ? ' · Arquivo: ' + nomeArquivo : ''),
    link:link || '', time:Date.now() });
  if (f._principal) f._principal.lastActive = Date.now();
  save(); render(); syncNow(false);
}
function verificarPonteCanva(){
  var ponte = S.settings.canvaBridge;
  if (previewMode || guestSession || !ponte || ponte.ligado === false || canvaBridgeBusy) return;
  garantirMuseExecutorCanva();
  var mudouEstado = false;
  S.messages.forEach(function(m){
    var st = C.canvaMuseEstadoDeMensagem(m);
    if (st && ponte.pendentes[st.chave] && ponte.pendentes[st.chave].estado !== st.estado &&
        C.CANVA_ESTADOS[st.estado]) { ponte.pendentes[st.chave].estado = st.estado; mudouEstado = true; }
  });
  if (mudouEstado) { save(); render(); }
  if (!ponte.iniciado) {
    S.messages.forEach(function(m){ ponte.processados[chaveChamadoCanva(m)] = true; });
    ponte.iniciado = true; save(); return;
  }
  var chamadoMsg = S.messages.find(function(m){
    return C.canvaBridgeCall(m) && !ponte.processados[chaveChamadoCanva(m)] &&
      !ponte.pendentes[chaveChamadoCanva(m)];
  });
  if (!chamadoMsg) return;
  var chave = chaveChamadoCanva(chamadoMsg);
  var chamado = String(chamadoMsg.text || '');
  var tipo = C.canvaTipoArte(chamado);
  ponte.pendentes[chave] = { chamado:chamado, tipo:tipo, origem:'sala',
    estado:ponte.sessaoConectada ? 'criando' : 'aguardando-login',
    comando:C.canvaComando(chamado), criado:Date.now(),
    de:chamadoMsg.agentName || 'Dono' };
  S.messages.push({ id:C.uid(), from:'system', time:Date.now(),
    text:'Muse Principal · Gerente e executor do Canva: missão de ' + tipo + ' recebida. ' +
      (ponte.sessaoConectada
        ? 'Canva conectado: toque em Muse, faça no Canva por mim — ele termina escondido com modelo, baixa em ' + C.canvaFormato(chamado) + ' e traz o resultado aqui, neste chat do aplicativo onde a ordem foi dada.'
        : 'Toque em Abrir Canva oficial e só logue com Google ou e-mail; depois toque em Já loguei — o Muse termina escondido e traz a arte aqui, onde a ordem foi dada.') +
      ' [ponte-canva:'+chave+']' });
  tarefaPonteCanva(chamado, 'fazendo');
  save(); render(); syncNow(false);
}
function canvaPendenteAtual(){
  var ponte = S.settings.canvaBridge;
  var chave = Object.keys(ponte.pendentes || {})[0];
  return chave ? { chave:chave, pendente:ponte.pendentes[chave] } : null;
}
function copiarTextoPonteCanva(chave){
  var p = S.settings.canvaBridge.pendentes[chave];
  if (!p) { toast('Essa missão de arte já foi concluída'); return; }
  copyText(p.comando || C.canvaComando(p.chamado),
    'Comando copiado — só logue no Canva oficial, o Muse termina escondido');
}
function retornoPonteCanvaModal(chave){
  var p = S.settings.canvaBridge.pendentes[chave];
  if (!p) { toast('Essa missão de arte já foi concluída'); return; }
  p.estado = 'trazendo'; save();
  showModal('<h3>Trazer resultado do Muse no Canva</h3><div class="sub">Escolha a ' +
    esc(p.tipo || 'arte') + ' baixada do Canva oficial (imagem, vídeo ou PDF), ou cole o endereço dela. ' +
    'Ela entra na conversa geral como <b>anexo do Muse Principal, executor do Canva</b> e no mural, ' +
    'com <b>Aprovar/Recusar</b> e visualizar com zoom/download.</div>' +
    '<label>Missão</label><textarea rows="3" readonly>'+esc(p.chamado)+'</textarea>' +
    '<label>Arquivo baixado do Canva (imagem, vídeo ou PDF)</label>' +
    '<input type="file" id="canva_arquivo" accept="image/*,video/*,application/pdf">' +
    '<label>Ou endereço do resultado no Canva</label>' +
    '<input id="canva_link" placeholder="cole o endereço https do resultado">' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1" onclick="salvarRetornoPonteCanva(\''+esc(chave)+'\')">Publicar na sala</button></div>');
}
function salvarRetornoPonteCanva(chave){
  var ponte = S.settings.canvaBridge;
  var p = ponte.pendentes[chave];
  if (!p) { toast('Essa missão de arte já foi concluída'); return; }
  var f = garantirMuseExecutorCanva();
  var arquivo = document.getElementById('canva_arquivo').files[0];
  var link = document.getElementById('canva_link').value.trim();
  function concluir(nomeArquivo, endereco){
    p.estado = 'pronto';
    ponte.sessaoConectada = true;
    delete ponte.pendentes[chave];
    ponte.processados[chave] = true;
    delete S.localActivity[f.id];
    publishPresence(f.id, 'ativo', 'livre');
    closeModal(); screen='chat';
    publicarResultadoCanva(p.chamado, p.tipo || 'arte', nomeArquivo, endereco);
    toast('Arte publicada na Sala da Equipe pelo Muse Principal');
    verificarPonteCanva();
  }
  if (arquivo) {
    if (arquivo.size > 25 * 1024 * 1024) { toast('Arquivo muito grande (máximo 25 MB)'); return; }
    S.localActivity[f.id] = { kind:'trabalhando',
      detail:'trazendo ' + (p.tipo || 'arte') + ' do Canva para a sala', since:Date.now() };
    publishPresence(f.id, 'trabalhando', 'trazendo ' + (p.tipo || 'arte') + ' do Canva para a sala');
    toast('Trazendo ' + arquivo.name + ' para a sala...');
    var caminho = Date.now() + '-' + arquivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    fetch(S.settings.team.supabaseUrl + '/storage/v1/object/equipe/' + caminho, {
      method:'POST',
      headers:{ apikey:S.settings.team.anonKey,
        Authorization:'Bearer ' + S.settings.team.anonKey,
        'Content-Type': arquivo.type || 'application/octet-stream' },
      body:arquivo
    }).then(function(r){
      if (!r.ok) throw new Error('envio recusado');
      concluir(arquivo.name,
        S.settings.team.supabaseUrl + '/storage/v1/object/public/equipe/' + caminho);
    }).catch(function(){
      delete S.localActivity[f.id];
      publishPresence(f.id, 'ativo', 'livre');
      toast('Não consegui trazer o arquivo agora — tente de novo ou cole o endereço');
    });
    return;
  }
  if (link && C.flowLinkValido(link)) { concluir('', link); return; }
  toast('Escolha o arquivo baixado ou cole um endereço https válido');
}
function canvaPendenteModal(){
  var atual = canvaPendenteAtual();
  if (!atual) { toast('Nenhuma missão de arte aguardando resultado'); return; }
  showModal('<h3>Missão do Muse no Canva aguardando</h3><div class="sub">' +
    esc(atual.pendente.tipo || 'arte') + ' · ' + esc(atual.pendente.chamado) + '</div>' +
    '<div class="sub">'+esc(C.canvaEstadoLabel(atual.pendente.estado))+' — quem executa é o Muse Principal; você só loga e ele termina escondido.</div>' +
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="pedirMuseCanva(\''+esc(atual.chave)+'\')">Muse, faça no Canva por mim</button></div>' +
    '<div class="rowbtns"><button class="btn" style="flex:1" onclick="abrirCanvaOficial(\''+esc(atual.chave)+'\')">Abrir Canva oficial</button>' +
    '<button class="btn" style="flex:1" onclick="confirmarLoginCanva(\''+esc(atual.chave)+'\')">Já loguei — Muse pode criar</button></div>' +
    '<div class="rowbtns">' +
    '<button class="btn-lime" style="flex:1" onclick="retornoPonteCanvaModal(\''+esc(atual.chave)+'\')">Trazer resultado</button></div>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
setInterval(function(){ verificarPonteCanva(); }, 5000);


/* ---------- Convidados do dono (v3.31): até 8, tempo e permissões ---------- */
function guestById(id){
  return (S.settings.team.convidados || []).find(function(g){ return g.id === id; });
}
function guestStatusPt(g){
  var st = C.guestStatus(g, Date.now());
  if (g.revogado || st === 'revogado') return 'revogado';
  if (st === 'vencido') return 'vencido';
  if (st === 'desligado') return 'permissão desligada';
  return g.registrado ? 'ativo' : 'aguardando ativar no banco';
}
function guestExpiryPt(g){
  return g.expiraEm ? 'vale até ' + new Date(g.expiraEm).toLocaleString('pt-BR')
                    : 'sem prazo definido';
}
function guestPermsPt(g){
  var nomes = C.GUEST_PERMISSIONS.filter(function(p){ return g.permissoes && g.permissoes[p.id]; })
    .map(function(p){ return p.nome; });
  return nomes.length ? nomes.join(' · ') : 'nenhuma permissão liberada';
}
function mergeGuestsServer(lista){
  var locais = S.settings.team.convidados || [];
  (lista || []).forEach(function(r){
    var g = locais.find(function(x){ return x.id === r.agente_id; });
    var expira = r.convite_expira_em ? Date.parse(r.convite_expira_em) : null;
    if (!g) {
      locais.push({ id:r.agente_id, nome:r.nome, credencial:'',
        permissoes:C.guestPermissions(r.permissoes), expiraEm:expira,
        ligado:r.permissao_ligada !== false, revogado:!r.ativa,
        registrado:true, criado:Date.parse(r.criado) || Date.now() });
    } else {
      g.nome = r.nome || g.nome;
      g.permissoes = C.guestPermissions(r.permissoes);
      g.expiraEm = expira;
      g.ligado = r.permissao_ligada !== false;
      g.revogado = !r.ativa;
      g.registrado = true;
    }
  });
  S.settings.team.convidados = locais;
  S.settings.team.convidadosSqlPendente = false;
}
function guestSqlMissing(e){
  return e && (e.status === 404 || /PGRST202|Could not find the function|sala_criar_convidado|sala_listar_convidados/i.test(String(e.body || e.message || '')));
}
function guestTeamForInvite(){
  var t = S.settings.team || {};
  var cfg = window.AGENTES_CONFIG || {};
  return { supabaseUrl:t.supabaseUrl || '', anonKey:t.anonKey || '',
    padrao: String(t.supabaseUrl || '').replace(/\/+$/,'') ===
              String(cfg.supabaseUrl || '').replace(/\/+$/,'') &&
            (t.anonKey || '') === (cfg.anonKey || '') };
}
function guestFriendsModal(){
  showModal(convidadosHtml() +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
  guestDbCheck(true);
}
function guestDbCheck(silencioso){
  if (previewMode) return Promise.resolve(false);
  return ensureSecure().then(function(st){
    if (st.mode !== 'seguro') {
      S.settings.team.convidadosSqlPendente = true; save();
      if (!silencioso) guestSqlModal();
      return false;
    }
    return sbRpc('sala_listar_convidados', {}, S.settings.team.donoCredencial)
      .then(function(lista){
        mergeGuestsServer(lista || []);
        save();
        if (document.querySelector('.modal') && screen === 'chat') guestFriendsModalSemConferir();
        else if (screen === 'ajustes') render();
        if (!silencioso) toast('Banco dos convidados funcionando');
        return true;
      }).catch(function(e){
        if (guestSqlMissing(e)) {
          S.settings.team.convidadosSqlPendente = true; save();
          if (!silencioso) guestSqlModal();
          else if (document.querySelector('.modal') && screen === 'chat')
            guestFriendsModalSemConferir();
        } else if (!silencioso) {
          toast('Não consegui conferir o banco agora: ' + String(e.message || e));
        }
        return false;
      });
  });
}
function guestFriendsModalSemConferir(){
  showModal(convidadosHtml() +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function convidadosHtml(){
  var lista = S.settings.team.convidados || [];
  var vivos = C.guestActiveCount(lista, Date.now());
  var h = '<div class="sec"><h2>Convidados</h2><span>' + vivos + ' de ' + C.GUEST_MAX + ' pessoas</span></div>';
  h += '<p class="note">Chame até <b>8 pessoas</b> para trabalhar junto com as IAs nos seus projetos. ' +
    'Você escolhe o <b>tempo do convite</b> e o que cada um pode fazer, e pode <b>desligar a permissão na hora</b> ' +
    '(ex.: quando for dormir): os funcionários param de obedecer e de responder, e só o Gerente avisa ' +
    '“' + esc(C.GUEST_REVOKED_MSG) + '”. Convidado nunca aprova/recusa, nunca muda permissão e pedido de ' +
    'dado privado seu ou dos funcionários é barrado com alerta para você.</p>';
  if (S.settings.team.convidadosSqlPendente)
    h += '<p class="note aviso">' +
      '<b>Falta um passo no banco:</b> cole o texto dos convidados no Supabase para o convite valer de verdade. ' +
      'Sem isso, o convite fica só neste aparelho e o convidado ainda não entra.</p>' +
      '<div class="actions"><button class="btn" onclick="guestSqlModal()">Ver passo a passo e copiar o texto</button></div>';
  h += '<div class="actions"><button class="btn" onclick="guestCreateModal()">Convidar pessoa</button>' +
       '<button class="btn" onclick="guestRegistroModal()">Registro dos convidados</button></div>';
  h += '<div class="actions"><button class="btn" onclick="guestDbCheck(false)">Conferir banco dos convidados</button></div>';
  if (!lista.length)
    h += '<p class="note">Nenhum convidado ainda. Toque em <b>Convidar pessoa</b>, escolha tempo e permissões e mande o convite para ela colar no aplicativo.</p>';
  lista.forEach(function(g){
    var st = C.guestStatus(g, Date.now());
    h += '<div class="task"><b>' + esc(g.nome) + '</b> <span class="chip' +
      (st === 'ativo' && g.registrado ? ' on' : '') + '">' + esc(guestStatusPt(g)) + '</span>' +
      '<p>' + esc(guestExpiryPt(g)) + '<br>' + esc(guestPermsPt(g)) + '</p><div class="row">';
    if (!g.revogado && st !== 'vencido') {
      h += g.ligado === false
        ? '<button class="chip on" onclick="guestToggle(\'' + g.id + '\',true)">Ligar permissão</button>'
        : '<button class="chip" onclick="guestToggle(\'' + g.id + '\',false)">Desligar permissão</button>';
      h += '<button class="chip" onclick="guestEditModal(\'' + g.id + '\')">Tempo e permissões</button>';
      h += '<button class="chip' + (g.permissoes && g.permissoes.editar_cidade ? ' on' : '') +
        '" onclick="guestToggleCidade(\'' + g.id + '\')">' +
        (g.permissoes && g.permissoes.editar_cidade
          ? 'Pode editar a cidade: sim (tocar para desligar)'
          : 'Pode editar a cidade: não (tocar para liberar)') + '</button>';
      if (g.credencial)
        h += '<button class="chip" onclick="guestCopyInvite(\'' + g.id + '\')">Copiar convite</button>';
      h += '<button class="chip" style="color:var(--perigo)" onclick="guestRevoke(\'' + g.id + '\')">Revogar convite</button>';
    } else {
      h += '<button class="chip" onclick="guestRemoveLocal(\'' + g.id + '\')">Remover da lista</button>';
    }
    h += '</div></div>';
  });
  return h;
}
function guestPermChecksHtml(prefix, permissoes){
  return C.GUEST_PERMISSIONS.map(function(p){
    return '<label style="display:flex;gap:9px;align-items:flex-start;font-size:14px;color:var(--texto);letter-spacing:0">' +
      '<input type="checkbox" id="' + prefix + p.id + '" style="width:auto;margin-top:2px"' +
      (permissoes && permissoes[p.id] ? ' checked' : '') + '><span><b>' + esc(p.nome) +
      '</b><br><small style="color:var(--fraco)">' + esc(p.desc) + '</small></span></label>';
  }).join('');
}
function guestReadPerms(prefix){
  var out = {};
  C.GUEST_PERMISSIONS.forEach(function(p){
    var el = document.getElementById(prefix + p.id);
    out[p.id] = !!(el && el.checked);
  });
  return C.guestPermissions(out);
}
function guestCreateModal(){
  if (C.guestActiveCount(S.settings.team.convidados, Date.now()) >= C.GUEST_MAX) {
    toast('Limite de 8 convidados. Revogue ou espere um convite vencer.'); return;
  }
  showModal('<h3>Convidar pessoa</h3><div class="sub">Ela entra colando o convite no aplicativo, só dentro do tempo e das permissões que você der. Você pode desligar ou revogar a hora que quiser.</div>' +
    '<label>Nome da pessoa</label><input id="guest_name" placeholder="Ex.: Maria">' +
    '<label>Tempo do convite</label><select id="guest_hours">' +
    '<option value="1">1 hora</option><option value="6">6 horas</option>' +
    '<option value="24" selected>1 dia</option><option value="72">3 dias</option>' +
    '<option value="168">7 dias</option><option value="720">30 dias</option>' +
    '<option value="0">Sem prazo (você revoga quando quiser)</option></select>' +
    '<label>Ou outro tempo, em horas (opcional)</label><input id="guest_hours_custom" type="number" min="1" max="8760" placeholder="Ex.: 12">' +
    '<label>O que ela pode fazer na sala</label>' +
    guestPermChecksHtml('guest_perm_', { ver_conversa:true, conversar:true, pedir:true }) +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1" onclick="guestCreate()">Criar convite</button></div>');
}
function guestCreate(){
  var nome = document.getElementById('guest_name').value.trim();
  if (!nome) { toast('Escreva o nome da pessoa'); return; }
  if (C.guestActiveCount(S.settings.team.convidados, Date.now()) >= C.GUEST_MAX) {
    toast('Limite de 8 convidados atingido'); return;
  }
  var custom = parseInt(document.getElementById('guest_hours_custom').value, 10);
  var horas = custom > 0 ? custom : parseInt(document.getElementById('guest_hours').value, 10);
  var g = { id:'convidado-' + C.uid(), nome:nome, credencial:C.genCredential(),
    permissoes:guestReadPerms('guest_perm_'),
    expiraEm:horas > 0 ? Date.now() + horas * 3600000 : null,
    ligado:true, revogado:false, registrado:false, criado:Date.now() };
  S.settings.team.convidados.push(g);
  save();
  guestRegister(g).then(function(ok){
    render();
    guestInviteModal(g.id, ok);
  });
}
function guestRegister(g){
  return ensureSecure().then(function(st){
    if (st.mode !== 'seguro') {
      S.settings.team.convidadosSqlPendente = true; save();
      toast('Convite criado neste aparelho. Falta ativar a sala segura/convidados no banco para ele entrar.');
      return false;
    }
    return sbRpc('sala_criar_convidado', {
      p_agente_id:g.id, p_nome:g.nome, p_credencial:g.credencial,
      p_permissoes:g.permissoes,
      p_expira_em:g.expiraEm ? new Date(g.expiraEm).toISOString() : null
    }, S.settings.team.donoCredencial).then(function(){
      g.registrado = true;
      S.settings.team.convidadosSqlPendente = false;
      save();
      return true;
    }).catch(function(e){
      if (guestSqlMissing(e)) S.settings.team.convidadosSqlPendente = true;
      save();
      toast(guestSqlMissing(e)
        ? 'Falta colar o texto dos convidados no Supabase. O convite ainda não vale fora daqui.'
        : 'Não consegui registrar o convidado no banco: ' + String(e.message || e));
      return false;
    });
  });
}
function guestInviteModal(id, ok){
  var g = guestById(id); if (!g) return;
  var texto = C.guestInviteText(g, guestTeamForInvite());
  showModal('<h3>Convite de ' + esc(g.nome) + '</h3><div class="sub">' +
    (ok ? 'Convite ativo no banco. ' : '<b>Ainda não ativo fora deste aparelho:</b> falta o passo no banco. ') +
    esc(guestExpiryPt(g)) + '.<br>' + esc(guestPermsPt(g)) + '.</div>' +
    '<label>Convite curto para mandar para a pessoa</label>' +
    '<textarea id="guest_invite_text" rows="4" readonly>' + esc(texto) + '</textarea>' +
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="guestShareInvite(\'' + g.id + '\')">Compartilhar convite</button>' +
    '<button class="btn" style="flex:1" onclick="guestCopyInvite(\'' + g.id + '\')">Copiar</button></div>' +
    (ok ? '' : '<div class="rowbtns"><button class="btn" style="flex:1" onclick="guestSqlModal()">Passo a passo do banco</button></div>') +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function guestCopyInvite(id){
  var g = guestById(id); if (!g || !g.credencial) { toast('Convite sem credencial neste aparelho'); return; }
  copyText(C.guestInviteText(g, guestTeamForInvite()),
    'Convite curto de ' + g.nome + ' copiado — mande só para essa pessoa');
}
function guestShareInvite(id){
  var g = guestById(id); if (!g || !g.credencial) { toast('Convite sem credencial neste aparelho'); return; }
  var texto = C.guestInviteText(g, guestTeamForInvite());
  if (navigator.share) {
    navigator.share({ title:'Convite Agentes Superior', text:texto })
      .catch(function(){});
  } else {
    copyText(texto, 'Convite curto de ' + g.nome + ' copiado — mande só para essa pessoa');
  }
}
function guestUpdateRemote(g){
  return ensureSecure().then(function(st){
    if (st.mode !== 'seguro') {
      S.settings.team.convidadosSqlPendente = true; save();
      return false;
    }
    return sbRpc('sala_atualizar_convidado', {
      p_agente_id:g.id, p_nome:g.nome, p_permissoes:g.permissoes,
      p_expira_em:g.expiraEm ? new Date(g.expiraEm).toISOString() : null,
      p_ligada:g.ligado !== false
    }, S.settings.team.donoCredencial).then(function(){
      g.registrado = true;
      S.settings.team.convidadosSqlPendente = false;
      save();
      return true;
    }).catch(function(e){
      if (guestSqlMissing(e)) S.settings.team.convidadosSqlPendente = true;
      save();
      toast(guestSqlMissing(e)
        ? 'Mudança guardada aqui, mas ainda não vale no banco: falta colar o texto dos convidados.'
        : 'Não consegui mudar no banco: ' + String(e.message || e));
      return false;
    });
  });
}
function guestToggle(id, ligada){
  var g = guestById(id); if (!g) return;
  g.ligado = !!ligada;
  save(); render();
  guestUpdateRemote(g).then(function(ok){
    render();
    toast(ligada
      ? 'Permissão de ' + g.nome + ' ligada' + (ok ? '' : ' (só neste aparelho por enquanto)')
      : 'Permissão de ' + g.nome + ' desligada. Os funcionários param de responder; só o Gerente avisa.');
    syncNow(false);
  });
}
function guestToggleCidade(id){
  var g = guestById(id); if (!g) return;
  g.permissoes = C.guestPermissions(g.permissoes);
  g.permissoes.editar_cidade = !g.permissoes.editar_cidade;
  if (g.permissoes.editar_cidade) g.permissoes.mundo = true;
  save(); render();
  toast(g.permissoes.editar_cidade
    ? g.nome + ' agora pode editar a cidade e os cômodos do dono'
    : g.nome + ' não pode mais editar a cidade; só cria e mexe nos cômodos dele(a)');
  guestUpdateRemote(g);
  if (window.officePermissaoCidade)
    window.officePermissaoCidade(g.id, !!g.permissoes.editar_cidade);
}
function guestEditModal(id){
  var g = guestById(id); if (!g) return;
  var dt = g.expiraEm ? new Date(g.expiraEm - new Date().getTimezoneOffset() * 60000)
    .toISOString().slice(0,16) : '';
  showModal('<h3>' + esc(g.nome) + '</h3><div class="sub">Mude o tempo e as permissões. Vale na hora no banco.</div>' +
    '<label>Nome</label><input id="guest_edit_name" value="' + esc(g.nome) + '">' +
    '<label>Vale até (vazio = sem prazo)</label><input id="guest_edit_expiry" type="datetime-local" value="' + esc(dt) + '">' +
    '<label>Permissões</label>' + guestPermChecksHtml('guest_edit_perm_', g.permissoes) +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1" onclick="guestSaveEdit(\'' + g.id + '\')">Salvar</button></div>');
}
function guestSaveEdit(id){
  var g = guestById(id); if (!g) return;
  var nome = document.getElementById('guest_edit_name').value.trim();
  if (nome) g.nome = nome;
  var exp = document.getElementById('guest_edit_expiry').value;
  g.expiraEm = exp ? new Date(exp).getTime() : null;
  g.permissoes = guestReadPerms('guest_edit_perm_');
  save(); closeModal(); render();
  guestUpdateRemote(g).then(function(){ render(); toast('Permissões de ' + g.nome + ' atualizadas'); });
  if (window.officePermissaoCidade)
    window.officePermissaoCidade(g.id, !!(g.permissoes && g.permissoes.editar_cidade));
}
function guestRevoke(id){
  var g = guestById(id); if (!g) return;
  if (!confirm('Revogar o convite de ' + g.nome + '? Ela não entra mais com esse convite.')) return;
  g.revogado = true; g.ligado = false;
  save(); render();
  ensureSecure().then(function(st){
    if (st.mode !== 'seguro') {
      S.settings.team.convidadosSqlPendente = true; save(); render();
      toast('Revogado neste aparelho. Falta o passo no banco para valer fora daqui.');
      return;
    }
    return sbRpc('sala_revogar_convidado', { p_agente_id:g.id },
      S.settings.team.donoCredencial).then(function(){
        g.registrado = true; save(); render();
        toast('Convite de ' + g.nome + ' revogado');
        syncNow(false);
      }).catch(function(e){
        if (guestSqlMissing(e)) S.settings.team.convidadosSqlPendente = true;
        save(); render();
        toast('Revogado neste aparelho, mas o banco ainda não confirmou.');
      });
  });
}
function guestRemoveLocal(id){
  S.settings.team.convidados = S.settings.team.convidados.filter(function(g){ return g.id !== id; });
  save(); render();
}
function guestSqlModal(){
  showModal('<h3>Ativar convidados no banco</h3><div class="sub" style="line-height:1.6">' +
    'É uma vez só, sem custo e sem mexer nas contas:<br>' +
    '1) Abra o site do <b>Supabase</b> e entre na sua conta.<br>' +
    '2) Abra o projeto <b>agentes-superior</b>.<br>' +
    '3) Toque em <b>SQL Editor</b> e depois em <b>New query</b>.<br>' +
    '4) Cole o texto inteiro copiado pelo botão abaixo.<br>' +
    '5) Toque em <b>Run</b> e espere aparecer sucesso.<br>' +
    '6) Volte aqui e toque em <b>Atualizar a sala agora</b> em Ajustes.<br><br>' +
    'Não cole senha nenhuma no chat. Se der erro, me mande foto da tela do erro.</div>' +
    '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="guestCopySql()">Copiar texto para colar no Supabase</button></div>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
}
function guestCopySql(){
  if (!window.CONVIDADOS_SQL) { toast('Texto dos convidados não carregou'); return; }
  copyText(window.CONVIDADOS_SQL, 'Texto dos convidados copiado — cole no SQL Editor do Supabase');
}
function guestRegistroModal(){
  var locais = S.settings.team.registroConvidados || [];
  function html(lista){
    if (!lista.length)
      return '<h3>Registro dos convidados</h3><div class="sub">Nada registrado ainda. Aqui aparece quem entrou, o que pediu e o que foi barrado, só para você.</div>' +
        '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>';
    return '<h3>Registro dos convidados</h3><div class="sub">Quem entrou, o que pediu e o que foi barrado. Só você vê.</div>' +
      lista.slice(0,60).map(function(r){
        var det = r.detalhe || {};
        var quem = det.nome || r.agente_id;
        var quando = r.criado ? new Date(r.criado).toLocaleString('pt-BR') : '';
        var acao = String(r.acao || '').replace(/_/g,' ');
        return '<div class="task"><b>' + esc(quem) + '</b> <span class="chip">' + esc(acao) + '</span>' +
          '<p>' + esc(quando) + (det.categoria ? '<br>Barrado: ' + esc(det.categoria) : '') +
          (det.tipo ? '<br>Tipo: ' + esc(det.tipo) : '') + '</p></div>';
      }).join('') +
      '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>';
  }
  showModal(html(locais));
  ensureSecure().then(function(st){
    if (st.mode !== 'seguro') return;
    return sbRpc('sala_listar_registro', { p_limite:120 },
      S.settings.team.donoCredencial).then(function(lista){
        S.settings.team.registroConvidados = (lista || []).filter(function(r){
          return /convidado/.test(r.acao || '') || /^convidado-/.test(r.agente_id || ''); });
        save();
        if (document.querySelector('.modal')) showModal(html(S.settings.team.registroConvidados));
      }).catch(function(){});
  });
}

/* ---------- Modo convidado: entrar com convite, sem dados do dono ---------- */
function guestSessionGuest(){
  if (!guestSession) return null;
  return { id:guestSession.id, nome:guestSession.nome,
    permissoes:C.guestPermissions(guestSession.permissoes),
    expiraEm:guestSession.expiraEm || null,
    ligado:guestSession.ligado !== false,
    revogado:!!guestSession.revogado, registrado:true };
}
function guestSaveSession(){
  if (guestSession) localStorage.setItem('agentes-superior-convidado', JSON.stringify(guestSession));
  else localStorage.removeItem('agentes-superior-convidado');
}
function guestEnterModal(){
  showModal('<h3>Entrar como convidado</h3><div class="sub">Cole o convite curto que o dono mandou. Você entra só dentro do tempo e das permissões que ele liberou.</div>' +
    '<label>Convite curto</label><textarea id="guest_invite_input" rows="4" placeholder="Cole aqui o convite curto"></textarea>' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1" onclick="guestEnter()">Entrar</button></div>');
}
function guestEnter(){
  var d = C.parseGuestInvite(document.getElementById('guest_invite_input').value);
  if (!d) { toast('Esse convite não parece válido. Cole o convite curto inteiro.'); return; }
  if (d.expiraEm && d.expiraEm <= Date.now()) { toast('Esse convite já venceu. Peça outro ao dono.'); return; }
  if (!d.url) d.url = (window.AGENTES_CONFIG || {}).supabaseUrl || S.settings.team.supabaseUrl || '';
  if (!d.anonKey) d.anonKey = (window.AGENTES_CONFIG || {}).anonKey || S.settings.team.anonKey || '';
  guestSession = d;
  guestSession.ligado = true;
  guestSaveSession();
  closeModal();
  screen = 'convidado';
  render();
  guestSync(true);
}
function guestExit(){
  guestSession = null;
  guestData = { messages:[], tasks:[], board:[], estado:null, erro:'', aviso:'' };
  guestSaveSession();
  screen = 'contas';
  render();
  toast('Você saiu do modo convidado');
}
function guestHttp(method, path, body){
  var h = { 'Content-Type':'application/json', apikey:guestSession.anonKey,
    Authorization:'Bearer ' + guestSession.anonKey,
    'x-agent-credential':guestSession.credencial };
  return httpReq(method, guestSession.url.replace(/\/+$/,'') + '/rest/v1/' + path,
    h, body ? JSON.stringify(body) : '');
}
function guestSync(manual){
  if (!guestSession || previewMode) return Promise.resolve();
  return guestHttp('POST', 'rpc/sala_estado', {}).then(function(r){
    var estado = null;
    try { estado = JSON.parse(r.text); } catch(e) {}
    if (!r.ok || !estado || !estado.autenticado || estado.papel !== 'convidado') {
      guestData.erro = 'Convite vencido, revogado ou ainda não ativado no banco. ' + C.GUEST_REVOKED_MSG + '.';
      guestData.estado = estado;
      if (screen === 'convidado') render();
      return;
    }
    guestData.erro = '';
    guestData.estado = estado;
    guestSession.id = estado.agente_id || guestSession.id;
    guestSession.nome = estado.nome || guestSession.nome;
    guestSession.permissoes = C.guestPermissions(estado.permissoes || guestSession.permissoes);
    guestSession.expiraEm = estado.convite_expira_em ? Date.parse(estado.convite_expira_em) : null;
    guestSession.ligado = estado.permissao_ligada !== false;
    guestSaveSession();
    var g = guestSessionGuest();
    var buscas = [];
    buscas.push(C.guestCan(g,'ver_conversa') || !g.ligado
      ? guestHttp('GET','sala_mensagens?order=id.asc&limit=300')
      : Promise.resolve(null));
    buscas.push(C.guestCan(g,'ver_tarefas_mural')
      ? guestHttp('GET','sala_tarefas?order=criado.asc&limit=300')
      : Promise.resolve(null));
    buscas.push(C.guestCan(g,'ver_tarefas_mural')
      ? guestHttp('GET','sala_mural?order=id.desc&limit=100')
      : Promise.resolve(null));
    buscas.push(C.guestCan(g,'ver_conversa') || C.guestCan(g,'mundo')
      ? guestHttp('GET','sala_presenca?limit=100')
      : Promise.resolve(null));
    return Promise.all(buscas).then(function(res){
      function lista(x){ try { return x && x.ok ? JSON.parse(x.text) : []; } catch(e){ return []; } }
      guestData.messages = lista(res[0]);
      guestData.tasks = lista(res[1]);
      guestData.board = lista(res[2]);
      mergePresence(lista(res[3]));
      if (C.guestCan(g,'ver_conversa') || C.guestCan(g,'mundo'))
        guestHttp('POST','sala_presenca',{ status:'ativo', atividade:'convidado na conversa' }).catch(function(){});
      var busy = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if ((screen === 'convidado' && !busy && !document.querySelector('.modal')) || manual) render();
    });
  }).catch(function(){
    guestData.erro = 'Não consegui falar com a sala agora. Confira a internet e tente de novo.';
    if (screen === 'convidado') render();
  });
}
function guestMsgHtml(m){
  var meu = guestSession && m.agente_id === guestSession.id;
  var nome = meu ? 'Você (convidado)' : (m.autor_nome || 'Equipe');
  var tag = meu ? '<span class="tag">Convidado</span>'
    : m.funcao === 'Convidado' ? '<span class="tag">Convidado</span>'
    : m.agente_id === 'dono' ? '<span class="tag owner">Dono</span>'
    : '<span class="tag' + (m.funcao === 'Gerente' ? ' mgr' : '') + '">' + esc(m.funcao || 'Equipe') + '</span>';
  return '<div class="msg' + (meu ? ' owner' : '') + '">' + boneco(m.agente_id, nome, '#B388FF') + '<div style="flex:1;min-width:0">' +
    '<div class="who"><b>' + esc(nome) + '</b>' + tag + '<time>' +
    fmtTime(Date.parse(m.criado) || Date.now()) + '</time></div>' +
    '<div class="bubble">' + anexoHtml(m.texto) + '</div></div></div>';
}
function viewConvidado(){
  var h = header();
  if (!guestSession)
    return h + '<div class="sec"><h2>Convidado</h2></div>' +
      '<p class="note">Cole o convite que o dono mandou para entrar.</p>' +
      '<div class="actions"><button class="btn" onclick="guestEnterModal()">Entrar como convidado</button></div>';
  var g = guestSessionGuest();
  var st = C.guestStatus(g, Date.now());
  h += '<div class="chathead">' + boneco(g.id, g.nome, '#B388FF') + '<div><b>' + esc(g.nome) +
    ' · convidado</b><br><span>' + esc(guestStatusPt(g)) + ' · ' + esc(guestExpiryPt(g)) + '</span></div></div>';
  h += '<p class="note"><b>Suas permissões:</b> ' + esc(guestPermsPt(g)) +
    '. Você não aprova/recusa, não muda permissão e não pede dado privado do dono ou dos funcionários.</p>';
  if (guestData.erro)
    h += '<p class="note aviso">' + esc(guestData.erro) + '</p>';
  if (st === 'desligado')
    h += '<p class="note aviso"><b>Muse Principal (Gerente):</b> ' +
      esc(C.GUEST_REVOKED_MSG) + '.</p>';
  if (guestData.aviso)
    h += '<p class="note aviso">' + esc(guestData.aviso) + '</p>';
  if (C.guestCan(g,'mundo'))
    h += '<div class="actions"><button class="btn" onclick="go(\'escritorio\')">Entrar no mundo / joguinho</button></div>';
  if (C.guestCan(g,'ver_conversa') || st === 'desligado') {
    h += '<div class="sec"><h2>Conversa da equipe</h2><span>como convidado</span></div><div class="chatpad">';
    if (!guestData.messages.length)
      h += '<p class="note">Nenhuma mensagem para mostrar ainda, ou a sala ainda está carregando.</p>';
    guestData.messages.forEach(function(m){ h += guestMsgHtml(m); });
    h += '</div>';
  } else {
    h += '<p class="note">O dono não liberou ver a conversa para você.</p>';
  }
  if (C.guestCan(g,'ver_tarefas_mural')) {
    h += '<div class="sec"><h2>Tarefas</h2><span>' + guestData.tasks.length + '</span></div>';
    if (!guestData.tasks.length) h += '<p class="note">Nenhuma tarefa para mostrar.</p>';
    guestData.tasks.slice(-20).forEach(function(t){
      h += '<div class="task"><b>' + esc(t.titulo) + '</b> <span class="chip">' +
        esc(TASK_STATUS_APP[t.status] || t.status) + '</span><p>' + esc(t.descricao || '') + '</p></div>';
    });
    h += '<div class="sec"><h2>Mural</h2><span>' + guestData.board.length + '</span></div>';
    if (!guestData.board.length) h += '<p class="note">Nada no mural ainda.</p>';
    guestData.board.slice(0,20).forEach(function(b){
      h += '<div class="task"><b>' + esc(b.titulo) + '</b><p>' + esc(b.conteudo || '') +
        (b.link ? '<br>' + esc(b.link) : '') + '</p></div>';
    });
  }
  var podeConversar = C.guestCan(g,'conversar');
  var podePedir = C.guestCan(g,'pedir');
  if (podeConversar || podePedir) {
    h += '<div class="composer">' +
      (C.guestCan(g,'enviar_arquivo')
        ? '<label class="send" title="Enviar foto, vídeo ou arquivo">'+ic('clipe')+
          '<input type="file" style="display:none" onchange="guestEnviarAnexo(this)"></label>' : '') +
      '<select id="guest_tipo" style="width:auto;flex:0 0 118px;padding:9px">' +
      (podeConversar ? '<option value="mensagem">Conversar</option>' : '') +
      (podePedir ? '<option value="pedido">Pedir coisa</option>' : '') +
      '</select>' +
      '<input id="guest_input" placeholder="Escreva como convidado..." ' +
      'onkeydown="if(event.key===\'Enter\')guestSend()">' +
      '<button class="send" onclick="guestSend()" aria-label="Enviar">'+ic('enviar')+'</button></div>';
  } else if (st === 'ativo') {
    h += '<p class="note">O dono não liberou conversar nem pedir coisas para você por enquanto.</p>';
  }
  h += guestGithubHtml();
  h += '<div class="actions" style="margin-top:18px"><button class="btn" onclick="guestSync(true)">Atualizar</button>' +
       '<button class="btn" onclick="guestExit()">Sair do modo convidado</button></div>';
  return h;
}
function guestSendText(texto, tipo){
  guestData.aviso = '';
  return guestHttp('POST','rpc/sala_convidado_enviar',
    { p_texto:texto, p_tipo:tipo }).then(function(r){
      var j = null;
      try { j = JSON.parse(r.text); } catch(e) {}
      if (!r.ok || !j) {
        var categoria = C.guestPrivateRequest(texto);
        guestData.aviso = categoria
          ? 'Isso eu não posso entregar. Pedido barrado: ' + categoria + '.'
          : 'Não consegui enviar agora. Confira se o convite ainda vale.';
        render();
        return false;
      }
      if (!j.ok) {
        guestData.aviso = (j.aviso ? j.aviso + ' ' : '') +
          (j.motivo ? '(' + j.motivo + ')' : '');
        render();
        guestSync();
        return false;
      }
      guestData.aviso = tipo === 'pedido'
        ? 'Pedido enviado. O Gerente organiza com a equipe.'
        : 'Mensagem enviada.';
      return guestSync(true).then(function(){ return true; });
    }).catch(function(){
      guestData.aviso = 'Não consegui enviar agora. Confira a internet.';
      render();
      return false;
    });
}
function guestSend(){
  var inp = document.getElementById('guest_input');
  var tipoEl = document.getElementById('guest_tipo');
  var texto = inp ? inp.value.trim() : '';
  if (!texto) return;
  inp.value = '';
  guestSendText(texto, tipoEl ? tipoEl.value : 'mensagem');
}
function guestEnviarAnexo(input){
  var arquivo = input.files && input.files[0];
  if (!arquivo || !guestSession) return;
  if (!C.guestCan(guestSessionGuest(),'enviar_arquivo')) {
    toast('O dono não liberou enviar arquivo'); return;
  }
  if (arquivo.size > 25 * 1024 * 1024) { toast('Arquivo muito grande (máximo 25 MB)'); return; }
  toast('Enviando ' + arquivo.name + '...');
  var caminho = 'convidado-' + Date.now() + '-' + arquivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  fetch(guestSession.url.replace(/\/+$/,'') + '/storage/v1/object/equipe/' + caminho, {
    method:'POST',
    headers:{ apikey:guestSession.anonKey,
      Authorization:'Bearer ' + guestSession.anonKey,
      'Content-Type':arquivo.type || 'application/octet-stream' },
    body:arquivo
  }).then(function(r){
    if (!r.ok) throw new Error('envio recusado');
    var url = guestSession.url.replace(/\/+$/,'') +
      '/storage/v1/object/public/equipe/' + caminho;
    var tipoEl = document.getElementById('guest_tipo');
    return guestSendText('[arquivo:' + arquivo.name + '](' + url + ')',
      tipoEl ? tipoEl.value : 'mensagem');
  }).catch(function(){ toast('Não consegui enviar o arquivo agora'); });
}


/* ---------- GitHub: conectar conta e enviar projeto (v3.58) ----------
   Login de verdade acontece na página oficial do GitHub: o aplicativo
   nunca pede nem guarda senha. Na página oficial a pessoa gera um código
   de acesso só para repositórios e cola aqui; o código fica só neste
   aparelho (fora da cópia de segurança, da sala e da conversa) e pode ser
   cancelado a qualquer hora no GitHub. Envio só depois da aprovação do
   dono nos botões da conversa. Convidado usa só o GitHub dele, se o dono
   ligar a permissão "Usar o GitHub dela"; nunca o GitHub do dono. */
function githubLimparSegredos(txt){
  var s = String(txt || '');
  var segredos = [S.settings.github && S.settings.github.token, S.settings.team.code,
    S.settings.team.donoCredencial]
    .concat(Object.keys(C.PROVEDORES_API).map(function(id){
      return S.settings.keys[id]; }));
  segredos.forEach(function(x){ if (x && x.length >= 6) s = s.split(x).join('[removido]'); });
  return s.replace(/(gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})/g, '[removido]');
}
function githubApi(token, method, caminho, corpo){
  return httpReq(method, 'https://api.github.com' + caminho, {
    'Accept':'application/vnd.github+json', 'Authorization':'Bearer ' + token,
    'X-GitHub-Api-Version':'2022-11-28', 'Content-Type':'application/json'
  }, corpo ? JSON.stringify(corpo) : '').then(function(r){
    var dados = null; try { dados = r.text ? JSON.parse(r.text) : null; } catch(e) {}
    if (!r.ok) {
      var msg = (dados && dados.message) || ('GitHub respondeu ' + r.status);
      if (r.status === 401) msg = 'o código de acesso não foi aceito (pode ter vencido ou sido cancelado no GitHub)';
      if (r.status === 403) msg = 'o GitHub recusou: o código de acesso não tem permissão para isso';
      if (r.status === 422) msg = 'o GitHub recusou os dados (nome de repositório já usado ou inválido)';
      throw new Error(msg);
    }
    return dados;
  });
}
function githubHtml(){
  var g = S.settings.github || {};
  var h = '<p class="note">Um toque só: abre direto a <b>página oficial de login do GitHub</b>, onde aparecem <b>Continue with Google</b>, <b>Continue with Apple</b> e e-mail. Você entra com a sua conta e autoriza; por trás, escondido, o <b>Muse termina todo o resto</b> e volta conectado. Sem copiar código, sem colar Client ID e sem senha no aplicativo.</p>';
  h += githubPedidoHtml(S.settings.githubPedido);
  if (g.login) {
    h += '<div class="sec"><h2>Conta conectada</h2><span>@'+esc(g.login)+'</span></div>';
    h += '<p class="note">'+(g.nome ? esc(g.nome)+' · ' : '')+'Permissão: criar/atualizar repositório e enviar arquivos do projeto, ' +
      'só depois que você aprovar nos botões da conversa.</p>';
    h += '<div class="actions"><button class="btn" onclick="githubEnviarModal()">Enviar projeto ao GitHub</button>' +
      '<button class="btn" onclick="githubDesconectar()">Desconectar GitHub</button></div>';
    h += '<p class="note">Também dá para só pedir na conversa: “equipe, enviem o projeto para meu GitHub, repositório meu-projeto, privado”.</p>';
  } else {
    h += '<div class="actions"><button class="btn-lime" style="flex:1" onclick="githubEntrarAutomatico(false)">Entrar com GitHub</button></div>';
  }
  return h;
}

/* Entrar com GitHub igual Lovable (v3.59): fluxo oficial de autorizacao
   do GitHub. Abre a pagina oficial, a pessoa autoriza la e o aplicativo
   percebe sozinho e conecta. Sem senha e sem colar codigo de acesso.
   Precisa de um aplicativo OAuth criado uma vez na conta do dono; o
   identificador dele e publico (nao e segredo) e fica guardado no
   Supabase do dono para os outros aparelhos e convidados acharem.
   Nenhuma chave secreta existe neste fluxo nem no celular. */
function githubClientId(){
  if (S.settings.githubClientId) return Promise.resolve(S.settings.githubClientId);
  var base = (S.settings.team.supabaseUrl || '').replace(/\/+$/,'');
  if (!base) return Promise.resolve('');
  return httpReq('GET', base + '/storage/v1/object/public/equipe/github-aplicativo.json?ts=' + Date.now(), {}, '')
    .then(function(r){ var d = JSON.parse(r.text || '{}');
      if (d.clientId) { S.settings.githubClientId = d.clientId; save(); }
      return d.clientId || ''; }).catch(function(){ return ''; });
}

/* Automacao Configurador do GitHub (v3.64): um agente dedicado.
   Com aprovacao do dono, guia a criacao do aplicativo na pagina
   oficial logada por ele, salva so o Client ID publico, gera o
   codigo, conecta e depois leva o projeto com aprovacao. Nunca
   pede senha no chat nem guarda segredo. */
function githubAutomacao(){
  S.messages.push({ id:C.uid(), from:'agent', agentId:'configurador-github',
    agentName:'Configurador do GitHub', role:'Configurador do GitHub', time:Date.now(),
    text:'Automação do GitHub começando. Eu configuro com você: criação do aplicativo Agentes Superior com Enable Device Flow na página oficial logada por você, Client ID público salvo no seu Supabase, código de autorização grande aqui, conta conectada e projeto levado ao GitHub com sua aprovação. Nunca peço sua senha.' });
  save(); syncNow(false);
  githubClientId().then(function(clientId){
    if ((S.settings.github||{}).login) { githubEnviarModal(); return; }
    if (clientId) { githubEntrarAutomatico(false); return; }
    githubConfigurarAplicativo(false);
  });
}
function githubAutomacaoDaConversa(mission){
  var t=String(mission||'').toLowerCase();
  if(!/github/.test(t)||!/(configur|automa|conect|entrar|levar|enviar)/.test(t)) return false;
  if(/(envi|mand|public|sub)/.test(t) && (S.settings.github||{}).login) return false;
  S.messages.push({ id:C.uid(), from:'owner', text:mission, time:Date.now() });
  save(); render(); syncNow(false);
  githubAutomacao();
  return true;
}
/* Botao "Pedir para o Muse configurar meu GitHub" (v3.66, pedido de
   Crystian 28/12/2026): vale para dono e convidados com permissao,
   cada um na conta GitHub dele. O pedido entra na Sala da Equipe, o
   Muse Principal repassa para a conta separada Configurador do
   GitHub e ela faz pelo navegador igual o Muse fez: fluxo seguro
   com autorizacao da pessoa, aplicativo Agentes Superior com Enable
   Device Flow, Client ID publico salvo, codigo gerado e Entrar com
   GitHub funcionando. Sem senha no chat, sem segredo guardado. */
function githubPedidoHtml(ped){
  if (!ped || !ped.estado) return '';
  var rotulos = { 'pedido enviado':'Pedido enviado para a Sala da Equipe',
    'configurando':'Configurando: o Muse configurador está cuidando',
    'aguardando autorizacao':'Aguardando sua autorização no GitHub',
    'pronto':'Pronto: GitHub configurado e conectado' };
  return '<p class="note aviso">' +
    '<b>Pedido ao Muse configurador:</b> ' + esc(rotulos[ped.estado] || ped.estado) +
    (ped.quando ? ' · ' + fmtTime(ped.quando) : '') + '</p>';
}
function githubPedidoSalvar(convidado, estado, id){
  var ped = { id:id || ('ghcfg-' + Date.now().toString(36)), estado:estado, quando:Date.now() };
  if (convidado) localStorage.setItem('agentes-superior-github-pedido', JSON.stringify(ped));
  else { S.settings.githubPedido = ped; save(); }
  return ped;
}
function githubPedidoAtual(convidado){
  if (!convidado) return S.settings.githubPedido || null;
  try { return JSON.parse(localStorage.getItem('agentes-superior-github-pedido') || 'null'); }
  catch(e){ return null; }
}
function githubPedirConfiguracao(convidado){
  var id = 'ghcfg-' + Date.now().toString(36);
  var texto = 'Pedido para o Muse configurar meu GitHub [github-config:' + id + '] ' +
    'Muse Principal, repasse para a conta separada Configurador do GitHub: configurar o GitHub ' +
    (convidado ? 'do convidado ' + ((guestSession && guestSession.nome) || '') + ', na conta GitHub dele' : 'do dono, na conta GitHub dele') +
    ' pelo navegador, igual já foi feito: entrar pelo fluxo seguro com a autorização da pessoa, ' +
    'criar o aplicativo Agentes Superior com Enable Device Flow, salvar só o Client ID público, ' +
    'gerar o código e deixar o Entrar com GitHub funcionando. Sem senha no chat e sem segredo guardado.';
  githubPedidoSalvar(convidado, 'pedido enviado', id);
  var seguir = function(){
    githubPedidoSalvar(convidado, 'configurando', id);
    render();
    githubClientId().then(function(clientId){
      if (clientId) {
        githubPedidoSalvar(convidado, 'aguardando autorizacao', id);
        render();
        toast('O Muse já configurou o aplicativo. Agora é só autorizar');
        githubEntrar(!!convidado, false);
      } else {
        showModal('<h3>Pedido enviado</h3>' +
          '<p class="note">Seu pedido entrou na <b>Sala da Equipe</b> e o Muse Principal repassa para a conta <b>Configurador do GitHub</b>. ' +
          'Ela faz a configuração pelo navegador por você e só te chama para <b>autorizar o login</b> no fluxo seguro, sem senha no chat.</p>' +
          '<p class="note">O estado do pedido aparece aqui em <b>Projetos e GitHub</b>: pedido enviado, configurando, aguardando autorização e pronto.</p>' +
          '<div class="rowbtns"><button class="btn-lime" style="flex:1;padding:11px" onclick="closeModal()">Entendi</button></div>');
      }
    });
  };
  if (convidado) {
    var g = guestSessionGuest();
    if (!C.guestCan(g, 'pedir') && !C.guestCan(g, 'conversar')) {
      guestData.aviso = 'O dono não liberou pedir/conversar para você, então não consegui mandar o pedido ao Muse configurador.';
      render(); return;
    }
    toast('Mandando pedido para a Sala da Equipe...');
    guestSendText(texto, C.guestCan(g, 'pedir') ? 'pedido' : 'mensagem').then(function(ok){
      if (ok) seguir(); else render();
    });
    return;
  }
  S.messages.push({ id:C.uid(), from:'owner', text:texto, time:Date.now() });
  S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
    agentName:'Muse Principal', role:'Gerente', time:Date.now(),
    text:'Recebido. Repassando para a conta separada Configurador do GitHub cuidar da configuração pelo navegador. ' +
      'Ela só te chama para autorizar o login no fluxo seguro, sem senha no chat. [github-config:' + id + ']' });
  save(); render(); syncNow(false);
  seguir();
}
/* Um clique so (v3.67, esclarecimento de Crystian 28/12/2026):
   a pessoa toca, abre direto o login oficial do GitHub (Google,
   Apple e e-mail aparecem la), ela entra e autoriza, e o Muse
   termina todo o resto por tras escondido. O pedido entra na Sala
   da Equipe para a conta separada Configurador do GitHub acompanhar,
   sem a pessoa copiar codigo nem colar Client ID. */
function githubEntrarAutomatico(convidado){
  var id = 'ghcfg-' + Date.now().toString(36);
  githubPedidoSalvar(!!convidado, 'configurando', id);
  var texto = 'GitHub de um clique [github-config:' + id + '] ' +
    'Configurador do GitHub, acompanhe por tras: ' +
    (convidado ? 'convidado ' + ((guestSession && guestSession.nome) || '') : 'dono') +
    ' tocou em Entrar com GitHub e vai logar na pagina oficial com a conta dele. ' +
    'Termine o processo escondido e confirme quando conectar. Sem senha no chat e sem segredo guardado.';
  if (convidado) {
    var g = guestSessionGuest();
    if (C.guestCan(g, 'pedir') || C.guestCan(g, 'conversar'))
      guestSendText(texto, C.guestCan(g, 'pedir') ? 'pedido' : 'mensagem');
  } else {
    S.messages.push({ id:C.uid(), from:'owner', text:texto, time:Date.now() });
    save(); syncNow(false);
  }
  githubEntrar(!!convidado, false, true);
}
function githubConfigurarAplicativo(aposLoginGoogle){
  showModal('<h3>Configurador do GitHub</h3>' +
    '<p class="note"><b>Antes de qualquer código:</b> falta esta configuração única. Sem ela o GitHub não gera código nenhum, por isso não vou te mandar para a página que pede código. Assim que salvar aqui, eu gero o código e mostro grande nesta tela, com botão de copiar.</p>' +
    '<p class="note">Igual ao Lovable, o botão <b>Entrar com GitHub</b> usa um aplicativo registrado na <b>sua</b> conta do GitHub. ' +
    'Isso só você pode criar, logado na sua conta. É uma vez só:<br>' +
    '1) Toque em <b>Abrir criação no GitHub</b> e entre na sua conta lá.<br>' +
    '2) Nome: <b>Agentes Superior</b>. Página inicial e retorno: cole o endereço do seu Supabase.<br>' +
    '3) Marque <b>Enable Device Flow</b> (autorização pelo aparelho) e crie.<br>' +
    '4) Copie o <b>Client ID</b> que o GitHub mostrar e cole aqui. Ele é público, não é senha nem chave secreta.</p>' +
    '<div class="actions"><button class="btn" onclick="openLink(\'https://github.com/settings/applications/new?name=Agentes%20Superior\')">Abrir criação já preenchida no GitHub</button></div>' +
    '<label>Client ID do aplicativo Agentes Superior</label>' +
    '<input id="gh_client" placeholder="cole o Client ID aqui" autocomplete="off" value="' + esc(S.settings.githubClientId || '') + '">' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1;padding:11px" onclick="githubSalvarClientId()">Salvar e entrar</button></div>');
}
function githubSalvarClientId(){
  var id = (document.getElementById('gh_client').value || '').trim();
  if (!id) { toast('Cole o Client ID do aplicativo'); return; }
  S.settings.githubClientId = id; save();
  var base = (S.settings.team.supabaseUrl || '').replace(/\/+$/,'');
  var chave = S.settings.team.anonKey || '';
  httpReq('POST', base + '/storage/v1/object/equipe/github-aplicativo.json',
    { 'apikey':chave, 'Authorization':'Bearer ' + chave, 'Content-Type':'application/json', 'x-upsert':'true' },
    JSON.stringify({ clientId:id, aplicativo:'Agentes Superior' }))
    .then(function(){ toast('Aplicativo do GitHub guardado no seu Supabase'); })
    .catch(function(){ toast('Salvo neste aparelho; não consegui guardar no Supabase agora'); });
  closeModal(); githubEntrar(githubEntradaAtual.convidado, githubEntradaAtual.google);
}
var githubDeviceTimer = null;
var githubEntradaAtual = { convidado:false, google:false, codigo:'', endereco:'' };
function githubCopiarCodigo(){
  if (!githubEntradaAtual.codigo) { toast('O código ainda está sendo gerado'); return; }
  copyText(githubEntradaAtual.codigo, 'Código copiado. Agora abra a página oficial e cole lá');
}
function githubEntrar(convidado, google, automatico){
  /* v3.67: um clique so. Gera a autorizacao escondido, abre direto
     a pagina oficial do GitHub ja com o codigo preenchido no
     endereco (user_code), a pessoa loga com Google/Apple/e-mail e
     autoriza, e o aplicativo confirma e conecta sozinho por tras.
     Nada de copiar codigo, colar Client ID ou passo a passo. */
  if (githubDeviceTimer) clearTimeout(githubDeviceTimer);
  githubEntradaAtual = { convidado:!!convidado, google:!!google, codigo:'' };
  showModal('<h3>Entrar com GitHub</h3>' +
    '<p class="note" style="font-size:16px">Abrindo a página oficial de login do GitHub...<br>' +
    'Entre com a sua conta lá. Eu termino o resto por trás, escondido.</p>');
  githubClientId().then(function(clientId){
    if (!clientId) {
      var pedSem = githubPedidoAtual(convidado);
      if (pedSem) githubPedidoSalvar(convidado, 'configurando', pedSem.id);
      showModal('<h3>Muse configurando por trás</h3>' +
        '<p class="note" style="font-size:16px">O Configurador do GitHub está preparando a entrada para você. ' +
        'Assim que ficar pronto, toque de novo em <b>Entrar com GitHub</b>: abre o login oficial e eu termino escondido.</p>' +
        '<div class="rowbtns"><button class="btn-lime" style="flex:1;padding:12px" onclick="closeModal()">Entendi</button></div>');
      return;
    }
    return httpReq('POST', 'https://github.com/login/device/code',
      { 'Accept':'application/json', 'Content-Type':'application/json' },
      JSON.stringify({ client_id:clientId, scope:'repo' })).then(function(r){
      var d = JSON.parse(r.text || '{}');
      if (!d.device_code || !d.user_code) throw new Error('o GitHub não liberou a autorização agora');
      githubEntradaAtual.codigo = d.user_code;
      var endereco = d.verification_uri_complete ||
        ((d.verification_uri || 'https://github.com/login/device') +
         '?user_code=' + encodeURIComponent(d.user_code));
      githubEntradaAtual.endereco = endereco;
      var pedAtual = githubPedidoAtual(convidado);
      if (pedAtual) githubPedidoSalvar(convidado, 'aguardando autorizacao', pedAtual.id);
      showModal('<h3>Entre com a sua conta</h3>' +
        '<p class="note" style="font-size:16px">Abri a <b>página oficial de login do GitHub</b> no navegador do celular, ' +
        'onde aparecem <b>Continue with Google</b>, <b>Continue with Apple</b> e e-mail.<br><br>' +
        'Entre com a sua conta e toque em <b>autorizar</b>. Depois volte para cá: ' +
        '<b>eu termino todo o resto por trás, escondido</b>, e mostro conectado.</p>' +
        '<p class="note" id="gh_espera">Esperando você entrar e autorizar no GitHub...</p>' +
        '<div class="actions"><button class="btn" style="flex:1;padding:13px" onclick="openLink(githubEntradaAtual.endereco)">Abrir login oficial de novo</button></div>' +
        '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="githubCancelarEntrada()">Cancelar</button></div>');
      openLink(endereco);
      var espera = Math.max(5, d.interval || 5) * 1000;
      var limite = Date.now() + (d.expires_in || 900) * 1000;
      var tentar = function(){
        if (Date.now() > limite) { toast('A entrada venceu; toque em Entrar com GitHub de novo'); closeModal(); return; }
        httpReq('POST', 'https://github.com/login/oauth/access_token',
          { 'Accept':'application/json', 'Content-Type':'application/json' },
          JSON.stringify({ client_id:clientId, device_code:d.device_code,
            grant_type:'urn:ietf:params:oauth:grant-type:device_code' })).then(function(r2){
          var t = JSON.parse(r2.text || '{}');
          if (t.access_token) {
            githubApi(t.access_token, 'GET', '/user').then(function(u){
              if (convidado) {
                localStorage.setItem('agentes-superior-github-convidado',
                  JSON.stringify({ login:u.login, token:t.access_token }));
              } else {
                S.settings.github = { login:u.login, nome:u.name || '', avatar:u.avatar_url || '',
                  token:t.access_token, conectadoEm:Date.now() };
                save();
              }
              githubEntradaAtual.codigo = '';
              var pedPronto = githubPedidoAtual(convidado);
              if (pedPronto) githubPedidoSalvar(convidado, 'pronto', pedPronto.id);
              closeModal(); render(); toast('GitHub conectado: @' + u.login);
            }).catch(function(e){ toast('Não conectou: ' + e.message); });
            return;
          }
          if (t.error === 'slow_down') espera += 5000;
          if (t.error === 'access_denied') { toast('Autorização recusada no GitHub'); closeModal(); return; }
          if (t.error === 'expired_token') { toast('A entrada venceu; toque em Entrar com GitHub de novo'); closeModal(); return; }
          githubDeviceTimer = setTimeout(tentar, espera);
        }).catch(function(){ githubDeviceTimer = setTimeout(tentar, espera); });
      };
      githubDeviceTimer = setTimeout(tentar, espera);
    });
  }).catch(function(e){
    showModal('<h3>Entrar com GitHub</h3><p class="note">Não consegui abrir a entrada agora: ' + esc(e.message) +
      '<br><br>Toque em Tentar de novo que eu preparo escondido e abro o login oficial para você.</p>' +
      '<div class="actions"><button class="btn-lime" style="flex:1;padding:13px" onclick="githubEntrarAutomatico(' + (convidado?'true':'false') + ')">Tentar de novo</button></div>' +
      '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Fechar</button></div>');
  });
}
function githubCancelarEntrada(){
  if (githubDeviceTimer) clearTimeout(githubDeviceTimer);
  githubDeviceTimer = null; closeModal();
}

function githubConectarModal(){
  showModal('<h3>Conectar GitHub</h3>' +
    '<p class="note">1) Toque em <b>Abrir página oficial do GitHub</b> e entre na sua conta lá (o aplicativo não vê sua senha).<br>' +
    '2) Na página que abrir, confirme a criação do código de acesso chamado <b>Agentes Superior</b> (permissão só de repositórios).<br>' +
    '3) Copie o código que o GitHub mostrar e cole aqui embaixo.</p>' +
    '<div class="actions"><button class="btn" onclick="openLink(\'https://github.com/settings/tokens/new?scopes=repo&description=Agentes%20Superior\')">Abrir página oficial do GitHub</button></div>' +
    '<label>Código de acesso gerado no GitHub (fica só neste aparelho)</label>' +
    '<input type="password" id="gh_token" placeholder="cole o código aqui" autocomplete="off">' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1;padding:11px" onclick="githubConectar()">Conectar</button></div>');
}
function githubConectar(){
  var token = (document.getElementById('gh_token').value || '').trim();
  if (!token) { toast('Cole o código de acesso gerado no GitHub'); return; }
  toast('Conferindo sua conta no GitHub...');
  githubApi(token, 'GET', '/user').then(function(u){
    S.settings.github = { login:u.login, nome:u.name || '', avatar:u.avatar_url || '',
      token:token, conectadoEm:Date.now() };
    save(); closeModal(); render();
    toast('GitHub conectado: @' + u.login);
  }).catch(function(e){ toast('Não conectou: ' + e.message); });
}
function githubDesconectar(){
  if (!confirm('Desconectar o GitHub deste aparelho? O código de acesso sai daqui. Para cancelar de vez, apague o código também na página oficial do GitHub.')) return;
  S.settings.github = { login:'', nome:'', avatar:'', token:'', conectadoEm:0 };
  S.settings.githubPending = null;
  save(); render(); toast('GitHub desconectado deste aparelho');
}
function githubNomeRepo(txt){
  return String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90) || 'projeto-da-equipe';
}
function githubCriarPedido(repo, privado, mensagem, origem){
  var g = S.settings.github || {};
  var id = 'gh-' + Date.now().toString(36);
  S.settings.githubPending = { id:id, repo:githubNomeRepo(repo), privado:!!privado,
    mensagem:String(mensagem || 'Enviar projeto da equipe').slice(0,200),
    estado:'aguardando', criado:Date.now(), origem:origem || 'conversa' };
  S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
    agentName:'Muse Principal', role:'Gerente', time:Date.now(),
    text:'Preparei o envio para o seu GitHub. Repositório ' + S.settings.githubPending.repo +
      ' (' + (privado ? 'privado' : 'público') + ') na conta @' + (g.login || '?') +
      ', com README, projeto, tarefas, mural e resumo da conversa da equipe. ' +
      'Mensagem do envio: “' + S.settings.githubPending.mensagem + '”. Nada foi enviado ainda. [github:' + id + '] APROVAR?' });
  save(); render(); syncNow(false);
}
function githubPedidoDaConversa(mission){
  var t = String(mission || '').toLowerCase();
  if (!/github/.test(t) || !/(envi|mand|public|sub|cri|atualiz)/.test(t)) return false;
  S.messages.push({ id:C.uid(), from:'owner', text:mission, time:Date.now() });
  var g = S.settings.github || {};
  if (!g.login || !g.token) {
    S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
      agentName:'Muse Principal', role:'Gerente', time:Date.now(),
      text:'Para eu enviar, primeiro conecte sua conta em Ajustes → Projetos e GitHub → Conectar GitHub. O login é na página oficial do GitHub e o aplicativo não pede sua senha. Depois peça de novo aqui que eu preparo e peço sua aprovação nos botões.' });
    save(); render(); syncNow(false); return true;
  }
  var mRepo = /(?:reposit[oó]rio|repo|projeto)\s+(?:chamado\s+|nome\s+)?([a-zA-Z0-9._-]{2,90})/.exec(mission);
  var repo = mRepo && !/^(para|pro|no|ao|privado|publico|público)$/i.test(mRepo[1]) ? mRepo[1] : 'projeto-da-equipe';
  var privado = !/p[uú]blico/.test(t);
  githubCriarPedido(repo, privado, 'Enviar projeto da equipe', 'conversa');
  return true;
}
function githubEnviarModal(){
  var g = S.settings.github || {};
  if (!g.login) { githubConectarModal(); return; }
  showModal('<h3>Enviar projeto ao GitHub</h3>' +
    '<p class="note">Conta @'+esc(g.login)+'. A equipe prepara os arquivos e o Gerente pede sua aprovação na conversa antes de enviar de verdade.</p>' +
    '<label>Nome do repositório (novo ou existente)</label><input id="gh_repo" value="projeto-da-equipe">' +
    '<label>Quem pode ver</label><select id="gh_priv"><option value="1" selected>Privado (só você)</option><option value="0">Público (todo mundo)</option></select>' +
    '<label>Mensagem do envio</label><input id="gh_msg" value="Enviar projeto da equipe">' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1;padding:11px" onclick="githubPedirEnvio()">Pedir aos agentes</button></div>');
}
function githubPedirEnvio(){
  var repo = document.getElementById('gh_repo').value;
  var privado = document.getElementById('gh_priv').value === '1';
  var msg = document.getElementById('gh_msg').value;
  closeModal(); screen = 'chat';
  S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
    text:'Equipe, enviem o projeto para meu GitHub, repositório ' + githubNomeRepo(repo) + ', ' + (privado ? 'privado' : 'público') + '.' });
  githubCriarPedido(repo, privado, msg, 'ajustes');
}
function githubArquivosProjeto(pend){
  var tarefas = S.tasks.map(function(t){
    return '- [' + (t.status === 'concluída' ? 'x' : ' ') + '] ' + t.title +
      (t.desc ? ' — ' + t.desc : ''); }).join('\n') || '- (sem tarefas ainda)';
  var mural = S.board.map(function(b){
    return '## ' + (b.title || 'Resultado') + '\n' + (b.text || '') +
      (b.link ? '\n' + b.link : ''); }).join('\n\n') || '(mural vazio ainda)';
  var conversa = S.messages.slice(-60).map(function(m){
    var quem = m.from === 'owner' ? 'Dono' : (m.agentName || 'Equipe');
    return '- **' + quem + '**: ' + String(m.text || '').replace(/\s+/g,' ').slice(0,400);
  }).join('\n');
  var readme = '# ' + pend.repo + '\n\nProjeto feito pela equipe no Agentes Superior PRO.\n\n' +
    '## Tarefas\n' + tarefas + '\n\n## Resultados no mural\n' + mural + '\n';
  var projeto = '# Projeto da equipe\n\nEnviado em ' + new Date().toLocaleString('pt-BR') +
    '.\n\n## Tarefas\n' + tarefas + '\n\n## Mural\n' + mural + '\n';
  var equipe = JSON.stringify({ agentes:S.agents.map(function(a){
      return { nome:a.name, funcao:C.roleLabel(a.role), plataforma:a.platform }; }),
    tarefas:S.tasks.map(function(t){ return { titulo:t.title, estado:t.status }; }) }, null, 2);
  return [
    { caminho:'README.md', conteudo:readme },
    { caminho:'PROJETO.md', conteudo:projeto },
    { caminho:'equipe.json', conteudo:equipe },
    { caminho:'conversa-resumo.md', conteudo:'# Resumo da conversa da equipe\n\n' + conversa + '\n' }
  ].map(function(f){ f.conteudo = githubLimparSegredos(f.conteudo); return f; });
}
function githubB64(txt){ return btoa(unescape(encodeURIComponent(txt))); }
function githubEnviarArquivo(token, login, pend, arquivo){
  var base = '/repos/' + encodeURIComponent(login) + '/' + encodeURIComponent(pend.repo) +
    '/contents/' + arquivo.caminho;
  return githubApi(token, 'GET', base).then(function(atual){
    return atual && atual.sha;
  }).catch(function(){ return null; }).then(function(sha){
    var corpo = { message:pend.mensagem, content:githubB64(arquivo.conteudo) };
    if (sha) corpo.sha = sha;
    return githubApi(token, 'PUT', base, corpo);
  });
}
function decidirGithub(id, aprovado){
  var pend = S.settings.githubPending;
  if (!pend || pend.id !== id || pend.estado !== 'aguardando') { toast('Esse pedido já foi decidido'); return; }
  if (!aprovado) {
    pend.estado = 'recusado'; save();
    S.messages.push({ id:C.uid(), from:'owner', time:Date.now(),
      text:'Recusado o envio ao GitHub (pedido ' + id + '). Não envie.' });
    save(); render(); syncNow(false); return;
  }
  var g = S.settings.github || {};
  if (!g.token || !g.login) { toast('Conecte o GitHub em Ajustes primeiro'); return; }
  pend.estado = 'enviando'; save(); render();
  toast('Enviando projeto ao GitHub...');
  githubApi(g.token, 'GET', '/repos/' + encodeURIComponent(g.login) + '/' + encodeURIComponent(pend.repo))
    .catch(function(){
      return githubApi(g.token, 'POST', '/user/repos', { name:pend.repo,
        private:!!pend.privado, description:'Projeto da equipe (Agentes Superior PRO)' });
    })
    .then(function(repo){
      var fila = Promise.resolve();
      githubArquivosProjeto(pend).forEach(function(arq){
        fila = fila.then(function(){ return githubEnviarArquivo(g.token, g.login, pend, arq); });
      });
      return fila.then(function(){ return repo; });
    })
    .then(function(repo){
      pend.estado = 'enviado'; pend.link = repo.html_url; save();
      S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
        agentName:'Muse Principal', role:'Gerente', time:Date.now(),
        text:'Projeto enviado ao seu GitHub. Repositório ' + pend.repo + ' (' +
          (pend.privado ? 'privado' : 'público') + '): ' + repo.html_url });
      save(); render(); syncNow(false);
      toast('Projeto enviado ao GitHub');
    })
    .catch(function(e){
      pend.estado = 'aguardando'; save();
      S.messages.push({ id:C.uid(), from:'agent', agentId:'muse-principal',
        agentName:'Muse Principal', role:'Gerente', time:Date.now(),
        text:'Não consegui enviar ao GitHub agora: ' + e.message + '. Nada foi apagado; confira a conta em Ajustes → Projetos e GitHub e aprove de novo quando quiser.' });
      save(); render(); syncNow(false);
    });
}
/* Convidado: só o GitHub dele, se o dono ligar a permissão. O código de
   acesso dele fica só no aparelho dele, separado dos dados do dono. */
function guestGithub(){ try { return JSON.parse(localStorage.getItem('agentes-superior-github-convidado') || 'null'); } catch(e){ return null; } }
function guestGithubHtml(){
  var g = guestSessionGuest();
  if (!C.guestCan(g, 'github')) return '';
  var gh = guestGithub();
  var h = '<div class="sec"><h2>Meu GitHub</h2><span>' + (gh ? '@'+esc(gh.login) : 'não conectado') + '</span></div>';
  h += '<p class="note">Você pode conectar <b>o seu</b> GitHub e enviar projeto para a sua conta. ' +
    'Nunca é o GitHub do dono. O login é na página oficial do GitHub, sem senha aqui.</p>';
  h += githubPedidoHtml(githubPedidoAtual(true));
  if (gh) h += '<div class="actions"><button class="btn" onclick="guestGithubEnviar()">Enviar projeto ao meu GitHub</button>' +
    '<button class="btn" onclick="localStorage.removeItem(\'agentes-superior-github-convidado\');render()">Desconectar</button></div>';
  else h += '<div class="actions"><button class="btn-lime" style="flex:1" onclick="githubEntrarAutomatico(true)">Entrar com GitHub</button></div>';
  return h;
}
function guestGithubConectarModal(){
  showModal('<h3>Conectar meu GitHub</h3>' +
    '<p class="note">Entre na página oficial do GitHub, gere o código de acesso chamado <b>Agentes Superior</b> e cole aqui. Ele fica só neste aparelho.</p>' +
    '<div class="actions"><button class="btn" onclick="openLink(\'https://github.com/settings/tokens/new?scopes=repo&description=Agentes%20Superior\')">Abrir página oficial do GitHub</button></div>' +
    '<label>Código de acesso gerado no GitHub</label><input type="password" id="gh_token" placeholder="cole o código aqui" autocomplete="off">' +
    '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Cancelar</button>' +
    '<button class="btn-lime" style="flex:1;padding:11px" onclick="guestGithubConectar()">Conectar</button></div>');
}
function guestGithubConectar(){
  var token = (document.getElementById('gh_token').value || '').trim();
  if (!token) { toast('Cole o código de acesso gerado no GitHub'); return; }
  githubApi(token, 'GET', '/user').then(function(u){
    localStorage.setItem('agentes-superior-github-convidado',
      JSON.stringify({ login:u.login, token:token }));
    closeModal(); render(); toast('Seu GitHub conectado: @' + u.login);
  }).catch(function(e){ toast('Não conectou: ' + e.message); });
}
function guestGithubEnviar(){
  var gh = guestGithub(); if (!gh) return;
  var repo = githubNomeRepo(prompt('Nome do repositório no seu GitHub:', 'projeto-da-equipe') || '');
  if (!confirm('Enviar o projeto para o seu GitHub (@' + gh.login + '), repositório privado ' + repo + '?')) return;
  var pend = { repo:repo, privado:true, mensagem:'Enviar projeto da equipe' };
  toast('Enviando ao seu GitHub...');
  githubApi(gh.token, 'GET', '/repos/' + encodeURIComponent(gh.login) + '/' + encodeURIComponent(repo))
    .catch(function(){ return githubApi(gh.token, 'POST', '/user/repos',
      { name:repo, private:true, description:'Projeto da equipe (Agentes Superior PRO)' }); })
    .then(function(r){
      var fila = Promise.resolve();
      githubArquivosProjeto(pend).forEach(function(arq){
        fila = fila.then(function(){ return githubEnviarArquivo(gh.token, gh.login, pend, arq); });
      });
      return fila.then(function(){ return r; });
    })
    .then(function(r){ toast('Projeto enviado: ' + r.html_url); alert('Projeto enviado ao seu GitHub:\n' + r.html_url); })
    .catch(function(e){ toast('Não consegui enviar: ' + e.message); });
}

/* ---------- ajustes ---------- */
function lerCamposProvedor(provedor){
  var campoChave = document.getElementById('key_' + provedor);
  var campoModelo = document.getElementById('model_' + provedor);
  var campoNivel = document.getElementById('nivel_' + provedor);
  var campoUrl = document.getElementById('url_' + provedor);
  if (campoChave) S.settings.keys[provedor] = campoChave.value.trim();
  if (campoModelo) S.settings.models[provedor] =
    campoModelo.value.trim() || DEFAULT_MODELS[provedor];
  if (campoNivel) S.settings.raciocinio[provedor] = campoNivel.value;
  if (campoUrl) S.settings.urls.compativel = campoUrl.value.trim();
}
function testarProvedor(provedor){
  lerCamposProvedor(provedor);
  if (!S.settings.testeProvedor) S.settings.testeProvedor = {};
  var nome = C.PROVEDORES_API[provedor].nome;
  if (!S.settings.keys[provedor]) {
    S.settings.testeProvedor[provedor] =
      'Nenhuma chave colada ainda para o ' + nome + '.';
    save(); render(); return;
  }
  if (provedor === 'compativel') {
    var v = C.validarUrlCompativel(S.settings.urls.compativel);
    if (!v.ok) {
      S.settings.testeProvedor[provedor] = 'Endereço inválido: ' + v.erro;
      save(); render(); return;
    }
    if (!S.settings.models.compativel) {
      S.settings.testeProvedor[provedor] =
        'Cole também o nome do modelo do serviço compatível.';
      save(); render(); return;
    }
  }
  S.settings.testeProvedor[provedor] = 'Testando a chave do ' + nome +
    ' com uma chamada curta ao serviço oficial/compatível...';
  save(); render();
  var agenteTeste = { name:'Teste', role:'Agente', platform:'muse',
    provedor:provedor, modelo:'', raciocinio:'padrao', mission:'' };
  callApi(agenteTeste, 'teste', 'Responda só: pronto', { semContexto:true })
  .then(function(){
    S.settings.testeProvedor[provedor] = 'Chave do ' + nome +
      ' certa: o serviço respondeu ao teste (modelo ' +
      (S.settings.models[provedor] || DEFAULT_MODELS[provedor]) +
      '). Agentes desse provedor respondem sozinhos na conversa e no mensageiro.';
    save(); render(); toast('Chave do ' + nome + ' certa');
  }).catch(function(e){
    S.settings.testeProvedor[provedor] = 'Teste do ' + nome +
      ' não passou: ' + e.message +
      ' Enquanto isso, o texto pronto continua funcionando.';
    save(); render(); toast(e.message);
  });
}
/* Conta do Hotel Aurora em outro aparelho (v3.97): o aplicativo pede
   para a ponte do hotel (dentro do joguinho) gerar/restaurar/revogar
   o codigo. O codigo aparece uma vez; o servidor guarda so o resumo. */
var hotelRecPendente = null;
function hotelRecuperacao(acao){
  var codigo = '';
  if (acao === 'restaurar') {
    var campo = document.getElementById('hotel_codigo_rec');
    codigo = C.normalizarCodigoRecuperacao(campo ? campo.value : '');
    if (!codigo) {
      toast('Código fora do formato AURORA-XXXX-XXXX-XXXX. Confira e tente de novo.');
      return;
    }
    if (!confirm('Restaurar a conta do Hotel Aurora neste aparelho? ' +
        'A conta atual deste aparelho será trocada pela guardada e o ' +
        'código será consumido.')) return;
  }
  if (acao === 'revogar' &&
      !confirm('Revogar o código de recuperação? Ele para de valer na hora.'))
    return;
  garantirHotel();
  var fr = document.getElementById('hotelFrame');
  if (!fr || !fr.contentWindow) {
    toast('O joguinho ainda está carregando. Abra o Escritório uma vez e tente de novo.');
    return;
  }
  hotelRecPendente = acao;
  toast('Falando com o Hotel Aurora...');
  fr.contentWindow.postMessage(
    { tipo:'hotel-recuperacao', acao:acao, codigo:codigo }, '*');
  setTimeout(function(){
    if (hotelRecPendente === acao) {
      hotelRecPendente = null;
      toast('O joguinho não respondeu. Abra o Escritório, espere carregar e tente de novo.');
    }
  }, 12000);
}
function receberRespostaRecuperacao(d){
  hotelRecPendente = null;
  if (!d.ok) {
    showModal('<h3>Hotel Aurora</h3><p class="note">' +
      esc(d.erro || 'Não deu certo agora.') + '</p>' +
      '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="closeModal()">Entendi</button></div>');
    return;
  }
  if (d.acao === 'gerar' && d.codigo) {
    showModal('<h3>Seu código de recuperação</h3>' +
      '<p class="note">Guarde agora: ele aparece <b>uma vez só</b> e o ' +
      'servidor guarda só o resumo dele. Com ele você restaura sua conta ' +
      'do Hotel Aurora em outro aparelho. Gerar outro código cancela este.</p>' +
      '<div style="font-size:24px;font-weight:900;text-align:center;letter-spacing:1px;padding:16px;background:rgba(166,247,80,.12);border-radius:16px">' +
      esc(d.codigo) + '</div>' +
      '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="copyText(\'' +
      esc(d.codigo) + '\',\'Código copiado — guarde num lugar seguro\')">Copiar código</button></div>' +
      '<div class="rowbtns"><button class="btn-ghost" style="flex:1" onclick="closeModal()">Já guardei</button></div>');
    return;
  }
  if (d.acao === 'restaurar') {
    showModal('<h3>Conta restaurada!</h3><p class="note">Sua conta do ' +
      'Hotel Aurora voltou neste aparelho e o joguinho foi recarregado. ' +
      'O código usado foi consumido: gere um código novo em Ajustes → ' +
      'Hotel Aurora para guardar.</p>' +
      '<div class="rowbtns"><button class="btn-lime" style="flex:1" onclick="closeModal();go(\'escritorio\')">Abrir o Hotel Aurora</button></div>');
    return;
  }
  toast(d.texto || 'Pronto');
}
function saveKeys(){
  Object.keys(C.PROVEDORES_API).forEach(lerCamposProvedor);
  save(); render(); toast('Chaves, modelos e níveis salvos só neste aparelho');
}
function exportBackup(){
  var copy = JSON.parse(JSON.stringify(S));
  copy.settings = { keys:chavesVazias(), models:S.settings.models,
    raciocinio:S.settings.raciocinio, urls:{compativel:''},
    flowBridge:{ ligado:S.settings.flowBridge.ligado !== false, processados:{}, pendentes:{},
      iniciado:true },
    team:{ code:'', supabaseUrl:S.settings.team.supabaseUrl, anonKey:'', donoCredencial:'', credenciais:{}, participantes:[], convidados:[], convidadosSqlPendente:false, seguro:{ etapa:'desconhecida', registrado:false } } };
  copyText(JSON.stringify(copy), 'Cópia de segurança copiada (sem chaves nem credenciais)');
}
function clearExamples(){
  if (!Array.isArray(S.agentesRemovidos)) S.agentesRemovidos = [];
  S.agents.filter(function(a){return a.example;}).forEach(function(a){
    if (S.agentesRemovidos.indexOf(a.id) < 0) S.agentesRemovidos.push(a.id);
  });
  S.agents = S.agents.filter(function(a){return !a.example;});
  permitirReduzirBackup = true;
  save(); render(); toast('Exemplos apagados');
}
function wipeAll(){
  if (!confirm('Apagar agentes, tarefas, mensagens e chaves deste aparelho?')) return;
  var removidos = S.agents.map(function(a){ return a.id; });
  S = defaultState(); S.agents = []; S.agentesRemovidos = removidos;
  permitirReduzirBackup = true;
  save(); render(); toast('Tudo apagado');
}

/* ---------- prévia renderizada (só com ?preview=) ---------- */
if (previewMode) {
  var now = Date.now();
  S.agents[0].lastActive = now-600000; S.agents[1].lastActive = now-3600000;
  S.board = [
    {id:'b1',agentId:S.agents[2].id,agentName:'Visual',title:'Visual da página pronto',text:'Logo, botão Instalar grande e galeria no estilo verde.',link:'',time:now-240000},
    {id:'b2',agentId:S.agents[0].id,agentName:'Gerente',title:'Plano da missão',text:'Visual → Programador → Revisor. Critério de pronto: baixar e instalar no celular.',link:'',time:now-840000}
  ];
  S.tasks = C.subtasksForMission('criar a página para baixar o jogo', S.agents);
  S.tasks[0].status='concluída'; S.tasks[1].status='fazendo';
  if (S.tasks[2]) S.tasks[2].status='revisão';
  // Previa v3.97: mensageiro + reuniao com dados de exemplo rotulados.
  S.reunioes = [{ id:'reu-previa', titulo:'Planejar a página do jogo',
    pauta:'prazo, visual e teste no celular',
    participantes:S.agents.slice(0,3).map(function(a){return a.id;}),
    estado:'acontecendo', criadaEm:now-1800000, iniciadaEm:now-900000,
    encerradaEm:null, decisoes:[], ata:'', atualizadoEm:now-900000 }];
  if (previewMode === 'mensageiro') S.mensageiroCom = S.agents[1].id;
  if (previewMode === 'agentes') {
    // Previa simulada e rotulada da v3.98: liberdade, fila, passos
    // publicos, proposta local sem IA, projeto e diario de exemplo.
    S.agents[1].liberdade = true;
    S.agents[1].provedor = 'opencode-go'; S.agents[1].modelo = 'glm-5';
    S.agents[1].raciocinio = 'alto';
    S.agents[1].fila = [{ id:'fila-previa', texto:'Conferir o botão de baixar no celular',
      tipo:'direta', direta:true, forcado:false, criado:now-60000 }];
    C.registrarPasso(S.agents[1], 'começou: ligar o botão de baixar', now-120000);
    C.registrarPasso(S.agents[1], 'chamando OpenCode Go (modelo glm-5, raciocínio alto)', now-110000);
    S.tasks = S.tasks.concat(C.tarefasLiberdade(
      'deixar a página do jogo pronta', S.agents[2],
      C.propostasLocaisLiberdade('deixar a página do jogo pronta', S.agents[2]).slice(0, 3),
      'proposta-local'));
    S.agents[2].liberdade = true;
    S.projeto = { nome:'meu-jogo (exemplo da prévia)', usarContexto:true,
      vinculadoEm:now-3600000, arquivos:[
        { nome:'src/app.js', tamanho:42000, trecho:'// exemplo', quando:now-3600000 },
        { nome:'README.md', tamanho:3000, trecho:'# exemplo', quando:now-3600000 }] };
    S.diario = C.adicionarDiario([], { agentName:'Gerente',
      texto:'Exemplo da prévia: página aprovada, falta testar no celular.',
      origem:'previa', time:now-1800000 });
    screen = 'agentes';
  }
  S.messages = [
    {id:'p1',from:'owner',text:'Equipe, missão: criar a página para baixar o jogo, bonita e pronta para os amigos baixarem.',time:now-900000},
    {id:'p2',from:'system',text:'Missão dividida em 4 partes. Gerente, Programador, Visual, Revisor trabalha(m) pela conta (sem chave de resposta automática): copie o texto pronto, cole na conta aberta e registre o retorno aqui.',time:now-899000,mission:'criar a página para baixar o jogo',agentIds:S.agents.map(function(a){return a.id;})},
    {id:'p3',from:'agent',agentId:S.agents[0].id,agentName:'Gerente',role:'Gerente',text:'Plano fechado: Visual monta o desenho, Programador liga o botão de baixar no arquivo de instalação, Revisor confere no celular. Começando agora.',time:now-600000},
    {id:'p4',from:'agent',agentId:S.agents[2].id,agentName:'Visual',role:'Designer',text:'Visual pronto no estilo verde: logo no topo, botão Instalar grande e galeria de fotos do jogo. Programador, pode ligar o botão de baixar.',time:now-300000}
  ];
  // Prévia da v1.3: conversa limpa, visto por embaixo e UMA bolha de
  // presença real no fim (Muse Principal respondendo), sem faixa tapando.
  S.agents[0].name = 'Muse Principal';
  S.messages = [
    {id:'p1',from:'owner',text:'Equipe, missão: criar a página para baixar o jogo, bonita e pronta para os amigos baixarem.',time:now-420000},
    {id:'p3',from:'agent',agentId:S.agents[0].id,agentName:'Muse Principal',role:'Gerente',text:'Recebido. Vou quebrar a missão em partes e passar cada uma para o agente certo.',time:now-360000},
    {id:'p5',from:'owner',text:'Beleza. Me mostra o processo de vocês trabalhando, igual aparece no Muse.',time:now-180000}
  ];
  S.presence = {};
  S.presence['dono'] = { agente_id:'dono', status:'ativo', atividade:'vendo a conversa',
    visto_em:new Date(now-60000).toISOString() };
  S.agents.forEach(function(a, i){
    S.presence[a.id] = { agente_id:a.id, status:'ativo', atividade:'livre',
      visto_em:new Date(now-120000-i*1000).toISOString() };
  });
  S.presence[S.agents[0].id] = { agente_id:S.agents[0].id, status:'respondendo',
    atividade:'escrevendo a resposta', visto_em:new Date(now-5000).toISOString() };
  S.messages.push(
    {id:'dm1',from:'owner',text:'Como está a sua parte? [direta:'+S.agents[1].id+']',time:now-240000},
    {id:'dm2',from:'agent',agentId:S.agents[1].id,agentName:S.agents[1].name,
     role:S.agents[1].role,text:'Quase pronta, falta ligar o botão. [direta:'+S.agents[1].id+']',time:now-120000});
  if (previewMode === 'convidados' || previewMode === 'ajustes' || previewMode === 'chat') {
    S.settings.team.convidados = [
      { id:'convidado-maria', nome:'Maria', credencial:'previa',
        permissoes:{ver_conversa:true,conversar:true,pedir:true,ver_tarefas_mural:true,enviar_arquivo:false,mundo:true},
        expiraEm:now+86400000, ligado:true, revogado:false, registrado:true, criado:now-3600000 },
      { id:'convidado-joao', nome:'João', credencial:'previa',
        permissoes:{ver_conversa:true,conversar:true,pedir:false,ver_tarefas_mural:false,enviar_arquivo:false,mundo:false},
        expiraEm:now+21600000, ligado:false, revogado:false, registrado:true, criado:now-7200000 }
    ];
    S.messages.push(
      {id:'g1',from:'agent',agentId:'convidado-maria',agentName:'Maria',role:'Convidado',
       text:'Equipe, podem fazer a página do projeto com botão grande?',time:now-240000},
      {id:'g2',from:'agent',agentId:S.agents[0].id,agentName:'Muse Principal',role:'Gerente',
       text:'Recebido, Maria. Vou organizar o pedido com a equipe.',time:now-180000},
      {id:'g3',from:'system',agentId:'sistema',agentName:'Alerta ao dono',role:'Segurança',
       text:'Tentativa barrada do convidado João: pediu senha, código ou credencial. Nada foi entregue e os funcionários não responderam.',time:now-120000},
      {id:'g4',from:'agent',agentId:S.agents[0].id,agentName:'Muse Principal',role:'Gerente',
       text:'João, sua permissão foi revogada, quando o dono liberar você poderá continuar.',time:now-60000},
      {id:'g5',from:'agent',agentId:S.agents[1].id,agentName:'Programador',role:'Programador',
       text:'Mandei o arquivo do cinema para conferir. [arquivo:cinema-pronto.pdf](https://exemplo.invalid/cinema-pronto.pdf)',time:now-30000}
    );
  }
  if (previewMode === 'gemini') {
    garantirAgenteGemini();
    S.settings.geminiBridge.iniciado = true;
    S.settings.keys.gemini = 'previa';
    S.settings.models.gemini = 'gemini-2.5-flash';
    S.settings.geminiBridge.teste = { ok:true, quando:now,
      texto:'Chave certa e modelo certo (gemini-2.5-flash): o Gemini respondeu ao teste. Pode chamar ele na conversa.' };
    S.messages.push(
      {id:'gem1',from:'agent',agentId:'muse-principal',agentName:'Muse Principal',role:'Gerente',
       text:'Gemini, pesquise opções e responda ao Gerente de forma objetiva: sim ou não, o porquê e o que falta.',time:now-120000},
      {id:'gem2',from:'system',text:'Ponte do Gemini: chamado levado para o Gemini, Pesquisador e apoio. [ponte-gemini:gem1]',time:now-90000},
      {id:'gem3',from:'agent',agentId:C.GEMINI_BRIDGE.id,agentName:'Gemini',role:C.GEMINI_BRIDGE.role,
       text:'Sim. Pesquisei e a melhor opção é a primeira: resolve com menos risco. O que falta é o Gerente aprovar a próxima etapa.',time:now-30000});
    S.presence[C.GEMINI_BRIDGE.id] = { agente_id:C.GEMINI_BRIDGE.id, status:'ativo', atividade:'livre', visto_em:new Date(now-10000).toISOString() };
    screen = 'chat';
  }
  if (previewMode === 'gemini-duplicado') {
    // Prévia simulada e rotulada da v3.72: dois perfis Gemini (Oi +
    // ponte) virando um só, sem tocar as contas Muse.
    S.agents = [1,2,3,4,5,6].map(function(i){
      return { id:'muse-'+i, name:'Muse '+i, platform:'muse', slot:i,
        role:'Programador', mission:'', color:COLORS[i % COLORS.length],
        status:'ativo', example:false, lastActive:now-3600000, created:now-86400000 };
    }).concat([
      { id:'oi-previa', name:'Oi 👋', platform:'muse', slot:7, role:'Divulgação',
        mission:'', color:'#FF8A65', status:'ativo', example:false,
        lastActive:now-3600000, created:now-7200000 },
      { id:C.GEMINI_BRIDGE.id, name:'Gemini', platform:'gemini', slot:2,
        role:C.GEMINI_BRIDGE.role, mission:'', color:'#4CC9F0',
        status:'ativo', example:false, lastActive:now-1800000, created:now-3600000 }
    ]);
    screen = 'contas';
    var etapaPrevia = new URLSearchParams(location.search).get('etapa');
    // Antes: o "Oi" aparece na aba Muse (foi assim que ele voltou);
    // depois/reabrir: aba Gemini com um Gemini so.
    todasPlataformas = false;
    S.platform = (etapaPrevia === 'depois' || etapaPrevia === 'reabrir')
      ? 'gemini' : 'muse';
    if (etapaPrevia === 'depois' || etapaPrevia === 'reabrir') {
      var dd = C.deduplicarGemini(S.agents, S.agentesRemovidos);
      S.agents = dd.agentes;
      S.agentesRemovidos = dd.removidos;
      agentesDuplicadosRemovidos = dd.removidosDetalhe;
      if (etapaPrevia === 'reabrir') {
        // Simula fechar e abrir com a copia antiga ainda tendo o Oi:
        // a restauracao nao traz ele de volta, fica um Gemini so.
        var copiaAntiga = [{ id:'oi-previa', name:'Oi 👋', platform:'muse',
          slot:7, role:'Divulgação', mission:'', color:'#FF8A65',
          status:'ativo', example:false, created:now-7200000 }];
        S.agents = C.restaurarAgentes(S.agents, copiaAntiga,
          S.agentesRemovidos).agentes;
        agentesDuplicadosRemovidos = [];
      }
    }
    if (etapaPrevia === 'confirmar')
      setTimeout(function(){ delAgent('oi-previa'); }, 60);
  }
  if (previewMode === 'flow') {
    // Prévia simulada e rotulada da v3.79: resultado do Flow volta
    // no mesmo lugar da ordem (aqui, chat do aplicativo).
    // Muse Principal, Gerente e executor do Flow, com a sessao do
    // Google Flow conectada; missao de imagem/video volta para a sala
    // e mural com Aprovar/Recusar. Contas Muse/Gemini intactas.
    S.agents = [1,2,3,4,5,6].map(function(i){
      return { id:'muse-'+i, name:i===1 ? 'Muse Principal' : 'Muse '+i,
        platform:'muse', slot:i, role:i===1 ? 'Gerente' : 'Programador',
        mission:i===1 ? 'Coordenar a equipe.' : '', color:COLORS[i % COLORS.length],
        status:'ativo', example:false, lastActive:now-3600000, created:now-86400000 };
    }).concat([{ id:C.GEMINI_BRIDGE.id, name:'Gemini', platform:'gemini', slot:1,
      role:C.GEMINI_BRIDGE.role, mission:'', color:'#4CC9F0', status:'ativo',
      example:false, lastActive:now-1800000, created:now-3600000 }]);
    garantirMuseExecutorFlow();
    S.settings.flowBridge.iniciado = true;
    S.settings.flowBridge.sessaoConectada = true;
    S.settings.flowBridge.pendentes = { flow2:{
      chamado:'Muse Principal, faça um vídeo do Thor entrando no cinema da equipe, no Flow.',
      tipo:'vídeo', estado:'gerando',
      comando:C.flowComando('Flow, faça um vídeo do Thor entrando no cinema da equipe.'), criado:now } };
    S.messages = [
      {id:'flow1',from:'owner',text:'Gerente gera uma imagem pelo Flow do batman de sunga',time:now-240000},
      {id:'flow1s',from:'system',text:'Muse Principal · Gerente e executor do Flow: missão de imagem recebida aqui no chat do aplicativo. Sessão do Flow conectada: ele gera e traz o resultado aqui, onde a ordem foi dada.',time:now-210000},
      {id:'flow1r',from:'agent',agentId:'muse-principal',agentName:'Muse Principal',role:C.FLOW_BRIDGE.role,
       text:C.flowResultadoTexto('imagem','Gerente gera uma imagem pelo Flow do batman de sunga','Batman-de-sunga.jpg','https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/object/public/equipe/1798491850246-Batman-de-sunga.jpg','sala'),time:now-150000},
      {id:'flow2',from:'owner',text:'Flow, faça um vídeo do Thor entrando no cinema da equipe.',time:now-90000},
      {id:'flow2s',from:'system',text:'Muse Principal · Gerente e executor do Flow: missão de vídeo recebida. Sessão do Flow conectada, Muse gerando no Flow oficial. [ponte-flow:flow2]',time:now-60000}];
    S.board.push({ id:'flow-mural', agentId:'muse-principal', agentName:'Muse Principal',
      title:'Muse Principal · imagem pronta no Flow — Batman de sunga', text:'Missão dada aqui na Sala da Equipe: batman de sunga. Resultado entregue aqui.',
      link:'https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/object/public/equipe/1798491850246-Batman-de-sunga.jpg', time:now-150000 });
    S.tasks.push({ id:'flow-tarefa', agentId:'muse-principal',
      title:'Imagem e vídeo (vídeo): Thor entrando no cinema', status:'fazendo',
      mission:'vídeo do Thor', created:now-90000, updatedAt:now-60000 });
    S.presence['muse-principal'] = { agente_id:'muse-principal', status:'trabalhando',
      atividade:'Muse gerando vídeo no Flow oficial conectado', visto_em:new Date(now-5000).toISOString() };
    screen = 'chat';
  }

  if (previewMode === 'canva') {
    // Previa simulada e rotulada da v3.81: missao de arte no Canva
    // volta para a sala (mesmo lugar da ordem) com anexo/mural,
    // Aprovar/Recusar e visualizar zoom/download. Sem categoria
    // Canva separada: Muse Principal executor, dono so loga.
    S.agents = [1,2,3,4,5,6].map(function(i){
      return { id:'muse-'+i, name:i===1 ? 'Muse Principal' : 'Muse '+i,
        platform:'muse', slot:i, role:i===1 ? 'Gerente' : 'Programador',
        mission:i===1 ? 'Coordenar a equipe.' : '', color:COLORS[i % COLORS.length],
        status:'ativo', example:false, lastActive:now-3600000, created:now-86400000 };
    }).concat([{ id:C.GEMINI_BRIDGE.id, name:'Gemini', platform:'gemini', slot:1,
      role:C.GEMINI_BRIDGE.role, mission:'', color:'#4CC9F0', status:'ativo',
      example:false, lastActive:now-1800000, created:now-3600000 }]);
    garantirMuseExecutorCanva();
    S.settings.canvaBridge.iniciado = true;
    S.settings.canvaBridge.sessaoConectada = false;
    S.settings.canvaBridge.pendentes = { canva2:{
      chamado:'Canva, faça um post da equipe no cinema para o Instagram.',
      tipo:'post', estado:'aguardando-login',
      comando:C.canvaComando('Canva, faça um post da equipe no cinema para o Instagram.'), criado:now } };
    S.messages = [
      {id:'canva1',from:'owner',text:'Canva, faça um cartaz do cinema da equipe com os funcionários na porta.',time:now-240000},
      {id:'canva1s',from:'system',text:'Muse Principal · Gerente e executor do Canva: missão de cartaz recebida aqui no chat do aplicativo. Você só loga no Canva oficial e ele termina escondido com modelo.',time:now-210000},
      {id:'canva1r',from:'agent',agentId:'muse-principal',agentName:'Muse Principal',role:C.CANVA_BRIDGE.role,
       text:C.canvaResultadoTexto('cartaz','Canva, faça um cartaz do cinema da equipe com os funcionários na porta.','Cartaz-cinema-equipe.jpg','https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/object/public/equipe/1798491850246-Batman-de-sunga.jpg','sala'),time:now-150000},
      {id:'canva2',from:'owner',text:'Canva, faça um post da equipe no cinema para o Instagram.',time:now-90000},
      {id:'canva2s',from:'system',text:'Muse Principal · Gerente e executor do Canva: missão de post recebida. Aguardando você logar no Canva oficial — só logar, o Muse termina escondido. [ponte-canva:canva2]',time:now-60000}];
    S.board.push({ id:'canva-mural', agentId:'muse-principal', agentName:'Muse Principal',
      title:'Muse Principal · cartaz pronto no Canva', text:'Missão dada aqui na Sala da Equipe: cartaz do cinema da equipe. Resultado entregue aqui.',
      link:'https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/object/public/equipe/1798491850246-Batman-de-sunga.jpg', time:now-150000 });
    S.tasks.push({ id:'canva-tarefa', agentId:'muse-principal',
      title:'Arte e design (post): equipe no cinema', status:'fazendo',
      mission:'post da equipe no cinema', created:now-90000, updatedAt:now-60000 });
    S.presence['muse-principal'] = { agente_id:'muse-principal', status:'trabalhando',
      atividade:'Muse criando arte no Canva oficial', visto_em:new Date(now-5000).toISOString() };
    screen = 'chat';
  }
  if (previewMode === 'github') {
    S.settings.github = { login:'conta-exemplo', nome:'Conta de exemplo', avatar:'', token:'previa', conectadoEm:now };
    S.settings.githubPending = { id:'gh-previa', repo:'meu-projeto', privado:true,
      mensagem:'Enviar projeto da equipe', estado:'aguardando', criado:now };
    S.messages.push(
      {id:'gh1',from:'owner',text:'Equipe, enviem o projeto para meu GitHub, repositório meu-projeto, privado.',time:now-120000},
      {id:'gh2',from:'agent',agentId:S.agents[0].id,agentName:'Muse Principal',role:'Gerente',
       text:'Preparei o envio para o seu GitHub. Repositório meu-projeto (privado), com README, projeto, tarefas e mural da equipe. Nada foi enviado ainda. [github:gh-previa] APROVAR?',time:now-60000});
    screen = 'chat';
  }
  if (previewMode === 'ajustes') {
    secureState.mode = 'seguro'; secureState.etapa = 'preparacao';
    secureState.msg = 'sala segura registrada; falta o corte (etapa 2) no banco';
    S.settings.team.participantes = [{ agente_id:'dono', ativa:true }]
      .concat(S.agents.map(function(a, i){
        return { agente_id:a.id, ativa:i !== 3 }; }));
    S.agents.forEach(function(a){
      S.settings.team.credenciais[a.id] = { credencial:'previa', registrada:true };
    });
  }
}
if (previewMode) {
  var telaPrevia = new URLSearchParams(location.search).get('tela');
  if (telaPrevia) screen = telaPrevia === 'grade' ? 'contas' : telaPrevia;
}
save(); render();
// v3.98: fila que ficou esperando antes de fechar o aplicativo
// continua ao abrir (so agente com chave e fila nao pausada).
if (!previewMode) setTimeout(function(){
  despachar();
}, 1200);
// v3.87: pre-carrega o joguinho escondido, com o aplicativo ja aberto
// e ocioso, para o clique em Escritorio abrir direto no jogo.
if (!previewMode) preCarregarHotel();
if (previewMode === 'gemini') setTimeout(function(){
  if (screen === 'ajustes') {
    document.querySelectorAll('.ajuste-cat').forEach(function(el){
      el.style.display = el.id === 'ajuste-gemini' ? '' : 'none';
      if (el.id === 'ajuste-gemini') el.open = true;
    });
    window.scrollTo(0, 0);
  }
}, 80);
if (previewMode === 'flow' || previewMode === 'canva') setTimeout(function(){
  var etapaViz = new URLSearchParams(location.search).get('visualizador');
  if (etapaViz) {
    abrirVisualizador(new URLSearchParams(location.search).get('img') || 'https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/object/public/equipe/1798491850246-Batman-de-sunga.jpg', 'Batman-de-sunga.jpg');
    if (etapaViz === 'zoom-mais' || etapaViz === 'download') {
      document.getElementById('vizMais').click();
      document.getElementById('vizMais').click();
    }
    if (etapaViz === 'zoom-menos') {
      document.getElementById('vizMais').click();
      document.getElementById('vizMais').click();
      document.getElementById('vizMenos').click();
    }
    if (etapaViz === 'download') toast('Download pronto: Batman-de-sunga.jpg (prévia simulada)');
  }
  if (screen === 'ajustes') {
    document.querySelectorAll('.ajuste-cat').forEach(function(el){
      el.style.display = el.id === 'ajuste-conta' ? '' : 'none';
      if (el.id === 'ajuste-conta') el.open = true;
    });
    window.scrollTo(0, 0);
  }
}, 80);
if (!previewMode && teamConfigured()) setTimeout(function(){ syncNow(false); }, 800);
