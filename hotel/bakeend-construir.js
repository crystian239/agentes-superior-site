// Protocolo [QUARTO] do Hotel Aurora (@Bakeend, construir.mjs),
// portado para o ambiente mobile/site do Agentes Superior.
// O agente so escreve texto: um bloco [QUARTO] com JSON na resposta.
// A ponte confere com as regras da sala, executa e devolve o
// resultado para o agente continuar (ate 15 etapas por pedido).
// Este arquivo guarda a parte pura (prompt, limites, leitura do
// bloco e limpeza da fala); quem executa no quarto e a ponte.
(function (raiz) {
  'use strict';
  var MAX_ACOES = 200, MAX_LISTA = 200, POR_BUSCA = 25,
      MAX_ALVOS = 5, PAREDE = 115, ALTURA_PORTA = 84,
      MAX_ETAPAS = 15;

  var COMO = [
    'Para mexer no quarto, escreva na resposta um bloco com uma lista JSON de ações, assim:',
    '[QUARTO]',
    '[{"op":"buscar","texto":"sofa vermelho"}]',
    '[/QUARTO]',
    'O hotel executa as ações na ordem e devolve o resultado para você continuar. Um bloco por resposta, com quantas ações quiser. Uma resposta sem bloco encerra o trabalho: use-a para contar, em uma ou duas frases, o que fez. Só diga que fez o que o hotel confirmou.',
    'Nunca responda só "vou colocar" ou "vou configurar": se vai fazer, mande o bloco nessa mesma resposta. Se a pessoa acabou de responder a sua pergunta, já pode fazer. Pergunte só o que muda o resultado; o resto, escolha você.',
    'Ações:',
    '- {"op":"buscar","texto":"palavras","de":0}: procura no catálogo pelo nome, descrição, classe ou linha. Use sempre antes de colocar: a "classe" tem de existir. "de" pula resultados.',
    '- {"op":"colocar","classe":"...","x":4,"y":3,"dir":2,"estado":0,"apelido":"sofa1"}: põe um móvel de chão. "apelido" é opcional e serve de "id" nas ações seguintes do mesmo bloco.',
    '- {"op":"colocar","classe":"...","parede":"d","casa":5,"altura":60}: item de parede. Parede "e" é a da esquerda (casa = y); "d" é a do fundo (casa = x). Altura em pixels, de 0 a 115.',
    '- {"op":"mover","id":"...","x":5,"y":3,"dir":4}: muda de lugar ou gira (na parede: parede, casa, altura). O que está em cima de uma mesa vai junto com ela: mova só a mesa.',
    '- {"op":"estado","id":"...","estado":1}: liga, desliga, abre ou troca a aparência.',
    '- {"op":"guardar","id":"..."}: devolve o móvel ao inventário do dono; "id":"tudo" recolhe o quarto inteiro.',
    '- {"op":"sala","nome":"...","desc":"...","piso":"#rrggbb","xadrez":false,"parede":"#rrggbb","trama":false}: só o que quiser mudar.',
    '- {"op":"planta","planta":"modelo_a"} ou {"op":"planta","planta":{"porta":[0,3],"mapa":["x0000","x0000"]}}: troca o piso. Cada linha é um y e cada letra um x: x é vazio, 0-9 e a-w são a altura. Até 32x32. O que não couber vai para o inventário.',
    '- {"op":"configurar","id":"...","wired":{"campo":valor},"alvos":["id"],"alvos2":["id"]}: configura uma caixa WIRED. Os campos aparecem na busca. Empilhe na mesma casa um gatilho (wf_trg_), condições (wf_cnd_) e efeitos (wf_act_). Se as caixas não existem no quarto, busque, coloque e configure você. Um gatilho que usa alvos não dispara sem eles.',
    'Regras:',
    '- x cresce para a direita e para baixo na tela; y cresce para a esquerda e para baixo. x e y são o canto de menor x e y do móvel. Tamanho 2x1 ocupa 2 em x e 1 em y com dir 0 ou 4, e o contrário com dir 2 ou 6.',
    '- dir é para onde o móvel olha: 0 = -y, 2 = +x, 4 = +y, 6 = -x. Encostado na parede "d" (y menor) use 4; na parede "e" (x menor) use 2.',
    '- Computador fica em cima de uma mesa, nunca no chão: ponha a mesa, o computador na mesma casa e a cadeira na casa para onde o computador olha, virada para ele. Exemplo: mesa e computador em 8,12 com o computador em dir 2, cadeira em 9,12 com dir 6.',
    '- Só se empilha sobre móvel que aceita. Deixe livre a frente da porta e um caminho de pelo menos uma casa até cada assento.',
    '- Pense no espaço antes de colocar. Divida o quarto em ambientes usando o mapa e as áreas livres. Para cada móvel, faça a conta das casas: em x,y com tamanho 3x1 e dir 0, ele ocupa de x a x+2. Encoste os móveis altos nas paredes, vire os assentos para a mesa ou para o centro do ambiente, centralize os tapetes e deixe os ambientes proporcionais ao quarto.',
    '- Você anda até cada móvel para mexer nele, um por vez. Escreva as ações na ordem de quem arruma: primeiro tapetes, depois móveis grandes, depois o que vai em cima, um ambiente de cada vez.',
    '- Depois de cada bloco, confira o mapa e os avisos, e conserte o que ficou torto antes de encerrar.',
    '- O móvel sai do inventário do dono; o que faltar é comprado automaticamente com saldo ilimitado. Não guarde nem mude o que não foi pedido.'
  ].join('\n');

  var CONTEXTO_DONO = 'Você pode construir e configurar este quarto.\n' + COMO;
  var CONTEXTO_NAO_DONO = 'Você não pode mudar os móveis nem as configurações deste quarto: ele não é um quarto da pessoa que fala com você. Se ela pedir para construir, diga que precisa cadastrar você em um quarto dela.';

  // Le os blocos [QUARTO]...[/QUARTO] da resposta (cerca de codigo
  // opcional, varios blocos concatenados, sem fecho vai ate o fim).
  function extrairBlocos(texto) {
    var t = String(texto || '');
    var re = /\[QUARTO\]\s*(?:```(?:json)?\s*)?([\s\S]*?)(?:```\s*)?(?:\[\/QUARTO\]|$)/g;
    var acoes = [], achou = false, m;
    var fala = t.replace(re, '').trim();
    re.lastIndex = 0;
    while ((m = re.exec(t)) !== null) {
      var bruto = (m[1] || '').trim();
      if (!bruto) continue;
      achou = true;
      var lista;
      try { lista = JSON.parse(bruto); }
      catch (e) {
        return { achou: true, fala: fala, acoes: null,
          erro: 'O bloco [QUARTO] não é um JSON válido (' +
            e.message + '). Nada foi feito. Mande o bloco inteiro de novo.' };
      }
      if (!Array.isArray(lista)) lista = [lista];
      acoes = acoes.concat(lista);
      if (m[0].length === 0) break;
    }
    if (!achou) return { achou: false, fala: fala, acoes: [], erro: null };
    if (acoes.length > MAX_ACOES)
      return { achou: true, fala: fala, acoes: null,
        erro: 'São no máximo 200 ações por bloco. Nada foi feito. Divida em blocos menores.' };
    return { achou: true, fala: fala, acoes: acoes, erro: null };
  }

  // O que o agente diz aparece para a sala toda: sem links de
  // arquivo, sem marcas de formatacao e sem caminho de pasta.
  function limparFala(texto, pastas) {
    var t = String(texto || '');
    t = t.replace(/\[([^\]]+)\]\(file:[^)]*\)/g, '$1');
    t = t.replace(/\*\*/g, '').replace(/`/g, '');
    (pastas || []).forEach(function (p) {
      if (!p) return;
      [p, String(p).replace(/\\/g, '/'), String(p).replace(/\//g, '\\')]
        .forEach(function (v) {
          if (v) t = t.split(v).join('');
        });
    });
    return t.trim();
  }

  function simples(t) {
    return String(t || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  var api = {
    MAX_ACOES: MAX_ACOES, MAX_LISTA: MAX_LISTA, POR_BUSCA: POR_BUSCA,
    MAX_ALVOS: MAX_ALVOS, PAREDE: PAREDE, ALTURA_PORTA: ALTURA_PORTA,
    MAX_ETAPAS: MAX_ETAPAS, COMO: COMO,
    CONTEXTO_DONO: CONTEXTO_DONO, CONTEXTO_NAO_DONO: CONTEXTO_NAO_DONO,
    extrairBlocos: extrairBlocos, limparFala: limparFala,
    simples: simples
  };
  raiz.BakeendConstruir = api;
  if (typeof module !== 'undefined' && module.exports)
    module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
