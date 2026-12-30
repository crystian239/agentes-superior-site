/* Escritório virtual ANIMADO (v1.8) — joguinho de verdade, pedido do dono:
   bonequinhos andando entre salas, trabalhando na mesa, lanchando na copa,
   descansando e no lazer. O comportamento segue a presença REAL da sala:
   trabalhando/processando/respondendo/lendo -> mesa da função;
   livre -> circula copa/descanso/lazer; sem anúncio recente -> dormindo
   no descanso com plaquinha apagada (nada fingido). */
(function(){
var W = 900, H = 2640;
var canvas = null, ctx = null, raf = 0, lastT = 0, simT = 0, ultimoDt = .016;

/* ---------- mapa: salas, portas e caminhos ---------- */
var NODES = {
  mesa0:[171,500],
  frenteMesa0:[137,530],
  mesa1:[281,526],
  frenteMesa1:[247,556],
  mesa2:[391,552],
  frenteMesa2:[357,582],
  mesa3:[501,578],
  frenteMesa3:[467,608],
  mesa4:[611,604],
  frenteMesa4:[577,634],
  escritorio:[430,500],
  sofaEscFrente:[330,400],
  quadro:[455,285],
  estanteLivro:[150,402],
  bebedouro:[600,356],
  plantaRegar:[748,572],
  corredorE:[450,606],
  corredorD:[450,606],
  portaEsc:[450,640],
  copaFora:[450,990],
  copaPorta:[450,1040],
  copaDentro:[450,1090],
  copaTopo:[470,1080],
  copaMeio:[470,1200],
  copaMesa1:[377,1242],
  copaMesa2:[717,1234],
  copaBalcao:[408,1212],
  copaGeladeira:[196,1166],
  copaBaixo:[450,1296],
  copaSaidaBaixo:[450,1296],
  descansoPorta:[420,1750],
  camaPe:[165,1860],
  cama:[252,1772],
  sofaFrente:[520,1940],
  sofa1:[512,1860],
  sofa2:[606,1860],
  poltronaFrente:[392,1942],
  poltrona:[330,1912],
  descansoBaixo:[450,1960],
  lazerEntrada:[380,2418],
  lazerMeio:[400,2620],
  lazerEsq:[250,2540],
  lazerDir:[590,2500],
  conversa1:[300,2620],
  conversa2:[500,2620],
  tvFrente:[400,2612],
  tv1:[364,2552],
  tv2:[454,2552],
  fliperama:[780,2484],
  sinucaTopo:[680,2520],
  sinuca:[585,2608],
  lazerPlanta:[140,2612]
};
var EDGES = [
  ['mesa0','frenteMesa0'],['mesa1','frenteMesa1'],['mesa2','frenteMesa2'],
  ['mesa3','frenteMesa3'],['mesa4','frenteMesa4'],
  ['frenteMesa0','frenteMesa1'],['frenteMesa1','frenteMesa2'],
  ['frenteMesa2','frenteMesa3'],['frenteMesa3','frenteMesa4'],
  ['frenteMesa0','escritorio'],['escritorio','sofaEscFrente'],
  ['sofaEscFrente','quadro'],['sofaEscFrente','estanteLivro'],
  ['escritorio','bebedouro'],['frenteMesa4','plantaRegar'],
  ['frenteMesa4','corredorE'],['corredorE','corredorD'],['corredorE','portaEsc'],
  ['portaEsc','copaFora'],
  ['copaFora','copaPorta'],['copaPorta','copaDentro'],['copaDentro','copaTopo'],
  ['copaDentro','copaMeio'],['copaMeio','copaMesa1'],['copaMeio','copaMesa2'],
  ['copaMeio','copaBalcao'],['copaBalcao','copaGeladeira'],
  ['copaMeio','copaBaixo'],['copaMeio','copaSaidaBaixo'],
  ['copaBaixo','descansoPorta'],
  ['descansoPorta','sofaFrente'],['descansoPorta','camaPe'],['camaPe','cama'],
  ['sofaFrente','sofa1'],['sofaFrente','sofa2'],
  ['sofaFrente','poltronaFrente'],['poltronaFrente','poltrona'],
  ['sofaFrente','descansoBaixo'],
  ['descansoBaixo','lazerEntrada'],
  ['lazerEntrada','lazerEsq'],['lazerEntrada','lazerDir'],
  ['lazerEsq','tvFrente'],['tvFrente','tv1'],['tvFrente','tv2'],['tv1','tv2'],
  ['lazerEsq','conversa1'],['lazerEsq','lazerPlanta'],
  ['conversa1','conversa2'],['conversa2','tvFrente'],['conversa2','lazerMeio'],
  ['lazerMeio','sinuca'],['lazerDir','sinucaTopo'],['lazerDir','fliperama'],
  ['sinucaTopo','sinuca']
];
var ADJ = {};
EDGES.forEach(function(e){
  (ADJ[e[0]] = ADJ[e[0]] || []).push(e[1]);
  (ADJ[e[1]] = ADJ[e[1]] || []).push(e[0]);
});
function rota(de, para){
  if (de === para) return [para];
  var fila = [de], veio = {}; veio[de] = null;
  while (fila.length){
    var atual = fila.shift();
    if (atual === para) break;
    (ADJ[atual] || []).forEach(function(v){
      if (!(v in veio)){ veio[v] = atual; fila.push(v); }
    });
  }
  if (!(para in veio)) return [para];
  var caminho = [], n = para;
  while (n){ caminho.unshift(n); n = veio[n]; }
  return caminho.slice(1);
}

var NODES2 = {
  reuniaoEntrada:[450,640],
  reuniaoTela:[610,486],
  reuniao1:[272,548],
  reuniao2:[628,548],
  reuniao3:[380,588],
  reuniao4:[520,484],
  escada:[450,640],
  banheiroPorta:[450,1080],
  banheiroMeio:[470,1256],
  banheiroEspelho:[560,1288],
  banheiroPia:[560,1288],
  banheiroSaida:[450,1300],
  varandaPorta:[430,1798],
  varandaMeio:[430,1960],
  varandaCadeira:[215,1904],
  varandaSofa:[470,1886],
  varandaSaida:[450,1960],
  quintalEntrada:[450,2418],
  quintalMeio:[470,2540],
  quintalPicnic:[737,2490],
  quintalBanco:[520,2586],
  quintalChurrasco:[716,2598],
  quintalPiscina:[300,2580]
};
var EDGES2 = [
  ['escada','reuniaoEntrada'],['reuniaoEntrada','reuniao1'],
  ['reuniaoEntrada','reuniao2'],['reuniaoEntrada','reuniao3'],
  ['reuniao3','reuniao4'],['reuniao4','reuniaoTela'],['reuniao2','reuniaoTela'],
  ['escada','banheiroPorta'],
  ['banheiroPorta','banheiroMeio'],['banheiroMeio','banheiroPia'],
  ['banheiroMeio','banheiroEspelho'],['banheiroMeio','banheiroSaida'],
  ['banheiroSaida','varandaPorta'],
  ['varandaPorta','varandaMeio'],['varandaMeio','varandaCadeira'],
  ['varandaMeio','varandaSofa'],['varandaMeio','varandaSaida'],
  ['varandaSaida','quintalEntrada'],
  ['quintalEntrada','quintalMeio'],['quintalMeio','quintalPicnic'],
  ['quintalMeio','quintalBanco'],['quintalMeio','quintalChurrasco'],
  ['quintalMeio','quintalPiscina']
];
var ADJ2 = {};
EDGES2.forEach(function(e){
  (ADJ2[e[0]] = ADJ2[e[0]] || []).push(e[1]);
  (ADJ2[e[1]] = ADJ2[e[1]] || []).push(e[0]);
});
function rota2(de, para){
  if (de === para) return [para];
  var fila = [de], veio = {}; veio[de] = null;
  while (fila.length){
    var atual = fila.shift();
    if (atual === para) break;
    (ADJ2[atual] || []).forEach(function(v){
      if (!(v in veio)){ veio[v] = atual; fila.push(v); }
    });
  }
  if (!(para in veio)) return [para];
  var caminho = [], n = para;
  while (n){ caminho.unshift(n); n = veio[n]; }
  return caminho.slice(1);
}
var NODES3 = {
  corredor0:[52,220],
  porta0:[168,344],
  quarto0:[505,372],
  cama0:[356,276],
  mesaQuarto0:[676,314],
  corredor1:[52,660],
  porta1:[168,784],
  quarto1:[505,812],
  cama1:[356,716],
  mesaQuarto1:[676,754],
  corredor2:[52,1100],
  porta2:[168,1224],
  quarto2:[505,1252],
  cama2:[356,1156],
  mesaQuarto2:[676,1194],
  corredor3:[52,1540],
  porta3:[168,1664],
  quarto3:[505,1692],
  cama3:[356,1596],
  mesaQuarto3:[676,1634],
  corredor4:[52,1980],
  porta4:[168,2104],
  quarto4:[505,2132],
  cama4:[356,2036],
  mesaQuarto4:[676,2074],
  corredor5:[52,2420],
  salaComum:[505,2600],
  escada:[52,2600],
  corredorTopo:[52,2420],
  corredorBaixo:[52,2600]
};
var EDGES3 = [
  ['escada','corredorBaixo'],['corredorBaixo','corredor5'],
  ['corredor5','corredorTopo'],['corredor5','salaComum'],
  ['corredor5','corredor4'],['corredor4','corredor3'],
  ['corredor3','corredor2'],['corredor2','corredor1'],
  ['corredor1','corredor0'],
  ['corredor0','porta0'],['porta0','quarto0'],['quarto0','cama0'],
  ['quarto0','mesaQuarto0'],
  ['corredor1','porta1'],['porta1','quarto1'],['quarto1','cama1'],
  ['quarto1','mesaQuarto1'],
  ['corredor2','porta2'],['porta2','quarto2'],['quarto2','cama2'],
  ['quarto2','mesaQuarto2'],
  ['corredor3','porta3'],['porta3','quarto3'],['quarto3','cama3'],
  ['quarto3','mesaQuarto3'],
  ['corredor4','porta4'],['porta4','quarto4'],['quarto4','cama4'],
  ['quarto4','mesaQuarto4']
];
var ADJ3 = {};
EDGES3.forEach(function(e){
  (ADJ3[e[0]] = ADJ3[e[0]] || []).push(e[1]);
  (ADJ3[e[1]] = ADJ3[e[1]] || []).push(e[0]);
});
function rota3(de, para){
  if (de === para) return [para];
  var fila = [de], veio = {}; veio[de] = null;
  while (fila.length){
    var atual = fila.shift();
    if (atual === para) break;
    (ADJ3[atual] || []).forEach(function(v){
      if (!(v in veio)){ veio[v] = atual; fila.push(v); }
    });
  }
  if (!(para in veio)) return [para];
  var caminho = [], n = para;
  while (n){ caminho.unshift(n); n = veio[n]; }
  return caminho.slice(1);
}
/* Cinema novo (escolha do dono): sala "Cinema" do CastielHP com
   poltronas vermelhas nos degraus de frente para a tela (sudoeste) e
   saguao da recepcao Habblet com bilheteria e pipoqueira. */
var NODES4 = {
  poltrona1:[428,469],
  poltronaFrente1:[384,481],
  poltrona2:[496,499],
  poltronaFrente2:[452,511],
  poltrona3:[564,528],
  poltronaFrente3:[520,540],
  poltrona4:[632,558],
  poltronaFrente4:[588,570],
  poltrona5:[700,587],
  poltronaFrente5:[656,599],
  projetor:[782,478],
  escadaCinema:[728,552],
  cinemaLateral:[432,646],
  cinemaCarpete:[440,790],
  cinemaEntrada:[450,980],
  cinemaCorredor:[450,1246],
  portaCinema:[450,1932],
  saguaoMeio:[450,2148],
  bilheteria:[205,2276],
  pipoqueira:[575,2276],
  refrigerante:[725,2296]
};
var EDGES4 = [
  ['cinemaCorredor','cinemaEntrada'],['cinemaEntrada','cinemaCarpete'],
  ['cinemaCarpete','cinemaLateral'],
  ['cinemaLateral','poltronaFrente1'],
  ['poltronaFrente5','escadaCinema'],['escadaCinema','projetor'],
  ['poltronaFrente1','poltronaFrente2'],['poltronaFrente2','poltronaFrente3'],
  ['poltronaFrente3','poltronaFrente4'],['poltronaFrente4','poltronaFrente5'],
  ['poltronaFrente1','poltrona1'],['poltronaFrente2','poltrona2'],
  ['poltronaFrente3','poltrona3'],['poltronaFrente4','poltrona4'],
  ['poltronaFrente5','poltrona5'],
  ['cinemaCorredor','portaCinema'],
  ['portaCinema','saguaoMeio'],['saguaoMeio','bilheteria'],
  ['saguaoMeio','pipoqueira'],['saguaoMeio','refrigerante']
];
/* Portas entre comodos empilhados: entra pela porta de um e aparece na
   porta do outro (nada de andar pelo telhado/parede da casca pronta). */
var PORTAS = {
  portaEsc:'copaFora', copaFora:'portaEsc',
  copaBaixo:'descansoPorta', descansoPorta:'copaBaixo',
  descansoBaixo:'lazerEntrada', lazerEntrada:'descansoBaixo',
  escada:'banheiroPorta', banheiroPorta:'escada',
  banheiroSaida:'varandaPorta', varandaPorta:'banheiroSaida',
  varandaSaida:'quintalEntrada', quintalEntrada:'varandaSaida',
  cinemaCorredor:'portaCinema', portaCinema:'cinemaCorredor'
};
var ADJ4 = {};
EDGES4.forEach(function(e){
  (ADJ4[e[0]] = ADJ4[e[0]] || []).push(e[1]);
  (ADJ4[e[1]] = ADJ4[e[1]] || []).push(e[0]);
});
function rota4(de, para){
  if (de === para) return [para];
  var fila = [de], veio = {}; veio[de] = null;
  while (fila.length){
    var atual = fila.shift();
    if (atual === para) break;
    (ADJ4[atual] || []).forEach(function(v){
      if (!(v in veio)){ veio[v] = atual; fila.push(v); }
    });
  }
  if (!(para in veio)) return [para];
  var caminho = [], n = para;
  while (n){ caminho.unshift(n); n = veio[n]; }
  return caminho.slice(1);
}
function escadaDoAndar(andar){
  return andar === 1 ? 'portaEsc' : andar === 4 ? 'portaCinema' : 'escada';
}
function nosDoAndar(andar){ return andar === 4 ? NODES4 : andar === 3 ? NODES3 : andar === 2 ? NODES2 : NODES; }
function rotaDoAndar(andar, de, para){
  return andar === 4 ? rota4(de, para) : andar === 3 ? rota3(de, para) : andar === 2 ? rota2(de, para) : rota(de, para);
}
var andarVisto = 1;
window.officeAndar = function(){ return andarVisto; };
window.officeFestaAgora = function(){ festa(); };
window.officeCorridaAgora = function(){
  andarVisto = 2;
  agentes.forEach(function(a, i){
    a.velocidadeExtra = 2.1;
    irPara(a, ['quintalPicnic','quintalPiscina','quintalBanco','quintalChurrasco','varandaSofa'][i],
      'conversa', 'correndo no quintal! 🏃', 2);
    a.espera = 8;
    setTimeout(function(){ a.velocidadeExtra = 1; }, 9000);
  });
};
window.officeIrParaAndar = function(n){ andarVisto = n; return andarVisto; };
window.officeSessaoCinema = function(){
  andarVisto = 4;
  agentes.forEach(function(a){ irSessaoCinema(a, a.info.seat === 4); });
};
window.officeOnde = function(){
  return agentes.map(function(a){
    return { name:a.info.name, andar:a.andar,
      onde:a.andar === 4 ? 'no cinema' : a.andar === 3 ? 'nos quartos' : a.andar === 2 ? 'no andar de cima' : 'no escritório',
      texto:a.andando ? 'andando' : (a.texto || '') };
  });
};
window.officeTrocarAndar = function(){
  andarVisto = andarVisto >= 4 ? 1 : andarVisto + 1;
  som('porta');
  return andarVisto;
};
var LAZER = [
  { node:'copaMesa1', pose:'comer', texto:'lanchando', tipo:'fome' },
  { node:'copaMesa2', pose:'comer', texto:'tomando café', tipo:'fome' },
  { node:'copaBalcao', pose:'lanche', texto:'lanchando no balcão', tipo:'fome' },
  { node:'copaGeladeira', pose:'costas', texto:'pegando um lanche', tipo:'fome' },
  { node:'sofa1', pose:'sofa', texto:'descansando no sofá', tipo:'energia' },
  { node:'sofa2', pose:'sofa', texto:'descansando no sofá', tipo:'energia' },
  { node:'poltrona', pose:'sofa', texto:'relaxando na poltrona', tipo:'energia' },
  { node:'tv1', pose:'tv', texto:'assistindo TV', tipo:'diversao' },
  { node:'tv2', pose:'tv', texto:'jogando videogame', tipo:'diversao' },
  { node:'fliperama', pose:'costas', texto:'no fliperama', tipo:'diversao' },
  { node:'sinuca', pose:'lado', texto:'jogando sinuca', tipo:'diversao' },
  { node:'lazerPlanta', pose:'pe', texto:'esticando as pernas', tipo:'energia' },
  { node:'quadro', pose:'quadro', texto:'escrevendo no quadro', tipo:'diversao' },
  { node:'bebedouro', pose:'agua', texto:'bebendo água', tipo:'fome' },
  { node:'estanteLivro', pose:'livro', texto:'lendo um livro', tipo:'diversao' },
  { node:'plantaRegar', pose:'regar', texto:'regando as plantas', tipo:'energia' },
  { node:'reuniao1', pose:'sofa', texto:'na sala de reunião', tipo:'diversao', andar:2 },
  { node:'banheiroPia', pose:'costas', texto:'lavando o rosto', tipo:'energia', andar:2 },
  { node:'varandaCadeira', pose:'sofa', texto:'tomando ar na varanda', tipo:'energia', andar:2 },
  { node:'varandaSofa', pose:'sofa', texto:'descansando na varanda', tipo:'energia', andar:2 },
  { node:'quintalPicnic', pose:'comer', texto:'lanche no quintal', tipo:'fome', andar:2 },
  { node:'quintalPiscina', pose:'pe', texto:'na beira da piscina', tipo:'diversao', andar:2 },
  { node:'quintalChurrasco', pose:'costas', texto:'fazendo churrasco', tipo:'fome', andar:2 },
  { node:'quintalBanco', pose:'sofa', texto:'sentado no quintal', tipo:'energia', andar:2 },
  { node:'copaMesa1', pose:'comer', texto:'bebendo café ☕', tipo:'energia' },
  { node:'copaMesa2', pose:'comer', texto:'bebendo suco 🧃', tipo:'fome' },
  { node:'varandaCadeira', pose:'sofa', texto:'bebendo refrigerante na varanda 🥤', tipo:'energia', andar:2 },
  { node:'quintalPicnic', pose:'comer', texto:'comemorando no quintal 🎉', tipo:'diversao', andar:2 },
  { node:'quintalPiscina', pose:'conversa', texto:'brincando na piscina 🏊', tipo:'diversao', andar:2 },
  { node:'sinuca', pose:'sinuca', texto:'brincando de sinuca 🎱', tipo:'diversao' },
  { node:'fliperama', pose:'costas', texto:'brincando no fliperama 🕹️', tipo:'diversao' },
  { node:'tv2', pose:'videogame', texto:'brincando de videogame 🎮', tipo:'diversao' },
  { node:'salaComum', pose:'conversa', texto:'comemorando com a equipe 🎊', tipo:'diversao', andar:3 },
  { node:'quadro', pose:'quadro', texto:'escrevendo ideia na lousa 💡', tipo:'diversao' },
  { node:'estanteLivro', pose:'pe', texto:'olhando o quadro de fotos 🖼️', tipo:'diversao' },
  { node:'quintalBanco', pose:'regar', texto:'regando o jardim 🌸', tipo:'energia', andar:2 },
  { node:'quintalPicnic', pose:'regar', texto:'cuidando das flores do jardim', tipo:'energia', andar:2 },
  { node:'bilheteria', pose:'sessao', texto:'sessão de cinema', tipo:'diversao', andar:4, sessao:true },
  { node:'bilheteria', pose:'sessao', texto:'sessão de cinema', tipo:'diversao', andar:4, sessao:true },
  { node:'pipoqueira', pose:'comer', texto:'pegando pipoca', tipo:'fome', andar:4 },
  { node:'refrigerante', pose:'refrigerante', texto:'pegando refrigerante', tipo:'fome', andar:4 }
];

var EQUIPE = [
  { seat:0, name:'Muse Principal', color:'#A6F750', pele:'#f2c79b', cabelo:'#2b2118', roupa:'#3f7d2c', calca:'#2e3a4a' },
  { seat:1, name:'Programador', color:'#4CC9F0', pele:'#c98d5f', cabelo:'#14100c', roupa:'#2470a8', calca:'#26303e' },
  { seat:2, name:'Revisor', color:'#FFB703', pele:'#f6d3ae', cabelo:'#6b4a1f', roupa:'#b07d10', calca:'#3a3348' },
  { seat:3, name:'Testador', color:'#F472B6', pele:'#a9713f', cabelo:'#0e0c0a', roupa:'#a83a72', calca:'#2c2c3e' },
  { seat:4, name:'Visual', color:'#F72585', pele:'#f2c79b', cabelo:'#7a2d5a', roupa:'#8e2a63', calca:'#33283e' }
];

var agentes = EQUIPE.map(function(e, i){
  var mesa = NODES['mesa' + e.seat];
  return { info:e, x:mesa[0], y:mesa[1], node:'mesa' + e.seat, caminho:[], andar:1,
    pose:'mesa', texto:'', fresco:false, modo:'offline', espera:2 + i * 1.7,
    fase:i * 1.3, dir:1, andando:false, semente:1234 + i * 777,
    necessidades:{ fome:40 + i * 13, energia:55 - i * 7, diversao:35 + i * 11 },
    gosto:{ fome:[.8,1.2,.6,.9,.7][i], energia:[.7,.6,1.1,.8,1.2][i],
            diversao:[1.1,.9,.7,1.3,.8][i] } };
});
function sorteio(a){
  a.semente = (a.semente * 1103515245 + 12345) % 2147483648;
  return a.semente / 2147483648;
}

var papeis = [];
function irPara(a, destino, pose, texto, andarDestino){
  if (a.pose === 'comer' && !a.andando && destino !== a.node && a.andar === 1)
    papeis.push({ x:a.x + 20, y:a.y - 70, tx:408, ty:1212, t:0 });
  andarDestino = andarDestino ||
    (NODES4[destino] ? 4 :
     NODES3[destino] && !NODES[destino] && !NODES2[destino] ? 3 :
     NODES2[destino] && !NODES[destino] ? 2 : 1);
  if (andarDestino !== a.andar) {
    var escadaAtual = escadaDoAndar(a.andar);
    var escadaDestino = escadaDoAndar(andarDestino);
    a.caminho = rotaDoAndar(a.andar, a.node, escadaAtual)
      .concat(['__escada:' + andarDestino])
      .concat(rotaDoAndar(andarDestino, escadaDestino, destino));
  } else {
    a.caminho = rotaDoAndar(a.andar, a.node, destino);
  }
  a.destinoPose = pose; a.destinoTexto = texto; a.destino = destino;
}
/* Sessao de cinema completa, acao dos personagens: bilheteria ->
   pipoqueira -> refrigerante -> poltrona -> aplauso -> sair comentando.
   Chamado para trabalhar interrompe na hora (decidir cancela). */
function proximaEtapaCinema(a){
  var etapa = a.etapasCinema.shift();
  if (!etapa) { a.emSessao = false; a.destinoSessao = null; a.espera = 6; return; }
  a.etapaEspera = etapa.espera;
  irPara(a, etapa.node, etapa.pose, etapa.texto, 4);
  a.espera = etapa.espera + 40;
  if (etapa.pose === 'aplauso') som('aplauso');
}
function irSessaoCinema(a, atrasado){
  a.emSessao = true;
  a.destinoSessao = 'poltrona' + (a.info.seat + 1);
  a.etapasCinema = [];
  if (atrasado)
    a.etapasCinema.push({ node:'saguaoMeio', pose:'pe',
      texto:'atrasado para o filme!', espera:10 });
  a.etapasCinema.push(
    { node:'bilheteria', pose:'bilheteria', texto:'comprando ingresso', espera:3 },
    { node:'pipoqueira', pose:'pipoqueira', texto:'pegando pipoca', espera:3 },
    { node:'refrigerante', pose:'refrigerante', texto:'pegando refrigerante', espera:3 },
    { node:a.destinoSessao, pose:'cinema',
      texto: atrasado ? 'cheguei atrasado! assistindo ao filme' : 'assistindo ao filme com pipoca',
      espera:24 },
    { node:a.destinoSessao, pose:'aplauso', texto:'aplaudindo o filme', espera:4 },
    { node:'saguaoMeio', pose:'conversa', texto:'que filme bom!', espera:5 });
  proximaEtapaCinema(a);
}
function decidir(a, estado){
  a.fresco = estado.fresco;
  if (a.modo === 'trabalho' && estado.modo === 'livre' && !a.entregando) {
    a.entregando = true;
    var r = relogio[a.info.name] = relogio[a.info.name] || { trabalho:0, descanso:0, entregas:0 };
    r.entregas++; moedas += 20;
    localStorage.setItem('officeMoedas', moedas);
    irPara(a, 'estanteLivro', 'pe', 'entregando no mural 📌');
    a.espera = 3;
    setTimeout(function(){ a.entregando = false; }, 6000);
    if (r.entregas % 5 === 0) window.officeFesta();
  }
  if (estado.modo === 'trabalho'){
    a.emSessao = false; a.etapasCinema = []; a.destinoSessao = null;
    if (a.modo !== 'trabalho' || a.destino !== 'mesa' + a.info.seat)
      irPara(a, 'mesa' + a.info.seat, 'mesa', estado.texto);
    else if (!a.caminho.length) a.texto = estado.texto;
    a.modo = 'trabalho';
  } else if (estado.modo === 'livre'){
    if (a.modo !== 'livre'){ a.modo = 'livre'; a.espera = 0; }
    if (a.emSessao) return;
    if (!a.caminho.length && a.espera <= 0){
      var agoraD = new Date();
      var hoje = agoraD.toDateString();
      if (agoraD.getHours() >= 7 && agoraD.getHours() < 10 && a.cafeDia !== hoje) {
        a.cafeDia = hoje;
        irPara(a, ['copaMesa1','copaMesa2','copaBalcao','copaGeladeira','copaMeio'][a.info.seat],
          a.info.seat === 2 ? 'lanche' : a.info.seat >= 3 ? 'pe' : 'comer', 'café da manhã: plano do dia ☕');
        a.espera = 14; return;
      }
      if (agoraD.getDay() === 5 && agoraD.getHours() >= 18 && a.filmeDia !== hoje) {
        a.filmeDia = hoje;
        irSessaoCinema(a, a.info.seat === 4);
        return;
      }
      var ocupados = {};
      agentes.forEach(function(o){ if (o !== a && o.destino) ocupados[o.destino] = true;
        if (o !== a && o.destinoSessao) ocupados[o.destinoSessao] = true; });
      var livres = LAZER.filter(function(o){ return !ocupados[o.node]; });
      if (!livres.length) livres = LAZER;
      /* vida propria: ele mesmo decide pelo que esta precisando mais,
         do gosto dele, com um pouco de imprevisto — nada de sequencia */
      var op = livres[0], melhor = -1;
      livres.forEach(function(o){
        var nota = a.necessidades[o.tipo] * a.gosto[o.tipo] + sorteio(a) * 35;
        if (nota > melhor){ melhor = nota; op = o; }
      });
      a.necessidades[op.tipo] = Math.max(5, a.necessidades[op.tipo] - 55);
      if (op.sessao) { irSessaoCinema(a, false); return; }
      irPara(a, op.node, op.pose, op.texto, op.andar || 1);
      a.espera = 7 + sorteio(a) * 8;
    }
  } else {
    var minhaCama = 'cama' + a.info.seat;
    if (a.modo !== 'offline' || a.destino !== minhaCama)
      irPara(a, minhaCama, 'dormindo', '', 3);
    a.modo = 'offline';
  }
}
function passo(a, dt){
  a.fase += dt * (a.andando ? 11 : 2.2);
  a.tempoLocal = (a.tempoLocal || 0) + dt;
  a.necessidades.fome = Math.min(100, a.necessidades.fome + dt * 1.1);
  a.necessidades.energia = Math.min(100, a.necessidades.energia + dt * .8);
  a.necessidades.diversao = Math.min(100, a.necessidades.diversao + dt * .9);
  if (a.espera > 0 && !a.caminho.length) a.espera -= dt;
  if (a.emSessao && !a.caminho.length) {
    a.etapaEspera = (a.etapaEspera || 0) - dt;
    if (a.etapaEspera <= 0) proximaEtapaCinema(a);
  }
  if (a.transicao !== undefined && a.transicao < 1) a.transicao = Math.min(1, a.transicao + dt * 2.4);
  if (!a.caminho.length){ a.andando = false; return; }
  if (String(a.caminho[0]).indexOf('__escada') === 0) {
    a.andar = +a.caminho.shift().split(':')[1];
    a.node = escadaDoAndar(a.andar);
    var esc = nosDoAndar(a.andar)[a.node];
    a.x = esc[0]; a.y = esc[1];
    som('porta');
    return;
  }
  if (PORTAS[a.node] && PORTAS[a.node] === a.caminho[0]) {
    a.node = a.caminho.shift();
    var destinoPorta = nosDoAndar(a.andar)[a.node];
    a.x = destinoPorta[0]; a.y = destinoPorta[1];
    som('porta');
    if (!a.caminho.length) {
      a.pose = a.destinoPose || 'pe'; a.transicao = 0; a.tempoLocal = 0;
      a.texto = a.destinoTexto || ''; a.andando = false;
    }
    return;
  }
  var alvo = nosDoAndar(a.andar)[a.caminho[0]];
  var dx = alvo[0] - a.x, dy = alvo[1] - a.y;
  var dist = Math.hypot(dx, dy);
  var vel = 118 * (a.velocidadeExtra || 1) * dt;
  a.andando = true;
  if (dx) a.dir = dx > 0 ? 1 : -1;
  if (dist <= vel){
    a.x = alvo[0]; a.y = alvo[1]; a.node = a.caminho.shift();
    if (!a.caminho.length){
      a.pose = a.destinoPose || 'pe';
      a.transicao = 0; /* sentar/deitar descendo de verdade */
      a.tempoLocal = 0;
      a.texto = a.destinoTexto || '';
      a.andando = false;
    }
  } else {
    a.vx = dx / dist; a.vy = dy / dist;
    a.x += dx / dist * vel; a.y += dy / dist * vel;
    a.pose = 'pe';
  }
}

/* ---------- desenho ---------- */
function ret(x, y, w, h, cor){ ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); }
function redondo(x, y, w, h, r, cor){
  ctx.fillStyle = cor; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
}
function piso(x, y, w, h, c1, c2){
  ret(x, y, w, h, c1);
  ctx.fillStyle = c2;
  for (var i = 0; i < w / 45; i++) for (var j = 0; j < h / 45; j++)
    if ((i + j) % 2 === 0) ctx.fillRect(x + i * 45, y + j * 45, 45, 45);
}
function parede(x, y, w, h){ ret(x, y, w, h, '#e8e2d4'); ret(x, y + h - 6, w, 6, '#cbbfa5'); }
function placaSala(x, y, texto){
  ctx.font = '800 19px system-ui, sans-serif';
  var w = ctx.measureText(texto).width + 30;
  redondo(x - w / 2, y, w, 34, 17, 'rgba(16,32,22,.92)');
  ctx.fillStyle = '#d9f7b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(texto, x, y + 18);
}
function planta(x, y, s){
  ret(x - 13 * s, y, 26 * s, 22 * s, '#b5651d');
  ret(x - 15 * s, y - 4 * s, 30 * s, 7 * s, '#8f4f16');
  ctx.fillStyle = '#2e8b3a';
  [[0,-34,15],[-17,-24,12],[17,-24,12],[-9,-44,11],[10,-45,11]].forEach(function(f){
    ctx.beginPath(); ctx.arc(x + f[0] * s, y + f[1] * s, f[2] * s, 0, 7); ctx.fill();
  });
  ctx.fillStyle = '#43b04f';
  ctx.beginPath(); ctx.arc(x - 4 * s, y - 38 * s, 9 * s, 0, 7); ctx.fill();
}
function estante(x, y){
  ret(x, y, 118, 128, '#7a5230'); ret(x + 6, y + 6, 106, 116, '#5d3e22');
  var cores = ['#c0392b','#2470a8','#2e8b3a','#e6a817','#7a4a9e','#d96c2c'];
  for (var p = 0; p < 3; p++){
    ret(x + 6, y + 42 + p * 40, 106, 6, '#7a5230');
    for (var i = 0; i < 8; i++)
      ret(x + 12 + i * 13, y + 14 + p * 40 + (i % 3) * 3, 10, 28 - (i % 3) * 3,
          cores[(i + p * 2) % cores.length]);
  }
}
function mesaTrabalho(x, y, cor){
  ret(x - 62, y + 26, 124, 12, 'rgba(60,50,30,.18)');
  ret(x - 66, y - 14, 132, 46, '#f4f1e8');
  ret(x - 66, y - 14, 132, 8, '#ffffff');
  ret(x - 66, y + 24, 132, 8, '#d8d2c2');
  ret(x - 34, y - 62, 68, 48, '#20242c');
  ret(x - 30, y - 58, 60, 40, '#123524');
  ctx.fillStyle = cor;
  for (var i = 0; i < 4; i++) ret(x - 25, y - 52 + i * 9, 18 + ((i * 13) % 26), 4, cor);
  ret(x - 5, y - 14, 10, 8, '#20242c');
  ret(x - 26, y + 2, 52, 14, '#2c313a');
  ctx.fillStyle = '#454c59';
  for (var k = 0; k < 6; k++) ret(x - 22 + k * 8, y + 5, 6, 3, '#454c59');
  ret(x + 40, y - 4, 13, 16, '#c0392b'); ret(x + 53, y, 6, 8, '#96281b');
  ret(x - 58, y - 2, 16, 20, '#f7e8b0');
  /* cadeira */
  ret(x - 24, y + 44, 48, 14, '#2f6fb2');
  ret(x - 24, y + 56, 48, 26, '#26598f');
  ret(x - 4, y + 82, 8, 16, '#3a3f47');
  ret(x - 20, y + 96, 40, 6, '#3a3f47');
}
function sofa(x, y, w, cor, escuro){
  ret(x - w / 2, y + 34, w, 10, 'rgba(60,50,30,.16)');
  redondo(x - w / 2, y - 26, w, 62, 14, cor);
  redondo(x - w / 2, y - 26, w, 26, 13, escuro);
  redondo(x - w / 2 - 12, y - 8, 24, 48, 10, escuro);
  redondo(x + w / 2 - 12, y - 8, 24, 48, 10, escuro);
  ret(x - 2, y - 24, 4, 56, 'rgba(0,0,0,.14)');
}
function mesaRedonda(x, y){
  ctx.fillStyle = 'rgba(60,50,30,.16)';
  ctx.beginPath(); ctx.ellipse(x, y + 34, 62, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#a9743f'; ctx.beginPath(); ctx.ellipse(x, y, 66, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c08a4e'; ctx.beginPath(); ctx.ellipse(x, y - 5, 66, 34, 0, 0, 7); ctx.fill();
  ret(x - 5, y + 18, 10, 22, '#7a5230');
  ctx.fillStyle = '#fdfdfa';
  ctx.beginPath(); ctx.ellipse(x - 26, y - 8, 15, 8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 28, y - 4, 15, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e6a817';
  ctx.beginPath(); ctx.ellipse(x - 26, y - 9, 9, 5, 0, 0, 7); ctx.fill();
  ret(x + 2, y - 24, 12, 16, '#c0392b');
}
function desenharMapa(){
  piso(0, 0, W, H, '#ddd6c4', '#d2c9b2');
  /* escritório */
  piso(24, 24, 852, 536, '#e9e4d2', '#ded5bd');
  redondo(150, 452, 600, 84, 20, '#b8c9a8');
  estante(48, 52); estante(734, 52);
  redondo(300, 66, 300, 92, 12, '#fdfdfa');
  ret(322, 88, 180, 10, '#9db08f'); ret(322, 108, 230, 10, '#c4d2b2'); ret(322, 128, 140, 10, '#c4d2b2');
  planta(212, 196, 1); planta(688, 196, 1);
  EQUIPE.forEach(function(e){
    var m = NODES['mesa' + e.seat];
    mesaTrabalho(m[0], m[1] - 62, e.color);
  });
  placaSala(450, 30, 'ESCRITÓRIO');
  /* copa */
  piso(24, 644, 412, 352, '#f0e2c8', '#e6d3ae');
  ret(44, 664, 372, 52, '#8a5a33'); ret(44, 664, 372, 10, '#a9743f');
  ret(70, 676, 60, 30, '#3a3f47'); ret(150, 676, 46, 30, '#c0392b');
  ret(356, 652, 62, 96, '#dfe6ea'); ret(356, 652, 62, 8, '#b9c6ce');
  ret(404, 686, 6, 34, '#8fa3ad');
  mesaRedonda(150, 806); mesaRedonda(332, 806);
  planta(66, 962, .9);
  placaSala(230, 650, 'COPA · LANCHE');
  /* descanso */
  piso(464, 644, 412, 352, '#d9e2ee', '#c9d6e8');
  redondo(520, 880, 300, 88, 22, '#a8bdd6');
  sofa(660, 826, 210, '#5b7fa6', '#47688c');
  redondo(492, 706, 96, 74, 16, '#7a94b5');
  ret(736, 676, 122, 88, '#8a5a33');
  redondo(744, 684, 106, 72, 10, '#fdfdfa');
  redondo(744, 684, 106, 72, 10, '#7fb2d9');
  redondo(750, 690, 44, 30, 9, '#ffffff');
  planta(838, 962, .9);
  placaSala(670, 650, 'DESCANSO');
  /* lazer */
  piso(24, 1104, 852, 292, '#e4d8ee', '#d5c6e6');
  redondo(120, 1236, 420, 128, 24, '#b49ad1');
  ret(196, 1128, 268, 92, '#20242c');
  ret(206, 1138, 248, 72, '#1d4e5e');
  ctx.fillStyle = '#7fe3c0';
  ctx.beginPath(); ctx.arc(330, 1174, 24, 0, 7); ctx.fill();
  ret(300, 1168, 60, 8, '#fdfdfa');
  sofa(354, 1256, 250, '#7a4a9e', '#623a80');
  ret(664, 1132, 104, 128, '#33283e');
  ret(678, 1146, 76, 62, '#123524');
  ctx.fillStyle = '#F72585'; ret(700, 1162, 32, 10, '#F72585');
  ctx.fillStyle = '#a6f750'; ret(700, 1182, 22, 8, '#a6f750');
  ret(682, 1222, 68, 26, '#4a3a5e');
  ctx.fillStyle = '#e6a817'; ctx.beginPath(); ctx.arc(716, 1235, 9, 0, 7); ctx.fill();
  redondo(548, 1286, 190, 86, 18, '#2e7d4f');
  redondo(562, 1298, 162, 62, 14, '#35965f');
  ['#fdfdfa','#c0392b','#e6a817','#2470a8'].forEach(function(c, i){
    ctx.fillStyle = c; ctx.beginPath();
    ctx.arc(600 + i * 26, 1322 + (i % 2) * 14, 8, 0, 7); ctx.fill();
  });
  planta(92, 1180, 1); planta(812, 1180, 1);
  placaSala(450, 1110, 'LAZER');
  /* paredes com portas */
  parede(0, 0, W, 20); parede(0, H - 20, W, 20);
  parede(0, 0, 20, H); parede(W - 20, 0, 20, H);
  parede(20, 560, 386, 20); parede(494, 560, 386, 20);
  parede(20, 996, 176, 20); parede(284, 996, 332, 20); parede(704, 996, 176, 20);
  parede(436, 644, 28, 352);
  parede(20, 1084, 386, 20); parede(494, 1084, 386, 20);
}
function contorno(x, y, w, h, r){
  ctx.strokeStyle = 'rgba(38,30,24,.55)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.stroke();
}
/* Folha Habbo (assets/habbo/personagens-habbo.png), celula 64x110, uma linha
   por funcionario: colunas 0-7 em pe (8 direcoes), 8-39 andando
   (8 direcoes x 4 quadros), 40-47 sentado, 48-55 deitado, 56-63 acenando,
   64-67 dancando, 68 segurando item, 69 bebendo, 70 sentado com item,
   71-78 sentado com item nas 8 direcoes, 79-86 segurando, 87-94 bebendo. */
function direcaoHabbo(vx, vy){
  var d = Math.round(Math.atan2(vx, -vy) / (Math.PI / 4)) - 1;
  return ((d % 8) + 8) % 8;
}
function desenharSpriteHabbo(seat, coluna, x, y, larg){
  var alt = larg * 110 / 64;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(habboImg, coluna * 64, seat * 110, 64, 110,
    x - larg / 2, y - alt, larg, alt);
  ctx.imageSmoothingEnabled = true;
}
/* Direcao de sentar de cada assento = direcao do movel no mapa
   (0 nordeste, 2 sudeste, 4 sudoeste, 6 noroeste). */
var DIR_ASSENTO = {
  mesa0:0, mesa1:0, mesa2:0, mesa3:0, mesa4:0,
  copaMesa1:4, copaMesa2:4, sofa1:4, sofa2:4, poltrona:2,
  tv1:0, tv2:0, reuniao1:2, reuniao2:6, reuniao3:0, reuniao4:4,
  varandaCadeira:4, varandaSofa:4, quintalPicnic:4, quintalBanco:4,
  poltrona1:4, poltrona2:4, poltrona3:4, poltrona4:4, poltrona5:4,
  mesaQuarto0:0, mesaQuarto1:0, mesaQuarto2:0, mesaQuarto3:0, mesaQuarto4:0
};
/* Para onde o funcionario olha em pe em cada lugar (0 nordeste ... 6 noroeste) */
var DIR_PE = {
  quadro:6, estanteLivro:6, bebedouro:0, plantaRegar:0,
  copaBalcao:6, copaGeladeira:6, fliperama:0, sinuca:0,
  banheiroPia:0, banheiroEspelho:0, quintalChurrasco:0, quintalPiscina:4,
  bilheteria:0, pipoqueira:0, refrigerante:0, projetor:4, reuniaoTela:4
};
function spritePersonagem(a){
  if (!habboPronto) return false;
  var larg = a.andar === 3 ? 64 : a.andar === 4 ? 76 : 72;
  ctx.fillStyle = 'rgba(40,40,30,.25)';
  ctx.beginPath(); ctx.ellipse(a.x, a.y + 5, 26, 8, 0, 0, 7); ctx.fill();
  var coluna;
  if (a.andando) {
    /* andando reto, corpo virado para onde anda, pernas e bracos quadro a quadro */
    var dir = direcaoHabbo(a.vx || 0, a.vy || 0);
    var quadro = Math.floor(simT * 8 + a.info.seat) % 4;
    coluna = 8 + dir * 4 + quadro;
    desenharSpriteHabbo(a.info.seat, coluna, a.x, a.y + 6, larg);
  } else if (simT < festaAte && a.modo === 'livre') {
    coluna = 64;
    desenharSpriteHabbo(a.info.seat, coluna, a.x, a.y + 6 - Math.abs(Math.sin(simT * 6 + a.info.seat)) * 12, larg);
  } else if (a.pose === 'dormindo') {
    /* deitado alinhado com a cama: cabeca no travesseiro (nordeste),
       pes para sudoeste, coberta por cima do corpo */
    var tD = a.transicao === undefined ? 1 : a.transicao;
    if (tD < .4) {
      desenharSpriteHabbo(a.info.seat, 0, a.x, a.y + 6, larg);
    } else {
      ctx.save();
      ctx.translate(a.x, a.y - 18 - (1 - tD) * 10);
      ctx.rotate(0.70);
      desenharSpriteHabbo(a.info.seat, 48, 0, 58, larg + 14);
      ctx.restore();
    }
    ctx.fillStyle = '#47688c'; ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    var z = (simT * .8 + a.info.seat) % 1;
    ctx.globalAlpha = 1 - z;
    ctx.fillText('Z', a.x + 52 + z * 14, a.y - 72 - z * 30);
    ctx.globalAlpha = 1;
  } else {
    var sentado = ['mesa','sofa','tv','cinema','sentado','comer'].indexOf(a.pose) >= 0;
    var dirSentado = DIR_ASSENTO[a.node] !== undefined ? DIR_ASSENTO[a.node] : 2;
    if (sentado) {
      var t = a.transicao === undefined ? 1 : a.transicao;
      if (t < .35) {
        /* chegou, vira o corpo para a direcao do banco/cadeira */
        desenharSpriteHabbo(a.info.seat, dirSentado, a.x, a.y + 6, larg);
      } else if (t < .75) {
        /* descendo para sentar: corpo abaixa ate o assento */
        var descida = (t - .35) / .4;
        var colDescida = (a.pose === 'comer' || a.pose === 'cinema')
          ? 71 + dirSentado : 40 + dirSentado;
        desenharSpriteHabbo(a.info.seat, colDescida, a.x, a.y - 8 + descida * 14, larg);
      } else if (a.pose === 'comer' || a.pose === 'cinema') {
        /* sentado no centro do assento, mesma direcao do movel,
           com item na mao, joelhos dobrados, pernas e pes aparecendo */
        desenharSpriteHabbo(a.info.seat, 71 + dirSentado, a.x, a.y + 6, larg);
      } else {
        desenharSpriteHabbo(a.info.seat, 40 + dirSentado, a.x, a.y + 6, larg);
      }
    } else if (a.pose === 'aplauso') {
      desenharSpriteHabbo(a.info.seat, 60, a.x,
        a.y + 6 - Math.abs(Math.sin(simT * 7 + a.info.seat)) * 9, larg);
    } else if (a.pose === 'conversa') {
      var falando = a.texto && a.texto.indexOf('ouvindo') < 0;
      coluna = falando && Math.floor(simT * 2 + a.info.seat) % 2 === 0
        ? 56 + (a.dir > 0 ? 2 : 4) : (a.dir > 0 ? 2 : 4);
      desenharSpriteHabbo(a.info.seat, coluna, a.x, a.y + 6, larg);
    } else {
      var dirPe = DIR_PE[a.node] !== undefined ? DIR_PE[a.node] : 2;
      if (a.pose === 'agua' || a.pose === 'refrigerante')
        desenharSpriteHabbo(a.info.seat, 87 + dirPe, a.x, a.y + 6, larg);
      else if (a.pose === 'regar' || a.pose === 'quadro' ||
               a.pose === 'lanche' || a.pose === 'livro' ||
               a.pose === 'bilheteria' || a.pose === 'pipoqueira')
        desenharSpriteHabbo(a.info.seat, 79 + dirPe, a.x, a.y + 6, larg);
      else if (a.pose === 'lado')
        desenharSpriteHabbo(a.info.seat, 1, a.x, a.y + 6, larg);
      else
        desenharSpriteHabbo(a.info.seat, dirPe, a.x, a.y + 6, larg);
    }
  }
  desenharInteracao(a);
  return true;
}
function desenharRoupa(a){
  var roupa = '';
  try { roupa = localStorage.getItem('roupaEquipe') || ''; } catch(e) {}
  if (!roupa || a.pose === 'dormindo' || a.andando) return;
  ctx.fillStyle = '#ffd65a';
  ctx.fillRect(a.x - 20, a.y - 118, 40, 9);
}
function bonequinho(a){
  if (spritePersonagem(a)) { desenharRoupa(a); return; }
  var e = a.info, x = a.x, y = a.y;
  var andando = a.andando;
  var balanco = andando ? Math.sin(a.fase) : 0;
  var bob = andando ? Math.abs(Math.sin(a.fase)) * 4 : Math.sin(a.fase) * 1;
  ctx.fillStyle = 'rgba(40,40,30,.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 5, 24, 8, 0, 0, 7); ctx.fill();

  if (a.pose === 'dormindo' && !andando){
    redondo(x - 52, y - 30, 104, 34, 16, e.roupa);
    contorno(x - 52, y - 30, 104, 34, 16);
    ctx.fillStyle = e.pele; ctx.beginPath(); ctx.arc(x - 38, y - 28, 17, 0, 7); ctx.fill();
    ctx.fillStyle = e.cabelo; ctx.beginPath(); ctx.arc(x - 43, y - 35, 16, Math.PI, 7); ctx.fill();
    ctx.fillStyle = '#47688c'; ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    var z = (simT * .8 + a.info.seat) % 1;
    ctx.globalAlpha = 1 - z;
    ctx.fillText('Z', x - 20 + z * 14, y - 56 - z * 30);
    ctx.globalAlpha = 1;
    return;
  }
  var sentado = (a.pose === 'mesa' || a.pose === 'sentado' || a.pose === 'comer') && !andando;
  var deCostas = a.pose === 'mesa' && sentado;
  var baseY = y - bob;
  var quadril = sentado ? baseY - 30 : baseY - 40;
  /* pernas e sapatos */
  if (sentado){
    ret(x - 18, quadril + 10, 14, 24, e.calca); ret(x + 4, quadril + 10, 14, 24, e.calca);
    ret(x - 20, quadril + 32, 18, 8, '#26221e'); ret(x + 3, quadril + 32, 18, 8, '#26221e');
  } else {
    var p1 = balanco * 11, p2 = -balanco * 11;
    ret(x - 15 + p1 * .4, quadril, 13, 38 - Math.abs(p1) * .4, e.calca);
    ret(x + 2 + p2 * .4, quadril, 13, 38 - Math.abs(p2) * .4, e.calca);
    ret(x - 18 + p1, baseY - 6, 18, 8, '#26221e');
    ret(x + 1 + p2, baseY - 6, 18, 8, '#26221e');
    ret(x - 18 + p1, baseY - 6, 18, 3, '#4a4238');
    ret(x + 1 + p2, baseY - 6, 18, 3, '#4a4238');
  }
  /* tronco com sombra e gola */
  redondo(x - 20, quadril - 40, 40, 46, 11, e.roupa);
  contorno(x - 20, quadril - 40, 40, 46, 11);
  ret(x + 8, quadril - 36, 10, 38, 'rgba(0,0,0,.14)');
  ret(x - 20, quadril - 12, 40, 7, 'rgba(0,0,0,.16)');
  if (!deCostas) redondo(x - 8, quadril - 42, 16, 10, 5, e.pele);
  /* bracos */
  var bracoY = quadril - 36;
  function braco(bx, by, alt){
    redondo(bx, by, 12, alt, 6, e.roupa); contorno(bx, by, 12, alt, 6);
    ctx.fillStyle = e.pele; ctx.beginPath();
    ctx.arc(bx + 6, by + alt + 3, 6, 0, 7); ctx.fill();
  }
  if (a.pose === 'mesa' && sentado){
    braco(x - 29, bracoY + 10, 28); braco(x + 17, bracoY + 10, 28);
  } else if (a.pose === 'comer' && sentado){
    var come = Math.sin(simT * 3.4 + a.info.seat * 2) > 0;
    braco(x - 29, bracoY + 8, 28);
    braco(x + 17, bracoY + (come ? -8 : 10), 28);
    if (come) ret(x + 18, bracoY - 16, 11, 8, '#e6a817');
  } else if (a.pose === 'conversa' && !andando){
    var gesticula = Math.sin(simT * 5 + a.info.seat * 3) > 0 && a.texto;
    braco(x - 29, bracoY + 8, 32);
    braco(x + 17, bracoY + (gesticula ? -4 : 8), 32);
  } else {
    var b1 = andando ? -balanco * 8 : Math.sin(a.fase) * 2;
    braco(x - 30, bracoY + b1 * .5, 34);
    braco(x + 18, bracoY - b1 * .5, 34);
  }
  /* cabeca: cabelo volumoso com brilho, rosto quando de frente */
  var cabY = quadril - 62;
  ctx.fillStyle = e.pele; ctx.beginPath(); ctx.arc(x, cabY, 19, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(38,30,24,.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, cabY, 19, 0, 7); ctx.stroke();
  ctx.fillStyle = e.cabelo;
  if (deCostas){
    ctx.beginPath(); ctx.arc(x, cabY - 2, 20, 0, 7); ctx.fill();
    redondo(x - 20, cabY - 6, 40, 30, 14, e.cabelo);
    ctx.fillStyle = 'rgba(255,255,255,.20)';
    ctx.beginPath(); ctx.ellipse(x - 7, cabY - 12, 10, 6, -.5, 0, 7); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(x, cabY - 5, 20, Math.PI * .92, Math.PI * 2.08); ctx.fill();
    redondo(x - 20, cabY - 16, 40, 12, 6, e.cabelo);
    ret(x - 20, cabY - 10, 7, 18, e.cabelo); ret(x + 13, cabY - 10, 7, 18, e.cabelo);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.ellipse(x - 8, cabY - 15, 9, 5, -.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#26221e';
    ret(x - 10 + a.dir * 2, cabY + 2, 5, 6, '#26221e');
    ret(x + 5 + a.dir * 2, cabY + 2, 5, 6, '#26221e');
    ctx.fillStyle = '#ffffff';
    ret(x - 9 + a.dir * 2, cabY + 3, 2, 2, '#ffffff');
    ret(x + 6 + a.dir * 2, cabY + 3, 2, 2, '#ffffff');
    ret(x - 5 + a.dir * 2, cabY + 11, 10, 3, '#a35a44');
    ctx.fillStyle = 'rgba(244,140,140,.5)';
    ctx.beginPath(); ctx.arc(x - 13, cabY + 9, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 13, cabY + 9, 4, 0, 7); ctx.fill();
  }
}
function balaoEPlaca(a){
  var x = a.x, topo = a.y - 132;
  if (a.pose === 'dormindo' && !a.andando) topo = a.y - 78;
  var texto = a.andando ? '' : a.texto;
  if (texto && a.modo === 'trabalho' && /respondendo|escrevendo/.test(texto)) {
    var letras = Math.floor((simT * 14 + a.info.seat * 9) % (texto.length + 14));
    texto = texto.slice(0, Math.max(3, letras)) + '▌';
  }
  if (texto){
    ctx.font = '600 19px system-ui, sans-serif';
    var w = Math.min(250, ctx.measureText(texto).width + 30);
    var bx = Math.max(8, Math.min(W - w - 8, x - w / 2));
    redondo(bx, topo - 42, w, 38, 18, '#fdfdfa');
    ctx.fillStyle = '#fdfdfa';
    ctx.beginPath();
    ctx.moveTo(x - 8, topo - 6); ctx.lineTo(x + 8, topo - 6); ctx.lineTo(x, topo + 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c2e24'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var t = texto;
    while (ctx.measureText(t).width > w - 24 && t.length > 4) t = t.slice(0, -2);
    if (t !== texto) t += '…';
    ctx.fillText(t, bx + w / 2, topo - 22);
  }
  ctx.font = '800 18px system-ui, sans-serif';
  var pw = ctx.measureText(a.info.name).width + 42;
  var px = Math.max(6, Math.min(W - pw - 6, x - pw / 2));
  ctx.globalAlpha = a.fresco ? 1 : .5;
  redondo(px, a.y + 14, pw, 32, 16, 'rgba(20,28,36,.94)');
  ctx.fillStyle = a.info.color;
  ctx.beginPath(); ctx.arc(px + 17, a.y + 30, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(a.info.name, px + 30, a.y + 31);
  ctx.globalAlpha = 1;
}
var persImg = null, persPronto = false;
if (typeof Image !== 'undefined') {
  persImg = new Image();
  persImg.onload = function(){ persPronto = true; };
  persImg.src = 'personagens.png';
}
var mapaImg = null, mapaPronto = false, mapa2Img = null, mapa2Pronto = false, mapa3Img = null, mapa3Pronto = false;
var mapa4Img = null, mapa4Pronto = false;
var habboImg = null, habboPronto = false, boltImg = null, boltPronto = false;
var objetosHabbo = {};
if (typeof Image !== 'undefined') {
  habboImg = new Image();
  habboImg.onload = function(){ habboPronto = true; };
  habboImg.src = 'habbo/personagens-habbo.png';
  boltImg = new Image();
  boltImg.onload = function(){ boltPronto = true; };
  boltImg.src = 'habbo/bolt.png';
  mapa4Img = new Image();
  mapa4Img.onload = function(){ mapa4Pronto = true; };
  mapa4Img.src = 'mapa-cinema.jpg';
  ['cine_popcorn','cine_soda','cine_projector','cine_ticket_booth','cine_pstr_0',
   'cine_pstr_1','cine_light1','cine_bigcorn','cine_curtain_red','hc_tv','hc_lmp','hc_bkshlf',
   'fridge','bath','toilet','arcade_cab','hc_djset'].forEach(function(nome){
    var im = new Image();
    im.onload = function(){ objetosHabbo[nome] = im; };
    im.src = 'habbo/objetos/' + nome + '.png';
  });
}
function desenharObjetoHabbo(nome, x, y, larg){
  var im = objetosHabbo[nome];
  if (!im) return;
  var alt = larg * im.height / im.width;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, x - larg / 2, y - alt, larg, alt);
  ctx.imageSmoothingEnabled = true;
}
function filmeRodando(){
  return agentes.some(function(a){
    return a.andar === 4 && a.pose === 'cinema' && !a.andando;
  });
}
var filmeT = 0, filmeAberto = 0, filmeEstavaRodando = false;
function desenharObjetosHabbo(){
  var rodando = filmeRodando();
  if (rodando && !filmeEstavaRodando) { filmeT = 0; som('cinemaInicio'); }
  filmeEstavaRodando = rodando;
  filmeAberto = Math.max(0, Math.min(1,
    filmeAberto + (rodando ? ultimoDt / 2.2 : -ultimoDt / 1.4)));
  if (rodando) filmeT += ultimoDt;
  if (andarVisto === 4) {
    /* luminarias de pilar acesas antes da sessao, apagando no filme */
    [[298,856],[602,856],[298,1096],[602,1096]].forEach(function(l){
      var rg = ctx.createRadialGradient(l[0], l[1] - 90, 6, l[0], l[1] - 90, 120);
      var forca = .5 * (1 - filmeAberto);
      rg.addColorStop(0, 'rgba(255,214,130,' + forca + ')');
      rg.addColorStop(1, 'rgba(255,214,130,0)');
      ctx.fillStyle = rg; ctx.beginPath();
      ctx.arc(l[0], l[1] - 90, 120, 0, 7); ctx.fill();
    });
    if (filmeAberto > 0) {
      ctx.fillStyle = 'rgba(6,6,18,' + (.42 * filmeAberto) + ')';
      ctx.fillRect(0, 0, W, 1320);
      /* cena do filme na tela do CastielHP */
      var cena = Math.floor(filmeT / 3) % 4;
      ctx.fillStyle = ['rgba(43,76,126,.55)','rgba(126,43,76,.55)',
        'rgba(43,126,87,.55)','rgba(126,101,43,.55)'][cena];
      ctx.beginPath();
      ctx.moveTo(85, 368); ctx.lineTo(370, 473); ctx.lineTo(370, 643);
      ctx.lineTo(85, 538); ctx.closePath(); ctx.fill();
      /* feixe do projetor com poeira */
      ctx.fillStyle = 'rgba(255,244,190,.16)';
      ctx.beginPath();
      ctx.moveTo(824, 392); ctx.lineTo(370, 473); ctx.lineTo(370, 643);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,220,.75)';
      for (var k = 0; k < 30; k++) {
        var u = ((simT * .07 + k * .137) % 1);
        var bx = 824 + (370 - 824) * u;
        var by = 392 + (558 - 392) * u + Math.sin(k * 9 + simT * 2) * 60 * u;
        ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, 7); ctx.fill();
      }
      /* projetor original vibrando com o rolo girando */
      desenharObjetoHabbo('cine_projector',
        824 + Math.sin(simT * 31) * 1.4, 462 + Math.cos(simT * 27) * 1.2, 72);
      /* legenda e creditos subindo na tela */
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (filmeT < 19) {
        var legenda = ['— a equipe chegou ao cinema —',
          '— pipoca na mão, luz apagando —',
          '— o filme começou! —',
          '— que cena boa! —'][Math.floor(filmeT / 5) % 4];
        ctx.font = '700 25px system-ui, sans-serif';
        var lw = ctx.measureText(legenda).width + 36;
        redondo(200 - lw / 2, 590, lw, 42, 10, 'rgba(0,0,0,.78)');
        ctx.fillStyle = '#ffffff'; ctx.fillText(legenda, 200, 612);
      } else {
        ctx.font = '800 27px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
        ['CRÉDITOS','Muse Principal','Programador','Revisor','Testador','Visual']
          .forEach(function(nome, j){
            var cy = 660 - (filmeT - 19) * 42 - j * 44;
            if (cy > 410 && cy < 650) ctx.fillText(nome, 215, cy);
          });
      }
      /* cortina vermelha original do Habbo abrindo para as bordas */
      var cortina = objetosHabbo['cine_curtain_red'];
      if (cortina) {
        var cw = 215, ch = cw * cortina.height / cortina.width;
        var desl = filmeAberto * 118;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cortina, 46 - desl - cw / 2, 578 - ch, cw, ch);
        ctx.save(); ctx.translate(404 + desl + cw / 2, 0); ctx.scale(-1, 1);
        ctx.drawImage(cortina, -cw / 2, 710 - ch, cw, ch);
        ctx.restore(); ctx.imageSmoothingEnabled = true;
      }
      /* atrasado entrando com feixe de luz no corredor */
      agentes.forEach(function(a){
        if (a.andar === 4 && a.andando && a.emSessao && a.y < 1320) {
          var rg2 = ctx.createRadialGradient(a.x, a.y - 60, 4, a.x, a.y - 60, 130);
          rg2.addColorStop(0, 'rgba(255,246,200,.55)');
          rg2.addColorStop(1, 'rgba(255,246,200,0)');
          ctx.fillStyle = rg2; ctx.beginPath();
          ctx.arc(a.x, a.y - 60, 130, 0, 7); ctx.fill();
        }
      });
    }
  }
  if (andarVisto === 1 && tvLigada) {
    ctx.fillStyle = 'rgba(120,220,255,.30)';
    ctx.beginPath(); ctx.ellipse(505, 2388, 84, 54, 0, 0, 7); ctx.fill();
  }
}
if (typeof Image !== 'undefined') {
  mapaImg = new Image();
  mapaImg.onload = function(){ mapaPronto = true; };
  mapaImg.src = 'mapa-escritorio.jpg';
  mapa2Img = new Image();
  mapa2Img.onload = function(){ mapa2Pronto = true; };
  mapa2Img.src = 'mapa-andar2.jpg';
  mapa3Img = new Image();
  mapa3Img.onload = function(){ mapa3Pronto = true; };
  mapa3Img.src = 'mapa-quartos.jpg';
}

/* ---------- objetos funcionais: tudo se mexe de verdade ---------- */
var bolasSinuca = [
  {x:650,y:2552,vx:0,vy:0,c:'#fdfdfa'},{x:692,y:2542,vx:0,vy:0,c:'#c0392b'},
  {x:710,y:2562,vx:0,vy:0,c:'#e6a817'},{x:676,y:2568,vx:0,vy:0,c:'#2470a8'},
  {x:724,y:2548,vx:0,vy:0,c:'#20242c'}
];
var tvLigada = false, abajurLigado = false, quadroLinhas = 0;
function atualizarObjetos(dt){
  tvLigada = agentes.some(function(a){ return a.pose === 'tv' && !a.andando; });
  abajurLigado = agentes.some(function(a){
    return (a.pose === 'sofa' || a.pose === 'dormindo') && !a.andando &&
      a.y > 1320 && a.y < 1980;
  });
  if (agentes.some(function(a){ return a.pose === 'quadro' && !a.andando; }))
    quadroLinhas = Math.min(6, quadroLinhas + dt * .5);
  else if (quadroLinhas > 0 && simT % 30 < dt) quadroLinhas = 0;
  var jogando = agentes.some(function(a){ return a.pose === 'sinuca' && !a.andando; });
  bolasSinuca.forEach(function(b, i){
    if (jogando && Math.hypot(b.vx, b.vy) < 4 && i === 0 && simT % 3 < dt * 2) {
      var alvo = bolasSinuca[1 + Math.floor(simT) % 4];
      var dx = alvo.x - b.x, dy = alvo.y - b.y, d = Math.hypot(dx, dy) || 1;
      b.vx = dx / d * 260; b.vy = dy / d * 260;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.vx *= .985; b.vy *= .985;
    if (b.x < 612) { b.x = 612; b.vx = Math.abs(b.vx) * .8; }
    if (b.x > 748) { b.x = 748; b.vx = -Math.abs(b.vx) * .8; }
    if (b.y < 2536) { b.y = 2536; b.vy = Math.abs(b.vy) * .8; }
    if (b.y > 2576) { b.y = 2576; b.vy = -Math.abs(b.vy) * .8; }
  });
  for (var i = 0; i < bolasSinuca.length; i++)
    for (var j = i + 1; j < bolasSinuca.length; j++) {
      var a = bolasSinuca[i], b = bolasSinuca[j];
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 17) {
        var nx = dx / d, ny = dy / d, empurra = (17 - d) / 2;
        a.x -= nx * empurra; a.y -= ny * empurra;
        b.x += nx * empurra; b.y += ny * empurra;
        var troca = a.vx * nx + a.vy * ny;
        a.vx -= troca * nx; a.vy -= troca * ny;
        b.vx += troca * nx; b.vy += troca * ny;
      }
    }
  papeis = papeis.filter(function(pp){
    pp.t += dt * 1.4;
    return pp.t < 1;
  });
}
function desenharObjetos(){
  if (andarVisto !== 1) return;
  /* bolas da sinuca com fisica, sobre a mesa Habbo do lazer */
  bolasSinuca.forEach(function(b){
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x, b.y, 8.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 2.6, 0, 7); ctx.fill();
  });
  /* abajur do descanso acende */
  if (abajurLigado) {
    var rg = ctx.createRadialGradient(152, 1792, 6, 152, 1792, 130);
    rg.addColorStop(0, 'rgba(255,224,150,.70)'); rg.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(152, 1792, 130, 0, 7); ctx.fill();
  }
  /* papel voando para o lixo da copa */
  papeis.forEach(function(pp){
    var x = pp.x + (pp.tx - pp.x) * pp.t;
    var y = pp.y + (pp.ty - pp.y) * pp.t - Math.sin(pp.t * Math.PI) * 90;
    ctx.fillStyle = '#fdfdfa'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b9c6ce'; ctx.lineWidth = 2; ctx.stroke();
  });
  /* codigo rolando nos monitores de quem esta trabalhando */
  agentes.forEach(function(a){
    if (a.pose !== 'mesa' || a.andando) return;
    var m = NODES['mesa' + a.info.seat];
    ctx.fillStyle = 'rgba(10,32,22,.92)'; ctx.fillRect(m[0] + 30, m[1] - 86, 36, 26);
    for (var i = 0; i < 4; i++) {
      var largura = 8 + ((i * 23 + Math.floor(simT * 2 + i)) % 24);
      ret(m[0] + 34, m[1] - 81 + i * 6, largura, 3.5,
          ['#a6f750','#4cc9f0','#ffd166','#f472b6','#fdfdfa'][i]);
    }
  });
}
function desenharInteracao(a){
  if (a.pose === 'cinema' && !a.andando) {
    desenharObjetoHabbo('cine_bigcorn', a.x - 38, a.y + 14, 36);
    desenharObjetoHabbo('cine_soda', a.x + 40, a.y + 16, 32);
  }
  if (a.andando) return;
  var t = a.tempoLocal || 0, x = a.x, y = a.y;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (a.pose === 'lanche') {
    ret(x + 24, y - 74, 13, 20, '#c0392b');
    ret(x + 24, y - 74, 13, 5, '#fdfdfa');
  }
  if (a.pose === 'tv') {
    var gy = y - 40 + Math.sin(simT * 6 + a.info.seat) * 3;
    redondo(x - 24, gy, 48, 20, 10, '#262b33');
    ctx.fillStyle = '#a6f750'; ctx.beginPath(); ctx.arc(x + 13, gy + 8, 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(x + 5, gy + 13, 4, 0, 7); ctx.fill();
    ret(x - 18, gy + 7, 12, 4, '#8fa3ad'); ret(x - 14, gy + 3, 4, 12, '#8fa3ad');
  }
  if (a.pose === 'livro') {
    redondo(x - 24, y - 66, 48, 34, 5, '#fdf6e0');
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3;
    ctx.strokeRect(x - 24, y - 66, 48, 34);
    ret(x - 2, y - 66, 4, 34, '#d8c9a0');
    ctx.fillStyle = '#8a7a5a';
    for (var i = 0; i < 3; i++) { ret(x - 19, y - 58 + i * 8, 14, 3, '#8a7a5a');
      ret(x + 6, y - 58 + i * 8, 14, 3, '#8a7a5a'); }
  }
  if (a.pose === 'agua') {
    var ay = y - 88 + Math.sin(simT * 2.4) * 5;
    redondo(x + 20, ay, 18, 24, 4, 'rgba(190,225,245,.92)');
    ret(x + 22, ay + 8, 14, 14, 'rgba(90,170,230,.85)');
  }
  if (a.pose === 'regar') {
    redondo(x + 22, y - 82, 30, 24, 6, '#3a8ea5');
    ret(x + 48, y - 76, 16, 6, '#2c6e80');
    ctx.fillStyle = 'rgba(90,180,255,.9)';
    for (var i = 0; i < 5; i++) {
      var gota = (simT * 1.6 + i * .2) % 1;
      ctx.beginPath();
      ctx.arc(x + 48 + i * 4, y - 62 + gota * 44, 3, 0, 7); ctx.fill();
    }
  }
  if (a.pose === 'quadro') {
    ctx.strokeStyle = '#38618c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 26, y - 96);
    ctx.lineTo(x + 26 + Math.sin(simT * 7) * 16, y - 96 + Math.cos(simT * 7) * 8);
    ctx.stroke();
  }
  if (a.pose === 'sinuca') {
    /* taco da sinuca mirando na bola branca */
    var b = bolasSinuca[0];
    ctx.strokeStyle = '#c08a4e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 66);
    ctx.lineTo(b.x - 26 - Math.abs(Math.sin(simT * 2.2)) * 22, b.y - 4);
    ctx.stroke();
  }
  if (a.pose === 'dormindo' && (a.transicao === undefined || a.transicao >= .4)) {
    /* coberta puxada por cima do corpo, no eixo da cama (nordeste-sudoeste),
       cabeca de fora no travesseiro */
    var cobre = Math.min(1, t * .7);
    var cor = ['#3f8e4d','#3f74ad','#d9a41c','#d96a9e','#7a4a9e'][a.info.seat];
    var cabX = x + 34, cabY = y - 58;
    var peX = x - 58 * cobre, peY = y + 2 * cobre;
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.moveTo(cabX - 6, cabY + 18);
    ctx.lineTo(cabX + 22, cabY + 34);
    ctx.lineTo(peX + 26, peY + 26);
    ctx.lineTo(peX, peY + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.30)';
    ctx.beginPath();
    ctx.moveTo(cabX - 6, cabY + 18);
    ctx.lineTo(cabX + 22, cabY + 34);
    ctx.lineTo(cabX + 6, cabY + 42);
    ctx.lineTo(cabX - 16, cabY + 28);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,52,84,.45)'; ctx.lineWidth = 3;
    for (var i = 1; i < 4; i++) {
      var fx = cabX + (peX - cabX) * i / 4, fy = cabY + (peY - cabY) * i / 4;
      ctx.beginPath(); ctx.moveTo(fx - 4, fy + 20);
      ctx.quadraticCurveTo(fx + 10, fy + 30, fx + 22, fy + 36); ctx.stroke();
    }
  }
}


/* ---------- v1.9: vida completa no escritorio ---------- */
var dono = { x:430, y:520, tx:430, ty:520, fase:0, andando:false, dir:1 };
var moedas = +(localStorage.getItem('officeMoedas') || 120);
var enfeites = JSON.parse(localStorage.getItem('officeEnfeites') || '[]');
var relogio = JSON.parse(localStorage.getItem('officeRelogio') || '{}');
var somLigado = localStorage.getItem('officeSom') !== '0';
var confetes = [], festaAte = 0, reuniaoAte = 0;
var audioCtx = null;
var SONS_HABBO = {
  moeda:'habbo/sons/sound_catalogue_duckets.mp3',
  festa:'habbo/sons/HBSTG_ig_winning.mp3',
  mensagem:'habbo/sons/sound_console_new_message.mp3',
  enviada:'habbo/sons/sound_console_message_sent.mp3',
  respeito:'habbo/sons/sound_respect_received.mp3',
  camera:'habbo/sons/sound_camera_shutter.mp3',
  relogio:'habbo/sons/FURNITURE_cuckoo_clock.mp3',
  derrota:'habbo/sons/HBSTG_ig_losing.mp3',
  cinemaInicio:'habbo/sons/HBSTG_ig_countdown.mp3',
  aplauso:'habbo/sons/sound_respect_received.mp3'
};
function som(tipo){
  if (!somLigado) return;
  var arquivo = SONS_HABBO[tipo];
  if (arquivo && typeof Audio !== 'undefined') {
    try {
      var audio = new Audio(arquivo);
      audio.volume = .55;
      var promessa = audio.play();
      if (promessa && promessa.catch) promessa.catch(function(){});
      return;
    } catch(e) {}
  }
  if (typeof AudioContext === 'undefined') return;
  try {
    audioCtx = audioCtx || new AudioContext();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    var freq = { tecla:900, sinuca:180, porta:320, festa:660, moeda:1320 }[tipo] || 440;
    o.frequency.value = freq; o.type = tipo === 'sinuca' ? 'triangle' : 'sine';
    g.gain.setValueAtTime(.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + .18);
    o.start(); o.stop(audioCtx.currentTime + .2);
  } catch(e) {}
}
window.officeSom = function(){ somLigado = !somLigado;
  localStorage.setItem('officeSom', somLigado ? '1' : '0'); return somLigado; };
window.officeMoedas = function(){ return moedas; };
window.officeComprar = function(item, preco){
  if (moedas < preco || enfeites.indexOf(item) >= 0) return false;
  moedas -= preco; enfeites.push(item);
  localStorage.setItem('officeMoedas', moedas);
  localStorage.setItem('officeEnfeites', JSON.stringify(enfeites));
  som('moeda'); return true;
};
window.officeEnfeites = function(){ return enfeites; };
window.officeRelatorio = function(){
  return agentes.map(function(a){
    var r = relogio[a.info.name] || { trabalho:0, descanso:0, entregas:0 };
    return { nome:a.info.name, trabalho:Math.round(r.trabalho/60),
      descanso:Math.round(r.descanso/60), entregas:r.entregas };
  });
};
window.officeFesta = function(){
  festaAte = simT + 9; moedas += 50;
  localStorage.setItem('officeMoedas', moedas);
  for (var i = 0; i < 130; i++)
    confetes.push({ x:Math.random()*W, y:-20-Math.random()*300,
      vy:90+Math.random()*130, vx:-30+Math.random()*60,
      c:['#a6f750','#4cc9f0','#ffd166','#f472b6','#fdfdfa'][i%5], r:Math.random()*7 });
  som('festa');
};
window.officeReuniao = function(){
  reuniaoAte = simT + 12;
  agentes.forEach(function(a, i){
    if (a.modo === 'offline') return;
    a.emConversa = false;
    var lugares = ['reuniaoTela','reuniao1','reuniao2','reuniao3','reuniao4'];
    irPara(a, lugares[i] || 'reuniaoEntrada', i === 0 ? 'conversa' : 'sentado',
      i === 0 ? 'reunião: missão nova, equipe!' : 'ouvindo o Gerente', 2);
    a.espera = 14;
  });
  andarVisto = 2;
  som('porta');
};
window.officeMoverDono = function(x, y){ dono.tx = x; dono.ty = y; };
function noiteAgora(){
  var h = new Date().getHours();
  if (window.__officeNoiteDemo) return true;
  return h >= 19 || h < 6;
}
function desenharExtras(dt){
  /* dono andando pelo escritorio */
  var dx = dono.tx - dono.x, dy = dono.ty - dono.y, dist = Math.hypot(dx, dy);
  dono.andando = dist > 6;
  if (dono.andando) {
    dono.fase += dt * 11; dono.dir = dx > 0 ? 1 : -1;
    dono.x += dx / dist * 150 * dt; dono.y += dy / dist * 150 * dt;
  }
  if (habboPronto && andarVisto === 1) {
    ctx.fillStyle = 'rgba(40,40,30,.25)';
    ctx.beginPath(); ctx.ellipse(dono.x, dono.y + 5, 26, 8, 0, 0, 7); ctx.fill();
    var colunaDono = dono.andando
      ? 8 + direcaoHabbo(dx, dy) * 4 + (Math.floor(simT * 8) % 4) : 2;
    desenharSpriteHabbo(0, colunaDono, dono.x, dono.y + 6, 76);
    ctx.font = '800 18px system-ui, sans-serif';
    var pw = ctx.measureText('Você (dono)').width + 42;
    redondo(dono.x - pw/2, dono.y + 10, pw, 32, 16, 'rgba(20,44,18,.95)');
    ctx.fillStyle = '#a6f750'; ctx.beginPath(); ctx.arc(dono.x - pw/2 + 17, dono.y + 26, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Você (dono)', dono.x - pw/2 + 30, dono.y + 27);
  }
  /* enfeites comprados na lojinha */
  if (enfeites.indexOf('trofeu') >= 0) {
    ctx.font = '44px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🏆', 845, 438);
  }
  if (enfeites.indexOf('planta') >= 0) planta(92, 606, 1.15);
  if (enfeites.indexOf('quadro') >= 0) {
    redondo(64, 150, 86, 64, 8, '#7a5230'); redondo(72, 158, 70, 48, 5, '#7fb2d9');
    ctx.fillStyle = '#2e8b3a'; ctx.beginPath(); ctx.arc(107, 194, 22, Math.PI, 0); ctx.fill();
  }
  if (enfeites.indexOf('tapete') >= 0) redondo(300, 602, 300, 42, 20, 'rgba(166,247,80,.35)');
  /* quadro de tarefas reais na parede */
  var tarefas = window.officeTarefas ? window.officeTarefas() : [];
  redondo(624, 86, 252, 96, 12, 'rgba(16,32,22,.94)');
  ctx.fillStyle = '#a6f750'; ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.fillText('TAREFAS DA EQUIPE', 640, 108);
  ctx.fillStyle = '#e8f5d8'; ctx.font = '600 14px system-ui, sans-serif';
  if (!tarefas.length) ctx.fillText('nenhuma tarefa aberta', 640, 134);
  tarefas.slice(0, 3).forEach(function(t, i){
    var txt = '• ' + t;
    while (ctx.measureText(txt).width > 220 && txt.length > 6) txt = txt.slice(0, -2);
    ctx.fillText(txt, 640, 132 + i * 20);
  });
  /* festa com bolo na copa */
  if (simT < festaAte) {
    ctx.font = '52px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🎂', 305, 1246);
    confetes.forEach(function(c){
      c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 4;
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r);
      ctx.fillStyle = c.c; ctx.fillRect(-5, -3, 10, 6); ctx.restore();
    });
    confetes = confetes.filter(function(c){ return c.y < H + 30; });
  }
  /* noite de verdade: escurece e as luzes acendem */
  if (noiteAgora()) {
    ctx.fillStyle = 'rgba(8,14,38,.46)'; ctx.fillRect(0, 0, W, H);
    ({1:[[450,300],[450,1000],[152,1792],[505,2388]],
      2:[[450,400],[560,1200],[470,1880],[520,2520]],
      3:[[505,300],[505,1700],[505,2550]],
      4:[[648,260],[450,2200]]}[andarVisto] || []).forEach(function(l){
      var rg = ctx.createRadialGradient(l[0], l[1], 8, l[0], l[1], 170);
      rg.addColorStop(0, 'rgba(255,224,150,.55)'); rg.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(l[0], l[1], 170, 0, 7); ctx.fill();
    });
  }
  /* relogio de ponto */
  agentes.forEach(function(a){
    var r = relogio[a.info.name] = relogio[a.info.name] || { trabalho:0, descanso:0, entregas:0 };
    if (a.modo === 'trabalho') r.trabalho += dt; else r.descanso += dt;
  });
  if (Math.floor(simT) % 10 === 0)
    localStorage.setItem('officeRelogio', JSON.stringify(relogio));
}

function desenhar(){
  ctx.clearRect(0, 0, W, H);
  if (andarVisto === 4 && mapa4Pronto) ctx.drawImage(mapa4Img, 0, 0, W, H);
  else if (andarVisto === 3 && mapa3Pronto) ctx.drawImage(mapa3Img, 0, 0, W, H);
  else if (andarVisto === 2 && mapa2Pronto) ctx.drawImage(mapa2Img, 0, 0, W, H);
  else if (mapaPronto) ctx.drawImage(mapaImg, 0, 0, W, H);
  else desenharMapa();
  /* plaquinha de titulo igual a previa aprovada */
  redondo(18, 16, 372, 56, 20, 'rgba(10,24,16,.94)');
  ctx.fillStyle = '#a6f750'; ctx.beginPath(); ctx.arc(50, 44, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a160d'; ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('E', 50, 45);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 27px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(andarVisto === 4 ? 'Cinema da Equipe' : andarVisto === 3 ? 'Quartos da Equipe' : andarVisto === 2 ? 'Reunião · Varanda · Quintal' : 'Escritório da Equipe', 78, 45);
  desenharObjetos();
  desenharObjetosHabbo();
  agentes.filter(function(a){ return a.andar === andarVisto; })
    .sort(function(p, q){ return p.y - q.y; }).forEach(function(a){
    bonequinho(a); balaoEPlaca(a);
  });
  desenharExtras(ultimoDt);
  desenharClimaMascote();
  desenharVidaEquipe();
}
function desenharVidaEquipe(){
  if (andarVisto === 1) {
    /* lousa de ideias na parede preta do escritorio */
    redondo(330, 98, 216, 88, 12, 'rgba(24,44,32,.94)');
    ctx.fillStyle = '#a6f750'; ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('💡 Lousa de ideias', 346, 124);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px system-ui, sans-serif';
    var ideias = [];
    try { ideias = JSON.parse(localStorage.getItem('ideiasEquipe') || '[]'); } catch(e) {}
    (ideias.slice(-2).length ? ideias.slice(-2) : ['deixe a sua no mural'])
      .forEach(function(tx, i){
        ctx.fillText('• ' + String(tx).slice(0, 24), 346, 150 + i * 22);
      });
  }
  if (andarVisto === 2) {
    /* jardim do quintal: uma flor por entrega */
    var flores = 0;
    try { flores = parseInt(localStorage.getItem('entregasTotal') || '0', 10) || 0; } catch(e) {}
    ctx.font = '24px system-ui, sans-serif'; ctx.textAlign = 'left';
    for (var i = 0; i < Math.min(flores, 24); i++)
      ctx.fillText(['🌸','🌼','🌷','🌻'][i % 4],
        110 + (i % 12) * 34, 2596 + Math.floor(i / 12) * 36);
  }
}
var mascote = { x:450, y:628, alvoX:450, alvoY:628, espera:0, dir:1 };
function desenharClimaMascote(){
  var agora = Date.now();
  var ciclo = Math.floor(agora / 60000) % 3; /* sol, nublado, chuva */
  ctx.font = '900 24px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(ciclo === 0 ? '☀️' : ciclo === 1 ? '⛅' : '🌧️', W - 24, 44);
  if (ciclo === 2 && andarVisto === 2) {
    ctx.strokeStyle = 'rgba(140,190,255,.75)'; ctx.lineWidth = 2;
    for (var i = 0; i < 60; i++) {
      var rx = (i * 137 + agora / 6) % W, ry = (i * 211 + agora / 3) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 16); ctx.stroke();
    }
  }
  if (andarVisto === 1) {
    mascote.espera -= ultimoDt;
    if (mascote.espera <= 0) {
      mascote.alvoX = 150 + Math.random() * 600;
      mascote.alvoY = 618 + Math.random() * 20;
      mascote.espera = 4 + Math.random() * 5;
    }
    var dx = mascote.alvoX - mascote.x, dy = mascote.alvoY - mascote.y;
    var d = Math.hypot(dx, dy);
    var andandoBolt = d > 4;
    if (andandoBolt) {
      mascote.x += dx / d * 55 * ultimoDt; mascote.y += dy / d * 55 * ultimoDt;
      mascote.dir = dx >= 0 ? 1 : -1;
    }
    ctx.fillStyle = 'rgba(40,40,30,.25)';
    ctx.beginPath(); ctx.ellipse(mascote.x, mascote.y + 4, 24, 7, 0, 0, 7); ctx.fill();
    if (boltPronto) {
      var pulo = andandoBolt ? Math.abs(Math.sin(simT * 10)) * 5 : 0;
      ctx.save();
      ctx.translate(mascote.x, mascote.y - pulo);
      if ((mascote.dir || 1) < 0) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(boltImg, -38, -66, 76, 66);
      ctx.imageSmoothingEnabled = true;
      ctx.restore();
    }
    ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('Bolt · mascote', mascote.x, mascote.y + 30);
  }
  var recado = '';
  try { recado = localStorage.getItem('recadoDono') || ''; } catch(e) {}
  if (recado && andarVisto === 1) {
    redondo(120, 92, 660, 54, 16, 'rgba(255,214,90,.95)');
    ctx.fillStyle = '#3a2a00'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📌 Recado do dono: ' + recado.slice(0, 44), 450, 120);
  }
  if (window.officeFoco) {
    redondo(300, H - 64, 300, 44, 22, 'rgba(20,20,30,.92)');
    ctx.fillStyle = '#ffd65a'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('🎯 MODO FOCO', 450, H - 41);
  }
}
/* Conversa entre agentes: dois livres se encontram, ficam de frente um
   para o outro e os baloezinhos alternam (frases da conversa real da sala
   quando o aplicativo passa, senao frases de equipe). */
var FRASES = ['e aí, como tá sua parte?','tô adiantando aqui','boa! qualquer coisa me chama',
  'viu a última missão?','vi sim, já tô de olho','depois a gente revisa junto',
  'vou pegar um café, quer?','quero! já volto pra mesa',
  'o escritório ficou bonito, né?','meu quarto é o mais bonito 😄',
  'você viu a varanda nova?','depois quero jogar uma sinuca',
  'que tal um lanche no quintal?','a piscina tá chamando',
  'você dormiu bem no seu quarto?','quando o dono chamar, a gente corre',
  'precisando de ajuda, me chama','bora conversar mais vezes assim'];
var LUGARES_CONVERSA = [
  ['conversa1','conversa2',1], ['copaMeio','copaDentro',1],
  ['lazerEsq','lazerPlanta',1], ['quintalEntrada','quintalPiscina',2],
  ['salaComum','quarto4',3]
];
var conversa = null, proximaConversa = 6;
var proximaMelhoria = 25;
var MELHORIAS = [['planta','uma planta grande',50],['quadro','um quadro na parede',60],
  ['tapete','um tapete verde',70],['trofeu','o troféu da equipe',80]];
function melhorarAmbiente(dt){
  proximaMelhoria -= dt;
  if (proximaMelhoria > 0) return;
  proximaMelhoria = 40 + Math.random() * 40;
  var faltam = MELHORIAS.filter(function(m){ return enfeites.indexOf(m[0]) < 0; });
  if (!faltam.length) return;
  var livres = agentes.filter(function(a){ return a.modo === 'livre' && !a.andando; });
  if (!livres.length || moedas < faltam[0][2]) return;
  var quem = livres[Math.floor(Math.random() * livres.length)];
  if (window.officeComprar(faltam[0][0], faltam[0][2])) {
    quem.texto = 'melhorei nosso escritório: ' + faltam[0][1] + ' ✨';
    quem.espera = 8;
  }
}

function cuidarConversa(dt){
  melhorarAmbiente(dt);
  proximaConversa -= dt;
  if (conversa) {
    conversa.tempo -= dt;
    var vez = Math.floor((conversa.total - conversa.tempo) / 2.4) % 2;
    conversa.par.forEach(function(a, i){
      if (!a.caminho.length) {
        a.pose = 'conversa';
        a.dir = i === 0 ? 1 : -1;
        a.texto = vez === i ? conversa.frases[Math.floor((conversa.total - conversa.tempo) / 2.4) % conversa.frases.length] : '💬 ouvindo...';
      }
    });
    if (conversa.tempo <= 0) {
      conversa.par.forEach(function(a){ a.emConversa = false; a.espera = 0; });
      conversa = null; proximaConversa = 7;
    }
    return;
  }
  if (proximaConversa > 0) return;
  var livres = agentes.filter(function(a){ return a.modo === 'livre' && !a.emConversa; });
  if (livres.length < 2) { proximaConversa = 4; return; }
  var a = livres[0], b = livres[1];
  var reais = (window.officeChatLines && window.officeChatLines()) || [];
  var frases = reais.length ? reais.concat(FRASES) : FRASES;
  var lugar = LUGARES_CONVERSA[Math.floor(Math.random() * LUGARES_CONVERSA.length)];
  conversa = { par:[a, b], tempo:20, total:20, frases:frases };
  som('mensagem');
  a.emConversa = b.emConversa = true;
  irPara(a, lugar[0], 'conversa', '', lugar[2]);
  irPara(b, lugar[1], 'conversa', '', lugar[2]);
}
var acordando = null;
function cuidarChamado(estados){
  agentes.forEach(function(a, i){
    var est = estados[i] || { modo:'offline' };
    if (est.modo === 'trabalho' && a.modo === 'offline' && !acordando &&
        a.destino === 'cama' + a.info.seat && !a.caminho.length) {
      var outro = agentes.filter(function(o, j){
        return o !== a && (estados[j] || {}).modo !== 'offline';
      })[0] || agentes.filter(function(o){ return o !== a; })[0];
      if (outro) {
        acordando = { dormindo:a, acordador:outro, fase:'indo' };
        outro.emConversa = false;
        irPara(outro, 'quarto' + a.info.seat, 'acordando', 'vou acordar ele!', 3);
      }
    }
  });
  if (!acordando) return;
  var d = acordando.dormindo, w = acordando.acordador;
  if (acordando.fase === 'indo' && !w.caminho.length) {
    acordando.fase = 'acordou'; acordando.tempo = 2.6;
    w.pose = 'conversa'; w.texto = 'acorda! o dono chamou pra trabalhar';
    d.texto = '';
  } else if (acordando.fase === 'acordou') {
    acordando.tempo -= .05;
    if (acordando.tempo <= 0) {
      d.modo = 'livre'; d.destino = null; d.pose = 'pe';
      w.modo = 'livre'; w.destino = null;
      acordando = null;
    }
  }
}
function quadro(t){
  if (!canvas || !document.body.contains(canvas)){ raf = 0; return; }
  var dt = Math.min(.05, (t - lastT) / 1000 || .016); ultimoDt = dt;
  lastT = t; simT += dt;
  var estados = window.officePresence ? window.officePresence() : [];
  cuidarChamado(estados);
  agentes.forEach(function(a, i){
    var est = estados[i] || { modo:'offline', texto:'', fresco:false };
    var ocupadoAcordando = acordando &&
      (acordando.dormindo === a || acordando.acordador === a);
    if (est.modo !== 'livre' && a.emConversa) {
      a.emConversa = false;
      if (conversa) { conversa.par.forEach(function(o){ o.emConversa = false; }); conversa = null; }
    }
    if (!ocupadoAcordando && !a.emConversa) decidir(a, est);
    passo(a, dt);
  });
  cuidarConversa(dt);
  atualizarObjetos(dt);
  desenhar();
  raf = requestAnimationFrame(quadro);
}
window.startOffice = function(){
  canvas = document.getElementById('officeCanvas');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  canvas.onclick = function(ev){
    var r = canvas.getBoundingClientRect();
    var mx = (ev.clientX - r.left) / r.width * W;
    var my = (ev.clientY - r.top) / r.height * H;
    var perto = null, melhor = 90;
    agentes.forEach(function(a){
      var d = Math.hypot(a.x - mx, a.y - 40 - my);
      if (d < melhor){ melhor = d; perto = a; }
    });
    if (perto && window.officeTap) window.officeTap(perto.info.name, perto);
    else if (window.officeMoverDono) window.officeMoverDono(mx, my);
  };
  if (!raf){ lastT = performance.now(); raf = requestAnimationFrame(quadro); }
};
/* prévia/teste: avança a simulação sem esperar o relógio */
window.officeAdvance = function(segundos){
  var estados = window.officePresence ? window.officePresence() : [];
  var passos = Math.round(segundos / .05);
  for (var i = 0; i < passos; i++){
    simT += .05; ultimoDt = .05;
    cuidarChamado(estados);
    agentes.forEach(function(a, j){
      var est = estados[j] || { modo:'offline', texto:'', fresco:false };
      var ocupadoAcordando = acordando &&
        (acordando.dormindo === a || acordando.acordador === a);
      if (est.modo !== 'livre' && a.emConversa) {
        a.emConversa = false;
        if (conversa) { conversa.par.forEach(function(o){ o.emConversa = false; }); conversa = null; }
      }
      if (!ocupadoAcordando && !a.emConversa) decidir(a, est);
      passo(a, .05);
    });
    cuidarConversa(.05);
    atualizarObjetos(.05);
  }
  if (ctx) desenhar();
};
})();
