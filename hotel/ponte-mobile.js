// Ponte mobile do Hotel Aurora (o joguinho que o @Bakeend colocou no
// GitHub). NÃO muda conteúdo, visual nem regras do jogo: só adapta o
// ambiente para rodar dentro do aplicativo Android, sem o servidor dele.
//
// O que a ponte faz (só caminho/ambiente):
// 1. /dados/*.json  -> dados/ locais (gerados pelo servidor dele).
// 2. /assets/...    -> mesmo CDN oficial que o servidor dele usa
//    (cdn.habboassets.com), com a revisão de cada móvel/roupa.
// 3. /conta         -> conta local neste aparelho: entra direto, sem
//    cadastro, e o progresso (salas, inventário, carteira, visual)
//    fica salvo no aparelho. Sem servidor não há multiplayer, trocas
//    com outras pessoas nem agentes de IA do servidor dele; o resto
//    do hotel (quartos, catálogo, WIRED, bots, mascotes, jogos)
//    roda igual, no modo local que o próprio jogo já tinha.
// 4. Outras rotas do servidor recusam, como "servidor offline",
//    caminho que o código dele já trata.
(function () {
  'use strict';

  // v3.86: sem piscar azul ao tocar para andar (relato do Crystian
  // 29/12 23:25). O documento do hotel roda dentro do iframe, entao o
  // -webkit-tap-highlight-color:transparent do aplicativo nao vale
  // aqui dentro: sem esta regra o WebView do Android pinta o toque
  // de azul a cada clique no chao. So ambiente: nenhum arquivo do
  // jogo muda. Campos de texto continuam selecionaveis/editaveis.
  try {
    var estiloToque = document.createElement('style');
    estiloToque.textContent =
      'html,body,*{-webkit-tap-highlight-color:transparent!important}' +
      'html,body,canvas,button{-webkit-user-select:none;user-select:none;' +
      '-webkit-touch-callout:none}' +
      'input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}' +
      'canvas:focus,canvas:focus-visible,button:focus{outline:none!important}' +
      '::selection{background:transparent}' +
      // v3.88: janela Camera Aurora cortava botoes inferiores no
      // paisagem (print 29/12 23:44): previa 3/2 pela largura nao
      // cabia na altura. Diminui previa pela altura disponivel,
      // botoes inteiros tocaveis; album rola no resto. Mesma regra
      // nas janelas grandes sem teto de altura.
      '@media (orientation:landscape) and (max-height:500px){' +
      '#camera{gap:6px}' +
      // v3.94: album da Camera sem rolagem visivel (relato 30/12
      // 00:21: faltou rolar para baixo para ver o album). A previa
      // consumia a altura e sobrava quase nada para o album.
      // Previa um pouco menor, album com altura real, rolagem
      // vertical por toque e barra visivel; botoes seguem inteiros.
      '#camera-previa{width:min(100%,calc((100dvh - 308px)*1.5));' +
      'margin:0 auto;flex:none}' +
      '#camera .acoes{margin-top:0;flex:none}' +
      '#camera .lado{flex:none}' +
      '#camera h3{flex:none}' +
      "#camera h3::after{content:' \u2014 role para ver \u2193';" +
      'font-size:11px;color:#56666c}' +
      '#camera .camera-album{flex:1 1 auto;min-height:84px;' +
      'grid-auto-rows:max-content;align-content:start;' +
      'overflow-y:auto;overflow-x:hidden;touch-action:pan-y;' +
      'overscroll-behavior:contain;-webkit-overflow-scrolling:touch;' +
      'scrollbar-width:thin;scrollbar-color:#2f7f86 #d4cfc0;' +
      'padding-right:6px}' +
      '#camera .camera-album::-webkit-scrollbar{width:10px}' +
      '#camera .camera-album::-webkit-scrollbar-track{' +
      'background:#d4cfc0;border-radius:5px}' +
      '#camera .camera-album::-webkit-scrollbar-thumb{' +
      'background:#2f7f86;border-radius:5px;border:2px solid #d4cfc0}' +
      '#camera .camera-album .foto-item{touch-action:pan-y}' +
      '#camera .camera-album img{aspect-ratio:320/214;height:auto;' +
      '-webkit-user-drag:none;' +
      'touch-action:pan-y}' +
      '#wired-ui{max-height:calc(100dvh - 16px);overflow-y:auto}' +
      '.painel{max-height:calc(100dvh - var(--rodape) - 12px)}' +
      // v3.91: barra inferior inteira no paisagem (pergunta do
      // Crystian 30/12 00:05, botoes ali embaixo). Medido: Catalogo
      // 69px e Inventario 79px desperdicavam largura, Enviar sumia
      // abaixo de 760px, e em 568px o Falar era espremido a 12px,
      // o campo ficava com 50px e Historico/Amigos se sobrepunham.
      // Icones com largura fixa, campo flexivel, Enviar de volta
      // compacto: todos inteiros e tocaveis, sem corte.
      'footer{gap:3px;padding:0 max(4px,env(safe-area-inset-right))' +
      ' 0 max(4px,env(safe-area-inset-left))}' +
      'footer nav{gap:1px;flex:none}' +
      'footer nav button{width:40px;min-width:40px;max-width:40px;' +
      'height:44px;padding:0;overflow:hidden}' +
      'footer nav :is(img,canvas){max-width:36px;max-height:40px;' +
      'object-fit:contain}' +
      '#fala{gap:3px;min-width:0}' +
      '#fala input{flex:1 1 0;min-width:40px}' +
      '#fala button{flex:none;height:44px;padding:0 10px}' +
      // v3.92: print 30/12 00:09 -- Catalogo/Inventario viraram
      // texto sobreposto cortado (icone nao carregou e o jogo
      // caiu no nome de reserva). Icones exatos agora vem do
      // aparelho (ver urlAsset) e, se um dia faltar desenho, o
      // nome de reserva cabe pequeno dentro do botao, sem vazar
      // nem sobrepor o vizinho. Selo de quantidade segue legivel.
      'footer nav button[data-icone]{font-size:9px;line-height:1.05;' +
      'white-space:normal;overflow-wrap:anywhere}' +
      'footer nav :is(img,canvas){display:block}' +
      'footer nav b{font-size:11px}}' +
      '@media (orientation:landscape) and (max-height:500px)' +
      ' and (max-width:680px){' +
      'footer nav button{width:34px;min-width:34px;max-width:34px}' +
      'footer nav :is(img,canvas){max-width:31px;max-height:38px}' +
      '}';
    (document.head || document.documentElement).appendChild(estiloToque);
  } catch (e) {}


  // v3.90: Baixar PNG robusto (relato 29/12 23:55: clicou e nao
  // aconteceu nada). A v3.89 engolia qualquer erro em silencio --
  // ex.: canvas "sujo" por imagem do CDN sem CORS faz toDataURL
  // lancar SecurityError. Agora: aviso visivel na hora, sucesso ou
  // erro sempre aparecem, e se o canvas estiver sujo o Android
  // captura a previa direto da tela (recorte) e salva o PNG.
  function avisarFoto(texto) {
    try {
      var el = document.getElementById('hotel-foto-aviso');
      if (!el) {
        el = document.createElement('div');
        el.id = 'hotel-foto-aviso';
        el.style.cssText = 'position:fixed;left:50%;bottom:76px;' +
          'transform:translateX(-50%);z-index:99999;background:#123d16;' +
          'color:#fff;padding:10px 16px;border-radius:12px;' +
          'font:600 15px sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5);' +
          'pointer-events:none;max-width:92vw;text-align:center';
        document.body.appendChild(el);
      }
      el.textContent = texto;
      el.style.display = 'block';
      clearTimeout(el._some);
      el._some = setTimeout(function () { el.style.display = 'none'; }, 5000);
    } catch (e) {}
    try { if (window.Android && Android.toast) Android.toast(texto); } catch (e) {}
  }
  document.addEventListener('click', function (ev) {
    var botao = ev.target && ev.target.closest
      ? ev.target.closest('[data-cam="baixar"]') : null;
    if (!botao) return;
    avisarFoto('Salvando a foto na galeria...');
    // Deixa o clique original do jogo preparar a previa (foto+filtro).
    setTimeout(function () {
      var nome = 'aurora-foto-' + Date.now() + '.png';
      try {
        var previa = document.querySelector('#camera-previa');
        if (!previa || !previa.width || !previa.height)
          throw new Error('previa da camera nao encontrada');
        var legendaEl = document.querySelector('#camera [name=legenda]');
        var legenda = legendaEl ? legendaEl.value.trim().slice(0, 60) : '';
        var faixa = legenda ? 44 : 0;
        var saida = document.createElement('canvas');
        saida.width = previa.width;
        saida.height = previa.height + faixa;
        var ctx = saida.getContext('2d');
        ctx.drawImage(previa, 0, 0);
        if (legenda) {
          ctx.fillStyle = '#101a0c';
          ctx.fillRect(0, previa.height, saida.width, faixa);
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(legenda, saida.width / 2, previa.height + faixa / 2,
            saida.width - 24);
        }
        var base64 = saida.toDataURL('image/png').split(',')[1] || '';
        if (!base64) throw new Error('PNG vazio');
        var entregue = false;
        try {
          if (window.Android && Android.salvarFotoPng)
            entregue = Android.salvarFotoPng(base64, nome) !== false;
        } catch (e) { entregue = false; }
        if (!entregue && window.parent && window.parent !== window) {
          window.parent.postMessage(
            { tipo: 'hotel-foto-png', nome: nome, base64: base64 }, '*');
          entregue = true;
        }
        if (!entregue) throw new Error('ponte do aplicativo nao respondeu');
      } catch (erro) {
        // Reserva: Android captura a previa da tela e salva o PNG.
        try {
          var r = document.querySelector('#camera-previa')
            .getBoundingClientRect();
          var dpr = window.devicePixelRatio || 1;
          if (window.Android && Android.capturarFotoTela) {
            Android.capturarFotoTela(
              Math.round(r.left * dpr), Math.round(r.top * dpr),
              Math.round(r.width * dpr), Math.round(r.height * dpr), nome);
            return;
          }
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ tipo: 'hotel-foto-erro',
              texto: 'Nao consegui baixar a foto (' + erro.message +
                '). Instale o APK novo do Agentes Superior e tente de novo.' }, '*');
            return;
          }
        } catch (e) {}
        avisarFoto('Nao consegui baixar a foto: ' + erro.message);
      }
    }, 60);
  }, false);

  var CDN = 'https://cdn.habboassets.com';
  var CHAVE = 'hotel-superior-estado';
  // Ao abrir/recarregar, o jogo le o estado salvo (ja com o
  // inventario do agente): a trava da sessao anterior sai, senao
  // compra/guardar pela tela depois seria sobrescrito para sempre.
  try { localStorage.removeItem('hotel-inventario-agente'); } catch (e) {}
  var fetchOriginal = window.fetch.bind(window);

  // Dados locais (moveis/figura/dancas/efeitos): o print do Crystian
  // (29/12 23:07) mostrou "Nao consegui carregar os dados. O servidor
  // esta rodando?" -- em file:// o fetch do WebView nao le arquivo
  // local. Reservas, nesta ordem: caminho relativo, endereco local do
  // hotel servido pelo Android (https://hotel.local) e leitura direta
  // do arquivo (XMLHttpRequest, que o WebView aceita em file://).
  function lerArquivoLocal(url) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onload = function () {
        if (xhr.status === 0 || xhr.status === 200) {
          resolve(new Response(xhr.responseText, {
            status: 200, headers: { 'Content-Type': 'application/json' }
          }));
        } else reject(new Error('HTTP ' + xhr.status + ' ' + url));
      };
      xhr.onerror = function () { reject(new Error('sem leitura local ' + url)); };
      xhr.send();
    });
  }
  function buscarDados(arquivo) {
    var relativo = 'dados/' + arquivo;
    return fetchOriginal(relativo).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r;
    }).catch(function () {
      return fetchOriginal('https://hotel.local/dados/' + arquivo)
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r;
        });
    }).catch(function () { return lerArquivoLocal(relativo); });
  }

  // O CDN nao autoriza outros sites a ler os desenhos (CORS): no
  // navegador eles vem de desenhos/, no proprio site. No aplicativo o
  // Android busca do CDN. O nome e o mesmo do cache do servidor.mjs:
  // com a revisao e as posicoes das maiusculas (o Windows nao separa).
  var NO_APP = location.protocol === 'file:' || location.hostname === 'hotel.local';
  function desenho(pasta, nome, rev, noCdn) {
    if (NO_APP) return noCdn;
    var caixa = Array.from(nome).map(function (c, i) {
      return c !== c.toLowerCase() ? i.toString(36) : '';
    }).filter(Boolean).join('-');
    var arquivo = nome + '@' + rev + (caixa && '~' + caixa) + '.nitro';
    // v4.39: no navegador so 6 roupas basicas estavam no site; trocar
    // cabelo/roupa/cor no editor dava 404 e a previa/boneco ficavam
    // sem a peca (relato do Crystian 02/01). Os desenhos de TODAS as
    // roupas estao no Storage publico do dono (o navegador consegue
    // ler de la; do CDN nao, por CORS). Movel segue local no site.
    if (pasta === 'roupas')
      return 'https://xrnasaatjalabztqsgpx.supabase.co/storage/v1/' +
        'object/public/equipe/hotel-desenhos/roupas/' +
        encodeURIComponent(arquivo.replace('@', '--').replace('~', '-'));
    return 'desenhos/' + pasta + '/' + arquivo;
  }
  // Mapas de revisão, montados dos mesmos dados que o servidor gera.
  var mapas = null;
  function carregarMapas() {
    if (!mapas) {
      mapas = Promise.all([
        buscarDados('moveis.json').then(function (r) { return r.json(); }),
        buscarDados('figura.json').then(function (r) { return r.json(); })
      ]).then(function (par) {
        var moveis = par[0], figura = par[1];
        var furni = {}, icones = {}, roupas = {}, previas = {};
        moveis.forEach(function (m) {
          var base = m.classe.split('*')[0];
          furni[base] = desenho('furni', base, m.rev, CDN + '/derived/furni/' + m.rev + '/' + base + '/' + base + '.nitro');
          var icone = m.classe.replace('*', '_') + '_icon.png';
          icones[icone] = CDN + '/images.habbo.com/dcr/hof_furni/' + m.rev + '/' + icone;
        });
        Object.keys(figura.revisoes).forEach(function (lib) {
          roupas[lib] = desenho('roupas', lib, figura.revisoes[lib], CDN + '/derived/clothing/' + lib + '/' + figura.revisoes[lib] + '/' + lib + '.nitro');
        });
        Object.values(figura.tipos).forEach(function (t) {
          t.conjuntos.forEach(function (c) {
            var lib = null;
            if (c.livre) {
              for (var i = 0; i < c.partes.length; i++) {
                lib = figura.partes[c.partes[i].tipo + ':' + c.partes[i].id];
                if (lib) break;
              }
            }
            if (lib) previas[c.id] = CDN + '/derived/clothing/' + lib + '/' + figura.revisoes[lib] + '/set_' + c.id + '.png';
          });
        });
        return { furni: furni, icones: icones, roupas: roupas, previas: previas };
      });
    }
    return mapas;
  }

  // v3.92: icones da barra inferior (pato do Catalogo e cadeiras
  // do Inventario) embutidos no aparelho, os mesmos arquivos do
  // CDN oficial. Buscar da internet a cada abertura fazia o icone
  // falhar e o botao virar texto cortado sobreposto (print 00:09).
  var ICONES_LOCAIS = {
    'duck_icon.png': 1, 'chair_plasto_1_icon.png': 1,
    'chair_norja_8_icon.png': 1, 'chair_plasto_10_icon.png': 1,
    'arcade_c23_goldenconsole_icon.png': 1, 'runway_camera_icon.png': 1
  };
  // Jogos e Camera vem com endereco do CDN no HTML do jogo: troca
  // pela copia local exata, para nenhum botao da barra depender da
  // internet para aparecer.
  try {
    document.querySelectorAll('footer img').forEach(function (img) {
      var nome = (img.getAttribute('src') || '').split('/').pop();
      if (ICONES_LOCAIS[nome]) img.src = 'icones/' + nome;
    });
  } catch (e) {}
  function urlAsset(caminho) {
    // caminho: /assets/<pasta>/<arquivo>
    var partes = caminho.split('/').filter(Boolean); // assets, pasta, arquivo
    var pasta = partes[1], arquivo = decodeURIComponent(partes.slice(2).join('/'));
    if (pasta === 'icones' && ICONES_LOCAIS[arquivo])
      return Promise.resolve('icones/' + arquivo);
    return carregarMapas().then(function (m) {
      var mapa = m[pasta] || {};
      var chave = arquivo.replace(/\.(nitro|png)$/, '');
      return mapa[arquivo] || mapa[chave] || null;
    });
  }

  function estadoSalvo() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; }
  }
  function respostaJson(dados, status) {
    return Promise.resolve(new Response(JSON.stringify(dados), {
      status: status || 200, headers: { 'Content-Type': 'application/json' }
    }));
  }

  window.fetch = function (entrada, opcoes) {
    var url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
    var caminho = url.replace(/^https?:\/\/[^/]+/, '');
    if (caminho.indexOf('/dados/') === 0) {
      return buscarDados(caminho.slice(7));
    }
    if (caminho.indexOf('/assets/') === 0) {
      return urlAsset(caminho).then(function (destino) {
        if (!destino) return new Response('', { status: 404 });
        return fetchOriginal(destino, opcoes);
      });
    }
    if (caminho === '/conta' || caminho.indexOf('/conta?') === 0) {
      var metodo = ((opcoes && opcoes.method) || 'GET').toUpperCase();
      if (metodo === 'GET') {
        var salvo = estadoSalvo();
        var estado = salvo && Array.isArray(salvo.salas) ? salvo : { salas: [] };
        return respostaJson({
          autenticado: true,
          conta: { nome: estado.nome || 'Dono', usuario: 'dono' },
          estado: estado
        });
      }
      // POST: salvar progresso neste aparelho; sair/migrar viram no-op local.
      try {
        var corpo = JSON.parse((opcoes && opcoes.body) || '{}');
        if (corpo.acao === 'salvar' && corpo.estado) {
          var anterior = estadoSalvo() || {};
          var junto = Object.assign({}, anterior, corpo.estado);
          // Envio só de perfil (sem salas) não apaga as salas salvas.
          if (!corpo.estado.salas && anterior.salas) junto.salas = anterior.salas;
          localStorage.setItem(CHAVE, JSON.stringify(junto));
          return respostaJson({ ok: true, nome: junto.nome || 'Dono' });
        }
      } catch (e) { /* segue para resposta genérica */ }
      return respostaJson({ ok: true });
    }
    if (caminho.charAt(0) === '/') {
      // Rota do servidor dele (multiplayer, trocas, agentes...):
      // sem servidor no celular, recusa como offline.
      return Promise.reject(new TypeError('Servidor do hotel indisponível no aparelho'));
    }
    return fetchOriginal(entrada, opcoes);
  };

  // Imagens criadas pelo jogo com src /assets/... vão para o CDN.
  var descritor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (descritor && descritor.set) {
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true, enumerable: true,
      get: descritor.get,
      set: function (valor) {
        var img = this;
        if (typeof valor === 'string' && valor.indexOf('/assets/') === 0) {
          // Icone e previa de roupa nao precisam CORS (nao entram na foto da
          // camera) e o CDN nao manda a permissao: pedir CORS aqui
          // derrubava o desenho e sobrava o texto de reserva.
          if (!/^\/assets\/(icones|previas)\//.test(valor)) {
            try { img.crossOrigin = 'anonymous'; } catch (e) {}
          }
          urlAsset(valor).then(function (destino) {
            descritor.set.call(img, destino || valor);
          });
        } else {
          descritor.set.call(img, valor);
        }
      }
    });
  }


  // ===== v3.95: SERVIDOR ONLINE (Supabase Realtime do dono) =====
  // O servidor Node do @Bakeend (servidor.mjs: contas SQLite, SSE,
  // trocas, amizades, DMs, economia validada) nao roda no GitHub
  // Pages nem dentro do APK. O servidor online real e o Supabase
  // que o dono ja tem: canais Realtime com presenca + broadcast
  // ligam multiplayer, chat da sala, sussurro, avatar andando,
  // interacoes, trocas ao vivo, pedidos de amizade e DMs entre
  // aparelhos (APK e site na mesma sala). Jogo intacto: a ponte
  // responde as rotas que o jogo ja chama (/chat, /presenca,
  // /salas, /troca, /amizade, /mensagens, /interacao).
  // v3.96: persistencia dupla (ver secao abaixo): tabelas hotel_*
  // se o SQL de api/hotel-servidor.sql for aplicado no painel;
  // senao Storage publico (equipe/hotel/). Agentes @nome do app
  // Windows viram pedido enfileirado para a Sala da Equipe.
  var SB_URL = 'https://xrnasaatjalabztqsgpx.supabase.co';
  var SB_KEY = 'sb_publishable_evCBh1_V5maHrXXGxfGbBQ_UbYByfe2';
  var meuId = localStorage.getItem('hotel-superior-id');
  if (!meuId) {
    meuId = 'h-' + Math.random().toString(36).slice(2, 10) +
      Date.now().toString(36).slice(-4);
    try { localStorage.setItem('hotel-superior-id', meuId); } catch (e) {}
  }
  function meuNome() {
    // v4.38: o nome do personagem mora no estado do JOGO
    // (localStorage 'hotel'); a ponte lia so a copia dela e o amigo
    // via "Dono-xxxx" ou nada na etiqueta. Le os dois, nome real
    // ganha de Visitante/Dono.
    var nomes = [];
    try { nomes.push((JSON.parse(localStorage.getItem('hotel') || 'null') || {}).nome); } catch (e) {}
    nomes.push((estadoSalvo() || {}).nome);
    for (var i = 0; i < nomes.length; i++) {
      var n = String(nomes[i] || '').trim();
      if (n && n !== 'Dono' && n !== 'Visitante') return n.slice(0, 24);
    }
    return 'Visitante-' + meuId.slice(2, 6);
  }
  var ws = null, wsRef = 0, wsPronto = false, filaWs = [];
  var falasRecentes = []; // anti-flood do chat (servidor original)
  var canais = {}; // topico -> {presenca:{}, aoEvento, aoPresenca}
  function wsEnviar(obj) {
    var txt = JSON.stringify(obj);
    if (ws && ws.readyState === 1) ws.send(txt); else filaWs.push(txt);
  }
  function wsConectar() {
    if (ws && ws.readyState <= 1) return;
    try {
      ws = new WebSocket(SB_URL.replace('https://', 'wss://') +
        '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0');
    } catch (e) { return; }
    ws.onopen = function () {
      wsPronto = true;
      Object.keys(canais).forEach(function (t) { entrarCanal(t); });
      filaWs.splice(0).forEach(function (t) { ws.send(t); });
    };
    ws.onmessage = function (ev) {
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      var c = canais[m.topic]; if (!c) return;
      if (m.event === 'presence_state') {
        c.presenca = {};
        Object.keys(m.payload || {}).forEach(function (k) {
          var metas = m.payload[k].metas || [];
          if (metas.length) c.presenca[k] = metas[metas.length - 1];
        });
        if (c.aoPresenca) c.aoPresenca();
      } else if (m.event === 'presence_diff') {
        var joins = m.payload.joins || {}, leaves = m.payload.leaves || {};
        Object.keys(joins).forEach(function (k) {
          var metas = joins[k].metas || [];
          if (metas.length) c.presenca[k] = metas[metas.length - 1];
        });
        // Republicar a presenca chega como entrada e saida juntas: so
        // sai quem nao voltou com outra referencia.
        Object.keys(leaves).forEach(function (k) {
          var atual = c.presenca[k];
          if (atual && (leaves[k].metas || []).some(function (m) {
            return m.phx_ref === atual.phx_ref;
          })) delete c.presenca[k];
        });
        if (c.aoPresenca) c.aoPresenca();
      } else if ((m.event === 'phx_close' || m.event === 'phx_error') &&
          m.ref === c.pedido) {
        // Derrubado do canal (limite do Supabase): volta sozinho.
        setTimeout(function () {
          if (wsPronto && canais[m.topic] === c && c.pedido === m.ref)
            entrarCanal(m.topic);
        }, 3000);
      } else if (m.event === 'broadcast' && c.aoEvento) {
        c.aoEvento(m.payload.event, m.payload.payload || {});
      }
    };
    ws.onclose = function () {
      wsPronto = false; ws = null;
      setTimeout(wsConectar, 3000);
    };
    ws.onerror = function () { try { ws.close(); } catch (e) {} };
  }
  setInterval(function () {
    if (ws && ws.readyState === 1)
      ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat',
        payload: {}, ref: String(++wsRef) }));
  }, 25000);
  function entrarCanal(topico) {
    canais[topico].pedido = String(++wsRef);
    wsEnviar({ topic: topico, event: 'phx_join', ref: canais[topico].pedido,
      payload: { config: { broadcast: { self: false },
        presence: { key: meuId } } } });
    // Ao reconectar, quem ja estava na sala volta a aparecer.
    if (canais[topico].marca) marcarPresenca(topico, canais[topico].marca);
  }
  function sairCanal(topico) {
    delete canais[topico];
    if (wsPronto) wsEnviar({ topic: topico, event: 'phx_leave',
      ref: String(++wsRef), payload: {} });
  }
  function canal(nome, aoEvento, aoPresenca) {
    var topico = 'realtime:' + nome;
    if (!canais[topico]) {
      canais[topico] = { presenca: {}, aoEvento: aoEvento,
        aoPresenca: aoPresenca };
      wsConectar();
      if (wsPronto) entrarCanal(topico);
    } else {
      if (aoEvento) canais[topico].aoEvento = aoEvento;
      if (aoPresenca) canais[topico].aoPresenca = aoPresenca;
    }
    return topico;
  }
  function difundir(topico, evento, dados) {
    wsConectar();
    wsEnviar({ topic: topico, event: 'broadcast', ref: String(++wsRef),
      payload: { type: 'broadcast', event: evento, payload: dados } });
  }
  function marcarPresenca(topico, dados) {
    if (canais[topico]) canais[topico].marca = dados;
    // Sem conexao, entrarCanal publica assim que ela voltar.
    if (wsPronto) wsEnviar({ topic: topico, event: 'presence', ref: String(++wsRef),
      payload: { type: 'presence', event: 'track', payload: dados } });
  }

  // O Supabase derruba quem publica a presenca mais de 5 vezes em 30s:
  // ela so vai ao entrar. Dai em diante o boneco segue como "avatar".
  function difundirAvatar(av) {
    difundirNaSala('avatar', { deId: meuId,
      avatar: Object.assign({ id: meuId, nome: meuNome() }, av) });
  }
  // ===== LIGACAO DIRETA com o .exe (ponte.mjs) =====
  // O Supabase so apresenta os dois. Com todos da sala ligados direto,
  // passos e falas nao gastam a cota; se nao der, seguem por ele.
  var podeDireto = !!window.RTCPeerConnection;
  var diretos = {}; // comeco dos ids de um .exe (exe-xxxxxxxx-) -> {pc, canal}
  // Tem alguem aqui que so recebe pelo Supabase? Sozinho, nada gasta a cota.
  function salaGastaCota() {
    var c = canais[topicoSala];
    return !!c && Object.keys(c.presenca).some(function (id) {
      var d = diretos[id.slice(0, 13)];
      return id !== meuId && !(d && d.canal && d.canal.readyState === 'open');
    });
  }
  // Só transmite passos, falas e agentes pelos canais P2P WebRTC abertos (sem fallback pelo Supabase).
  function difundirNaSala(evento, dados) {
    var texto = JSON.stringify({ event: evento, payload: dados });
    var enviouDireto = false;
    Object.keys(diretos).forEach(function (k) {
      var d = diretos[k];
      if (d && d.canal && d.canal.readyState === 'open') {
        try { d.canal.send(texto); enviouDireto = true; } catch (e) {}
      }
    });
    // Adaptacao de ambiente (celular/site sem .exe na sala): sem canal
    // direto aberto, fala/avatar/agentes seguem pelo Supabase, senao dois
    // celulares na mesma sala nao se veem nem se ouvem.
    // v4.34: avatar e sessao de cinema SEMPRE pelo Supabase tambem.
    // Antes so difundia se a presenca ja mostrasse outra pessoa
    // (salaGastaCota): se a presenca de um aparelho se perdia, os
    // dois ficavam invisiveis um para o outro para sempre.
    // v4.38: fala/interacao SEMPRE pelo Supabase tambem. Antes a
    // fala so ia se a presenca ja mostrasse o amigo (salaGastaCota):
    // presenca perdida = mensagem do chat nunca chegava ao outro.
    if (topicoSala && (evento === 'avatar' || evento === 'fala' ||
        evento === 'interacao' ||
        evento === 'cinema-sessao' || evento === 'cinema-pedido' ||
        (!enviouDireto && salaGastaCota())))
      difundir(topicoSala, evento, dados);
  }
  function desligarDireto(marca) {
    var d = diretos[marca];
    delete diretos[marca];
    if (d) d.pc.close();
  }
  function responderDireto(d) {
    if (!podeDireto || d.para !== meuId || typeof d.oferta !== 'string' ||
        !/^exe-\w{8}-/.test(d.deId)) return;
    var marca = d.deId.slice(0, 13), topico = topicoSala;
    desligarDireto(marca);
    var pc = new RTCPeerConnection({ iceServers: [
      { urls: 'stun:stun.l.google.com:19302' }] });
    var este = diretos[marca] = { pc: pc, canal: null };
    function cair() { if (diretos[marca] === este) desligarDireto(marca); }
    pc.onconnectionstatechange = function () {
      if (/disconnected|failed|closed/.test(pc.connectionState)) cair();
    };
    pc.ondatachannel = function (ev) {
      este.canal = ev.channel;
      ev.channel.onclose = cair;
      ev.channel.onmessage = function (e) {
        var m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (diretos[marca] !== este || !m || !m.payload ||
            String(m.payload.deId).indexOf(marca) !== 0) return;
        if (['avatar', 'fala', 'interacao', 'dm', 'amizade', 'sala-estado', 'sala-movel', 'agentes', 'agentes-quarto'].indexOf(m.event) >= 0)
          aoEventoSala(m.event, m.payload);
      };
    };
    pc.setRemoteDescription({ type: 'offer', sdp: d.oferta }).then(function () {
      return pc.setLocalDescription();
    }).then(function () {
      // Um pacote so, com todos os caminhos; no maximo 2 s procurando.
      return new Promise(function (ok) {
        if (pc.iceGatheringState === 'complete') return ok();
        pc.onicegatheringstatechange = function () {
          if (pc.iceGatheringState === 'complete') ok();
        };
        setTimeout(ok, 2000);
      });
    }).then(function () {
      if (diretos[marca] === este) difundir(topico, 'direto', { deId: meuId,
        para: d.deId, resposta: pc.localDescription.sdp });
    }).catch(cair);
  }
  // Como a pessoa fica para quem chega depois: ja no destino, sem gesto.
  function parado(av) {
    var r = Object.assign({}, av), d = r.destino;
    delete r.destino; delete r.gesto; delete r.id; delete r.nome;
    if (Array.isArray(d)) { r.x = d[0]; r.y = d[1]; }
    return r;
  }

  var salaAtual = null, topicoSala = null, fonteChat = null;
  var minhaChave = 'chave-' + meuId;
  var pessoasSala = {};
  var ultimoAvatar = null; // v4.38 posicao viva p/ batimento
  var trocas = {}; // id -> estado (autoridade: quem iniciou)
  var salasRedeCache = {};
  try {
    salasRedeCache = JSON.parse(
      localStorage.getItem('hotel-superior-salas-rede') || '{}');
  } catch (e) {}

  function entregar(obj) {
    if (fonteChat && fonteChat.onmessage)
      fonteChat.onmessage({ data: JSON.stringify(obj), target: fonteChat });
  }
  function listaPessoas() {
    var lista = [{ id: meuId, nome: meuNome(),
      avatar: pessoasSala[meuId] || {} }];
    Object.keys(pessoasSala).forEach(function (id) {
      if (id !== meuId) lista.push(pessoasSala[id]);
    });
    entregar({ pessoas: lista });
  }
  var topicoGeral = canal('hotel-aurora-geral', function (evento, d) {
    if (d.paraNome && d.paraNome.toLowerCase() !== meuNome().toLowerCase())
      return;
    if (evento === 'amizade') entregar({ amizade: d });
    else if (evento === 'dm') entregar({ dm: d });
    else if (evento === 'sala-salva' && d.sala && d.sala.id) {
      salasRedeCache[d.sala.id] = d.sala;
      try { localStorage.setItem('hotel-superior-salas-rede',
        JSON.stringify(salasRedeCache)); } catch (e) {}
    }
    else if (evento === 'sala-excluida' && d.salaId) {
      delete salasRedeCache[d.salaId];
      try { localStorage.setItem('hotel-superior-salas-rede',
        JSON.stringify(salasRedeCache)); } catch (e) {}
    }
    // v3.96: moderacao, presente, mercado e campainha ao vivo.
    else if (evento === 'moderacao') {
      if (d.sala && salaAtual && d.sala !== salaAtual &&
          d.acao !== 'banir') return;
      if (d.acao === 'silenciar')
        silenciadoAte = Date.now() + (d.minutos || 5) * 60000;
      entregar({ moderacao: d });
    }
    else if (evento === 'presente')
      entregar({ presente: { de: d.de, classe: d.classe } });
    else if (evento === 'mercado') agendarRecarregarMercado();
    else if (evento === 'mercado-venda') receberVendaMercado(d);
    else if (evento === 'campainha') {
      campainhas[d.id] = { status: 'tocando', nome: d.nome };
      entregar({ campainha: { id: d.id, nome: d.nome } });
    }
    else if (evento === 'campainha-resposta' && campainhas[d.id])
      campainhas[d.id].status = d.aceitar ? 'aceito' : 'recusado';
  }, null);

  // v4.34: sessao de cinema compartilhada da sala (filme/ponto/play).
  var cinemaSala = null, aoCinemaSala = null, fonteCinemaSala = null;
  function aplicarCinemaSala(est) {
    if (!est) return;
    cinemaSala = est;
    if (aoCinemaSala) { try { aoCinemaSala(est); } catch (e) {} }
  }
  window.__hotelRedeCinema = {
    meuId: meuId,
    registrar: function (aoRemoto, fonteLocal) {
      aoCinemaSala = aoRemoto; fonteCinemaSala = fonteLocal;
      if (cinemaSala && cinemaSala.deId !== meuId) aplicarCinemaSala(cinemaSala);
    },
    enviar: function (est) {
      est = Object.assign({}, est, { deId: meuId, sala: salaAtual,
        em: Date.now() });
      cinemaSala = est;
      var c = canais[topicoSala];
      if (c && c.marca) c.marca.cinema = est.ativa ? est : null;
      difundirNaSala('cinema-sessao', est);
    },
    pedir: function () {
      difundirNaSala('cinema-pedido', { deId: meuId, sala: salaAtual });
    },
    atual: function () { return cinemaSala; }
  };

  function aoEventoSala(evento, d) {
    if (d.deId === meuId) return;
    if (evento === 'cinema-sessao') { aplicarCinemaSala(d); return; }
    if (evento === 'cinema-pedido') {
      var local = fonteCinemaSala && fonteCinemaSala();
      if (local && local.ativa)
        window.__hotelRedeCinema.enviar(local);
      return;
    }
    if (evento === 'fala') {
      if (d.para && d.para !== meuId) return;
      entregar({ modo: d.modo || 'falar', texto: d.texto, nome: d.nome,
        de: d.deId, para: d.para ? meuNome() : undefined,
        x: d.x, y: d.y });
    } else if (evento === 'direto') responderDireto(d);
    else if (evento === 'agentes-quarto') aplicarRemotoAgentes(d);
    else if (evento === 'agentes') receberAgentesFora(d);
    else if (evento === 'avatar') {
      // A presenca so guarda a entrada: atualiza a copia daqui.
      var c = canais[topicoSala], quem = c && c.presenca[d.deId];
      if (quem && d.avatar) {
        quem.avatar = Object.assign(quem.avatar || {}, parado(d.avatar));
        if (d.avatar.nome && d.avatar.nome !== quem.nome) {
          quem.nome = d.avatar.nome;
          aoPresencaSala();
        }
      }
      if (d.avatar) {
        var antes = pessoasSala[d.deId];
        pessoasSala[d.deId] = { id: d.deId,
          nome: d.avatar.nome || (antes && antes.nome) || d.deId,
          avatar: parado(d.avatar), vistoEm: Date.now() };
        if (!antes || antes.nome !== pessoasSala[d.deId].nome)
          listaPessoas();
      }
      entregar({ avatar: d.avatar });
    }
    else if (evento === 'salaEvento') entregar({ salaEvento: d.ev });
    else if (evento === 'interacao') entregar({ interacao: d });
    else if (evento === 'dm') entregar({ dm: d });
    else if (evento === 'amizade') entregar({ amizade: d });
    else if (evento === 'sala-estado' && d.sala) {
      try {
        salasRedeCache[d.sala.id] = d.sala;
        localStorage.setItem('hotel-superior-salas-rede', JSON.stringify(salasRedeCache));
      } catch (e) {}
      entregar({ p2pSala: { evento: 'sala-estado', sala: d.sala } });
    }
    else if (evento === 'sala-movel') entregar({ p2pSala: { evento: 'sala-movel', movel: d.movel } });
    else if (evento === 'wiredSync') entregar({ wiredSync: d });
    else if (evento === 'troca') {
      if (d.a.id === meuId || d.b.id === meuId) {
        trocas[d.id] = d; entregar({ troca: d });
      }
    } else if (evento === 'troca-acao') aplicarAcaoTroca(d, true);
  }
  function aoPresencaSala() {
    var c = canais[topicoSala]; if (!c) return;
    var chegou = Object.keys(c.presenca).some(function (id) {
      return id !== meuId && !pessoasSala[id];
    });
    var conhecidos = pessoasSala;
    pessoasSala = {};
    Object.keys(c.presenca).forEach(function (id) {
      var p = c.presenca[id];
      pessoasSala[id] = { id: id,
        nome: p.nome || (conhecidos[id] || {}).nome || id,
        avatar: p.avatar || (conhecidos[id] || {}).avatar || {} };
    });
    // v4.38: quem so apareceu pelo broadcast de avatar (presenca
    // perdida no caminho) continua na sala, nao some da lista.
    Object.keys(conhecidos).forEach(function (id) {
      if (!pessoasSala[id] && id !== meuId &&
          conhecidos[id].vistoEm && Date.now() - conhecidos[id].vistoEm < 30000)
        pessoasSala[id] = conhecidos[id];
    });
    listaPessoas();
    Object.keys(c.presenca).forEach(function (id) {
      if (id !== meuId && c.presenca[id].cinema)
        aplicarCinemaSala(c.presenca[id].cinema);
    });
    // Quem chegou leu so a minha entrada: conta onde estou agora.
    if (chegou && c.marca) difundirAvatar(c.marca.avatar);
    if (chegou) agentesContados = null;
  }

  // EventSource do jogo vira entrada na sala online.
  window.EventSource = function (url) {
    var q = new URLSearchParams(String(url).split('?')[1] || '');
    salaAtual = q.get('sala') || 'lobby';
    fonteChat = this;
    this.close = function () { if (fonteChat === this) fonteChat = null; };
    this.addEventListener = function () {};
    this.removeEventListener = function () {};
    var avatar = { x: +q.get('x') || 0, y: +q.get('y') || 0,
      dir: +q.get('dir') || 2, figura: q.get('figura') || '',
      lema: q.get('lema') || '' };
    // Trocou de sala: sai da anterior, senao continua visto e ouvindo la.
    if (topicoSala && topicoSala !== 'realtime:hotel-sala-' + salaAtual) {
      sairCanal(topicoSala);
      Object.keys(diretos).forEach(desligarDireto);
      pessoasSala = {};
    }
    pessoasSala[meuId] = avatar;
    topicoSala = canal('hotel-sala-' + salaAtual, aoEventoSala,
      aoPresencaSala);
    var self = this;
    setTimeout(function () {
      if (fonteChat !== self) return;
      entregar({ chave: minhaChave, id: meuId });
      marcarPresenca(topicoSala,
        { nome: meuNome(), avatar: avatar, sala: salaAtual, direto: podeDireto });
      marcarPresenca(topicoGeral,
        { nome: meuNome(), sala: salaAtual });
      listaPessoas();
      window.__hotelRedeCinema.pedir(); // sessao de cinema em andamento
      entregarHistorico(); // v3.96: amizades/DMs guardados
    }, 50); // v4.40 presenca sem espera
  };

  // v4.34: batimento de presenca/avatar: quem entra depois (outro
  // aparelho/navegador) enxerga quem ja estava, mesmo se a presenca
  // inicial se perdeu. Presenca republica a cada 25s (limite do
  // Supabase e 5 em 30s); avatar a cada 4s.
  var batidas = 0;
  setInterval(function () {
    var c = canais[topicoSala];
    if (!salaAtual || !c || !c.marca) return;
    // v4.38: batimento com a posicao VIVA (ultimo passo/destino).
    // Antes mandava a marca parada no destino: o outro aparelho
    // teleportava o boneco no meio do caminho a cada 4s (delay/
    // bugado). Andando, o batimento repete o destino e o remoto
    // segue andando; parado, manda onde parou.
    difundirAvatar(ultimoAvatar || c.marca.avatar);
    if (++batidas % 12 === 0) marcarPresenca(topicoSala, c.marca);
  }, 2000); // v4.40 batimento 2s

  function aplicarAcaoTroca(d, remoto) {
    var t = trocas[d.id]; if (!t) return null;
    if (remoto && t.a.id !== meuId) return null; // autoridade: iniciador
    var eu = t.a.id === d.deId ? t.a : t.b.id === d.deId ? t.b : null;
    if (!eu) return null;
    var zerar = function () {
      t.a.aceito = t.b.aceito = t.a.confirmado = t.b.confirmado = false;
    };
    if (d.acao === 'cancelar') t.cancelada = true;
    else if (d.acao === 'adicionar' && eu.itens.length < 9) {
      eu.itens.push(d.classe); zerar();
    } else if (d.acao === 'remover') { eu.itens.splice(d.indice, 1); zerar(); }
    else if (d.acao === 'creditos') {
      eu.creditos = Math.max(0, Math.floor(+d.valor || 0)); zerar();
    } else if (d.acao === 'aceitar') {
      eu.aceito = !eu.aceito;
      if (!eu.aceito) t.a.confirmado = t.b.confirmado = false;
    } else if (d.acao === 'confirmar') {
      // Guarda a confirmacao mesmo se o aceite do outro ainda nao
      // chegou (corrida de rede): conclui quando os dois aceitarem
      // e confirmarem, em qualquer ordem.
      eu.confirmado = true;
      if (t.a.aceito && t.b.aceito &&
          t.a.confirmado && t.b.confirmado) t.concluida = true;
    }
    difundir(topicoSala, 'troca', t);
    entregar({ troca: t });
    if (t.concluida || t.cancelada) delete trocas[t.id];
    return t;
  }

  // ===== v3.96: PERSISTENCIA (tabelas hotel_* ou Storage) =====
  // Dupla e automatica: sonda as tabelas hotel_* no Supabase do
  // dono; se existirem (SQL de api/hotel-servidor.sql aplicado no
  // painel), usa REST/RPC. Se der 404, usa o Storage publico que ja
  // funciona (bucket equipe, pasta hotel/, um JSON por registro).
  // DM em texto puro NUNCA vai para o Storage publico: sem tabela,
  // DM segue ao vivo + historico local do aparelho. O estado da
  // conta sobe sem mensagensPrivadas/denuncias e sem senha de sala
  // (so o hash). Sem fingir servidor Node: preco/saldo sao
  // conferidos aqui na ponte e registrados; a validacao forte so
  // existe com as funcoes do SQL (compra atomica, dono da sala).
  var silenciadoAte = 0;
  var campainhas = {}; // id -> {status} (campainha que eu toquei)
  var persistModo = null; // 'tabelas' | 'storage'
  var persistSonda = null, persistFalhouEm = 0;
  var mercadoCache = [];
  var mercadoRecarregarTimer = null;

  function sbPedido(caminho, opcoes) {
    opcoes = opcoes || {};
    var ctrl = null, timer = null;
    try {
      if (window.AbortController) {
        ctrl = new AbortController();
        timer = setTimeout(function () { ctrl.abort(); }, 6000);
      }
    } catch (e) {}
    var init = { method: opcoes.method || 'GET',
      headers: Object.assign({ apikey: SB_KEY,
        Authorization: 'Bearer ' + SB_KEY }, opcoes.headers || {}) };
    if (opcoes.body !== undefined) init.body = opcoes.body;
    if (ctrl) init.signal = ctrl.signal;
    return fetchOriginal(SB_URL + caminho, init)
      .then(function (r) { if (timer) clearTimeout(timer); return r; })
      .catch(function () { if (timer) clearTimeout(timer); return null; });
  }
  function sondarPersistencia() {
    if (persistModo) return Promise.resolve(persistModo);
    if (persistSonda) return persistSonda;
    if (Date.now() - persistFalhouEm < 30000)
      return Promise.resolve('local');
    persistSonda = sbPedido('/rest/v1/hotel_salas?select=id&limit=1')
      .then(function (r) {
        persistSonda = null;
        if (!r) { persistFalhouEm = Date.now(); return 'local'; }
        persistModo = r.status === 200 ? 'tabelas' : 'storage';
        return persistModo;
      });
    return persistSonda;
  }
  function rpc(nome, args) {
    return sbPedido('/rest/v1/rpc/' + nome, { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {}) }).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json().catch(function () { return null; });
    });
  }
  // Como rpc(), mas diz o status: 404 = funcao do SQL v3.97 ainda
  // nao aplicada (fallback honesto); outro erro = erro de verdade.
  function rpcDetalhado(nome, args) {
    return sbPedido('/rest/v1/rpc/' + nome, { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {}) }).then(function (r) {
      if (!r) return { ok: false, status: 0, dados: null };
      return r.json().catch(function () { return null; })
        .then(function (dados) {
          return { ok: r.ok, status: r.status, dados: dados };
        });
    });
  }
  function storageLer(caminho) {
    return sbPedido('/storage/v1/object/public/equipe/hotel/' +
      caminho + '?t=' + Date.now()).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json().catch(function () { return null; });
    });
  }
  function storageGravar(caminho, obj) {
    return sbPedido('/storage/v1/object/equipe/hotel/' + caminho, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json',
        'x-upsert': 'true' },
      body: JSON.stringify(obj) }).then(function (r) {
      return !!(r && r.ok);
    });
  }
  function storageApagar(caminho) {
    return sbPedido('/storage/v1/object/equipe/hotel/' + caminho,
      { method: 'DELETE' }).then(function (r) { return !!(r && r.ok); });
  }
  function storageLerPasta(prefixo) {
    return sbPedido('/storage/v1/object/list/equipe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: 'hotel/' + prefixo,
        limit: 200 }) }).then(function (r) {
      if (!r || !r.ok) return [];
      return r.json().catch(function () { return []; });
    }).then(function (lista) {
      var nomes = (lista || []).filter(function (i) {
        return i && i.name && /\.json$/.test(i.name);
      }).map(function (i) { return prefixo + i.name; });
      return Promise.all(nomes.map(storageLer)).then(function (objs) {
        return objs.filter(Boolean);
      });
    });
  }
  function hashTexto(txt) {
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var i = 0; i < txt.length; i++) {
      h1 = Math.imul(h1 ^ txt.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 + txt.charCodeAt(i), 31) >>> 0;
    }
    return h1.toString(16) + '-' + h2.toString(16);
  }
  function nomeChave(nome) {
    return encodeURIComponent(String(nome || '').trim().toLowerCase());
  }
  function salaParaNuvem(sala) {
    var copia = JSON.parse(JSON.stringify(sala));
    if (copia.senha) {
      copia.senhaHash = hashTexto(copia.id + ':' + copia.senha);
      delete copia.senha;
    }
    copia.donoAparelho = meuId;
    copia.donoNome = copia.donoNome || meuNome();
    copia._atualizadoEm = Date.now();
    return copia;
  }
  function estadoParaNuvem(estado, comPrivado) {
    var copia = JSON.parse(JSON.stringify(estado || {}));
    if (!comPrivado) {
      delete copia.mensagensPrivadas;
      delete copia.denuncias;
    }
    if (Array.isArray(copia.salas)) copia.salas = copia.salas.map(
      function (s) {
        var c = Object.assign({}, s);
        if (c.senha) {
          c.senhaHash = hashTexto(c.id + ':' + c.senha);
          delete c.senha;
        }
        return c;
      });
    return copia;
  }

  // ---- conta: sincroniza ao salvar, restaura se a nuvem e mais nova
  var contaSincTimer = null;
  function sincronizarConta(estado) {
    clearTimeout(contaSincTimer);
    contaSincTimer = setTimeout(function () {
      sondarPersistencia().then(function (modo) {
        if (modo === 'tabelas') {
          rpc('hotel_salvar_conta', { p_id: meuId,
            p_nome: estado.nome || meuNome(),
            p_estado: estadoParaNuvem(estado, true) });
        } else if (modo === 'storage') {
          storageGravar('contas/' + meuId + '.json', { id: meuId,
            nome: estado.nome || meuNome(),
            estado: estadoParaNuvem(estado, false),
            atualizadoEm: estado._atualizadoEm || Date.now() });
        }
        salvarEconomiaRegistro(estado, modo);
      });
    }, 800);
  }
  function restaurarConta() {
    return sondarPersistencia().then(function (modo) {
      var ler = modo === 'tabelas'
        ? rpc('hotel_ler_conta', { p_id: meuId }).then(function (l) {
            return l && l[0] ? { estado: l[0].estado } : null;
          })
        : modo === 'storage' ? storageLer('contas/' + meuId + '.json')
        : Promise.resolve(null);
      return ler.then(function (remoto) {
        if (!remoto || !remoto.estado) return false;
        var local = estadoSalvo() || {};
        var tsRemoto = remoto.estado._atualizadoEm ||
          remoto.atualizadoEm || 0;
        if (tsRemoto <= (local._atualizadoEm || 0)) return false;
        var junto = Object.assign({}, remoto.estado);
        // Historico privado local nao some ao restaurar do Storage.
        if (!junto.mensagensPrivadas && local.mensagensPrivadas)
          junto.mensagensPrivadas = local.mensagensPrivadas;
        if (!junto.denuncias && local.denuncias)
          junto.denuncias = local.denuncias;
        try { localStorage.setItem(CHAVE, JSON.stringify(junto)); }
        catch (e) { return false; }
        return true;
      });
    }).catch(function () { return false; });
  }
  function salvarEconomiaRegistro(estado, modo) {
    var carteira = carteiraDe(estado);
    if (modo === 'tabelas') {
      rpc('hotel_salvar_economia', { p_id: meuId,
        p_nome: estado.nome || meuNome(), p_carteira: carteira,
        p_vendas: carteira.vendas });
    } else if (modo === 'storage') {
      storageGravar('economia/' + meuId + '.json', { id: meuId,
        nome: estado.nome || meuNome(), carteira: carteira,
        vendas: carteira.vendas, atualizadoEm: Date.now() });
    }
  }
  function carteiraDe(estado) {
    estado = estado || estadoSalvo() || {};
    var m = estado.moedas || {};
    return { creditos: m.creditos || 0, duckets: m.duckets || 0,
      diamantes: m.diamantes || 0, hcAte: estado.hcAte || 0,
      bcAte: estado.bcAte || 0, bcUsados: estado.bcUsados || 0,
      bcLimite: estado.bcLimite || 250,
      vendas: estado.vendasMercado || 0 };
  }
  // Creditos de venda no mercado chegam com o jogo aberto: ficam
  // pendentes e entram no proximo salvar, sem brigar com o estado
  // em memoria do jogo.
  function creditarPendente(valor) {
    try {
      var atual = +localStorage.getItem(
        'hotel-superior-creditos-pendentes') || 0;
      localStorage.setItem('hotel-superior-creditos-pendentes',
        String(atual + valor));
    } catch (e) {}
  }
  function aplicarCreditosPendentes(estado) {
    try {
      var valor = +localStorage.getItem(
        'hotel-superior-creditos-pendentes') || 0;
      if (!valor) return estado;
      localStorage.removeItem('hotel-superior-creditos-pendentes');
      estado.moedas = estado.moedas || {};
      estado.moedas.creditos = (estado.moedas.creditos || 0) + valor;
      estado.vendasMercado = (estado.vendasMercado || 0) + 1;
    } catch (e) {}
    return estado;
  }

  // ---- salas persistidas: listar apos sair/voltar, de qualquer um
  function persistirSala(sala) {
    var copia = salaParaNuvem(sala);
    // v4.15: sala publica editada pelo dono salva com dono fixo,
    // para a edicao valer no APK e no site (meuId muda por aparelho
    // e a funcao do banco so atualiza a linha do mesmo dono).
    var donoSala = copia.publica ? 'publica-dono' : meuId;
    salasRedeCache[copia.id] = copia;
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return rpc('hotel_salvar_sala', { p_id: copia.id,
          p_dono_id: donoSala, p_nome: copia.nome || 'Sala',
          p_dados: copia });
      if (modo === 'storage')
        return storageGravar('salas/' +
          encodeURIComponent(copia.id) + '.json', copia);
      return false;
    }).then(function () { return copia; });
  }
  function excluirSalaPersistida(salaId) {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return rpc('hotel_excluir_sala',
          { p_id: salaId, p_dono_id: meuId });
      if (modo === 'storage')
        return storageApagar('salas/' +
          encodeURIComponent(salaId) + '.json');
      return false;
    });
  }
  function carregarSalasPersistidas() {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return sbPedido('/rest/v1/hotel_salas?select=dados' +
          '&order=atualizado_em.desc&limit=200').then(function (r) {
          if (!r || !r.ok) return [];
          return r.json().then(function (l) {
            return (l || []).map(function (x) { return x.dados; });
          }).catch(function () { return []; });
        });
      if (modo === 'storage') return storageLerPasta('salas/');
      return [];
    }).then(function (salas) {
      (salas || []).forEach(function (s) {
        if (!s || !s.id) return;
        var atual = salasRedeCache[s.id];
        if (!atual || (s._atualizadoEm || 0) >=
            (atual._atualizadoEm || 0)) salasRedeCache[s.id] = s;
      });
      try { localStorage.setItem('hotel-superior-salas-rede',
        JSON.stringify(salasRedeCache)); } catch (e) {}
      return Object.values(salasRedeCache);
    }).catch(function () { return Object.values(salasRedeCache); });
  }

  // ---- amizade e DM: registro + historico ao entrar
  function persistirAmizade(acao, paraNome) {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return rpc('hotel_registrar_amizade', { p_de_id: meuId,
          p_de_nome: meuNome(), p_para_nome: paraNome, p_acao: acao });
      if (modo === 'storage')
        return storageGravar('amizades/' + nomeChave(paraNome) + '/' +
          meuId + '.json', { deId: meuId, deNome: meuNome(),
          paraNome: paraNome, acao: acao,
          atualizadoEm: Date.now() });
      return false;
    });
  }
  function carregarAmizades() {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return rpc('hotel_ler_amizades', { p_nome: meuNome() })
          .then(function (l) {
            return (l || []).map(function (a) {
              return { deId: a.de_id, deNome: a.de_nome,
                paraNome: a.para_nome, acao: a.acao,
                atualizadoEm: Date.parse(a.atualizado_em) || 0 };
            });
          });
      if (modo === 'storage')
        return storageLerPasta('amizades/' + nomeChave(meuNome()) + '/');
      return [];
    }).catch(function () { return []; });
  }
  function persistirDm(paraNome, texto) {
    // So com tabela: DM nao vai em texto puro para Storage publico.
    return sondarPersistencia().then(function (modo) {
      if (modo !== 'tabelas') return false;
      var paraId = null;
      var geral = canais[topicoGeral];
      if (geral) Object.keys(geral.presenca).forEach(function (id) {
        if ((geral.presenca[id].nome || '').toLowerCase() ===
            paraNome.toLowerCase()) paraId = id;
      });
      return rpc('hotel_enviar_mensagem', { p_de_id: meuId,
        p_de_nome: meuNome(), p_para_nome: paraNome,
        p_para_id: paraId, p_texto: texto });
    });
  }
  var historicoEntregue = false;
  function entregarHistorico() {
    if (historicoEntregue || !fonteChat) return;
    historicoEntregue = true;
    var vistos = {};
    try { vistos = JSON.parse(localStorage.getItem(
      'hotel-superior-historico-visto') || '{}'); } catch (e) {}
    var marcar = function (chave) {
      vistos[chave] = Date.now();
      var chaves = Object.keys(vistos);
      if (chaves.length > 300) delete vistos[chaves[0]];
      try { localStorage.setItem('hotel-superior-historico-visto',
        JSON.stringify(vistos)); } catch (e) {}
    };
    carregarAmizades().then(function (lista) {
      (lista || []).forEach(function (a) {
        if (!a || a.deId === meuId) return;
        if ((a.paraNome || '').toLowerCase() !==
            meuNome().toLowerCase()) return;
        var chave = 'amz:' + a.deId + ':' + a.acao + ':' +
          (a.atualizadoEm || 0);
        if (vistos[chave]) return;
        marcar(chave);
        entregar({ amizade: { acao: a.acao, de: a.deNome } });
      });
    });
    sondarPersistencia().then(function (modo) {
      if (modo !== 'tabelas') return;
      return rpc('hotel_ler_mensagens', { p_id: meuId,
        p_nome: meuNome(), p_limite: 100 }).then(function (lista) {
        (lista || []).slice().reverse().forEach(function (m) {
          if ((m.para_nome || '').toLowerCase() !==
              meuNome().toLowerCase()) return;
          var hora = Date.parse(m.criado_em) || Date.now();
          var chave = 'dm:' + m.de_nome + ':' + hora + ':' +
            hashTexto(m.texto || '');
          if (vistos[chave]) return;
          marcar(chave);
          entregar({ dm: { de: m.de_nome, texto: m.texto,
            hora: hora } });
        });
      });
    });
  }

  // ---- mercado persistido
  function ofertaPublica(o) {
    return { id: o.id, classe: o.classe, nome: o.nome,
      preco: o.preco, vendedor: o.vendedor,
      vendedorId: o.vendedorId };
  }
  function carregarMercado() {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return sbPedido('/rest/v1/hotel_mercado?select=*' +
          '&status=eq.ativo&order=criado_em.desc&limit=200')
          .then(function (r) {
            if (!r || !r.ok) return [];
            return r.json().then(function (l) {
              return (l || []).map(function (o) {
                return { id: o.id, classe: o.classe, nome: o.nome,
                  preco: o.preco, vendedor: o.vendedor,
                  vendedorId: (o.dados || {}).vendedorDonoId ||
                    o.vendedor_id,
                  vendedorAparelho: o.vendedor_id,
                  status: o.status };
              });
            }).catch(function () { return []; });
          });
      if (modo === 'storage')
        return storageLerPasta('mercado/').then(function (l) {
          return (l || []).filter(function (o) {
            return o && o.status === 'ativo';
          });
        });
      return [];
    }).then(function (lista) {
      mercadoCache = lista || [];
      return mercadoCache.map(ofertaPublica);
    }).catch(function () { return mercadoCache.map(ofertaPublica); });
  }
  function agendarRecarregarMercado() {
    clearTimeout(mercadoRecarregarTimer);
    mercadoRecarregarTimer = setTimeout(carregarMercado, 600);
  }
  function receberVendaMercado(d) {
    // Vendi: vendedor recebe integral, taxa 0 (original).
    creditarPendente(Math.max(0, d.preco || 0));
    agendarRecarregarMercado();
  }

  // ---- moderacao, agente e eventos: registro persistido
  function persistirModeracao(corpo) {
    return sondarPersistencia().then(function (modo) {
      var dados = { categoria: corpo.categoria || '',
        motivo: corpo.motivo || '' };
      if (modo === 'tabelas')
        return rpc('hotel_registrar_moderacao', {
          p_sala_id: corpo.sala || '', p_de_id: meuId,
          p_de_nome: meuNome(), p_alvo_nome: corpo.alvo || '',
          p_acao: corpo.acao, p_minutos: corpo.minutos || 0,
          p_dados: dados });
      if (modo === 'storage')
        // Storage e publico: so metadados, sem motivo/evidencias.
        return storageGravar('moderacao/' + Date.now() + '-' +
          meuId + '.json', { acao: corpo.acao, alvo: corpo.alvo || '',
          sala: corpo.sala || '', deNome: meuNome(),
          minutos: corpo.minutos || 0, criadoEm: Date.now() });
      return false;
    });
  }
  function persistirPedidoAgente(pedido) {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return rpc('hotel_enfileirar_agente', { p_id: pedido.id,
          p_de_id: meuId, p_de_nome: meuNome(), p_tipo: pedido.tipo,
          p_texto: pedido.texto,
          p_lugar: pedido.lugar || null,
          p_sala_id: pedido.sala || '' });
      if (modo === 'storage')
        return storageGravar('agentes-fila/' + pedido.id + '.json',
          pedido);
      return false;
    });
  }
  // ---- v3.97: pedido @nome/:agente e retorno visivel no jogo
  function enviarPedidoAgente(tipo, texto, lugar, extra) {
    var pedido = Object.assign({ id: 'ag-' + Date.now().toString(36) + '-' +
        Math.random().toString(36).slice(2, 8),
      deId: meuId, deNome: meuNome(),
      tipo: String(tipo || 'agente').slice(0, 40),
      texto: String(texto || '').slice(0, 1000),
      lugar: lugar || null, sala: salaAtual || '',
      status: 'pendente', criadoEm: Date.now() }, extra || {});
    if (!pedido.texto) return Promise.resolve(null);
    try {
      var meus = JSON.parse(localStorage.getItem(
        'hotel-superior-meus-pedidos') || '[]');
      meus.push(pedido.id);
      localStorage.setItem('hotel-superior-meus-pedidos',
        JSON.stringify(meus.slice(-30)));
    } catch (e) {}
    return persistirPedidoAgente(pedido).then(function () {
      difundir(topicoGeral, 'agente-pedido', pedido);
      // O aplicativo pai leva para a Sala da Equipe (ele tem a
      // credencial; a ponte nunca ve o codigo da equipe).
      try {
        if (window.parent && window.parent !== window)
          window.parent.postMessage({ tipo: 'hotel-agente-pedido',
            pedido: pedido }, '*');
      } catch (e) {}
      return pedido;
    });
  }
  // Retorno do pedido: a Sala responde na fila (status/retorno) e o
  // jogador recebe aqui no jogo como mensagem da equipe, uma vez
  // por mudanca. Sem SQL v3.97, le o status da fila que ja existe.
  var retornosVistos = {};
  try {
    retornosVistos = JSON.parse(localStorage.getItem(
      'hotel-superior-retornos-vistos') || '{}');
  } catch (e) {}
  function conferirRetornosPedidos() {
    var meus = [];
    try {
      meus = JSON.parse(localStorage.getItem(
        'hotel-superior-meus-pedidos') || '[]');
    } catch (e) {}
    if (!meus.length) return;
    var entregarRetorno = function (ped) {
      if (!ped || !ped.id) return;
      var chave = ped.id + ':' + ped.status + ':' +
        hashTexto(ped.retorno || '');
      if (retornosVistos[chave]) return;
      if (ped.status === 'pendente' && !ped.retorno) return;
      retornosVistos[chave] = Date.now();
      try {
        localStorage.setItem('hotel-superior-retornos-vistos',
          JSON.stringify(retornosVistos));
      } catch (e) {}
      entregar({ dm: { de: 'Equipe', hora: Date.now(),
        texto: ped.retorno || (ped.status === 'feito'
          ? 'Seu pedido ao agente foi concluído. Veja na Sala da Equipe.'
          : 'Seu pedido ao agente mudou de situação: ' + ped.status) } });
    };
    sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas') {
        return rpcDetalhado('hotel_ler_meus_pedidos',
          { p_de_id: meuId }).then(function (r) {
          if (r.ok && Array.isArray(r.dados)) {
            r.dados.forEach(entregarRetorno);
            return;
          }
          // SQL v3.97 nao aplicado: fila antiga, so status.
          return rpc('hotel_ler_fila_agentes',
            { p_status: 'feito' }).then(function (lista) {
            (lista || []).forEach(function (ped) {
              if (meus.indexOf(ped.id) >= 0) entregarRetorno(ped);
            });
          });
        });
      }
      if (modo === 'storage')
        return Promise.all(meus.map(function (id) {
          return storageLer('agentes-fila/' + id + '.json');
        })).then(function (lista) {
          lista.forEach(entregarRetorno);
        });
    }).catch(function () {});
  }
  setInterval(conferirRetornosPedidos, 30000);
  setTimeout(conferirRetornosPedidos, 8000);

  // ---- v3.97: catalogo/creditos validados no servidor (Supabase)
  // A ponte manda so classe/quantidade; preco, saldo e inventario
  // sao conferidos na funcao do banco (atomico, estado travado).
  // Sem o SQL v3.97 aplicado (404), recusa aqui e o motor local do
  // jogo faz pela regra dele, com aviso honesto uma vez.
  var avisoCatalogoLocal = false;
  function avisarCatalogoLocal() {
    if (avisoCatalogoLocal) return;
    avisoCatalogoLocal = true;
    avisarFoto('Compra pela regra local: a validação no servidor ' +
      'ainda não foi aplicada (SQL v3.97 no Supabase).');
  }
  function sincronizarContaAgora() {
    var estado = estadoSalvo();
    if (!estado) return Promise.resolve(false);
    estado._atualizadoEm = Date.now();
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
    catch (e) {}
    return rpc('hotel_salvar_conta', { p_id: meuId,
      p_nome: estado.nome || meuNome(),
      p_estado: estadoParaNuvem(estado, true) })
      .then(function (r) { return r === true; });
  }
  function economiaServidor(corpo) {
    return sondarPersistencia().then(function (modo) {
      if (modo !== 'tabelas') return null;
      return sincronizarContaAgora().then(function () {
        if (corpo.acao === 'comprar')
          return rpcDetalhado('hotel_comprar_catalogo', {
            p_id: meuId, p_classe: String(corpo.classe || ''),
            p_qtd: Math.max(1, Math.min(100,
              Math.floor(+corpo.qtd || 1))),
            p_usar_bc: !!corpo.usarBc });
        return rpcDetalhado('hotel_resgatar_credito', {
          p_id: meuId, p_classe: String(corpo.classe || '') });
      });
    }).then(function (r) {
      if (!r || r.status === 404 || r.status === 0) return null;
      var d = r.dados;
      if (Array.isArray(d)) d = d[0];
      if (!r.ok || !d) return null;
      if (d.ok === false)
        return respostaJson({ erro: d.erro || 'Saldo insuficiente.' },
          400);
      // Carteira que o servidor devolveu manda no aparelho tambem.
      var est = estadoSalvo() || {};
      if (d.carteira) {
        est.moedas = { creditos: d.carteira.creditos,
          duckets: d.carteira.duckets,
          diamantes: d.carteira.diamantes };
        est.hcAte = d.carteira.hcAte; est.bcAte = d.carteira.bcAte;
        est.bcUsados = d.carteira.bcUsados;
        est.bcLimite = d.carteira.bcLimite;
        est._atualizadoEm = Date.now();
        try { localStorage.setItem(CHAVE, JSON.stringify(est)); }
        catch (e) {}
      }
      return respostaJson({ ok: true, carteira: d.carteira,
        custo: d.custo, cashback: d.cashback || 0, valor: d.valor,
        validadoServidor: true });
    }).catch(function () { return null; });
  }

  // ---- v3.97: conta em outro aparelho (codigo de recuperacao)
  // Codigo aleatorio mostrado uma vez pelo aplicativo pai; aqui so
  // o resumo (SHA-256) vai para o servidor. Restaurar consome o
  // codigo e adota a conta guardada; gerar de novo revoga o antigo.
  var REC_ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function gerarCodigoRecuperacao() {
    var b = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues)
      crypto.getRandomValues(b);
    else for (var i = 0; i < 12; i++)
      b[i] = Math.floor(Math.random() * 256);
    var letras = '';
    for (var j = 0; j < 12; j++)
      letras += REC_ALFABETO[b[j] % REC_ALFABETO.length];
    return 'AURORA-' + letras.slice(0, 4) + '-' + letras.slice(4, 8) +
      '-' + letras.slice(8, 12);
  }
  function hashCodigoRecuperacao(codigo) {
    var limpo = String(codigo || '').toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (limpo.indexOf('AURORA') === 0) limpo = limpo.slice(6);
    var texto = 'hotel-aurora-recuperacao:' + limpo;
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(texto)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf),
          function (x) { return ('0' + x.toString(16)).slice(-2); })
          .join('');
      });
    }
    return Promise.reject(new Error(
      'este aparelho nao tem o resumo seguro (SHA-256) disponivel'));
  }
  function responderRecuperacao(dados) {
    try {
      if (window.parent && window.parent !== window)
        window.parent.postMessage(Object.assign(
          { tipo: 'hotel-recuperacao-resposta' }, dados), '*');
    } catch (e) {}
  }
  var ERRO_SQL_V397 = 'Falta aplicar o SQL v3.97 no Supabase ' +
    '(api/hotel-servidor-v397.sql). Nenhum código foi guardado.';
  if (window.addEventListener)
  window.addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (d.tipo !== 'hotel-recuperacao') return;
    var acao = d.acao;
    sondarPersistencia().then(function (modo) {
      if (modo !== 'tabelas')
        throw new Error(ERRO_SQL_V397);
      if (acao === 'gerar') {
        var codigo = gerarCodigoRecuperacao();
        return sincronizarContaAgora()
          .then(function () { return hashCodigoRecuperacao(codigo); })
          .then(function (hash) {
            return rpcDetalhado('hotel_gerar_recuperacao',
              { p_id: meuId, p_hash: hash });
          }).then(function (r) {
            if (!r.ok || r.dados !== true)
              throw new Error(r.status === 404 ? ERRO_SQL_V397
                : 'O servidor recusou gerar o código agora.');
            responderRecuperacao({ ok: true, acao: 'gerar',
              codigo: codigo });
          });
      }
      if (acao === 'estado') {
        return rpcDetalhado('hotel_recuperacao_estado',
          { p_id: meuId }).then(function (r) {
          if (!r.ok)
            throw new Error(r.status === 404 ? ERRO_SQL_V397
              : 'Não consegui conferir agora.');
          var linha = Array.isArray(r.dados) ? r.dados[0] : r.dados;
          responderRecuperacao({ ok: true, acao: 'estado',
            texto: linha && linha.criado_em
              ? 'Você tem um código de recuperação ativo (gerado em ' +
                new Date(linha.criado_em).toLocaleDateString('pt-BR') +
                '). Gerar outro cancela esse.'
              : 'Você ainda não tem código de recuperação. Gere um e guarde.' });
        });
      }
      if (acao === 'revogar') {
        return rpcDetalhado('hotel_revogar_recuperacao',
          { p_id: meuId }).then(function (r) {
          if (!r.ok)
            throw new Error(r.status === 404 ? ERRO_SQL_V397
              : 'Não consegui revogar agora.');
          responderRecuperacao({ ok: true, acao: 'revogar',
            texto: r.dados === true
              ? 'Código de recuperação revogado. Ele não vale mais.'
              : 'Não havia código ativo para revogar.' });
        });
      }
      if (acao === 'restaurar') {
        return hashCodigoRecuperacao(d.codigo).then(function (hash) {
          return rpcDetalhado('hotel_restaurar_recuperacao',
            { p_hash: hash });
        }).then(function (r) {
          if (!r.ok)
            throw new Error(r.status === 404 ? ERRO_SQL_V397
              : 'Não consegui restaurar agora.');
          var linha = Array.isArray(r.dados) ? r.dados[0] : r.dados;
          if (!linha || !linha.estado)
            throw new Error('Código não confere (ou já foi usado/' +
              'revogado). Confira o código guardado.');
          // Adota a conta guardada: mesmo id, mesmo progresso.
          meuId = linha.id;
          try {
            localStorage.setItem('hotel-superior-id', meuId);
            var estado = linha.estado;
            estado._atualizadoEm = Date.now();
            localStorage.setItem(CHAVE, JSON.stringify(estado));
          } catch (e) {}
          responderRecuperacao({ ok: true, acao: 'restaurar' });
          setTimeout(function () { location.reload(); }, 600);
        });
      }
      throw new Error('Ação desconhecida.');
    }).catch(function (e) {
      responderRecuperacao({ ok: false, acao: acao,
        erro: String(e && e.message || e) });
    });
  });
  function carregarEventos() {
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return sbPedido('/rest/v1/hotel_eventos?select=*' +
          '&order=criado_em.desc&limit=100').then(function (r) {
          if (!r || !r.ok) return [];
          return r.json().then(function (l) {
            return (l || []).map(function (e) {
              return { id: e.id, salaId: e.sala_id,
                salaNome: e.sala_nome, titulo: e.titulo,
                desc: e.descricao, categoria: e.categoria,
                dono: e.dono, minutos: e.minutos,
                criadoEm: Date.parse(e.criado_em) || 0,
                expiraEm: (Date.parse(e.criado_em) || 0) +
                  (e.minutos || 60) * 60000 };
            });
          }).catch(function () { return []; });
        });
      if (modo === 'storage') return storageLerPasta('eventos/');
      return [];
    }).then(function (lista) {
      var agora = Date.now();
      return (lista || []).filter(function (e) {
        if (!e) return false;
        var expira = e.expiraEm ||
          ((e.criadoEm || 0) + (e.minutos || 60) * 60000);
        return expira > agora;
      });
    }).catch(function () { return []; });
  }
  // Aquece caches ao abrir (salas/mercado listam apos sair/voltar).
  carregarSalasPersistidas();
  carregarMercado();

  var fetchPonte = window.fetch;
  window.fetch = function (entrada, opcoes) {
    var url = typeof entrada === 'string' ? entrada
      : (entrada && entrada.url) || '';
    var caminho = url.replace(/^https?:\/\/[^/]+/, '');
    var rota = caminho.split('?')[0];
    var metodo = ((opcoes && opcoes.method) || 'GET').toUpperCase();
    var corpo = {};
    try { corpo = JSON.parse((opcoes && opcoes.body) || '{}'); } catch (e) {}
    if (rota === '/conta' && metodo === 'GET') {
      // v3.96: restaura da nuvem se ela for mais nova que o aparelho.
      return restaurarConta().then(function () {
        return fetchPonte(entrada, opcoes);
      });
    }
    if (rota === '/conta' && metodo === 'POST' &&
        corpo.acao === 'salvar' && corpo.estado) {
      // v3.99: guardar/comprar do agente mexeu no inventario salvo;
      // a memoria do jogo esta antiga ate recarregar, entao o
      // salvamento preserva o inventario/moedas do agente.
      try {
        if (localStorage.getItem('hotel-inventario-agente')) {
          var salvoInv = estadoSalvo() || {};
          if (salvoInv.inventario)
            corpo.estado.inventario = salvoInv.inventario;
          if (salvoInv.moedas) corpo.estado.moedas = salvoInv.moedas;
          if (salvoInv.pares != null) corpo.estado.pares = salvoInv.pares;
          opcoes = Object.assign({}, opcoes,
            { body: JSON.stringify(corpo) });
        }
      } catch (e) {}
      return fetchPonte(entrada, opcoes).then(function (r) {
        var estado = estadoSalvo();
        if (estado) {
          aplicarCreditosPendentes(estado);
          estado._atualizadoEm = Date.now();
          try { localStorage.setItem(CHAVE,
            JSON.stringify(estado)); } catch (e) {}
          sincronizarConta(estado);
        }
        return r;
      });
    }
    if (rota === '/chat' && metodo === 'POST') {
      if (Date.now() < silenciadoAte)
        return respostaJson({ erro: 'silenciado' }, 403);
      // Regras do servidor original: texto aparado ate 120, sem
      // caracteres de controle, modo fechado, sussurro so para
      // outro presente, falar/gritar sem destinatario, anti-flood.
      var textoFala = String(corpo.texto || '').trim();
      // Comando dos agentes nao e fala: bloco [QUARTO] passa de
      // 120 caracteres e nao pode cair na regra da fala.
      var comandoCedo = textoFala.match(/^:agentes?\b\s*([\s\S]*)$/i);
      if (comandoCedo) {
        executarComandoAgente(comandoCedo[1] || '');
        return respostaJson({ ok: true });
      }
      // v4.07: comando da equipe (:plano/:aprovar/:parar/:forcar)
      // vai ao aplicativo pai por postMessage; no APK ele e de outra
      // origem e o chat nao alcanca a funcao direto.
      if (/^:(plano|aprovar|rejeitar|parar|forcar|forçar)\b/i
          .test(textoFala)) {
        try {
          if (window.parent && window.parent !== window)
            window.parent.postMessage(
              { tipo: 'hotel-comando-equipe', texto: textoFala }, '*');
        } catch (e) {}
        anunciarQuarto('Comando enviado para a equipe: ' + textoFala);
        return respostaJson({ ok: true });
      }
      if (!textoFala || textoFala.length > 120 ||
          /[\u0000-\u001f\u007f]/.test(textoFala))
        return respostaJson({ erro: 'Mensagem inválida.' }, 400);
      if (['falar', 'gritar', 'sussurrar'].indexOf(corpo.modo) < 0)
        return respostaJson({ erro: 'Modo inválido.' }, 400);
      if (corpo.modo === 'sussurrar' &&
          (!corpo.para || corpo.para === meuId ||
           !pessoasSala[corpo.para]))
        return respostaJson({ erro: 'Destinatário inválido.' }, 400);
      if (corpo.modo !== 'sussurrar' && corpo.para)
        return respostaJson({ erro: 'Falar/gritar não tem destinatário.' }, 409);
      var agoraFlood = Date.now();
      falasRecentes = falasRecentes.filter(function (f) {
        return agoraFlood - f.em < 5000;
      });
      if (falasRecentes.length >= 5 ||
          falasRecentes.filter(function (f) {
            return f.texto === textoFala;
          }).length >= 2)
        return respostaJson({ erro: 'Devagar com as mensagens.' }, 429);
      falasRecentes.push({ em: agoraFlood, texto: textoFala });
      var fala = { deId: meuId, nome: meuNome(), modo: corpo.modo,
        texto: textoFala,
        para: corpo.para, x: corpo.x, y: corpo.y };
      // v4.05: @nome com acao do quarto executa no hotel na hora
      // (colocar/mover/guardar/foto/...). Sem acao conhecida, vira
      // tarefa na Sala E avisa aqui, sem fingir que o boneco fez.
      if (fala.modo !== 'sussurrar') {
        var executouNatural = false;
        try { executouNatural = executarPedidoNatural(fala.texto); }
        catch (e) {
          anunciarQuarto('Não consegui executar esse pedido no hotel: ' +
            String(e && e.message || e));
          executouNatural = true;
        }
        // v4.07: conversa tambem responde. @nome, nome falado sem @,
        // @todos e saudacao/pergunta para a sala viram pedido ao
        // agente cadastrado; o aplicativo pai chama o provedor (se
        // houver chave) e devolve a resposta no balao do boneco.
        // Antes so virava tarefa silenciosa e ninguem respondia.
        if (!executouNatural) {
          var textoTrim = fala.texto.trim();
          var chamadoNatural = agenteFalado(textoTrim);
          var ehTodos = /^@todos\b/i.test(textoTrim);
          var conversaSala = !chamadoNatural && !ehTodos &&
            AGENTES_QUARTO.length &&
            (/^(oi|ola|eae|opa|bom dia|boa tarde|boa noite|tudo bem|como vai|alguem|voces|equipe|gente)\b/i
              .test(semAcentoAg(textoTrim)) ||
             /\?\s*$/.test(textoTrim));
          if (chamadoNatural || ehTodos || conversaSala) {
            var alvoConversa = chamadoNatural ? chamadoNatural.ag
              : (AGENTES_QUARTO.find(function (a) {
                  return semAcentoAg(a.funcao) === 'gerente'; }) ||
                 AGENTES_QUARTO[0]);
            enviarPedidoAgente(ehTodos ? '@todos'
              : '@' + (alvoConversa ? alvoConversa.nome : 'agente'),
              textoTrim, [fala.x, fala.y],
              { todos: ehTodos,
                agenteId: !ehTodos && alvoConversa
                  ? alvoConversa.id : null,
                conversa: !!conversaSala });
            if (!window.parent || window.parent === window)
              anunciarQuarto('Pedido registrado como tarefa na Sala para ' +
                (ehTodos ? 'todos'
                  : (alvoConversa ? alvoConversa.nome : 'a equipe')) +
                '. No hotel eu executo na hora: coloca uma cadeira, ' +
                'move, gira, guarda, foto, wired, pc, vem aqui.');
          } else if (/^@\S+/.test(textoTrim) &&
              !AGENTES_QUARTO.length) {
            avisarSemAgenteCadastrado();
          }
        }
      }
      if (topicoSala) difundirNaSala('fala', fala);
      entregar({ modo: fala.modo, texto: fala.texto, nome: fala.nome,
        de: meuId, para: corpo.para ? (pessoasSala[corpo.para] || {}).nome
          : undefined, x: fala.x, y: fala.y });
      return respostaJson({ ok: true });
    }
    if (rota === '/presenca' && metodo === 'POST') {
      if (corpo.tipo === 'wired') {
        if (topicoSala) difundir(topicoSala, 'wiredSync',
          { deId: meuId, sala: salaAtual, evento: corpo.evento });
      } else {
        // Presenca so com campos/tipos do servidor original.
        var av = {};
        ['x', 'y', 'z', 'dir', 'handitem', 'efeitoId'].forEach(
          function (k) {
            if (typeof corpo[k] === 'number' && isFinite(corpo[k]))
              av[k] = corpo[k];
          });
        if (av.dir != null) av.dir = ((Math.round(av.dir) % 8) + 8) % 8;
        ['base', 'gesto'].forEach(function (k) {
          if (typeof corpo[k] === 'string')
            av[k] = corpo[k].slice(0, 20);
        });
        if (Number.isInteger(corpo.danca) && corpo.danca >= 0 &&
            corpo.danca <= 4) av.danca = corpo.danca;
        ['dormindo', 'noChao'].forEach(function (k) {
          if (typeof corpo[k] === 'boolean') av[k] = corpo[k];
        });
        if (typeof corpo.figura === 'string')
          av.figura = corpo.figura.slice(0, 200);
        if (typeof corpo.lema === 'string')
          av.lema = corpo.lema.slice(0, 38);
        if (Array.isArray(corpo.destino)) av.destino = corpo.destino;
        pessoasSala[meuId] = av;
        ultimoAvatar = av;
        if (topicoSala) {
          difundirAvatar(av);
          // Guardada para publicar de novo so se a conexao cair.
          canais[topicoSala].marca =
            { nome: meuNome(), avatar: parado(av), sala: salaAtual, direto: podeDireto,
              cinema: (canais[topicoSala].marca || {}).cinema || null };
        }
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/interacao' && metodo === 'POST') {
      var alvoInt = pessoasSala[corpo.para];
      if (!corpo.tipo || !alvoInt || corpo.para === meuId)
        return respostaJson({ erro: 'Interação inválida.' }, 400);
      var evInt = { deId: meuId, deNome: meuNome(),
        paraId: corpo.para, paraNome: alvoInt.nome,
        tipo: String(corpo.tipo).slice(0, 30),
        item: typeof corpo.item === 'number' ? corpo.item : undefined };
      if (topicoSala) difundir(topicoSala, 'interacao', evInt);
      entregar(Object.assign({ interacao: true }, evInt));
      return respostaJson({ ok: true });
    }
    if (rota === '/troca' && metodo === 'POST') {
      if (corpo.acao === 'iniciar') {
        var alvo = Object.keys(pessoasSala).map(function (id) {
          return pessoasSala[id];
        }).find(function (p) {
          return p.id && p.id !== meuId &&
            (p.id === corpo.paraId || (corpo.paraNome &&
              (p.nome || '').toLowerCase() ===
                corpo.paraNome.toLowerCase()));
        });
        if (!alvo) return respostaJson(
          { erro: 'Usuário não encontrado online.' }, 404);
        var t = { id: 'trd-' + Date.now().toString(36) + '-' +
            Math.random().toString(36).slice(2, 7), sala: salaAtual,
          concluida: false, cancelada: false,
          a: { id: meuId, nome: meuNome(), itens: [], creditos: 0,
            aceito: false, confirmado: false },
          b: { id: alvo.id, nome: alvo.nome, itens: [], creditos: 0,
            aceito: false, confirmado: false } };
        trocas[t.id] = t;
        difundir(topicoSala, 'troca', t);
        entregar({ troca: t });
        return respostaJson({ id: t.id }, 201);
      }
      var dados = Object.assign({}, corpo, { deId: meuId });
      if (trocas[corpo.id] && trocas[corpo.id].a.id === meuId) {
        aplicarAcaoTroca(dados, false);
      } else if (topicoSala) {
        difundir(topicoSala, 'troca-acao', dados);
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/amizade' && metodo === 'GET') {
      const nomes = Object.values(canais[topicoGeral]?.presenca || {}).map(p=>p.nome);
      return respostaJson({amigos:nomes.map(nome=>({nome,online:true}))});
    }
    if (rota === '/amizade' && metodo === 'POST') {
      difundir(topicoGeral, 'amizade',
        { acao: corpo.acao, de: meuNome(), paraNome: corpo.para });
      persistirAmizade(corpo.acao, corpo.para);
      return respostaJson({ ok: true });
    }
    if (rota === '/mensagens' && metodo === 'POST') {
      var textoDm = String(corpo.texto || '').trim();
      if (!textoDm || textoDm.length > 200 || !corpo.para)
        return respostaJson({ erro: 'Mensagem inválida.' }, 400);
      difundir(topicoGeral, 'dm',
        { de: meuNome(), para: corpo.para, paraNome: corpo.para,
          texto: textoDm, hora: Date.now() });
      persistirDm(corpo.para, textoDm); // so grava se houver tabela
      return respostaJson({ ok: true });
    }
    if (rota === '/salas' && metodo === 'GET') {
      var q2 = new URLSearchParams(caminho.split('?')[1] || '');
      return carregarSalasPersistidas().then(function (salas) {
        if (q2.get('id'))
          return respostaJson({ sala: salasRedeCache[q2.get('id')] ||
            null });
        return respostaJson({ salas: salas });
      });
    }
    if (rota === '/salas' && metodo === 'POST') {
      if (corpo.acao === 'movel' && topicoSala) {
        var ev = Object.assign({}, corpo);
        delete ev.acao; delete ev.chave;
        ev.deId = meuId; ev.deNome = meuNome();
        difundir(topicoSala, 'salaEvento', { deId: meuId, ev: ev });
        return respostaJson({ ok: true });
      }
      if (corpo.acao === 'salvar' && corpo.sala && corpo.sala.id) {
        return persistirSala(corpo.sala).then(function (copia) {
          try { localStorage.setItem('hotel-superior-salas-rede',
            JSON.stringify(salasRedeCache)); } catch (e) {}
          difundir(topicoGeral, 'sala-salva', { sala: copia });
          return respostaJson({ ok: true, id: copia.id });
        });
      }
      if (corpo.acao === 'excluir') {
        delete salasRedeCache[corpo.salaId];
        try { localStorage.setItem('hotel-superior-salas-rede',
          JSON.stringify(salasRedeCache)); } catch (e) {}
        excluirSalaPersistida(corpo.salaId);
        difundir(topicoGeral, 'sala-excluida',
          { salaId: corpo.salaId });
        return respostaJson({ ok: true });
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/salas-estado') {
      var lotacao = {};
      var geral = canais[topicoGeral];
      if (geral) Object.keys(geral.presenca).forEach(function (id) {
        var s = geral.presenca[id].sala;
        if (s) lotacao[s] = (lotacao[s] || 0) + 1;
      });
      return respostaJson({ lotacao: lotacao });
    }
    if (rota === '/economia' && metodo === 'GET') {
      // carteira null de proposito: a do jogo em memoria manda; a
      // ponte nao sobrescreve saldo com copia velha do aparelho.
      return carregarMercado().then(function (mercado) {
        return respostaJson({ carteira: null, mercado: mercado });
      });
    }
    if (rota === '/economia' && metodo === 'POST') {
      var estadoEco = estadoSalvo() || {};
      if (corpo.acao === 'anunciar') {
        // Original: classe obrigatoria, preco 1..teto por vendas,
        // nome ate 60, taxa 0.
        var preco = Math.floor(+corpo.preco || 0);
        var vendas = estadoEco.vendasMercado || 0;
        var teto = vendas >= 100 ? 100000 : vendas >= 40 ? 10000
          : vendas >= 15 ? 1000 : vendas >= 5 ? 100 : 10;
        if (!corpo.classe || preco < 1 || preco > teto)
          return respostaJson({ erro: 'Preço fora do limite do ' +
            'mercado (1 a ' + teto + ').' }, 400);
        var oferta = { id: 'mkt-' + Date.now().toString(36) + '-' +
            Math.random().toString(36).slice(2, 8),
          classe: String(corpo.classe || ''),
          nome: String(corpo.nome || corpo.classe).slice(0, 60),
          preco: preco, vendedor: meuNome(),
          vendedorId: estadoEco.donoId || meuId,
          vendedorAparelho: meuId, status: 'ativo',
          criadoEm: Date.now() };
        return sondarPersistencia().then(function (modo) {
          if (modo === 'tabelas')
            return rpc('hotel_anunciar_mercado', { p_id: oferta.id,
              p_vendedor_id: meuId, p_vendedor: oferta.vendedor,
              p_classe: oferta.classe, p_nome: oferta.nome,
              p_preco: preco,
              p_dados: { vendedorDonoId: oferta.vendedorId } });
          if (modo === 'storage')
            return storageGravar('mercado/' + oferta.id + '.json',
              oferta);
          return false;
        }).then(function () {
          difundir(topicoGeral, 'mercado', {});
          return carregarMercado().then(function (mercado) {
            return respostaJson({ ok: true, carteira: null,
              mercado: mercado, oferta: ofertaPublica(oferta) });
          });
        });
      }
      if (corpo.acao === 'cancelar_mercado' ||
          corpo.acao === 'comprar_mercado') {
        return carregarMercado().then(function () {
          var alvo = mercadoCache.find(function (o) {
            return o.id === corpo.id;
          });
          if (!alvo) return respostaJson(
            { erro: 'Oferta não encontrada.' }, 404);
          var minha = alvo.vendedorAparelho === meuId;
          if (corpo.acao === 'cancelar_mercado' && !minha)
            return respostaJson(
              { erro: 'Oferta não encontrada.' }, 404);
          // Original nao confere saldo nem auto-compra no mercado
          // (saldo ilimitado); vendedor recebe integral, taxa 0.
          return sondarPersistencia().then(function (modo) {
            if (modo === 'tabelas') {
              if (corpo.acao === 'cancelar_mercado')
                return rpc('hotel_cancelar_mercado',
                  { p_id: alvo.id, p_vendedor_id: meuId })
                  .then(function (ok) { return ok === true; });
              return rpc('hotel_comprar_mercado', { p_id: alvo.id,
                p_comprador_id: meuId, p_comprador: meuNome() })
                .then(function (l) { return !!(l && l.length); });
            }
            if (modo === 'storage') {
              // Le de novo e so grava se ainda estiver ativo; depois
              // confere se a gravacao que valeu foi a minha.
              return storageLer('mercado/' + alvo.id + '.json')
                .then(function (atual) {
                  if (!atual || atual.status !== 'ativo')
                    return false;
                  atual.status = corpo.acao === 'cancelar_mercado'
                    ? 'cancelado' : 'vendido';
                  atual.compradorAparelho = meuId;
                  atual.comprador = meuNome();
                  atual.atualizadoEm = Date.now();
                  return storageGravar('mercado/' + alvo.id +
                    '.json', atual).then(function () {
                    return storageLer('mercado/' + alvo.id + '.json');
                  }).then(function (conf) {
                    return !!(conf && conf.status === atual.status &&
                      (corpo.acao === 'cancelar_mercado' ||
                       conf.compradorAparelho === meuId));
                  });
                });
            }
            return false;
          }).then(function (feito) {
            if (!feito) return respostaJson(
              { erro: 'Oferta já vendida ou cancelada.' }, 409);
            difundir(topicoGeral, 'mercado', {});
            var carteiraNova = null;
            if (corpo.acao === 'comprar_mercado') {
              difundir(topicoGeral, 'mercado-venda',
                { paraNome: alvo.vendedor, preco: alvo.preco,
                  nome: alvo.nome, comprador: meuNome() });
              var est = estadoSalvo() || {};
              est.moedas = est.moedas || {};
              est.moedas.creditos = Math.max(0,
                (est.moedas.creditos || 0) - alvo.preco);
              est._atualizadoEm = Date.now();
              try { localStorage.setItem(CHAVE,
                JSON.stringify(est)); } catch (e) {}
              sincronizarConta(est);
              carteiraNova = carteiraDe(est);
            }
            return carregarMercado().then(function (mercado) {
              return respostaJson({ ok: true,
                carteira: carteiraNova, mercado: mercado });
            });
          });
        });
      }
      if (corpo.acao === 'assinar_clube' ||
          corpo.acao === 'bonus_hc') {
        var est2 = estadoSalvo() || {};
        est2.moedas = est2.moedas || {};
        var agora = Date.now(), trintaDias = 30 * 24 * 3600000;
        if (corpo.acao === 'bonus_hc') {
          if (!((est2.hcAte || 0) > agora))
            return respostaJson(
              { erro: 'Habbo Club inativo.' }, 403);
          var hoje = new Date().toISOString().slice(0, 10);
          if (est2.bonusDia === hoje || est2._bonusHcDia === hoje)
            return respostaJson(
              { erro: 'Bônus de hoje já resgatado.' }, 409);
          est2.bonusDia = hoje; est2._bonusHcDia = hoje;
          est2.moedas.creditos = (est2.moedas.creditos || 0) + 50;
        } else if (corpo.tipo === 'bc') {
          // Clube original nao cobra; BC soma 250 ao limite.
          est2.bcAte = Math.max(agora, est2.bcAte || 0) + trintaDias;
          est2.bcLimite = (est2.bcLimite || 250) + 250;
        } else {
          est2.hcAte = Math.max(agora, est2.hcAte || 0) + trintaDias;
        }
        est2._atualizadoEm = Date.now();
        try { localStorage.setItem(CHAVE, JSON.stringify(est2)); }
        catch (e) {}
        sincronizarConta(est2);
        return respostaJson({ ok: true, carteira: carteiraDe(est2) });
      }
      if (corpo.acao === 'presentear') {
        var geralP = canais[topicoGeral], online = false;
        if (geralP) Object.keys(geralP.presenca).forEach(
          function (id) {
            if ((geralP.presenca[id].nome || '').toLowerCase() ===
                String(corpo.para || '').toLowerCase())
              online = true;
          });
        if (!online) return respostaJson(
          { erro: String(corpo.para || 'Destinatário') +
            ' não está online.' }, 404);
        difundir(topicoGeral, 'presente', { paraNome: corpo.para,
          de: meuNome(), classe: corpo.classe,
          mensagem: String(corpo.mensagem || '').slice(0, 120) });
        return respostaJson({ ok: true });
      }
      if (corpo.acao === 'comprar' ||
          corpo.acao === 'resgatar_credito') {
        // v3.97: preco/saldo/inventario conferidos no servidor.
        // Sem SQL aplicado, cai para o motor local do jogo (recusar
        // a rota ativa esse caminho), com aviso honesto.
        return economiaServidor(corpo).then(function (resposta) {
          if (resposta) return resposta;
          avisarCatalogoLocal();
          throw new TypeError(
            'Economia local do jogo (estado sincronizado)');
        });
      }
      // troca_concluir: o motor local do jogo faz e o estado
      // sincroniza; recusar ativa esse caminho.
      return Promise.reject(new TypeError(
        'Economia local do jogo (estado sincronizado)'));
    }
    if (rota === '/moderacao' && metodo === 'POST') {
      persistirModeracao(corpo);
      if (corpo.acao === 'silenciar' || corpo.acao === 'expulsar' ||
          corpo.acao === 'banir') {
        difundir(topicoGeral, 'moderacao', { acao: corpo.acao,
          paraNome: corpo.alvo, alvo: corpo.alvo,
          minutos: corpo.minutos != null ? corpo.minutos
            : (corpo.acao === 'banir' ? 0 : 5), sala: corpo.sala,
          deNome: meuNome() });
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/agente' && metodo === 'POST') {
      var textoAg = String(corpo.texto || '').trim();
      if (!textoAg || textoAg.length > 1000)
        return respostaJson({ erro: 'Pedido precisa ter de 1 a 1000 caracteres.' }, 400);
      var tipoAg = String(corpo.tipo || '').toLowerCase();
      if (['claude', 'codex', 'antigravity', 'muse'].indexOf(tipoAg) < 0 &&
          tipoAg.charAt(0) !== '@')
        return respostaJson({ erro: 'Tipo de agente desconhecido.' }, 400);
      return enviarPedidoAgente(corpo.tipo, corpo.texto,
        corpo.lugar || null).then(function (pedido) {
        return respostaJson({ ok: true, id: pedido.id,
          status: 'pendente' });
      });
    }
    if (rota === '/eventos' && metodo === 'GET') {
      return carregarEventos().then(function (eventos) {
        return respostaJson({ eventos: eventos });
      });
    }
    if (rota === '/eventos' && metodo === 'POST') {
      if (corpo.acao === 'encerrar') {
        return sondarPersistencia().then(function (modo) {
          if (modo === 'storage')
            return storageLerPasta('eventos/').then(function (lista) {
              return Promise.all((lista || []).filter(function (e) {
                return e && e.salaId === corpo.salaId &&
                  e.dono === meuNome();
              }).map(function (e) {
                return storageApagar('eventos/' + e.id + '.json');
              }));
            });
          return false;
        }).then(function () {
          return carregarEventos().then(function (eventos) {
            return respostaJson({ ok: true, eventos: eventos });
          });
        });
      }
      if (!corpo.salaId || !String(corpo.titulo || '').trim())
        return respostaJson({ erro: 'Evento precisa de sala e título.' }, 400);
      var minutosEv = Math.min(180, Math.max(5,
        Math.floor(+corpo.minutos || 60)));
      var evento = { id: 'evt-' + Date.now().toString(36) + '-' +
          Math.random().toString(36).slice(2, 8),
        salaId: corpo.salaId, salaNome: corpo.salaNome,
        titulo: String(corpo.titulo || '').trim().slice(0, 60),
        desc: String(corpo.desc || '').trim().slice(0, 160),
        categoria: String(corpo.categoria || 'Festas').slice(0, 30),
        dono: meuNome(), minutos: minutosEv,
        criadoEm: Date.now(),
        expiraEm: Date.now() + minutosEv * 60000 };
      return sondarPersistencia().then(function (modo) {
        if (modo === 'tabelas')
          return rpc('hotel_promover_evento', { p_id: evento.id,
            p_sala_id: evento.salaId, p_sala_nome: evento.salaNome,
            p_titulo: evento.titulo, p_descricao: evento.desc,
            p_categoria: evento.categoria, p_dono: evento.dono,
            p_de_id: meuId, p_minutos: evento.minutos });
        if (modo === 'storage')
          return storageLerPasta('eventos/').then(function (lista) {
            return Promise.all((lista || []).filter(function (e) {
              return e && e.salaId === evento.salaId &&
                e.dono === evento.dono;
            }).map(function (e) {
              return storageApagar('eventos/' + e.id + '.json');
            }));
          }).then(function () {
            return storageGravar('eventos/' + evento.id + '.json',
              evento);
          });
        return false;
      }).then(function () {
        return carregarEventos().then(function (eventos) {
          return respostaJson({ ok: true, eventos: eventos });
        });
      });
    }
    if (rota === '/salas-acesso' && metodo === 'GET') {
      var q3 = new URLSearchParams(caminho.split('?')[1] || '');
      var camp = campainhas[q3.get('campainha')];
      return respostaJson({ status: camp ? camp.status :
        'aguardando' });
    }
    if (rota === '/salas-acesso' && metodo === 'POST') {
      if (corpo.acao === 'campainha_responder') {
        // Quem tocou guarda o proprio nome no pedido; a resposta
        // volta pelo canal geral para ele.
        difundir(topicoGeral, 'campainha-resposta', { id: corpo.id,
          aceitar: !!corpo.aceitar,
          paraNome: (campainhas[corpo.id] || {}).nome });
        return respostaJson({ ok: true });
      }
      var salaAlvo = salasRedeCache[corpo.sala];
      var donoDaSala = salaAlvo &&
        (salaAlvo.donoAparelho === meuId ||
         salaAlvo.donoNome === meuNome());
      if (!salaAlvo || donoDaSala ||
          !salaAlvo.acesso || salaAlvo.acesso === 'aberta')
        return respostaJson({ ok: true });
      if (salaAlvo.acesso === 'invisivel')
        return respostaJson({ erro: 'invisivel' }, 403);
      if (salaAlvo.acesso === 'senha') {
        var confere = salaAlvo.senha
          ? corpo.senha === salaAlvo.senha
          : salaAlvo.senhaHash ===
            hashTexto(salaAlvo.id + ':' + (corpo.senha || ''));
        return confere ? respostaJson({ ok: true })
          : respostaJson({ erro: 'senha' }, 403);
      }
      if (salaAlvo.acesso === 'campainha') {
        var idCamp = 'camp-' + Date.now().toString(36) + '-' +
          Math.random().toString(36).slice(2, 8);
        campainhas[idCamp] = { status: 'aguardando' };
        difundir(topicoGeral, 'campainha', { id: idCamp,
          nome: meuNome(), paraNome: salaAlvo.donoNome,
          sala: salaAlvo.id });
        return respostaJson({ campainha: idCamp }, 202);
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/wired-var') {
      // Variavel WIRED Web API do jogo: guarda/le o valor persistido
      // (tabela se existir, senao Storage), como o servidor dele.
      var chaveVar = metodo === 'GET'
        ? new URLSearchParams(caminho.split('?')[1] || '').get('chave')
        : corpo.chave;
      if (!chaveVar || !/^[\w.-]{1,64}$/.test(String(chaveVar)))
        return respostaJson({ erro: 'chave inválida' }, 400);
      if (metodo !== 'GET' &&
          (typeof corpo.valor !== 'number' || !isFinite(corpo.valor)))
        return respostaJson({ erro: 'valor precisa ser número' }, 400);
      var arquivoVar = 'wired-var/' +
        encodeURIComponent(String(chaveVar)) + '.json';
      if (metodo === 'GET') {
        return sondarPersistencia().then(function (modo) {
          if (modo === 'tabelas')
            return rpc('hotel_ler_variavel', { p_chave: chaveVar })
              .then(function (l) {
                return l && l.length ? l[0].valor : null;
              });
          if (modo === 'storage')
            return storageLer(arquivoVar).then(function (o) {
              return o ? o.valor : null;
            });
          return null;
        }).then(function (valor) {
          return respostaJson({ chave: chaveVar,
            valor: typeof valor === 'number' ? valor : 0 });
        });
      }
      return sondarPersistencia().then(function (modo) {
        if (modo === 'tabelas')
          return rpc('hotel_gravar_variavel', { p_chave: chaveVar,
            p_valor: corpo.valor === undefined ? null : corpo.valor });
        if (modo === 'storage')
          return storageGravar(arquivoVar, { chave: chaveVar,
            valor: corpo.valor === undefined ? null : corpo.valor,
            atualizadoEm: Date.now() });
        return false;
      }).then(function () {
        return respostaJson({ ok: true, chave: chaveVar,
          valor: corpo.valor });
      });
    }
    if (rota === '/construir') {
      // v3.99: protocolo [QUARTO] do @Bakeend executado na ponte
      // (construir.mjs portado): contexto ou bloco na resposta.
      if (corpo.contexto || !corpo.texto)
        return respostaJson({ contexto: contextoQuartoAgente() });
      return executarBlocoQuarto(corpo.texto, corpo.agente)
        .then(function (r) { return respostaJson(r); });
    }
    return fetchPonte(entrada, opcoes);
  };
  wsConectar();

  // Reserva para WebView antigo sem replaceChildren.
  if (window.Element && !Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function () {
      while (this.firstChild) this.removeChild(this.firstChild);
      for (var i = 0; i < arguments.length; i++)
        this.appendChild(arguments[i]);
    };
  }
  // ===== v3.98: AGENTES NO QUARTO (ambiente, jogo intacto) =====
  // Os funcionarios da equipe viram bonecos Habbo no quarto usando
  // so o que o jogo ja expoe: window.motor (avatares, andar, camera,
  // sala.dados.moveis, sala.catalogo/encaixe/apoio). Nenhum arquivo
  // do @Bakeend muda. A ponte nao acessa o inventario do jogo:
  // construir coloca movel do catalogo numa casa livre (registrado,
  // dono pode recolher); guardar tira do quarto, sem fingir que
  // entrou no inventario. Acao so e anunciada depois de executar;
  // falha e anunciada como falha. Acoes de movel/agente sao
  // difundidas no canal da sala (evento agentes-quarto) para outro
  // cliente aplicar igual, sem eco.
  function trocarFilhos(el, filhos){ el.innerHTML=''; (filhos||[]).forEach(function(f){ el.appendChild(f); }); }
  // v4.00: nenhum agente fixo. Esta lista nasce vazia e so recebe
  // as IAs cadastradas pelo dono no Agentes Superior (ou participantes
  // ativos da Sala), com nome/funcao/visual do cadastro.
  var AGENTES_QUARTO = [];
  var cadastroAgentesRecebido = false;
  var MOVEIS_PRESET = [
    ['chair_plasto', 'Cadeira'], ['table_plasto_4leg', 'Mesa'],
    ['computer_flatscreen', 'Computador'], ['computer_laptop', 'Laptop'],
    ['silo_studydesk', 'Mesa de estudos'],
    ['uni_c23_whiteboard', 'Quadro de projetos'],
    ['sofa_silo*2', 'Sofá'], ['plant_pineapple', 'Planta']
  ];
  var WIRED_PRESET = [
    ['wf_trg_enter_room', 'Ativador: entra no quarto'],
    ['wf_act_show_message', 'Efeito: mostrar mensagem'],
    ['wf_act_toggle_state', 'Efeito: ligar/desligar móvel'],
    ['wf_trg_says_something', 'Ativador: diz algo']
  ];
  var agentesPresentes = {}; // id -> avatar no motor.avatares
  var agentesChamados = {};
  try {
    agentesChamados = JSON.parse(localStorage.getItem(
      'hotel-agentes-chamados') || 'null') || {};
    // v4.03: chamado antigo gravado como falso escondia para sempre
    // agentes cadastrados/presentes (so Programador aparecia). Uma
    // vez, todos os ativos voltam a ser chamados; Sumir manual depois
    // desta versao continua valendo.
    if (!localStorage.getItem('hotel-agentes-chamados-v403')) {
      agentesChamados = {};
      localStorage.setItem('hotel-agentes-chamados-v403', '1');
    }
  } catch (e) { agentesChamados = {}; }
  var registroAgentes = [];
  try {
    registroAgentes = JSON.parse(localStorage.getItem(
      'hotel-agentes-registro') || '[]');
  } catch (e) { registroAgentes = []; }
  var ultimoMovelAgente = null;
  var seguirAlvo = null; // {tipo:'agente'|'pessoa', id, nome}
  var agenteEscolhido = null;
  var salaMotorVista = null;
  var reuniaoRodando = false;
  // Onde cada agente estava em cada quarto: ao voltar, ele continua lá.
  var lugaresAgentes = {};
  try {
    lugaresAgentes = JSON.parse(localStorage.getItem(
      'hotel-agentes-lugares') || 'null') || {};
  } catch (e) { lugaresAgentes = {}; }
  function chaveQuarto(m) { return m.sala.dados.id || m.sala.dados.nome; }
  function lembrarLugares(m) {
    var quarto = lugaresAgentes[chaveQuarto(m)] || {}, mudou = false;
    Object.keys(agentesPresentes).forEach(function (id) {
      var a = agentesPresentes[id];
      if (m.avatares.indexOf(a) < 0 || String(quarto[id]) === String(a.casa))
        return;
      quarto[id] = a.casa.slice(); mudou = true;
    });
    if (!mudou) return;
    lugaresAgentes[chaveQuarto(m)] = quarto;
    try {
      localStorage.setItem('hotel-agentes-lugares',
        JSON.stringify(lugaresAgentes));
    } catch (e) {}
  }

  function agentePorId(id) {
    return AGENTES_QUARTO.find(function (a) { return a.id === id; }) ||
      null;
  }
  function avisarSemAgenteCadastrado() {
    anunciarQuarto(AGENTES_QUARTO.length
      ? 'Escolha uma IA cadastrada no painel Agentes.'
      : 'Nenhuma IA cadastrada ainda. Toque em Agentes e cadastre uma IA para ela virar boneco no quarto.');
  }
  function pedirCadastroAgentes() {
    try {
      if (window.parent && window.parent !== window)
        window.parent.postMessage(
          { tipo: 'hotel-agentes-cadastro-pedir' }, '*');
    } catch (e) {}
  }
  function definirAgentesCadastrados(lista) {
    // v4.07: duplicado nao e so mesmo id: mesmo nome/apelido com id
    // diferente (cadastro x presenca da Sala) tambem e um so boneco.
    var vistos = {}, vistosNome = {};
    AGENTES_QUARTO = (Array.isArray(lista) ? lista : []).filter(
      function (a) {
        if (!a || !a.id || !a.nome || vistos[a.id]) return false;
        var nomes = [a.nome].concat(a.aliases || [])
          .map(function (n) { return chaveNomeAg(n); })
          .filter(Boolean);
        if (nomes.some(function (n) { return vistosNome[n]; }))
          return false;
        vistos[a.id] = true;
        nomes.forEach(function (n) { vistosNome[n] = true; });
        return true;
      }).map(function (a) {
        return { id:String(a.id), nome:String(a.nome).slice(0, 60),
          funcao:String(a.funcao || 'Agente').slice(0, 60),
          cor:/^#[0-9a-f]{6}$/i.test(a.cor || '') ? a.cor : '#2e9e4f',
          sexo:a.sexo === 'menina' ? 'menina' : 'menino',
          cabelo:String(a.cabelo || ''),
          figura:/^[a-z]{2}-\d+-\d+(\.[a-z]{2}-\d+-\d+)*$/i
            .test(a.figura || '') ? a.figura
            : 'hd-180-10.hr-893-45.ch-255-84.lg-280-110.sh-305-62',
          plataforma:String(a.plataforma || ''),
          api:!!a.api, online:a.online !== false,
          aliases:Array.isArray(a.aliases) ? a.aliases : [],
          origem:String(a.origem || 'cadastro') };
      });
    cadastroAgentesRecebido = true;
    // v4.09: agente de outro aparelho/aba que e um dos meus (mesmo
    // nome canonico) sai da lista guardada e nao volta pela
    // sincronizacao; repetido entre donos diferentes tambem sai,
    // fica um so por nome.
    var meus = nomesMeusAg(), foraVistos = {}, foraMudou = false;
    Object.keys(agentesFora).forEach(function (s) {
      Object.keys(agentesFora[s]).forEach(function (dono) {
        var antes = agentesFora[s][dono].lista.length;
        agentesFora[s][dono].lista =
          agentesFora[s][dono].lista.filter(function (ag) {
            var chave = chaveNomeAg(ag.nome);
            if (meus[chave] || foraVistos[s + '|' + chave])
              return false;
            foraVistos[s + '|' + chave] = true;
            return true;
          });
        if (agentesFora[s][dono].lista.length !== antes)
          foraMudou = true;
        if (!agentesFora[s][dono].lista.length)
          delete agentesFora[s][dono];
      });
    });
    if (foraMudou) {
      try {
        localStorage.setItem('hotel-agentes-fora',
          JSON.stringify(agentesFora));
      } catch (e) {}
    }
    var m = motorQuarto();
    // v4.09: boneco repetido ja nascido sai pelo nome canonico,
    // mesmo com agenteId diferente; fica o do cadastro.
    if (m) limparBonecosRepetidos(m);
    Object.keys(agentesPresentes).forEach(function (id) {
      var ag = agentePorId(id), a = agentesPresentes[id];
      if (!ag) {
        if (m) m.avatares = m.avatares.filter(function (x) {
          return x !== a; });
        delete agentesPresentes[id];
        delete agentesChamados[id];
      } else {
        // Trocar nome/funcao/visual no cadastro reflete no boneco.
        a.nome = ag.nome; a.figura = ag.figura; a.lema = ag.funcao;
        try { if (m) m.figurino.carregar(ag.figura); } catch (e) {}
      }
    });
    AGENTES_QUARTO.forEach(function (ag) {
      if (agentesChamados[ag.id] === undefined)
        agentesChamados[ag.id] = true;
    });
    if (!agentePorId(agenteEscolhido))
      agenteEscolhido = AGENTES_QUARTO.length
        ? AGENTES_QUARTO[0].id : null;
    guardarChamados();
    if (m) AGENTES_QUARTO.forEach(function (ag) {
      if (agentesChamados[ag.id] && !agentesPresentes[ag.id])
        chamarAgente(ag.id, { silencioso: true });
    });
    atualizarPainelAgentes();
    return AGENTES_QUARTO.slice();
  }
  function motorQuarto() {
    var m = window.motor;
    return (m && m.sala && m.sala.dados) ? m : null;
  }
  function anunciarQuarto(texto) { avisarFoto(texto); }
  function registrarAcaoAgente(acao, detalhe, ag) {
    var reg = { acao: acao, detalhe: detalhe || '',
      agente: ag ? ag.nome : '', sala: salaAtual || '',
      em: Date.now() };
    registroAgentes.push(reg);
    registroAgentes = registroAgentes.slice(-50);
    try {
      localStorage.setItem('hotel-agentes-registro',
        JSON.stringify(registroAgentes));
    } catch (e) {}
    try {
      if (window.parent && window.parent !== window)
        window.parent.postMessage(
          { tipo: 'hotel-agente-acao', registro: reg }, '*');
    } catch (e) {}
    atualizarRegistroPainel();
    return reg;
  }
  function sincronizarAgentes(dados) {
    if (!topicoSala) return;
    difundirNaSala('agentes-quarto', Object.assign(
      { deId: meuId, sala: salaAtual }, dados));
  }
  function donoAvatar() {
    var m = motorQuarto(); if (!m) return null;
    return m.avatares.find(function (a) {
      return !a.agenteId && a.tipo !== 'bot' && a.tipo !== 'pet' &&
        a.tipo !== 'visitante';
    }) || m.avatares[0] || null;
  }
  function casaLivrePerto(x, y, menos, raioMax) {
    var m = motorQuarto(); if (!m) return null;
    var s = m.sala, melhor = null, melhorDist = 1e9;
    for (var cy = 0; cy < s.fundo; cy++)
      for (var cx = 0; cx < s.largura; cx++) {
        var ap = s.apoio(cx, cy);
        if (!ap || ap.base !== 'std') continue;
        if (m.ocupada(cx, cy, menos)) continue;
        var dist = Math.hypot(cx - x, cy - y);
        if (raioMax != null && dist > raioMax) continue;
        if (dist < melhorDist) { melhorDist = dist; melhor = [cx, cy]; }
      }
    return melhor;
  }
  function esperarParado(a, limiteMs) {
    return new Promise(function (resolve) {
      var inicio = Date.now();
      var conferir = function () {
        if (!a.de && !(a.caminho && a.caminho.length))
          return resolve(true);
        if (Date.now() - inicio > (limiteMs || 20000))
          return resolve(false);
        setTimeout(conferir, 150);
      };
      conferir();
    });
  }
  function falaAgente(ag, texto, sincronizar, entreEles) {
    var a = agentesPresentes[ag.id];
    if (a) a.fala = Math.min(4, .6 + texto.length * .06);
    entregar({ modo: 'falar', texto: texto, nome: ag.nome,
      de: 'agente-' + ag.id, soBalao: !!entreEles,
      x: a ? a.casa[0] : undefined, y: a ? a.casa[1] : undefined });
    if (sincronizar !== false)
      sincronizarAgentes({ tipo: 'fala', agente: ag.id, texto: texto,
        entreEles: !!entreEles, casa: a ? a.casa.slice() : null });
  }
  function bonecoAgente(ag, casa) {
    var m = motorQuarto();
    var a = { nome: ag.nome, figura: ag.figura, x: casa[0], y: casa[1],
      z: 0, dir: 2, casa: casa.slice(), caminho: [], base: 'std',
      andou: 0, danca: 0, aceno: 0, fala: 0, rosto: null, rostoAte: 0,
      tipo: 'bot', agenteId: ag.id, idSessao: 'agente-' + ag.id,
      lema: ag.funcao, handitem: 0, efeitoId: 0, capacete: false,
      parar: function () { this.caminho = []; },
      levantar: function () {
        this.noChao = this.dormindo = false;
        this.danca = 0; this.gesto = null;
      } };
    var ap = m.sala.apoio(casa[0], casa[1]);
    if (ap) { a.z = ap.z; a.base = ap.base; }
    m.avatares.push(a);
    try { m.figurino.carregar(ag.figura); } catch (e) {}
    return a;
  }
  function criarAvatarAgente(ag, casa) {
    return agentesPresentes[ag.id] = bonecoAgente(ag, casa);
  }
  // ===== AGENTES DOS OUTROS =====
  // Cada dono conta quais agentes tem na sala. Quando ele sai, eles
  // continuam aqui, andando, com "(off)" no nome; por API, sem o off.
  // shortcut: a lista fica neste navegador; quem nunca viu o agente so
  // o ve com o dono online. Para todos verem, guardar num servidor.
  var agentesFora = {}; // sala -> dono -> {deId, lista}
  try {
    agentesFora = JSON.parse(localStorage.getItem('hotel-agentes-fora') || 'null') || {};
  } catch (e) { agentesFora = {}; }
  var avataresFora = {}, agentesContados = null, contouAlgum = false;
  function receberAgentesFora(d) {
    var pc = /^exe-\w{8}-/.test(d.deId);
    if (!Array.isArray(d.lista) ||
        !(pc ? /^pc-[0-9a-f]{16}$/.test(d.dono) : d.dono === d.deId)) return;
    // v4.09: outro aparelho/aba meu anunciando os mesmos agentes
    // nao cria segundo boneco nem entra na lista guardada.
    var meus = nomesMeusAg(), vistosLista = {};
    var lista = d.lista.slice(0, 8).filter(function (a) {
      if (!a || typeof a.id !== 'string' || a.id.length > 64 ||
          !a.nome ||
          !/^[a-z]{2}-\d+(-\d+)*(\.[a-z]{2}-\d+(-\d+)*)*$/i
            .test(a.figura)) return false;
      var chave = chaveNomeAg(a.nome);
      if (meus[chave] || agentePorId(a.id) || vistosLista[chave])
        return false;
      vistosLista[chave] = true;
      return true;
    }).map(function (a) {
      return { id: a.id, nome: String(a.nome).slice(0, 18), figura: a.figura,
        api: a.api === true, casa: Array.isArray(a.casa) &&
          a.casa.length === 2 && a.casa.every(Number.isInteger) ? a.casa : null };
    });
    // Um agente fica num quarto so: o ultimo aviso vale.
    Object.keys(agentesFora).forEach(function (s) {
      var antigo = agentesFora[s][d.dono];
      if (!antigo) return;
      antigo.lista = s === salaAtual ? [] : antigo.lista.filter(function (a) {
        return !lista.some(function (n) { return n.id === a.id; }); });
      if (!antigo.lista.length) delete agentesFora[s][d.dono];
    });
    var daSala = agentesFora[salaAtual] = agentesFora[salaAtual] || {};
    if (lista.length) daSala[d.dono] = { deId: d.deId, lista: lista };
    var donos = Object.keys(daSala);
    if (donos.length > 20) delete daSala[donos[0]];
    try {
      localStorage.setItem('hotel-agentes-fora', JSON.stringify(agentesFora));
    } catch (e) {}
  }
  function donoOnline(deId) {
    var c = canais[topicoSala], pc = /^exe-\w{8}-/.test(deId);
    return !!c && Object.keys(c.presenca).some(function (id) {
      return pc ? id.slice(0, 13) === deId.slice(0, 13) : id === deId; });
  }
  function agentesForaDaSala() {
    var daSala = agentesFora[salaAtual] || {}, r = [], porNome = {};
    // v4.07: agente de outro aparelho com o mesmo nome de um meu (ou
    // repetido por duas abas/aparelhos) nao nasce segundo boneco.
    var nomesMeus = nomesMeusAg();
    Object.keys(daSala).forEach(function (dono) {
      var online = donoOnline(daSala[dono].deId);
      daSala[dono].lista.forEach(function (ag) {
        var nomeChave = chaveNomeAg(ag.nome);
        if (agentePorId(ag.id) || nomesMeus[nomeChave]) return;
        var item = { chave: dono + ':' + ag.id, ag: ag,
          online: online, nome: ag.nome + (online || ag.api ? '' : ' (off)') };
        if (porNome[nomeChave]) {
          // Fica o do dono online; o repetido some da lista.
          if (online && !porNome[nomeChave].online)
            r[r.indexOf(porNome[nomeChave])] = porNome[nomeChave] = item;
          return;
        }
        porNome[nomeChave] = item; r.push(item);
      });
    });
    return r;
  }
  function cuidarAgentesFora(m) {
    if (m.sala.dados.id !== salaAtual) return;
    var vistos = {}, agora = Date.now(), porta = m.sala.porta;
    agentesForaDaSala().forEach(function (f) {
      var ag = f.ag, a = avataresFora[f.chave], dele = f.online && ag.casa;
      vistos[f.chave] = true;
      if (!a || m.avatares.indexOf(a) < 0) {
        var casa = casaLivrePerto(ag.casa ? ag.casa[0] : porta[0] + 3,
          ag.casa ? ag.casa[1] : porta[1] + 2, null);
        if (!casa) return;
        a = avataresFora[f.chave] = bonecoAgente({ id: f.chave, nome: f.nome,
          figura: ag.figura, funcao: 'Agente de IA' }, casa);
        delete a.agenteId; delete a.idSessao;
        a.visto = String(ag.casa); a.proximo = agora + 4000 + Math.random() * 8000;
      }
      a.nome = f.nome;
      if (a.figura !== ag.figura) { a.figura = ag.figura; m.figurino.carregar(ag.figura); }
      if (a.de || a.caminho.length) return;
      if (dele) {
        if (a.visto !== String(ag.casa)) { a.visto = String(ag.casa); m.andar(a, ag.casa[0], ag.casa[1]); }
      } else if (agora > a.proximo) {
        a.proximo = agora + 6000 + Math.random() * 12000;
        var perto = function (v) { return v + Math.round(Math.random() * 6 - 3); };
        var alvo = Math.random() < .25 ? null
          : casaLivrePerto(perto(a.casa[0]), perto(a.casa[1]), a, 3);
        if (alvo) m.andar(a, alvo[0], alvo[1]); else a.aceno = 2;
      }
    });
    Object.keys(avataresFora).forEach(function (k) {
      if (vistos[k]) return;
      m.avatares = m.avatares.filter(function (x) { return x !== avataresFora[k]; });
      delete avataresFora[k];
    });
  }
  // Conta os meus quando algo muda ou alguem chega; andando, so ao parar.
  function contarMeusAgentes() {
    var meus = AGENTES_QUARTO.filter(function (ag) { return agentesPresentes[ag.id]; });
    if (!topicoSala || meus.some(function (ag) {
      var a = agentesPresentes[ag.id]; return a.de || a.caminho.length; })) return;
    var lista = meus.map(function (ag) {
      return { id: ag.id, nome: ag.nome, figura: ag.figura, api: ag.api,
        casa: agentesPresentes[ag.id].casa.slice() };
    }), texto = topicoSala + JSON.stringify(lista);
    if (texto === agentesContados || !lista.length && !contouAlgum) return;
    agentesContados = texto; contouAlgum = contouAlgum || lista.length > 0;
    difundirNaSala('agentes', { deId: meuId, dono: meuId, lista: lista });
  }
  function guardarChamados() {
    try {
      localStorage.setItem('hotel-agentes-chamados',
        JSON.stringify(agentesChamados));
    } catch (e) {}
  }
  function chamarAgente(id, opts) {
    opts = opts || {};
    var ag = agentePorId(id), m = motorQuarto();
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return null; }
    if (!m) {
      if (!opts.remoto)
        anunciarQuarto('Entre num quarto primeiro para chamar ' +
          ag.nome + '.');
      return null;
    }
    // v4.09: ja existe boneco com este nome canonico (outro
    // aparelho/aba ou cadastro antigo): nao nasce o segundo.
    limparBonecosRepetidos(m);
    var existente = agentesPresentes[id];
    if (!existente) {
      var gemeo = m.avatares.find(function (a) {
        return a && a.tipo === 'bot' &&
          chaveNomeAg(a.nome) === chaveNomeAg(ag.nome); });
      if (gemeo) {
        gemeo.agenteId = id; gemeo.nome = ag.nome;
        gemeo.figura = ag.figura; gemeo.lema = ag.funcao;
        existente = agentesPresentes[id] = gemeo;
        Object.keys(avataresFora).forEach(function (k) {
          if (avataresFora[k] === gemeo) delete avataresFora[k]; });
      }
    }
    if (existente && m.avatares.indexOf(existente) >= 0) {
      if (!opts.remoto && !opts.silencioso)
        anunciarQuarto(ag.nome + ' já está no quarto.');
      return existente;
    }
    var dono = donoAvatar();
    var perto = dono ? dono.casa : m.sala.porta;
    var indice = AGENTES_QUARTO.indexOf(ag);
    var desvios = [[2,0],[0,2],[2,2],[4,0],[0,4],[4,2],[2,4],[4,4]];
    var desvio = desvios[indice % desvios.length];
    var pedida = opts.casa || (lugaresAgentes[chaveQuarto(m)] || {})[id];
    var casa = (pedida && m.sala.apoio(pedida[0], pedida[1]) &&
        !m.ocupada(pedida[0], pedida[1]))
      ? pedida : casaLivrePerto(perto[0] + desvio[0],
          perto[1] + desvio[1], null);
    if (!casa) {
      if (!opts.remoto)
        anunciarQuarto('Não achei casa livre para ' + ag.nome + '.');
      return null;
    }
    var a = criarAvatarAgente(ag, casa);
    agentesChamados[id] = true; guardarChamados();
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'chamar', agente: id, casa: casa });
      if (!opts.silencioso) {
        registrarAcaoAgente('chamar', ag.nome + ' entrou no quarto', ag);
        anunciarQuarto(ag.nome + ' entrou no quarto.');
        falaAgente(ag, 'Cheguei! Sou ' + ag.nome + ', ' +
          ag.funcao.toLowerCase() + '. Pode me chamar.');
      }
    }
    atualizarBarraAgentes();
    return a;
  }
  function sumirAgente(id, opts) {
    opts = opts || {};
    var ag = agentePorId(id), m = motorQuarto();
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return false; }
    var a = agentesPresentes[id];
    if (!a || !m || m.avatares.indexOf(a) < 0) {
      if (!opts.remoto)
        anunciarQuarto(ag.nome + ' não está no quarto.');
      return false;
    }
    m.avatares = m.avatares.filter(function (x) { return x !== a; });
    delete agentesPresentes[id];
    agentesChamados[id] = false; guardarChamados();
    if (seguirAlvo && seguirAlvo.tipo === 'agente' &&
        seguirAlvo.id === id) seguirAlvo = null;
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'sumir', agente: id });
      registrarAcaoAgente('sumir', ag.nome + ' saiu do quarto', ag);
      anunciarQuarto(ag.nome + ' saiu do quarto.');
    }
    atualizarBarraAgentes();
    return true;
  }
  function andarAgente(id, destino, opts) {
    opts = opts || {};
    var ag = agentePorId(id), m = motorQuarto();
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return Promise.resolve(false); }
    var a = agentesPresentes[id] || chamarAgente(id,
      { remoto: opts.remoto, silencioso: true });
    if (!a || !m) return Promise.resolve(false);
    var alvo = destino;
    if (destino === 'dono') {
      var dono = donoAvatar();
      if (!dono) return Promise.resolve(false);
      alvo = casaLivrePerto(dono.casa[0], dono.casa[1], a, 3) ||
        casaLivrePerto(dono.casa[0], dono.casa[1], a);
      if (alvo && alvo[0] === dono.casa[0] && alvo[1] === dono.casa[1])
        alvo = casaLivrePerto(dono.casa[0] + 1, dono.casa[1], a, 3);
    }
    if (!alvo) {
      if (!opts.remoto)
        anunciarQuarto('Não achei lugar livre para ' + ag.nome + '.');
      return Promise.resolve(false);
    }
    if (a.casa[0] === alvo[0] && a.casa[1] === alvo[1]) {
      if (!opts.remoto && !opts.silencioso)
        falaAgente(ag, 'Já estou aqui.');
      return Promise.resolve(true);
    }
    var ok = m.andar(a, alvo[0], alvo[1]);
    if (!ok) {
      // Tenta casas vizinhas do destino antes de desistir.
      var vizinhas = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1],
        [-1, -1], [1, -1], [-1, 1]];
      for (var i = 0; i < vizinhas.length && !ok; i++) {
        var c = [alvo[0] + vizinhas[i][0], alvo[1] + vizinhas[i][1]];
        if (m.sala.apoio(c[0], c[1]) && !m.ocupada(c[0], c[1], a)) {
          ok = m.andar(a, c[0], c[1]);
          if (ok) alvo = c;
        }
      }
    }
    if (!ok) {
      if (!opts.remoto)
        anunciarQuarto(ag.nome + ' não achou caminho até lá.');
      return Promise.resolve(false);
    }
    if (!opts.remoto)
      sincronizarAgentes({ tipo: 'andar', agente: id, destino: alvo });
    return esperarParado(a).then(function (chegou) {
      var perto = Math.hypot(a.casa[0] - alvo[0], a.casa[1] - alvo[1]);
      var sucesso = chegou && perto <= 1.5;
      if (!opts.remoto && !opts.silencioso && sucesso)
        falaAgente(ag, destino === 'dono'
          ? 'Cheguei, estou do seu lado.' : 'Cheguei aqui.');
      if (!opts.remoto && !sucesso)
        anunciarQuarto(ag.nome + ' não conseguiu chegar até o lugar.');
      return sucesso;
    });
  }
  function focarAvatar(a) {
    var m = motorQuarto(); if (!m || !a) return false;
    m.camera.x = (a.x - a.y) * 32;
    m.camera.y = (a.x + a.y) * 16 - (a.z || 0) * 32;
    return true;
  }
  function seguirAvatar(tipo, id, nome) {
    seguirAlvo = { tipo: tipo, id: id, nome: nome };
    var a = avatarDoAlvo(seguirAlvo);
    if (a) focarAvatar(a);
    anunciarQuarto('Câmera seguindo ' + nome +
      '. Arraste a tela para parar.');
    atualizarBarraAgentes();
  }
  function avatarDoAlvo(alvo) {
    var m = motorQuarto(); if (!m || !alvo) return null;
    if (alvo.tipo === 'agente') return agentesPresentes[alvo.id] || null;
    return m.avatares.find(function (a) {
      return a.idSessao === alvo.id ||
        (alvo.id === meuId && a === donoAvatar());
    }) || null;
  }
  setInterval(function () {
    if (!seguirAlvo) return;
    var a = avatarDoAlvo(seguirAlvo);
    if (a) focarAvatar(a);
  }, 300);

  // ---- Moveis: construir / mover / girar / guardar
  function nomeMovel(movel) {
    var m = motorQuarto();
    var info = m && m.sala.catalogo.get(movel.classe);
    return (info && info.nome) || movel.classe;
  }
  function copiaMovel(movel) {
    return JSON.parse(JSON.stringify(movel));
  }
  function persistirSalaAgentes() {
    // Grava os moveis atuais na copia salva da conta e na nuvem,
    // so se esta sala for do dono neste aparelho. Sala publica ou
    // de outra pessoa: vale ao vivo, sem prometer persistencia.
    var m = motorQuarto(); if (!m) return false;
    var dados = m.sala.dados;
    if (!dados.id || dados.publica || dados.remota) return false;
    var estado = estadoSalvo();
    if (!estado || !Array.isArray(estado.salas)) return false;
    var salaSalva = estado.salas.find(function (s) {
      return s.id === dados.id;
    });
    if (!salaSalva) return false;
    salaSalva.moveis = copiaMovel(dados.moveis);
    estado._atualizadoEm = Date.now();
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
    catch (e) { return false; }
    sincronizarConta(estado);
    persistirSala(dados);
    return true;
  }
  function casaParaMovel(info, menos, pertoDe) {
    var m = motorQuarto(), s = m.sala;
    var candidatos = [];
    for (var y = 0; y < s.fundo; y++)
      for (var x = 0; x < s.largura; x++)
        candidatos.push([x, y]);
    candidatos.sort(function (a, b) {
      return Math.hypot(a[0] - pertoDe[0], a[1] - pertoDe[1]) -
        Math.hypot(b[0] - pertoDe[0], b[1] - pertoDe[1]);
    });
    var dirs = [2, 0, 4, 6];
    // Movendo, prefere sair do lugar (2+ casas); colocando, o mais
    // perto livre. Nunca em cima de um boneco, mesmo cadeira/cama
    // (o encaixe do jogo permite sentar/deitar sobre avatar).
    var distMin = menos ? 2 : 0;
    for (var volta = 0; volta < 2; volta++)
      for (var i = 0; i < candidatos.length; i++) {
        var c = candidatos[i];
        if (menos && c[0] === menos.x && c[1] === menos.y) continue;
        if (volta === 0 && Math.hypot(c[0] - pertoDe[0],
            c[1] - pertoDe[1]) < distMin) continue;
        for (var d = 0; d < dirs.length; d++) {
          var casas = s.casas(info, c[0], c[1], dirs[d]);
          if (casas.some(function (k) { return m.ocupada(k[0], k[1]); }))
            continue;
          var z = s.encaixe(info, c[0], c[1], dirs[d], menos,
            function (x, y) { return m.ocupada(x, y); });
          if (z !== null) return { x: c[0], y: c[1], z: z, dir: dirs[d] };
        }
      }
    return null;
  }
  function construirMovel(classe, agenteId, opts) {
    opts = opts || {};
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return null; }
    var m = motorQuarto();
    if (!m) {
      if (!opts.remoto) anunciarQuarto('Entre num quarto primeiro.');
      return null;
    }
    classe = String(classe || '').trim();
    var info = m.sala.catalogo.get(classe);
    if (!info) {
      if (!opts.remoto)
        anunciarQuarto('Não achei o móvel "' + classe +
          '" no catálogo. Confira a classe.');
      return null;
    }
    if (info.parede) {
      if (!opts.remoto)
        anunciarQuarto(info.nome + ' é de parede; por aqui só ' +
          'coloco móvel de chão.');
      return null;
    }
    if (opts.movel && opts.movel.idMobi &&
        m.sala.dados.moveis.some(function (x) {
          return x.idMobi === opts.movel.idMobi;
        })) return null; // ja aplicado (eco de outro cliente)
    var dono = donoAvatar();
    var perto = dono ? dono.casa : m.sala.porta;
    var lugar = opts.movel
      ? { x: opts.movel.x, y: opts.movel.y, z: opts.movel.z,
          dir: opts.movel.dir || 0 }
      : casaParaMovel(info, null, perto);
    if (!lugar) {
      if (!opts.remoto)
        anunciarQuarto('Não achei casa livre para ' + info.nome + '.');
      return null;
    }
    var movel = opts.movel ? copiaMovel(opts.movel) : {
      idMobi: 'ag-' + Date.now().toString(36) + '-' +
        Math.random().toString(36).slice(2, 8),
      classe: classe, x: lugar.x, y: lugar.y, z: lugar.z,
      dir: lugar.dir, estado: 0, agenteColocou: ag.nome,
      agenteAcaoEm: Date.now()
    };
    m.sala.dados.moveis.push(movel);
    ultimoMovelAgente = movel;
    try { m.visual(classe); } catch (e) {}
    m.assentar();
    var guardado = persistirSalaAgentes();
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'construir', agente: ag.id,
        movel: copiaMovel(movel) });
      registrarAcaoAgente('construir', ag.nome + ' colocou ' +
        info.nome + ' (' + classe + ') em ' + movel.x + ',' + movel.y +
        (guardado ? '' : ' (sala sem salvamento neste aparelho)'), ag);
      anunciarQuarto(ag.nome + ' colocou ' + info.nome + ' no quarto. ' +
        'Você pode mover, girar ou guardar.');
      andarAgente(ag.id, [movel.x + 1, movel.y],
        { silencioso: true }).then(function () {
        falaAgente(ag, 'Coloquei ' + info.nome + ' aqui. ' +
          'Se não gostar, é só guardar.');
      });
    }
    atualizarPainelAgentes();
    return movel;
  }
  function movelAlvo() {
    var m = motorQuarto(); if (!m) return null;
    var lista = m.sala.dados.moveis;
    if (m.selecionado && lista.indexOf(m.selecionado) >= 0)
      return m.selecionado;
    if (ultimoMovelAgente && lista.indexOf(ultimoMovelAgente) >= 0)
      return ultimoMovelAgente;
    return lista.length ? lista[lista.length - 1] : null;
  }
  function acharMovel(idMobi, classe) {
    var m = motorQuarto(); if (!m) return null;
    return m.sala.dados.moveis.find(function (x) {
      return x.idMobi === idMobi;
    }) || null;
  }
  function moverMovelAgente(movel, agenteId, opts) {
    opts = opts || {};
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return false; }
    var m = motorQuarto();
    if (!m || !movel) {
      if (!opts.remoto) anunciarQuarto('Nenhum móvel para mover.');
      return false;
    }
    if (movel.lado) {
      if (!opts.remoto)
        anunciarQuarto(nomeMovel(movel) + ' é de parede; não movo por aqui.');
      return false;
    }
    if (m.temAlgoEmCima(movel)) {
      if (!opts.remoto)
        anunciarQuarto('Tire primeiro o que está em cima de ' +
          nomeMovel(movel) + '.');
      return false;
    }
    var info = m.sala.catalogo.get(movel.classe);
    var lugar = opts.lugar || casaParaMovel(info, movel,
      [movel.x, movel.y]);
    if (!lugar) {
      if (!opts.remoto)
        anunciarQuarto('Não achei casa livre para mover ' +
          nomeMovel(movel) + '.');
      return false;
    }
    var de = [movel.x, movel.y, movel.z];
    Object.assign(movel, lugar);
    ultimoMovelAgente = movel;
    try { m.deslizar(movel, de, 350, 0); } catch (e) {}
    m.assentar();
    persistirSalaAgentes();
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'mover', agente: ag.id,
        movelId: movel.idMobi, lugar: lugar });
      registrarAcaoAgente('mover', ag.nome + ' moveu ' +
        nomeMovel(movel) + ' para ' + lugar.x + ',' + lugar.y, ag);
      anunciarQuarto(ag.nome + ' moveu ' + nomeMovel(movel) +
        ' para ' + lugar.x + ',' + lugar.y + '.');
      andarAgente(ag.id, [movel.x + 1, movel.y], { silencioso: true });
    }
    atualizarPainelAgentes();
    return true;
  }
  function girarMovelAgente(movel, agenteId, opts) {
    opts = opts || {};
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return false; }
    var m = motorQuarto();
    if (!m || !movel) {
      if (!opts.remoto) anunciarQuarto('Nenhum móvel para girar.');
      return false;
    }
    if (movel.lado || m.temAlgoEmCima(movel)) {
      if (!opts.remoto)
        anunciarQuarto('Não dá para girar ' + nomeMovel(movel) + ' aqui.');
      return false;
    }
    var girou = false;
    if (opts.dir != null) {
      var zr = m.sala.encaixe(m.sala.info(movel), movel.x, movel.y,
        opts.dir, movel, function (x, y) { return m.ocupada(x, y); });
      if (zr !== null) {
        Object.assign(movel, { dir: opts.dir, z: zr });
        m.assentar(); girou = true;
      }
    } else if (!m.colocando) {
      try { girou = m.girar(movel); } catch (e) { girou = false; }
      if (!girou) {
        // Desenho ainda carregando: gira pelas regras da sala.
        var dir = (movel.dir + 2) % 8;
        var z = m.sala.encaixe(m.sala.info(movel), movel.x, movel.y,
          dir, movel, function (x, y) { return m.ocupada(x, y); });
        if (z !== null) {
          Object.assign(movel, { dir: dir, z: z });
          m.assentar(); girou = true;
        }
      }
    }
    if (!girou) {
      if (!opts.remoto)
        anunciarQuarto('Não dá para girar ' + nomeMovel(movel) + ' aqui.');
      return false;
    }
    ultimoMovelAgente = movel;
    persistirSalaAgentes();
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'girar', agente: ag.id,
        movelId: movel.idMobi, dir: movel.dir });
      registrarAcaoAgente('girar', ag.nome + ' girou ' +
        nomeMovel(movel), ag);
      anunciarQuarto(ag.nome + ' girou ' + nomeMovel(movel) + '.');
    }
    atualizarPainelAgentes();
    return true;
  }
  function guardarMovelAgente(movel, agenteId, opts) {
    opts = opts || {};
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return false; }
    var m = motorQuarto();
    if (!m || !movel) {
      if (!opts.remoto) anunciarQuarto('Nenhum móvel para guardar.');
      return false;
    }
    if (!movel.lado && m.temAlgoEmCima(movel)) {
      if (!opts.remoto)
        anunciarQuarto('Tire primeiro o que está em cima de ' +
          nomeMovel(movel) + '.');
      return false;
    }
    var lista = m.sala.dados.moveis;
    var idx = lista.indexOf(movel);
    if (idx < 0) return false;
    var nome = nomeMovel(movel);
    lista.splice(idx, 1);
    if (ultimoMovelAgente === movel) ultimoMovelAgente = null;
    try { m.selecionar(null); } catch (e) {}
    m.assentar();
    persistirSalaAgentes();
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'guardar', agente: ag.id,
        movelId: movel.idMobi });
      registrarAcaoAgente('guardar', ag.nome + ' guardou ' + nome, ag);
      anunciarQuarto(ag.nome + ' guardou ' + nome +
        ' (saiu do quarto; a ponte não mexe no seu inventário).');
    }
    atualizarPainelAgentes();
    return true;
  }

  // ---- WIRED, foto, capacete, estacao PC
  function abrirWiredAgente(classe, agenteId) {
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) { avisarSemAgenteCadastrado(); return; }
    var m = motorQuarto();
    if (!m) { anunciarQuarto('Entre num quarto primeiro.'); return; }
    var alvo = movelAlvo();
    if (!alvo || !/^wf_/.test(alvo.classe))
      alvo = m.sala.dados.moveis.find(function (x) {
        return /^wf_/.test(x.classe);
      }) || null;
    var criado = null;
    if (!alvo) {
      criado = construirMovel(classe || 'wf_trg_enter_room', ag.id);
      alvo = criado;
    }
    if (!alvo) return; // construir ja anunciou a falha
    andarAgente(ag.id, [alvo.x + 1, alvo.y], { silencioso: true });
    try { m.selecionar(alvo); } catch (e) {}
    var botao = document.querySelector('[data-acao="usar"]');
    if (botao) botao.click();
    setTimeout(function () {
      var janela = document.querySelector('#wired-ui:not([hidden])') ||
        document.querySelector('#wired:not([hidden])');
      if (janela) {
        registrarAcaoAgente('wired', ag.nome + ' abriu a configuração ' +
          'WIRED de ' + nomeMovel(alvo), ag);
        anunciarQuarto('Configuração WIRED de ' + nomeMovel(alvo) +
          ' aberta. Ajuste e toque em Pronto.');
        falaAgente(ag, 'Abri o WIRED de ' + nomeMovel(alvo) +
          ' para você configurar.');
      } else {
        anunciarQuarto('Selecionei ' + nomeMovel(alvo) +
          ', mas a janela WIRED não abriu. Toque em Usar no móvel.');
      }
    }, 350);
  }
  function fotoQuartoAgente(agenteId) {
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) { avisarSemAgenteCadastrado(); return; }
    var cena = document.querySelector('#cena');
    if (!cena || !cena.width) {
      anunciarQuarto('Não achei a cena do quarto para fotografar.');
      return;
    }
    anunciarQuarto('Tirando a foto do quarto...');
    var nome = 'aurora-quarto-' + Date.now() + '.png';
    try {
      var base64 = cena.toDataURL('image/png').split(',')[1] || '';
      if (!base64) throw new Error('PNG vazio');
      var entregue = false;
      try {
        if (window.Android && Android.salvarFotoPng)
          entregue = Android.salvarFotoPng(base64, nome) !== false;
      } catch (e) { entregue = false; }
      if (!entregue && window.parent && window.parent !== window) {
        window.parent.postMessage(
          { tipo: 'hotel-foto-png', nome: nome, base64: base64 }, '*');
        entregue = true;
      }
      if (!entregue) throw new Error('ponte do aplicativo não respondeu');
      registrarAcaoAgente('foto', ag.nome + ' fotografou o quarto', ag);
      anunciarQuarto('Foto do quarto enviada para a galeria.');
      falaAgente(ag, 'Foto tirada! Foi para a galeria.');
    } catch (erro) {
      // Canvas sujo (imagem do CDN sem CORS): Android captura a tela.
      try {
        var r = cena.getBoundingClientRect();
        var dpr = window.devicePixelRatio || 1;
        if (window.Android && Android.capturarFotoTela) {
          Android.capturarFotoTela(Math.round(r.left * dpr),
            Math.round(r.top * dpr), Math.round(r.width * dpr),
            Math.round(r.height * dpr), nome);
          registrarAcaoAgente('foto', ag.nome +
            ' fotografou o quarto (captura da tela)', ag);
          anunciarQuarto('Foto capturada da tela e enviada para salvar.');
          return;
        }
      } catch (e) {}
      anunciarQuarto('Não consegui tirar a foto: ' + erro.message);
    }
  }
  function capaceteAgente(id, opts) {
    opts = opts || {};
    var ag = agentePorId(id);
    if (!ag) { if (!opts.remoto) avisarSemAgenteCadastrado(); return false; }
    var a = agentesPresentes[id] || chamarAgente(id,
      { remoto: opts.remoto, silencioso: true });
    if (!a) return false;
    var ligar = opts.ligado != null ? opts.ligado : !a.capacete;
    var partes = ag.figura.split('.').filter(function (p) {
      return p.indexOf('ha-') !== 0;
    });
    if (ligar) partes.push('ha-3173-' + ag.corFigura); // capacete real
    a.figura = partes.join('.');
    a.capacete = ligar;
    var m = motorQuarto();
    try { m.figurino.carregar(a.figura); } catch (e) {}
    if (!opts.remoto) {
      sincronizarAgentes({ tipo: 'capacete', agente: id,
        ligado: ligar });
      registrarAcaoAgente('capacete', ag.nome +
        (ligar ? ' colocou o capacete' : ' tirou o capacete'), ag);
      anunciarQuarto(ag.nome +
        (ligar ? ' colocou o capacete.' : ' tirou o capacete.'));
      falaAgente(ag, ligar ? 'Capacete colocado, pronto para a obra!'
        : 'Capacete tirado.');
    }
    atualizarBarraAgentes();
    return true;
  }
  function ehComputador(movel) {
    var m = motorQuarto();
    var info = m && m.sala.catalogo.get(movel.classe);
    return /computer|laptop|studydesk/i.test(movel.classe) ||
      /computador|laptop/i.test((info && info.nome) || '');
  }
  function estacaoPcAgente(id) {
    // EstacaoTrabalho.cs: PC sobre mesa/balcao + cadeira perto,
    // prioridade de assento, liga o PC e guarda estado original.
    var ag = agentePorId(id);
    if (!ag) { avisarSemAgenteCadastrado(); return; }
    var m = motorQuarto();
    if (!m) { anunciarQuarto('Entre num quarto primeiro.'); return; }
    if (!agentesPresentes[id]) chamarAgente(id, { silencioso: true });
    var s = m.sala;
    var ehMesa = function (mv) {
      var info = s.catalogo.get(mv.classe); if (!info) return false;
      if (mv.lado || info.senta || info.deita) return false;
      return /mesa|escrivaninha|balc[aã]o|bancada/i.test(info.nome || '') ||
        /table|desk|mesa|escrivaninha|office_table|conf_table|work_table|counter|balcao/i
          .test(mv.classe);
    };
    var pcs = s.dados.moveis.filter(function (mv) {
      return !mv.lado && ehComputador(mv);
    });
    if (!pcs.length) {
      anunciarQuarto('Coloque um computador em cima de uma mesa e ' +
        'uma cadeira perto dela para o agente trabalhar.');
      return;
    }
    var candidatos = [];
    pcs.forEach(function (pc) {
      var apoios = s.dados.moveis.filter(function (mv) {
        if (mv === pc || !ehMesa(mv)) return false;
        var topo = mv.z + (s.info(mv).altura || 0);
        return pc.z > 0.05 && pc.z >= topo - 0.15 &&
          s.casas(s.info(mv), mv.x, mv.y, mv.dir).some(function (c) {
            return c[0] === pc.x && c[1] === pc.y;
          });
      }).sort(function (a, b) {
        return (b.z + s.info(b).altura) - (a.z + s.info(a).altura);
      });
      if (!apoios.length) return;
      var mesa = apoios[0];
      s.dados.moveis.forEach(function (mv) {
        var info = s.catalogo.get(mv.classe);
        if (!info || !info.senta || mv.lado) return;
        var distPc = Math.abs(mv.x - pc.x) + Math.abs(mv.y - pc.y);
        var distMesa = Math.min.apply(null,
          s.casas(s.info(mesa), mesa.x, mesa.y, mesa.dir).map(
            function (c) {
              return Math.abs(mv.x - c[0]) + Math.abs(mv.y - c[1]);
            }));
        var prioridade = distPc === 1 ? 0 : distMesa === 1 ? 1
          : (Math.abs(mv.x - pc.x) === 1 &&
             Math.abs(mv.y - pc.y) === 1) ? 2 : null;
        if (prioridade === null) return;
        var ocupado = m.avatares.some(function (a) {
          return a !== agentesPresentes[id] && a.casa &&
            a.casa[0] === mv.x && a.casa[1] === mv.y;
        });
        if (ocupado) return;
        var a = agentesPresentes[id];
        candidatos.push({ pc: pc, mesa: mesa, cadeira: mv,
          prioridade: prioridade,
          desempate: distPc + 0.1 * (a
            ? Math.abs(a.casa[0] - mv.x) + Math.abs(a.casa[1] - mv.y)
            : 0) });
      });
    });
    if (!candidatos.length) {
      var algumSobreMesa = pcs.some(function (pc) { return pc.z > 0.05; });
      anunciarQuarto(algumSobreMesa
        ? 'Coloque uma cadeira perto da mesa do computador para o agente sentar e trabalhar.'
        : 'O computador precisa estar em cima de uma mesa ou balcão (com uma cadeira perto) para o agente trabalhar.');
      return;
    }
    candidatos.sort(function (a, b) {
      return a.prioridade - b.prioridade || a.desempate - b.desempate;
    });
    var esc = candidatos[0];
    andarAgente(id, [esc.cadeira.x, esc.cadeira.y],
      { silencioso: true }).then(function (ok) {
      var a = agentesPresentes[id];
      if (!ok || !a || a.base !== 'sit') {
        anunciarQuarto(ag.nome + ' não conseguiu sentar na estação PC.');
        return;
      }
      var dx = Math.sign(esc.pc.x - a.casa[0]),
        dy = Math.sign(esc.pc.y - a.casa[1]);
      a.dir = [[7, 0, 1], [6, a.dir, 2], [5, 4, 3]][dy + 1][dx + 1];
      if (esc.pc._estadoOriginal == null)
        esc.pc._estadoOriginal = esc.pc.estado || 0;
      var vis = null;
      try { vis = m.visual(esc.pc.classe); } catch (e) {}
      if (vis && vis.estados && vis.estados.length > 1)
        esc.pc.estado = vis.estados[vis.estados.length - 1];
      a.fala = 2;
      registrarAcaoAgente('pc', ag.nome + ' sentou na estação PC (' +
        nomeMovel(esc.pc) + ' sobre ' + nomeMovel(esc.mesa) + ')', ag);
      anunciarQuarto(ag.nome + ' sentou na estação PC.');
      falaAgente(ag, 'Sentado no PC, trabalhando em ' +
        ag.funcao.toLowerCase() + '.', true, true);
      persistirSalaAgentes();
    });
  }
  // Rotina livre (EstacaoTrabalho.cs): agente ocioso escolhe cafe,
  // sofa, cama, TV, estante, planta, quadro, passeio, danca ou conversa.
  var noAviso = {};   // quem está dando ou recebendo recado do quadro não sai passeando
  var rotinaTimer = null, cumprimentos = {}, acoesRecentes = {},
    ultimaDanca = {}, naRotina = {};
  // IA de tempo livre, sem gastar cota (VidaAgente.cs): nota de cada acao
  // pela hora, pelo jeito do agente e pelo que ele acabou de fazer.
  var NOTAS = { cafe: .4, sofa: .35, cama: .15, tv: .4, estante: .35,
    planta: .3, quadro: .35, olhar: .4, passeio: .45, pensar: .3, chao: .3,
    brincar: .35, corrida: .35, conversa: .6, danca: .4, jogar: .6,
    musica: .5, treinar: .4, cozinhar: .4, fogueira: .4, pintar: .38,
    estrelas: .36, agua: .35 };
  // A mesma lista de UsosDeMovel, em app-nativo/EstacaoTrabalho.cs.
  var USOS = {
    jogar: { movel: /arcade|fliperama|pinball|^console|video-?game|snooker|sinuca|pebolim|pool_?table|equipamento gamer/,
      gesto: 'pular', falas: ['Ganhei!', 'Quase! Só mais uma.', 'Bati meu recorde!'] },
    musica: { movel: /jukebox|piano de|piano quebrado|idol_piano|guitarra|violao|studio_drums|gramofone|picape de dj|pickup dj|estudio de dj|^radio |traxmachine|sound_machine/,
      gesto: 'rir', falas: ['Essa é boa!', 'Adoro essa música.', 'Aumenta o som!'] },
    treinar: { movel: /rare_pbag|saco de pancada|halteres/,
      gesto: 'pular', falas: ['Mais uma série!', 'Hoje rendeu.', 'Ufa, cansei!'] },
    cozinhar: { movel: /fogao|^forno|churrasqueira|micro-?ondas|^grill/,
      gesto: 'acenar', falas: ['Que cheirinho bom!', 'Tá quase pronto.', 'Quem quer provar?'] },
    fogueira: { movel: /lareira|fogueira/,
      gesto: 'sentar', falas: ['Que quentinho.', 'Bom demais aqui.', 'Só faltou um chocolate quente.'] },
    pintar: { movel: /^cavalete (?!de)|easel|tela de pintura/,
      gesto: 'acenar', falas: ['Tá ficando bonito.', 'Falta só um detalhe.', 'Minha obra-prima!'] },
    estrelas: { movel: /telescopio/,
      gesto: 'acenar', falas: ['Achei uma estrela cadente!', 'Que céu bonito.', 'Aquilo ali é um planeta?'] },
    agua: { movel: /aquario|chafariz|^fonte/,
      gesto: 'rir', falas: ['Que calmaria.', 'Dá até sono.', 'Bonito, né?'] }
  };
  function semAcento(t) {
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function notaDaHora(acao, h) {
    if (acao === 'cafe') return h >= 7 && h <= 11 ? .25 : 0;
    if (acao === 'cama') return h >= 21 || h <= 6 ? .28 : -.1;
    if (/^(sofa|chao)$/.test(acao) && (h === 12 || h === 13)) return .2;
    if (/^(olhar|passeio)$/.test(acao)) return h >= 14 && h <= 17 ? .12 : 0;
    if (acao === 'cozinhar') return /^(11|12|18|19)$/.test(h) ? .25 : 0;
    if (acao === 'treinar') return h >= 6 && h <= 9 ? .2 : 0;
    if (/^(estrelas|fogueira)$/.test(acao)) return h >= 19 || h <= 5 ? .25 : 0;
    if (/^(conversa|tv|corrida|jogar|musica)$/.test(acao)) return h >= 18 && h <= 21 ? .15 : 0;
    if (/^(chao|pensar|estante)$/.test(acao)) return h >= 22 || h <= 6 ? .12 : 0;
    return 0;
  }
  function escolherAcaoLivre(id, acoes, agora) {
    var recentes = acoesRecentes[id] || [], h = new Date(agora).getHours();
    var melhor = null, melhorNota = -Infinity;
    acoes.forEach(function (acao) {
      // Danca e comemoracao: no maximo uma a cada vinte minutos.
      if (acao === 'danca' && agora - (ultimaDanca[id] || 0) < 1200000) return;
      var jeito = 17;
      for (var i = 0, s = id + acao; i < s.length; i++)
        jeito = (jeito * 31 + s.charCodeAt(i)) & 0xFFFFFF;
      var nota = NOTAS[acao] + notaDaHora(acao, h) + jeito % 100 * .003 -
        (recentes[0] === acao ? 5 : recentes.indexOf(acao) > 0 ? .35 : 0) -
        // Gumbel: sorteia entre todas, com mais chance para as melhores.
        Math.log(-Math.log(Math.random() || 1e-9)) * .16;
      if (nota > melhorNota) { melhorNota = nota; melhor = acao; }
    });
    acoesRecentes[id] = [melhor].concat(recentes).slice(0, 3);
    if (melhor === 'danca') ultimaDanca[id] = agora;
    return melhor;
  }
  var PAPOS = [
    ['Oi, {nome}! Tudo certo?', 'Tudo! E por aí?'],
    ['{nome}, já tomou café hoje?', 'Ainda não, bora depois.'],
    ['Precisando de ajuda, {nome}?', 'Por enquanto não, valeu!']
  ];
  function rotinaLivreAgentes() {
    var m = motorQuarto();
    var proxima = function (ms) {
      clearTimeout(rotinaTimer);
      rotinaTimer = setTimeout(rotinaLivreAgentes, ms);
    };
    if (!m || reuniaoRodando) return proxima(15000);
    // Repouso enquanto algum agente trabalha: quem não foi chamado fica onde está.
    try {
      if (parent.temAgenteOcupado && parent.temAgenteOcupado()) return proxima(20000);
    } catch (e) {}
    var s = m.sala;
    var ociosos = AGENTES_QUARTO.filter(function (ag) {
      var a = agentesPresentes[ag.id];
      // Sentado ao lado de um computador esta trabalhando.
      return a && !noAviso[ag.id] && !naRotina[ag.id] && !a.caminho.length && !a.de && !(a.base === 'sit' &&
        s.dados.moveis.some(function (mv) {
          return !mv.lado && ehComputador(mv) &&
            Math.abs(mv.x - a.casa[0]) <= 1 && Math.abs(mv.y - a.casa[1]) <= 1;
        }));
    });
    if (!ociosos.length) return proxima(5000);
    var ag = ociosos[Math.floor(Math.random() * ociosos.length)];
    var acha = function (re) {
      return s.dados.moveis.filter(function (mv) {
        var info = s.catalogo.get(mv.classe);
        return info && !mv.lado &&
          (re.test(mv.classe) || re.test(info.nome || ''));
      });
    };
    var opcoes = [];
    var cafe = s.dados.moveis.filter(function (mv) {
      var info = s.catalogo.get(mv.classe);
      return info && !mv.lado && !info.senta && !info.deita &&
        (info.cat === 'vending_machine' || info.cat === 'food') &&
        /cafe|café|espresso|samovar|cha|chá|chaleira|geladeira|freezer|cooler|bebedouro|soda|drink|bar/i
          .test(mv.classe + ' ' + (info.nome || ''));
    });
    if (cafe.length) opcoes.push(['cafe', cafe, 'Pegando um café']);
    var assentos = s.dados.moveis.filter(function (mv) {
      var info = s.catalogo.get(mv.classe);
      return info && info.senta && !mv.lado;
    });
    if (assentos.length)
      opcoes.push(['sofa', assentos, 'Indo relaxar no sofá']);
    var camas = s.dados.moveis.filter(function (mv) {
      var info = s.catalogo.get(mv.classe);
      return info && info.deita && !mv.lado;
    });
    if (camas.length) opcoes.push(['cama', camas, 'Indo descansar']);
    var tvs = acha(/tv|television/i);
    if (tvs.length) opcoes.push(['tv', tvs, 'Indo ver TV']);
    var estantes = acha(/shelf|bookcase|estante|livro|books/i);
    if (estantes.length)
      opcoes.push(['estante', estantes, 'Indo até a estante']);
    var plantas = acha(/plant|flor|vaso|flower/i);
    if (plantas.length)
      opcoes.push(['planta', plantas, 'Indo até a planta']);
    var quadros = acha(/whiteboard|blackboard|quadro/i);
    if (quadros.length)
      opcoes.push(['quadro', quadros, 'Dando uma olhada no quadro']);
    var enfeites = s.dados.moveis.filter(function (mv) {
      var info = s.catalogo.get(mv.classe);
      return info && !mv.lado && !info.pisa && !info.senta && !info.deita &&
        !info.parede && !/^wf_/.test(mv.classe);
    });
    if (enfeites.length) opcoes.push(['olhar', enfeites]);
    Object.keys(USOS).forEach(function (k) {
      var servem = enfeites.filter(function (mv) {
        var info = s.catalogo.get(mv.classe);
        return info.cat !== 'gate' && info.cat !== 'teleport' &&
          USOS[k].movel.test(semAcento((info.nome || '') + ' ' + mv.classe));
      });
      if (servem.length) opcoes.push([k, servem]);
    });
    var outros = ociosos.filter(function (o) { return o.id !== ag.id; });
    var colegas = outros.filter(function (o) {
      return Date.now() -
        (cumprimentos[[ag.id, o.id].sort().join(':')] || 0) >= 180000;
    });
    if (colegas.length) opcoes.push(['conversa', colegas]);
    if (outros.length) opcoes.push(['corrida', outros]);
    ['passeio', 'pensar', 'chao', 'brincar', 'danca'].forEach(function (k) {
      opcoes.push([k, [null]]);
    });
    var acao = escolherAcaoLivre(ag.id,
      opcoes.map(function (o) { return o[0]; }), Date.now());
    var alvos = opcoes.find(function (o) { return o[0] === acao; })[1];
    var alvo = alvos[Math.floor(Math.random() * alvos.length)];
    viverAcaoLivre(m, ag, acao, alvo).catch(function (e) {
      if (e !== PAROU) console.warn('rotina livre', e);
    });
    // Com visita, cada passo gasta mensagem: ai eles se mexem menos.
    proxima(salaGastaCota() ? 7000 + Math.random() * 8000 : 2000 + Math.random() * 4000);
  }
  var PAROU = {};   // sala trocada, agente saiu ou foi chamado para trabalhar
  async function viverAcaoLivre(m, ag, acao, alvo) {
    var presos = [ag.id];
    if (acao === 'conversa' || acao === 'corrida') presos.push(alvo.id);
    // Um agente faz uma coisa de cada vez: espera a anterior acabar.
    while (presos.some(function (id) { return naRotina[id]; }))
      await new Promise(function (r) { setTimeout(r, 100); });
    presos.forEach(function (id) { naRotina[id] = true; });
    try { await fazerAcaoLivre(m, ag, acao, alvo); }
    finally { presos.forEach(function (id) { delete naRotina[id]; }); }
  }
  async function fazerAcaoLivre(m, ag, acao, alvo) {
    var eu = agentesPresentes[ag.id];
    var sorte = function (n) { return Math.floor(Math.random() * n); };
    var conferir = function () {
      var ocupado = false;
      try { ocupado = parent.temAgenteOcupado && parent.temAgenteOcupado(); } catch (e) {}
      if (ocupado || reuniaoRodando || noAviso[ag.id] ||
        (alvo && noAviso[alvo.id]) || motorQuarto() !== m ||
        agentesPresentes[ag.id] !== eu) throw PAROU;
    };
    var pausa = async function (ms) {
      for (var fim = Date.now() + ms; Date.now() < fim;) {
        await new Promise(function (r) { setTimeout(r, Math.min(250, ms)); });
        conferir();
      }
    };
    var ir = async function (quem, casa) {
      if (!casa || !await andarAgente(quem.id, casa, { silencioso: true })) return false;
      var a = agentesPresentes[quem.id];
      if (a) await esperarParado(a, 30000);
      conferir();
      return true;
    };
    var perto = function (raio, minimo) {
      var livres = [];
      for (var dx = -raio; dx <= raio; dx++)
        for (var dy = -raio; dy <= raio; dy++) {
          var x = eu.casa[0] + dx, y = eu.casa[1] + dy, ap = m.sala.apoio(x, y);
          if (Math.max(Math.abs(dx), Math.abs(dy)) >= (minimo || 1) &&
            ap && ap.base === 'std' && !m.ocupada(x, y, eu)) livres.push([x, y]);
        }
      return livres[sorte(livres.length)] || null;
    };
    var gesto = function (a, nome) {
      a.gesto = nome; a.restante = nome === 'Pular' ? 1 : 2;
    };
    var encarar = function (mv) {
      var casas = m.sala.casas(m.sala.info(mv), mv.x, mv.y, mv.dir), c = eu.casa;
      var fim = casas[casas.length - 1];
      var dx = Math.sign(Math.max(mv.x, Math.min(fim[0], c[0])) - c[0]),
        dy = Math.sign(Math.max(mv.y, Math.min(fim[1], c[1])) - c[1]);
      if (eu.base === 'std')
        eu.dir = [[7, 0, 1], [6, eu.dir, 2], [5, 4, 3]][dy + 1][dx + 1];
    };
    eu.levantar();
    if (USOS[acao]) {
      var uso = USOS[acao];
      // De frente para a tela; sem vaga ali, por qualquer lado.
      var passo = { 0: [0, -1], 2: [1, 0], 4: [0, 1], 6: [-1, 0] }[alvo.dir] || [0, 0];
      var frente = m.sala.casas(m.sala.info(alvo), alvo.x, alvo.y, alvo.dir)
        .map(function (c) { return [c[0] + passo[0], c[1] + passo[1]]; })
        .filter(function (c) {
          var ap = m.sala.apoio(c[0], c[1]);
          return ap && ap.base === 'std' && !m.ocupada(c[0], c[1], eu);
        });
      var la = frente.some(function (c) { return c.join() === eu.casa.join(); });
      if (!la && !await ir(ag, frente[sorte(frente.length)] || [alvo.x, alvo.y])) return;
      encarar(alvo);
      // So na tela: nao grava no quarto nem dispara o WIRED.
      var vis = m.visual(alvo.classe), antes = alvo.estado || 0, ligado = antes;
      if (!antes && vis && vis.estados.length > 1)
        ligado = vis.estados.find(function (e) { return e; });
      if (ligado !== antes) { alvo.estado = ligado; alvo.desde = m.tempo; }
      try {
        eu.noChao = uso.gesto === 'sentar';
        for (var u = 3 + sorte(3); u > 0; u--) {
          if (!eu.noChao) {
            if (u % 2 === 0 || uso.gesto === 'acenar') eu.aceno = 2;
            else gesto(eu, uso.gesto === 'pular' ? 'Pular' : 'Rir');
          }
          await pausa(2000 + sorte(1200));
        }
        falaAgente(ag, uso.falas[sorte(uso.falas.length)], true, true);
        await pausa(2000);
      } finally {
        eu.noChao = false;
        if (ligado !== antes && alvo.estado === ligado) {
          alvo.estado = antes; alvo.desde = m.tempo;
        }
      }
    } else if (acao === 'danca') {
      eu.danca = 1;
      try { await pausa(3500); } finally { eu.danca = 0; }
    } else if (acao === 'passeio') {
      for (var n = salaGastaCota() ? 1 : 2 + sorte(3); n > 0 && await ir(ag, perto(5)); n--) {
        eu.dir = sorte(8);
        await pausa(500 + sorte(1100));
      }
    } else if (acao === 'pensar') {
      // Cada um tem um canto preferido no quarto.
      var soma = 0;
      for (var i = 0; i < ag.id.length; i++) soma += ag.id.charCodeAt(i) * 37;
      if (await ir(ag, casaLivrePerto(soma % m.sala.largura,
        (soma >> 3) % m.sala.fundo, eu))) await pausa(3000 + sorte(3000));
    } else if (acao === 'chao') {
      if (!await ir(ag, perto(4))) return;
      eu.dir = sorte(4) * 2; eu.noChao = true;
      try { await pausa(6000 + sorte(5000)); } finally { eu.noChao = false; }
    } else if (acao === 'brincar') {
      for (var v = 2 + sorte(2); v > 0; v--) {
        var qual = sorte(4);
        if (qual === 0) eu.aceno = 1.2;
        else if (qual === 1 && eu.base === 'std')
          for (var g = 0; g < 8; g++) { eu.dir = (eu.dir + 1) % 8; await pausa(90); }
        else gesto(eu, qual === 2 || eu.base !== 'std' ? 'Rir' : 'Pular');
        await pausa(1500);
      }
    } else if (acao === 'corrida') {
      var rival = agentesPresentes[alvo.id], chegada = perto(9, 4);
      if (!rival || !chegada) return;
      falaAgente(ag, 'Quem chega primeiro?', true, true);
      await pausa(1500);
      var correndo = function (a) { return a.de || a.caminho.length; };
      // Os dois saem juntos: andarAgente so termina na chegada.
      andarAgente(ag.id, chegada, { silencioso: true });
      andarAgente(alvo.id, casaLivrePerto(chegada[0], chegada[1], rival, 3),
        { silencioso: true });
      for (var q = 0; q < 600 && correndo(eu) && correndo(rival); q++) await pausa(50);
      var ganhou = !correndo(eu);
      gesto(ganhou ? eu : rival, 'Pular');
      falaAgente(ganhou ? ag : alvo, 'Ganhei!', true, true);
      await esperarParado(ganhou ? rival : eu, 30000);
      conferir();
      gesto(ganhou ? rival : eu, 'Rir');
      await pausa(1500);
    } else if (acao === 'conversa') {
      var outro = agentesPresentes[alvo.id];
      cumprimentos[[ag.id, alvo.id].sort().join(':')] = Date.now();
      if (!outro || !await ir(ag, casaLivrePerto(outro.casa[0], outro.casa[1], eu, 3))) return;
      var papo = PAPOS[sorte(PAPOS.length)];
      eu.aceno = 1.5;
      falaAgente(ag, papo[0].replace('{nome}', alvo.nome), true, true);
      await pausa(2200);
      if (!agentesPresentes[alvo.id]) return;
      outro.aceno = 1.2;
      falaAgente(alvo, papo[1], true, true);
      await pausa(2000);
    } else {
      if (!await ir(ag, [alvo.x, alvo.y])) return;
      encarar(alvo);
      eu.aceno = acao === 'cafe' ? 2.6 : 1.5;
      await pausa(acao === 'cama' ? 12000 + sorte(8000) :
        acao === 'sofa' ? 8000 + sorte(7000) : 4000 + sorte(4000));
    }
  }
  setTimeout(rotinaLivreAgentes, 10000);

  // ---- Reuniao no quarto
  function reuniaoQuarto(pauta) {
    pauta = String(pauta || '').trim() || 'o próximo passo da equipe';
    var m = motorQuarto();
    if (!m) { anunciarQuarto('Entre num quarto primeiro.'); return; }
    if (!AGENTES_QUARTO.length) { avisarSemAgenteCadastrado(); return; }
    if (reuniaoRodando) {
      anunciarQuarto('Já tem uma reunião acontecendo no quarto.');
      return;
    }
    reuniaoRodando = true;
    AGENTES_QUARTO.forEach(function (ag) {
      if (!agentesPresentes[ag.id])
        chamarAgente(ag.id, { silencioso: true });
    });
    var presentes = AGENTES_QUARTO.filter(function (ag) {
      return agentesPresentes[ag.id];
    });
    if (!presentes.length) {
      reuniaoRodando = false;
      anunciarQuarto('Nenhuma IA cadastrada conseguiu entrar para a reunião.');
      return;
    }
    // Mesa ou quadro como centro; sem eles, circulo em volta do dono.
    var centro = m.sala.dados.moveis.find(function (x) {
      var info = m.sala.catalogo.get(x.classe);
      return info && (info.cat === 'table' ||
        /whiteboard|blackboard|studydesk/i.test(x.classe));
    });
    var dono = donoAvatar();
    var cx = centro ? centro.x : (dono ? dono.casa[0] : m.sala.porta[0]);
    var cy = centro ? centro.y : (dono ? dono.casa[1] : m.sala.porta[1]);
    anunciarQuarto('Reunião no quarto sobre "' + pauta +
      '": agentes indo para ' +
      (centro ? 'perto de ' + nomeMovel(centro) : 'o círculo') + '...');
    var usados = {};
    var idas = presentes.map(function (ag) {
      var a = agentesPresentes[ag.id];
      var casa = null;
      for (var raio = 1; raio <= 4 && !casa; raio++)
        for (var dy = -raio; dy <= raio && !casa; dy++)
          for (var dx = -raio; dx <= raio && !casa; dx++) {
            var c = [cx + dx, cy + dy], chave = c.join(',');
            if (usados[chave]) continue;
            var ap = m.sala.apoio(c[0], c[1]);
            if (ap && ap.base !== 'lay' && !m.ocupada(c[0], c[1], a)) {
              casa = c; usados[chave] = true;
            }
          }
      return casa ? andarAgente(ag.id, casa, { silencioso: true })
        : Promise.resolve(false);
    });
    Promise.all(idas).then(function () {
      return parent.reuniaoAoVivo(pauta, presentes.map(a => a.id), (id,texto,conclusao) =>
        falaAgente(presentes.find(a => a.id === id),texto,true,!conclusao));
    }).then(() => anunciarQuarto('Reunião registrada na Sala.'))
      .catch(e => anunciarQuarto(e.message))
      .finally(() => { reuniaoRodando = false; });
  }

  // ---- Outro cliente aplicou: replica sem eco nem anuncio local
  function aplicarRemotoAgentes(d) {
    if (!d || d.deId === meuId) return;
    var ag = agentePorId(d.agente);
    var doDono = /^exe-/.test(d.deId) ? d.dono : d.deId;
    var deFora = !ag && d.tipo === 'fala' && avataresFora[doDono + ':' + d.agente];
    if (deFora) {
      var texto = String(d.texto || '').slice(0, 1000);
      deFora.fala = Math.min(4, .6 + texto.length * .06);
      // O .exe só manda por aqui a conversa solta entre agentes.
      return entregar({ modo: 'falar', texto: texto, nome: deFora.nome,
        soBalao: !!d.entreEles || /^exe-/.test(d.deId),
        de: doDono + ':' + d.agente, x: deFora.casa[0], y: deFora.casa[1] });
    }
    if (!ag && d.tipo !== 'quarto-bloco') return;
    if (d.tipo === 'chamar') chamarAgente(ag.id,
      { remoto: true, casa: d.casa });
    else if (d.tipo === 'sumir') sumirAgente(ag.id, { remoto: true });
    else if (d.tipo === 'andar') andarAgente(ag.id, d.destino,
      { remoto: true, silencioso: true });
    else if (d.tipo === 'fala') {
      if (!agentesPresentes[ag.id])
        chamarAgente(ag.id, { remoto: true, casa: d.casa });
      falaAgente(ag, d.texto || '', false, d.entreEles || /^exe-/.test(d.deId));
    }
    else if (d.tipo === 'construir' && d.movel)
      construirMovel(d.movel.classe, ag.id,
        { remoto: true, movel: d.movel });
    else if (d.tipo === 'mover')
      moverMovelAgente(acharMovel(d.movelId), ag.id,
        { remoto: true, lugar: d.lugar });
    else if (d.tipo === 'girar')
      girarMovelAgente(acharMovel(d.movelId), ag.id,
        { remoto: true, dir: d.dir });
    else if (d.tipo === 'guardar')
      guardarMovelAgente(acharMovel(d.movelId), ag.id, { remoto: true });
    else if (d.tipo === 'capacete')
      capaceteAgente(ag.id, { remoto: true, ligado: d.ligado });
    else if (d.tipo === 'quarto-bloco' && Array.isArray(d.moveis)) {
      // Outro aparelho executou bloco [QUARTO]: replica moveis e
      // dados da sala aqui, sem eco e sem gravar como dono.
      var mq = motorQuarto();
      if (mq) {
        mq.sala.dados.moveis = copiaMovel(d.moveis);
        if (d.dadosSala) Object.assign(mq.sala.dados, d.dadosSala);
        try { mq.assentar(); } catch (e) {}
      }
    }
    atualizarBarraAgentes();
  }

  // ---- Comandos do chat: :agente ...
  // v4.05: pedido falado ao agente executa no hotel na hora.
  // "@Programador coloca uma cadeira", "Programador, vem aqui",
  // "@todos chamem" etc. Antes @nome so virava tarefa na Sala e o
  // boneco nao fazia nada no quarto (relato do Crystian). Sem verbo
  // conhecido, quem chama avisa em portugues que virou tarefa.
  function semAcentoAg(t) {
    return String(t || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  // v4.09: identidade unica no Hotel (relato 01/01 03:19, cheio de
  // agentes repetidos). Grafia nao duplica: "[BOT] Programador",
  // "Programador (off)", "programador-2" e "Programador" sao um so;
  // Gerente = Muse Principal.
  function chaveNomeAg(nome) {
    var n = semAcentoAg(nome).trim()
      .replace(/^\[bot\]\s*/, '')
      .replace(/\s*\((off|online)\)\s*$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s*\(\d+\)\s*$/, '')
      .replace(/\s+\d+\s*$/, '')
      .replace(/\s+/g, ' ').trim();
    if (n === 'muse principal') n = 'gerente';
    return n;
  }
  function nomesMeusAg() {
    var nomes = {};
    AGENTES_QUARTO.forEach(function (a) {
      nomes[chaveNomeAg(a.nome)] = true;
      (a.aliases || []).forEach(function (n) {
        nomes[chaveNomeAg(n)] = true; });
    });
    return nomes;
  }
  // Boneco repetido ja nascido sai do quarto: fica o do cadastro
  // (agentesPresentes), depois o de outro aparelho, por ultimo
  // qualquer outro bot com o mesmo nome canonico. Historico nao e
  // tocado; so o boneco repetido some da cena.
  function limparBonecosRepetidos(m) {
    if (!m || !Array.isArray(m.avatares)) return 0;
    var prioridade = function (a) {
      if (a.agenteId && agentesPresentes[a.agenteId] === a) return 0;
      if (Object.keys(avataresFora).some(function (k) {
        return avataresFora[k] === a; })) return 1;
      return 2;
    };
    var grupos = {};
    m.avatares.forEach(function (a) {
      if (!a || a.tipo !== 'bot' || !a.nome) return;
      var chave = chaveNomeAg(a.nome);
      (grupos[chave] = grupos[chave] || []).push(a);
    });
    var remover = [];
    Object.keys(grupos).forEach(function (chave) {
      var grupo = grupos[chave];
      if (grupo.length < 2) return;
      grupo.sort(function (x, y) {
        return prioridade(x) - prioridade(y); });
      grupo.slice(1).forEach(function (a) { remover.push(a); });
    });
    if (!remover.length) return 0;
    m.avatares = m.avatares.filter(function (a) {
      return remover.indexOf(a) < 0; });
    remover.forEach(function (a) {
      if (a.agenteId && agentesPresentes[a.agenteId] === a)
        delete agentesPresentes[a.agenteId];
      Object.keys(avataresFora).forEach(function (k) {
        if (avataresFora[k] === a) delete avataresFora[k]; });
    });
    return remover.length;
  }
  function classeMovelFalada(texto) {
    var t = semAcentoAg(texto);
    var mapa = [
      [/cadeira|assento/, 'chair_plasto'],
      [/sofa/, 'sofa_silo*2'],
      [/mesa de estudo|escrivaninha/, 'silo_studydesk'],
      [/mesa/, 'table_plasto_4leg'],
      [/laptop|notebook/, 'computer_laptop'],
      [/computador|pc\b/, 'computer_flatscreen'],
      [/quadro/, 'uni_c23_whiteboard'],
      [/planta/, 'plant_pineapple'],
      [/cama/, 'bed_polyfon'],
      [/tapete/, 'rug_basic'],
      [/luminaria|lampada/, 'lamp_basic']
    ];
    for (var i = 0; i < mapa.length; i++)
      if (mapa[i][0].test(t)) return mapa[i][1];
    var palavra = t.replace(/^(uma?|o|a|de|do|da)\s+/, '')
      .split(/\s+/)[0];
    return /^[a-z][a-z0-9_*]+$/.test(palavra || '') ? palavra : null;
  }
  function agenteFalado(texto) {
    var t = semAcentoAg(texto).replace(/^@/, '');
    var ordenados = AGENTES_QUARTO.slice().sort(function (a, b) {
      return b.nome.length - a.nome.length;
    });
    for (var i = 0; i < ordenados.length; i++) {
      var nome = semAcentoAg(ordenados[i].nome);
      if (t === nome || t.indexOf(nome + ' ') === 0 ||
          t.indexOf(nome + ',') === 0)
        return { ag: ordenados[i],
          resto: t.slice(nome.length).replace(/^[\s,]+/, '') };
    }
    return null;
  }
  function executarPedidoNatural(texto) {
    var limpo = String(texto || '').trim();
    if (/^@todos\b/i.test(limpo)) {
      var restoTodos = semAcentoAg(limpo.replace(/^@todos\b/i, ''));
      if (/cham|vem|entra|aparec|aqui|lobby|quarto/.test(restoTodos)) {
        if (!AGENTES_QUARTO.length) { avisarSemAgenteCadastrado(); return true; }
        AGENTES_QUARTO.forEach(function (a) {
          agentesChamados[a.id] = true;
          chamarAgente(a.id, { silencioso: true });
        });
        guardarChamados();
        anunciarQuarto('Chamei todos os agentes cadastrados para o quarto: ' +
          AGENTES_QUARTO.map(function (a) { return a.nome; }).join(', ') + '.');
        return true;
      }
      return false;
    }
    var achado = agenteFalado(limpo);
    if (!achado) return false;
    var ag = achado.ag, resto = achado.resto;
    agenteEscolhido = ag.id;
    if (/^(chama|chamar|vem|entra|entrar|aparece|aparecer)\b/.test(resto) ||
        resto === '') { chamarAgente(ag.id); return true; }
    if (/^(some|sumir|sai|sair|vai embora)\b/.test(resto)) {
      sumirAgente(ag.id); return true;
    }
    if (/^(coloca|colocar|poe|por|cria|criar|constroi|construir|monta|montar|bota|botar)\b/.test(resto)) {
      var classe = classeMovelFalada(
        resto.replace(/^\S+\s*/, ''));
      if (!classe) {
        anunciarQuarto(ag.nome + ': diga o móvel. Ex.: @' + ag.nome +
          ' coloca uma cadeira.');
        return true;
      }
      chamarAgente(ag.id, { silencioso: true });
      construirMovel(classe, ag.id);
      return true;
    }
    if (/^(move|mover|arrasta|arrastar|muda|mudar)\b/.test(resto)) {
      chamarAgente(ag.id, { silencioso: true });
      moverMovelAgente(movelAlvo(), ag.id); return true;
    }
    if (/^(gira|girar|vira|virar)\b/.test(resto)) {
      girarMovelAgente(movelAlvo(), ag.id); return true;
    }
    if (/^(guarda|guardar|recolhe|recolher|tira|tirar|remove|remover)\b/.test(resto)) {
      guardarMovelAgente(movelAlvo(), ag.id); return true;
    }
    if (/^(foto|fotografa|fotografar|tira foto|tirar foto)\b/.test(resto)) {
      fotoQuartoAgente(ag.id); return true;
    }
    if (/^wired\b/.test(resto)) { abrirWiredAgente(null, ag.id); return true; }
    if (/^capacete\b/.test(resto)) { capaceteAgente(ag.id); return true; }
    if (/^(pc|computador|trabalha|trabalhar)\b/.test(resto)) {
      estacaoPcAgente(ag.id); return true;
    }
    if (/^reuniao\b/.test(resto)) {
      reuniaoQuarto(resto.replace(/^reuniao\s*/, '')); return true;
    }
    if (/^(vem aqui|vem ca|chega aqui|dono|do meu lado|perto de mim)\b/.test(resto)) {
      andarAgente(ag.id, 'dono'); return true;
    }
    if (/^seguir\b/.test(resto)) {
      seguirAvatar('agente', ag.id, ag.nome); return true;
    }
    return false;
  }
  function executarComandoAgente(resto) {
    var texto = String(resto || '').trim();
    var partes = texto.split(/\s+/).filter(Boolean);
    var agId = agenteEscolhido;
    if (partes.length) {
      var achado = AGENTES_QUARTO.find(function (a) {
        return a.id === partes[0].toLowerCase() ||
          a.nome.toLowerCase().indexOf(partes[0].toLowerCase()) === 0;
      });
      if (achado && partes.length > 1) {
        agId = achado.id; agenteEscolhido = agId;
        partes = partes.slice(1);
      }
    }
    var cmd = (partes[0] || 'ajuda').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var arg = partes.slice(1).join(' ');
    if (!AGENTES_QUARTO.length && cmd !== 'ajuda') {
      avisarSemAgenteCadastrado(); atualizarPainelAgentes(); return;
    }
    if (cmd === 'chamar') {
      if (/todos/i.test(arg))
        AGENTES_QUARTO.forEach(function (a) { chamarAgente(a.id); });
      else chamarAgente(agId);
    }
    else if (cmd === 'sumir' || cmd === 'sair') {
      if (/todos/i.test(arg))
        AGENTES_QUARTO.forEach(function (a) { sumirAgente(a.id); });
      else sumirAgente(agId);
    }
    else if (cmd === 'construir' || cmd === 'colocar')
      construirMovel(classeMovelFalada(arg) || arg || 'chair_plasto', agId);
    else if (cmd === 'mover') moverMovelAgente(movelAlvo(), agId);
    else if (cmd === 'girar') girarMovelAgente(movelAlvo(), agId);
    else if (cmd === 'guardar' || cmd === 'recolher')
      guardarMovelAgente(movelAlvo(), agId);
    else if (cmd === 'wired') abrirWiredAgente(arg || null, agId);
    else if (cmd === 'foto') fotoQuartoAgente(agId);
    else if (cmd === 'reuniao') reuniaoQuarto(arg);
    else if (cmd === 'quarto') {
      executarBlocoQuarto(arg, agId).then(function (r) {
        anunciarQuarto(r.semBloco
          ? 'Mande um bloco [QUARTO] com JSON. Ex.: :agente quarto [QUARTO][{"op":"buscar","texto":"sofa"}][/QUARTO]'
          : r.resultado.slice(0, 600));
      });
    }
    else if (cmd === 'contexto')
      anunciarQuarto(contextoQuartoAgente().slice(0, 600));
    else if (cmd === 'capacete') capaceteAgente(agId);
    else if (cmd === 'pc' || cmd === 'computador') estacaoPcAgente(agId);
    else if (cmd === 'dono' || cmd === 'vir') andarAgente(agId, 'dono');
    else if (cmd === 'seguir') {
      var alvo = AGENTES_QUARTO.find(function (a) {
        return a.id === arg.toLowerCase();
      });
      if (alvo) seguirAvatar('agente', alvo.id, alvo.nome);
      else anunciarQuarto('Use :agente seguir <nome do agente>.');
    }
    else if (cmd === 'parar') {
      seguirAlvo = null;
      anunciarQuarto('Câmera livre de novo.');
    }
    else anunciarQuarto('Comandos: :agente chamar|sumir|construir ' +
      '<classe>|mover|girar|guardar|wired|foto|reuniao <pauta>|' +
      'capacete|pc|dono|seguir <nome>|parar');
    atualizarPainelAgentes();
  }

  // ---- Barra direita (amigos/online/seguir) + painel compacto
  var uiAgentes = null;
  function elAg(tag, css, texto) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (texto != null) e.textContent = texto;
    return e;
  }
  var CSS_BOTAO_AG = 'background:#1d5c34;color:#fff;border:1px solid ' +
    '#0f3d22;border-radius:8px;padding:6px 8px;font:600 12px sans-serif;' +
    'cursor:pointer;min-height:34px';
  var CSS_BOTAO2_AG = 'background:#eef6ee;color:#17351f;border:1px solid ' +
    '#9db89d;border-radius:8px;padding:6px 8px;font:600 12px sans-serif;' +
    'cursor:pointer;min-height:34px';
  function montarUiAgentes() {
    if (uiAgentes || !document.body) return;
    var barra = elAg('div',
      'position:fixed;right:4px;top:64px;z-index:99990;display:flex;' +
      'flex-direction:column;gap:4px;align-items:center;' +
      'max-height:calc(100dvh - 150px);overflow-y:auto;padding:2px;' +
      'scrollbar-width:none');
    barra.id = 'agentes-barra';
    var abrir = elAg('button',
      'width:48px;min-height:40px;padding:0;box-sizing:border-box;border-radius:10px;border:2px solid ' +
      '#0f3d22;background:#1d5c34;color:#fff;font:700 11px sans-serif;' +
      'cursor:pointer;line-height:1.1', 'Agentes');
    abrir.title = 'Agentes no quarto';
    var lista = elAg('div',
      'display:flex;flex-direction:column;gap:4px;align-items:center');
    barra.appendChild(abrir); barra.appendChild(lista);

    var painel = elAg('section',
      'position:fixed;right:56px;top:56px;z-index:99991;' +
      'width:min(300px,calc(100vw - 70px));' +
      'max-height:calc(100dvh - 130px);overflow-y:auto;' +
      'background:#f4fbf4;color:#17351f;border:2px solid #1d5c34;' +
      'border-radius:14px;padding:10px;font:13px sans-serif;' +
      'box-shadow:0 8px 28px rgba(0,0,0,.45);display:none');
    painel.id = 'agentes-painel';
    var cab = elAg('div',
      'display:flex;justify-content:space-between;align-items:center;' +
      'gap:8px');
    cab.appendChild(elAg('strong', 'font-size:15px', 'Agentes no quarto'));
    var fechar = elAg('button', CSS_BOTAO2_AG, 'Fechar');
    fechar.onclick = function () { painel.style.display = 'none'; };
    cab.appendChild(fechar); painel.appendChild(cab);

    var listaAgentes = elAg('div', 'display:grid;gap:5px;margin:8px 0');
    painel.appendChild(listaAgentes);
    var listaFora = elAg('div', 'display:grid;gap:5px;margin:8px 0');
    painel.appendChild(listaFora);

    function rotulo(txt) {
      return elAg('div', 'font-weight:700;margin:10px 0 4px', txt);
    }
    function linha() {
      return elAg('div', 'display:flex;gap:5px;flex-wrap:wrap;' +
        'align-items:center');
    }
    function botao(txt, fn, principal) {
      var b = elAg('button', principal ? CSS_BOTAO_AG : CSS_BOTAO2_AG,
        txt);
      b.onclick = fn;
      return b;
    }
    var selAgente = document.createElement('select');
    selAgente.style.cssText = 'flex:1;min-width:110px;padding:6px;' +
      'border-radius:8px;font:600 12px sans-serif';
    selAgente.value = agenteEscolhido || '';
    selAgente.onchange = function () {
      agenteEscolhido = selAgente.value;
    };
    painel.appendChild(rotulo('Quem faz a ação'));
    var linhaSel = linha(); linhaSel.appendChild(selAgente);
    linhaSel.appendChild(botao('Até o dono', function () {
      andarAgente(agenteEscolhido, 'dono');
    }));
    painel.appendChild(linhaSel);

    painel.appendChild(rotulo('Construir (catálogo, sem inventário)'));
    var selMovel = document.createElement('select');
    selMovel.style.cssText = selAgente.style.cssText;
    MOVEIS_PRESET.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p[0]; o.textContent = p[1] + ' (' + p[0] + ')';
      selMovel.appendChild(o);
    });
    var classeLivre = document.createElement('input');
    classeLivre.placeholder = 'ou classe do móvel';
    classeLivre.style.cssText = 'flex:1;min-width:100px;padding:6px;' +
      'border-radius:8px;border:1px solid #9db89d;font:12px sans-serif';
    var linhaConstruir = linha();
    linhaConstruir.appendChild(selMovel);
    linhaConstruir.appendChild(classeLivre);
    linhaConstruir.appendChild(botao('Colocar', function () {
      construirMovel(classeLivre.value.trim() || selMovel.value,
        agenteEscolhido);
    }, true));
    painel.appendChild(linhaConstruir);

    painel.appendChild(rotulo('Móvel selecionado ou último'));
    var alvoInfo = elAg('div', 'font-size:12px;color:#33523a', '');
    painel.appendChild(alvoInfo);
    var linhaMovel = linha();
    linhaMovel.appendChild(botao('Mover', function () {
      moverMovelAgente(movelAlvo(), agenteEscolhido);
    }));
    linhaMovel.appendChild(botao('Girar', function () {
      girarMovelAgente(movelAlvo(), agenteEscolhido);
    }));
    linhaMovel.appendChild(botao('Guardar', function () {
      guardarMovelAgente(movelAlvo(), agenteEscolhido);
    }));
    painel.appendChild(linhaMovel);

    painel.appendChild(rotulo('WIRED'));
    var selWired = document.createElement('select');
    selWired.style.cssText = selAgente.style.cssText;
    WIRED_PRESET.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p[0]; o.textContent = p[1];
      selWired.appendChild(o);
    });
    var linhaWired = linha();
    linhaWired.appendChild(selWired);
    linhaWired.appendChild(botao('Configurar WIRED', function () {
      abrirWiredAgente(selWired.value, agenteEscolhido);
    }, true));
    painel.appendChild(linhaWired);
    painel.appendChild(elAg('div', 'font-size:11px;color:#33523a',
      'Se já houver peça WIRED no quarto, abre a dela; senão o ' +
      'agente coloca a escolhida e abre a janela do jogo.'));

    painel.appendChild(rotulo('Ações do agente'));
    var linhaAcoes = linha();
    linhaAcoes.appendChild(botao('Foto do quarto', function () {
      fotoQuartoAgente(agenteEscolhido);
    }));
    linhaAcoes.appendChild(botao('Capacete', function () {
      capaceteAgente(agenteEscolhido);
    }));
    linhaAcoes.appendChild(botao('Estação PC', function () {
      estacaoPcAgente(agenteEscolhido);
    }));
    painel.appendChild(linhaAcoes);

    painel.appendChild(rotulo('Reunião no quarto'));
    var pauta = document.createElement('input');
    pauta.placeholder = 'Pauta da reunião';
    pauta.style.cssText = classeLivre.style.cssText;
    var linhaReuniao = linha();
    linhaReuniao.appendChild(pauta);
    linhaReuniao.appendChild(botao('Reunir', function () {
      reuniaoQuarto(pauta.value);
    }, true));
    painel.appendChild(linhaReuniao);

    painel.appendChild(rotulo('Últimas ações'));
    var registroEl = elAg('div',
      'font-size:11px;color:#33523a;display:grid;gap:2px');
    painel.appendChild(registroEl);
    painel.appendChild(elAg('div',
      'font-size:11px;color:#33523a;margin-top:8px',
      'No chat: :agente construir chair_plasto · :agente foto · ' +
      ':agente reuniao <pauta> · :agente wired · :agente pc'));

    var cartao = elAg('section',
      'position:fixed;right:56px;top:56px;z-index:99992;' +
      'width:min(240px,calc(100vw - 70px));background:#fff;' +
      'color:#17351f;border:2px solid #1d5c34;border-radius:14px;' +
      'padding:10px;font:13px sans-serif;display:none;' +
      'box-shadow:0 8px 28px rgba(0,0,0,.45)');
    cartao.id = 'agentes-cartao';

    abrir.onclick = function () {
      painel.style.display = painel.style.display === 'none'
        ? 'block' : 'none';
      cartao.style.display = 'none';
      atualizarPainelAgentes();
    };
    document.body.appendChild(barra);
    document.body.appendChild(painel);
    document.body.appendChild(cartao);
    uiAgentes = { barra: barra, lista: lista, painel: painel,
      listaAgentes: listaAgentes, listaFora: listaFora, alvoInfo: alvoInfo,
      registroEl: registroEl, cartao: cartao, selAgente: selAgente };
    atualizarBarraAgentes();
    atualizarPainelAgentes();
  }
  function iniciais(nome) {
    return nome.split(/\s+/).map(function (p) { return p[0]; })
      .join('').slice(0, 2).toUpperCase();
  }
  function itemBarra(nome, cor, online, aoClicar, titulo) {
    var b = elAg('button',
      'width:42px;height:42px;border-radius:50%;border:2px solid ' +
      (online ? '#37d067' : '#8a8a8a') + ';background:' + cor +
      ';color:#fff;font:700 12px sans-serif;cursor:pointer;' +
      'opacity:' + (online ? '1' : '.45') + ';position:relative',
      iniciais(nome));
    b.title = titulo || nome;
    if (b.setAttribute) b.setAttribute('aria-label', b.title);
    b.onclick = aoClicar;
    return b;
  }
  function mostrarCartao(titulo, linhas, botoes) {
    montarUiAgentes(); if (!uiAgentes) return;
    var c = uiAgentes.cartao;
    c.innerHTML='';
    c.appendChild(elAg('strong', 'font-size:15px;display:block', titulo));
    linhas.forEach(function (l) {
      c.appendChild(elAg('div', 'font-size:12px;color:#33523a', l));
    });
    var linha = elAg('div',
      'display:flex;gap:5px;flex-wrap:wrap;margin-top:8px');
    botoes.forEach(function (par) {
      var b = elAg('button', CSS_BOTAO2_AG, par[0]);
      b.onclick = function () { par[1](); };
      linha.appendChild(b);
    });
    var fechar = elAg('button', CSS_BOTAO2_AG, 'Fechar');
    fechar.onclick = function () { c.style.display = 'none'; };
    linha.appendChild(fechar);
    c.appendChild(linha);
    uiAgentes.painel.style.display = 'none';
    c.style.display = 'block';
  }
  function cartaoAgente(ag) {
    var a = agentesPresentes[ag.id];
    var botoes = [];
    if (a) {
      botoes.push(['Seguir câmera', function () {
        seguirAvatar('agente', ag.id, ag.nome);
      }]);
      botoes.push(['Andar até o dono', function () {
        andarAgente(ag.id, 'dono');
      }]);
      botoes.push(['Capacete', function () { capaceteAgente(ag.id); }]);
      botoes.push(['Estação PC', function () { estacaoPcAgente(ag.id); }]);
      botoes.push(['Sumir', function () {
        sumirAgente(ag.id);
        uiAgentes.cartao.style.display = 'none';
      }]);
    } else {
      botoes.push(['Chamar', function () {
        chamarAgente(ag.id);
        uiAgentes.cartao.style.display = 'none';
      }]);
    }
    mostrarCartao(ag.nome,
      [ag.funcao, a ? '● no quarto, casa ' + a.casa.join(',')
        : '○ fora do quarto'], botoes);
  }
  function cartaoPessoa(p) {
    var euMesmo = p.id === meuId;
    mostrarCartao(p.nome || 'Visitante',
      [euMesmo ? 'Você (dono)' : 'Visitante',
       '● online neste quarto'],
      [['Seguir câmera', function () {
        seguirAvatar('pessoa', p.id, p.nome || 'Visitante');
      }], ['Ver', function () {
        var a = avatarDoAlvo({ tipo: 'pessoa', id: p.id });
        if (a) focarAvatar(a);
        else anunciarQuarto('Não achei o boneco de ' +
          (p.nome || 'visitante') + ' agora.');
      }]]);
  }
  function atualizarBarraAgentes() {
    if (!uiAgentes) return;
    var deFora = agentesForaDaSala();
    trocarFilhos(uiAgentes.listaFora, deFora.map(function (f) {
      var linha = elAg('div', 'display:flex;gap:5px;align-items:center;font-size:12px');
      linha.appendChild(elAg('span', 'width:10px;height:10px;border-radius:50%;flex:none;background:' +
        (f.online || f.ag.api ? '#37d067' : '#b5b5b5')));
      linha.appendChild(elAg('span', 'flex:1;min-width:0', f.nome));
      return linha;
    }));
    if (deFora.length) uiAgentes.listaFora.prepend(elAg('strong', 'font-size:12px', 'Agentes dos outros'));
    var lista = uiAgentes.lista;
    lista.innerHTML='';
    // v4.09: barra sem repetidos — mesma pessoa em duas abas/
    // aparelhos aparece uma vez; quem ja esta como agente
    // cadastrado nao repete como pessoa (eu continuo aparecendo).
    var nomesAgentes = nomesMeusAg(), pessoasVistas = {};
    Object.keys(pessoasSala).forEach(function (id) {
      var p = pessoasSala[id];
      var nome = id === meuId ? meuNome() : (p.nome || 'Visitante');
      var chave = chaveNomeAg(nome);
      if (id !== meuId && (pessoasVistas[chave] || nomesAgentes[chave]))
        return;
      pessoasVistas[chave] = true;
      lista.appendChild(itemBarra(nome, '#38618c', true,
        function () { cartaoPessoa({ id: id, nome: nome }); },
        nome + (id === meuId ? ' (você)' : ' · online')));
    });
    AGENTES_QUARTO.forEach(function (ag) {
      var presente = !!agentesPresentes[ag.id];
      lista.appendChild(itemBarra(ag.nome, ag.cor, presente,
        function () { cartaoAgente(ag); },
        ag.nome + ' · ' + ag.funcao +
          (presente ? ' · no quarto' : ' · fora do quarto')));
    });
  }
  function atualizarRegistroPainel() {
    if (!uiAgentes) return;
    var ultimas = registroAgentes.slice(-6).reverse();
    trocarFilhos(uiAgentes.registroEl, ultimas.length ? ultimas.map(function (r) {
        return elAg('div', null, '• ' + r.detalhe);
      }) : [elAg('div', null, 'Nenhuma ação ainda.')]);
  }
  function atualizarPainelAgentes() {
    if (!uiAgentes) return;
    atualizarBarraAgentes();
    atualizarRegistroPainel();
    var alvo = movelAlvo();
    uiAgentes.alvoInfo.textContent = alvo
      ? 'Alvo: ' + nomeMovel(alvo) + ' (' + alvo.classe + ')' +
        (alvo.lado ? ' · parede' : ' · casa ' + alvo.x + ',' + alvo.y)
      : 'Nenhum móvel no quarto.';
    uiAgentes.selAgente.innerHTML = '';
    if (!AGENTES_QUARTO.length) {
      var o0 = document.createElement('option');
      o0.value = ''; o0.textContent = 'Nenhuma IA cadastrada';
      uiAgentes.selAgente.appendChild(o0);
    }
    AGENTES_QUARTO.forEach(function (a) {
      var o = document.createElement('option');
      o.value = a.id; o.textContent = a.nome + ' · ' + a.funcao;
      uiAgentes.selAgente.appendChild(o);
    });
    uiAgentes.selAgente.value = agenteEscolhido || '';
    if (!AGENTES_QUARTO.length) {
      var vazio = elAg('div', 'display:grid;gap:6px;font-size:12px',
        'Nenhuma IA cadastrada ainda. Os bonecos do quarto são somente as IAs que você cadastrar no Agentes Superior.');
      var cadastrar = elAg('button', CSS_BOTAO_AG, '+ Cadastrar IA');
      cadastrar.onclick = function () {
        try {
          if (window.parent && window.parent !== window)
            window.parent.postMessage(
              { tipo: 'hotel-agentes-cadastrar' }, '*');
          else anunciarQuarto('Abra pelo Agentes Superior para cadastrar uma IA.');
        } catch (e) {}
      };
      vazio.appendChild(cadastrar);
      trocarFilhos(uiAgentes.listaAgentes, [vazio]);
      return;
    }
    trocarFilhos(uiAgentes.listaAgentes, AGENTES_QUARTO.map(function (ag) {
        var presente = !!agentesPresentes[ag.id];
        var linha = elAg('div',
          'display:flex;gap:5px;align-items:center');
        var ponto = elAg('span',
          'width:10px;height:10px;border-radius:50%;flex:none;' +
          'background:' + (presente ? '#37d067' : '#b5b5b5'));
        var nome = elAg('span', 'flex:1;min-width:0;font-size:12px',
          ag.nome + ' · ' + ag.funcao);
        var chamar = elAg('button', CSS_BOTAO2_AG,
          presente ? 'Sumir' : 'Chamar');
        chamar.onclick = function () {
          agenteEscolhido = ag.id;
          if (presente) sumirAgente(ag.id); else chamarAgente(ag.id);
          atualizarPainelAgentes();
        };
        var seguir = elAg('button', CSS_BOTAO2_AG, 'Seguir');
        seguir.disabled = !presente;
        seguir.onclick = function () {
          seguirAvatar('agente', ag.id, ag.nome);
        };
        linha.appendChild(ponto); linha.appendChild(nome);
        linha.appendChild(chamar); linha.appendChild(seguir);
        return linha;
      }));
  }
  // Troca de quarto: o jogo recria motor.avatares so com o dono;
  // quem estava chamado volta a entrar, sem anunciar de novo.
  pedirCadastroAgentes();
  var ciclosCadastro = 0;
  setInterval(function () {
    montarUiAgentes();
    // v4.05: no APK (hotel.local, outra origem) o jogo nao alcanca
    // parent.contatosHotel e equipeHotel() voltava vazio: mencao @
    // nao completava nem chamava ninguem. A ponte expoe a lista que
    // ela ja recebeu do cadastro, sem inventar agente.
    try {
      var listaJogo = window.equipeHotel ? window.equipeHotel() : null;
      if (AGENTES_QUARTO.length && (!listaJogo || !listaJogo.length))
        window.equipeHotel = function () {
          return AGENTES_QUARTO.map(function (a) {
            return { id:a.id, nome:a.nome, funcao:a.funcao,
              figura:a.figura, online:a.online };
          });
        };
    } catch (e) {}
    // Cadastro/presenca da Sala muda fora do Hotel: pede de novo a
    // cada ~5s para aparelho/site nao ficarem com lista velha.
    if (!cadastroAgentesRecebido || ++ciclosCadastro >= 6) {
      ciclosCadastro = 0;
      pedirCadastroAgentes();
    }
    var m = motorQuarto();
    if (!m) return;
    if (m.sala !== salaMotorVista) {
      salaMotorVista = m.sala;
      ultimoMovelAgente = null;
      Object.keys(agentesPresentes).forEach(function (id) {
        if (m.avatares.indexOf(agentesPresentes[id]) < 0)
          delete agentesPresentes[id];
      });
      atualizarPainelAgentes();
    }
    // Todos os cadastrados ativos chamados nascem; se um falhou por
    // casa ocupada/motor ainda abrindo, tenta de novo sem trocar de
    // quarto. Sumir manual grava falso e nao e desfeito aqui.
    AGENTES_QUARTO.forEach(function (ag) {
      if (agentesChamados[ag.id] && !agentesPresentes[ag.id])
        chamarAgente(ag.id, { silencioso: true });
    });
    lembrarLugares(m);
    cuidarAgentesFora(m);
    // v4.09: repetido que nasceu por qualquer caminho (sync de
    // outro aparelho/aba, presenca velha) sai no ciclo seguinte.
    if (limparBonecosRepetidos(m)) atualizarBarraAgentes();
    contarMeusAgentes();
  }, 900);
  setInterval(atualizarBarraAgentes, 2500);
  document.addEventListener('pointerdown', function (ev) {
    // Arrastar a cena para de seguir; tocar na barra/painel nao.
    if (seguirAlvo && ev.target && ev.target.id === 'cena') {
      seguirAlvo = null;
      atualizarBarraAgentes();
    }
  }, true);
  // ===== v3.99: PROTOCOLO [QUARTO] DO @BAKEEND (construir.mjs) =====
  // Substitui as acoes simplificadas da v3.98 pelo protocolo dele:
  // o agente escreve [QUARTO] JSON, aqui confere com as regras da
  // sala (motor/sala.js, loja.js, wired.js, planta.js do jogo),
  // anda ate cada movel antes de mexer (aosPoucos), executa na
  // ordem, erro numa acao nao para o bloco, e devolve
  // [Resultado do hotel] + [Como o quarto ficou] para continuar,
  // ate 15 etapas. Movel sai do inventario do dono; faltante e
  // comprado automaticamente com saldo ilimitado (regra dele).
  // So constroi em quarto do dono; fora dele recusa total.
  var BC = window.BakeendConstruir || {};
  var modulosJogo = null;
  function carregarModulosJogo() {
    if (modulosJogo) return Promise.resolve(modulosJogo);
    return Promise.all([
      import('./motor/wired.js'), import('./motor/loja.js'),
      import('./motor/planta.js'), import('./motor/sala.js'),
      import('./motor/inventario.js'), import('./motor/mobi.js')
    ]).then(function (ms) {
      modulosJogo = { wired: ms[0], loja: ms[1], planta: ms[2],
        sala: ms[3], inventario: ms[4], mobi: ms[5] };
      return modulosJogo;
    }).catch(function () { return null; });
  }
  // motor.visual() e sincrono e devolve null enquanto o desenho
  // baixa (Mobi.abrir e promessa). O executor espera o desenho de
  // verdade; se o ambiente nao consegue baixar (site sem CORS do
  // CDN), devolve null e quem chama decide sem fingir que conferiu.
  function visualPronto(classe, mods) {
    var m = motorQuarto();
    var pronto = null;
    try { pronto = m && m.visual(classe); } catch (e) {}
    if (pronto) return Promise.resolve(pronto);
    if (!mods || !mods.mobi) return Promise.resolve(null);
    var limite = new Promise(function (r) {
      setTimeout(function () { r(null); }, 8000);
    });
    return Promise.race([
      mods.mobi.Mobi.abrir(classe).then(function (v) {
        try { if (m) m.visuais.set(classe, v); } catch (e) {}
        return v;
      }).catch(function () { return null; }),
      limite
    ]);
  }
  function ehDonoQuartoAtual() {
    var m = motorQuarto(); if (!m) return false;
    var d = m.sala.dados;
    return !d.publica && !d.remota;
  }
  function inventarioDono() {
    var estado = estadoSalvo() || {};
    estado.inventario = estado.inventario || {};
    return estado;
  }
  function gravarInventarioDono(estado) {
    estado._atualizadoEm = Date.now();
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
    catch (e) {}
    // A memoria do jogo ainda tem o inventario antigo: ate recarregar
    // o hotel, o salvamento da conta preserva este (ver /conta).
    try { localStorage.setItem('hotel-inventario-agente', '1'); }
    catch (e) {}
    sincronizarConta(estado);
  }
  function uuidMobi() {
    try { return crypto.randomUUID(); } catch (e) {}
    return 'ag-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 10);
  }
  function acharMovelQuarto(id, apelidos) {
    var m = motorQuarto(); if (!m || id == null) return null;
    id = String(id);
    if (apelidos && apelidos[id]) return apelidos[id];
    var lista = m.sala.dados.moveis;
    var exato = lista.find(function (x) { return x.idMobi === id; });
    if (exato) return exato;
    if (id.length >= 4) {
      var pref = lista.filter(function (x) {
        return x.idMobi && x.idMobi.indexOf(id) === 0 &&
          !x.temporario && m.sala.catalogo.has(x.classe);
      });
      if (pref.length === 1) return pref[0];
    }
    return null;
  }
  function ehComputadorInfo(info, classe) {
    return /computador|laptop|notebook|desktop|monitor|terminal|maquina de escrever|imac|\bpc\b/i
        .test((info && info.nome) || '') ||
      /computer|comp|laptop|notebook|desktop|monitor|terminal|pc|imac|macintosh|typewriter|typing|workstation|screen_pc|flatscreen_pc/i
        .test(classe || '');
  }
  function descreverSalaQuarto() {
    var m = motorQuarto(); if (!m) return 'Sem quarto aberto.';
    var s = m.sala, d = s.dados;
    var linhas = [];
    linhas.push('Quarto "' + (d.nome || '') + '"' +
      (d.desc ? ' (' + d.desc + ')' : '') + '. Piso ' +
      ((d.piso && d.piso.cor) || '') +
      (d.piso && d.piso.xadrez ? ' xadrez' : '') + ', parede ' +
      ((d.parede && d.parede.cor) || '') +
      (d.parede && d.parede.trama ? ' com trama' : '') + '.');
    var letras = 'ABCDEFGHIJKLMNOQRSTUVWYZabcdefghijklmnopqrstuvwyz';
    var emOrdem = d.moveis.slice().sort(function (a, b) {
      return forraQuarto(a) - forraQuarto(b);
    });
    var moveis = emOrdem.filter(function (x) { return !x.lado; });
    var letraDe = {};
    moveis.slice(0, BC.MAX_LISTA || 200).forEach(function (x, i) {
      letraDe[x.idMobi || i] = letras[i % letras.length];
    });
    var grade = [];
    for (var y = 0; y < s.fundo; y++) {
      var linha = '';
      for (var x = 0; x < s.largura; x++) {
        if (x === s.porta[0] && y === s.porta[1]) { linha += 'P'; continue; }
        var base = s.base(x, y);
        if (base === null) { linha += 'x'; continue; }
        var topo = s.em(x, y).slice(-1)[0];
        linha += topo ? (letraDe[topo.idMobi] || '#')
          : String(Math.min(9, base));
      }
      grade.push(linha);
    }
    linhas.push('Mapa (x vazio, P porta, letra móvel de cima, número altura do piso livre):');
    linhas = linhas.concat(grade);
    // Maiores areas livres: retangulos sem movel, sem encostar.
    var livres = [];
    var ocupadaMapa = function (cx, cy) {
      return s.base(cx, cy) === null ||
        (cx === s.porta[0] && cy === s.porta[1]) ||
        !s.em(cx, cy).every(forraQuarto);
    };
    for (var y0 = 0; y0 < s.fundo; y0++)
      for (var x0 = 0; x0 < s.largura; x0++) {
        if (ocupadaMapa(x0, y0)) continue;
        var larg = 0;
        while (x0 + larg < s.largura && !ocupadaMapa(x0 + larg, y0)) larg++;
        var alt = 1, okAlt = true;
        while (okAlt && y0 + alt < s.fundo) {
          for (var i2 = 0; i2 < larg; i2++)
            if (ocupadaMapa(x0 + i2, y0 + alt)) { okAlt = false; break; }
          if (okAlt) alt++;
        }
        if (larg * alt > 3) livres.push({ x: x0, y: y0, w: larg, h: alt,
          area: larg * alt });
      }
    livres.sort(function (a, b) { return b.area - a.area; });
    var escolhidas = [];
    livres.forEach(function (r) {
      if (escolhidas.length >= 4) return;
      var encosta = escolhidas.some(function (e) {
        return r.x <= e.x + e.w && e.x <= r.x + r.w &&
          r.y <= e.y + e.h && e.y <= r.y + r.h;
      });
      if (!encosta) escolhidas.push(r);
    });
    if (escolhidas.length)
      linhas.push('Maiores áreas livres: ' + escolhidas.map(function (r) {
        return r.w + 'x' + r.h + ' em ' + r.x + ',' + r.y;
      }).join('; ') + '.');
    var avisos = avisosQuarto();
    if (avisos.length) {
      linhas.push('Avisos:');
      avisos.forEach(function (a) { linhas.push('- ' + a); });
    }
    linhas.push('Móveis (' + d.moveis.length + '):');
    emOrdem.slice(0, BC.MAX_LISTA || 200).forEach(function (mv, i) {
      var info = s.catalogo.get(mv.classe) || {};
      var idCurto = String(mv.idMobi || '').slice(0, 8);
      var onde;
      if (mv.lado) onde = 'parede ' + mv.lado + ' casa ' +
        (mv.lado === 'e' ? mv.y : mv.x) + ' altura ' + (mv.altura || 0);
      else {
        var casas = s.casas(info, mv.x, mv.y, mv.dir || 0);
        var xs = casas.map(function (c) { return c[0]; });
        var ys = casas.map(function (c) { return c[1]; });
        var olha = { 0: '-y', 2: '+x', 4: '+y', 6: '-x' }[mv.dir] || '';
        onde = 'em ' + mv.x + ',' + mv.y + ' dir ' + (mv.dir || 0) +
          ', ocupa x ' + Math.min.apply(null, xs) + ' a ' +
          Math.max.apply(null, xs) + ', y ' + Math.min.apply(null, ys) +
          ' a ' + Math.max.apply(null, ys) +
          (olha ? ', olha para ' + olha : '') + ', z ' + mv.z;
      }
      var extra = '';
      if (mv.estado) extra += ' estado ' + mv.estado;
      if (mv.wired) {
        var w = Object.assign({}, mv.wired);
        var alvos = (w.ids || []).map(function (id) {
          return String(id).slice(0, 8);
        });
        delete w.ids; delete w.ids2; delete w.fotos;
        extra += ' wired ' + JSON.stringify(w) +
          (alvos.length ? ' alvos=[' + alvos.join(',') + ']' : '');
      }
      linhas.push((letraDe[mv.idMobi] || '·') + ' ' + idCurto + ' ' +
        mv.classe + ' "' + (info.nome || mv.classe) + '" ' + onde + extra);
    });
    if (d.moveis.length > (BC.MAX_LISTA || 200))
      linhas.push('… e mais ' + (d.moveis.length - (BC.MAX_LISTA || 200)) +
        ' que não aparecem aqui.');
    linhas.push('Créditos, duckets e diamantes ilimitados para todos. Não peça reposição de saldo.');
    return linhas.join('\n');
  }
  function avisosQuarto() {
    var m = motorQuarto(); if (!m) return [];
    var s = m.sala, avisos = [];
    var frente = [[s.porta[0] + 1, s.porta[1]], [s.porta[0], s.porta[1] + 1],
      [s.porta[0] - 1, s.porta[1]], [s.porta[0], s.porta[1] - 1]]
      .filter(function (c) { return s.base(c[0], c[1]) !== null; });
    if (frente.length && frente.every(function (c) {
      return !s.apoio(c[0], c[1]);
    })) avisos.push('a frente da porta está bloqueada');
    s.dados.moveis.forEach(function (mv) {
      if (mv.lado) return;
      var info = s.catalogo.get(mv.classe); if (!info) return;
      var nome = info.nome || mv.classe;
      if (ehComputadorInfo(info, mv.classe)) {
        var embaixo = s.em(mv.x, mv.y).filter(function (o) {
          return o !== mv && o.z < mv.z;
        });
        if (!embaixo.length)
          avisos.push(nome + ' está no chão; ponha em cima de uma mesa');
        else {
          var d = { 0: [0, -1], 2: [1, 0], 4: [0, 1], 6: [-1, 0] }[mv.dir];
          if (d) {
            var cx = mv.x + d[0], cy = mv.y + d[1];
            var mesa = embaixo[embaixo.length - 1];
            var casasMesa = s.casas(s.info(mesa), mesa.x, mesa.y, mesa.dir);
            while (casasMesa.some(function (c) {
              return c[0] === cx && c[1] === cy;
            })) { cx += d[0]; cy += d[1]; }
            var cadeira = s.em(cx, cy).some(function (o) {
              var oi = s.info(o);
              return oi && oi.senta &&
                o.dir === ((mv.dir + 4) % 8);
            });
            if (!cadeira)
              avisos.push(nome + ' sem cadeira virada para ele em ' +
                cx + ',' + cy + ' dir ' + ((mv.dir + 4) % 8));
          }
        }
      }
      if ((info.senta || info.deita) && s.emCima(mv))
        avisos.push(nome + ' está coberto e ninguém consegue usar');
      if (info.senta && [0, 2, 4, 6].indexOf(mv.dir) >= 0) {
        var dd = { 0: [0, -1], 2: [1, 0], 4: [0, 1], 6: [-1, 0] }[mv.dir];
        if (s.base(mv.x + dd[0], mv.y + dd[1]) === null)
          avisos.push(nome + ' está virado para a parede');
      }
    });
    return avisos;
  }
  // O mesmo texto de app-nativo/regras/convivencia.md.
  var convivencia = '';
  buscarDados('convivencia.md').then(function (r) { return r.text(); })
    .then(function (t) { convivencia = t.trim() + '\n\n'; })
    .catch(function (e) { console.warn('convivencia.md', e); });
  // Piso e tapete: da para por movel em cima.
  function forraQuarto(mv) {
    var info = motorQuarto().sala.catalogo.get(mv.classe);
    return !!(info && !mv.lado && info.pisa && info.altura <= .1);
  }
  function contextoQuartoAgente() {
    if (!motorQuarto()) return 'Sem quarto aberto no Hotel Aurora.';
    if (!ehDonoQuartoAtual()) return BC.CONTEXTO_NAO_DONO;
    return BC.CONTEXTO_DONO + '\n\n' + convivencia + descreverSalaQuarto();
  }
  function descreverMovelBusca(info, estado, mods) {
    var partes = [info.classe, info.nome || info.classe,
      info.cat || ''];
    partes.push((info.x || 1) + 'x' + (info.y || 1) +
      ' altura ' + (info.altura || 0));
    var visual = null;
    try { visual = motorQuarto().visual(info.classe); } catch (e) {}
    if (visual && visual.direcoes)
      partes.push('dir ' + visual.direcoes.join('/'));
    if (visual && visual.estados)
      partes.push('estados ' + visual.estados.slice(0, 12).join('/'));
    var marcas = [];
    if (info.parede) marcas.push('de parede');
    if (info.senta) marcas.push('senta');
    if (info.deita) marcas.push('deita');
    if (info.pisa) marcas.push('pisa em cima');
    if (info.empilha) marcas.push('aceita coisas em cima');
    if (info.cat === 'teleport') marcas.push('vem em par');
    if (marcas.length) partes.push(marcas.join(', '));
    var inv = (estado.inventario || {})[info.classe];
    if (inv && inv.n) partes.push('tem ' + inv.n + ' no inventário');
    var peca = mods && mods.wired.pecaDe(info.classe);
    if (peca && peca.campos) {
      var campos = peca.campos.filter(function (c) { return c.nome; })
        .map(function (c) {
          return c.nome + ': ' + (c.titulo || c.nome) + ' ' + (c.t || '');
        });
      if (campos.length) partes.push('campos: ' + campos.join('; '));
      if (peca.mobis) partes.push('usa alvos');
      if (peca.mobis2) partes.push('usa alvos2');
    }
    return partes.join(' | ');
  }
  function motivoNaoCabe(info, x, y, dir, menos) {
    var m = motorQuarto(), s = m.sala;
    var casas = s.casas(info, x, y, dir);
    for (var i = 0; i < casas.length; i++) {
      var cx = casas[i][0], cy = casas[i][1];
      if (s.base(cx, cy) === null) return 'fora do piso';
      if (cx === s.porta[0] && cy === s.porta[1]) return 'é a porta';
      if (s.degraus[cy] && s.degraus[cy][cx]) return 'é degrau';
      var topo = s.em(cx, cy, menos).slice(-1)[0];
      if (topo && !(s.info(topo).empilha || s.info(topo).pisa))
        return 'já está "' + nomeMovel(topo) + '" (' +
          String(topo.idMobi || '').slice(0, 8) + ')';
      if (m.ocupada(cx, cy) && !(info.pisa || info.senta || info.deita))
        return 'há alguém';
    }
    return 'alturas diferentes ou pilha alta';
  }
  function tirarDoInventarioOuComprar(classe, mods) {
    var estado = inventarioDono();
    var inv = estado.inventario;
    var par = null;
    if (inv[classe] && inv[classe].n > 0) {
      if (inv[classe].pares && inv[classe].pares.length)
        par = inv[classe].pares[0];
      if (mods) mods.inventario.tirar(inv, classe);
      else if (--inv[classe].n <= 0) delete inv[classe];
    } else {
      // Compra automatica com saldo ilimitado (regra do @Bakeend):
      // entra no inventario e sai para o quarto; teleporte vem em par.
      var info = motorQuarto().sala.catalogo.get(classe);
      if (info && info.cat === 'teleport') {
        estado.pares = (estado.pares || 0) + 1;
        par = estado.pares;
        if (mods) mods.inventario.guardar(inv, classe, 1, [par]);
      }
    }
    gravarInventarioDono(estado);
    return par;
  }
  function devolverAoInventario(mv, mods) {
    var estado = inventarioDono();
    if (mods) mods.inventario.guardar(estado.inventario, mv.classe, 1,
      mv.par == null ? [] : [mv.par]);
    else {
      var atual = estado.inventario[mv.classe] || { n: 0, novos: 0 };
      atual.n++; atual.novos = (atual.novos || 0) + 1;
      estado.inventario[mv.classe] = atual;
    }
    gravarInventarioDono(estado);
  }
  function validarCampoWired(campo, valor) {
    var t = campo.t;
    if (t === 'regua' || t === 'numero') {
      if (typeof valor !== 'number' || isNaN(valor)) return 'precisa ser número';
      if (campo.min != null && valor < campo.min) return 'abaixo do mínimo ' + campo.min;
      if (campo.max != null && valor > campo.max) return 'acima do máximo ' + campo.max;
    } else if (t === 'opcao' || t === 'escolha') {
      var itens = (campo.itens || []).map(function (i) {
        return Array.isArray(i) ? i[0] : i;
      });
      if (itens.length && itens.indexOf(valor) < 0)
        return 'opção fora da lista';
    } else if (t === 'varias') {
      if (!Array.isArray(valor)) return 'precisa ser lista';
    } else if (t === 'caixa') {
      if (typeof valor !== 'boolean') return 'precisa ser true ou false';
    } else if (t === 'texto' || t === 'quem') {
      if (typeof valor !== 'string') return 'precisa ser texto';
      var max = t === 'quem' ? 18 : (campo.max || 1000);
      if (valor.length > max) return 'texto passa de ' + max;
    } else if (t === 'linhas') {
      if (String(valor).length > 1000) return 'passa de 1000';
    } else if (t === 'cor') {
      if (!/^#[0-9a-fA-F]{6}$/.test(String(valor))) return 'cor precisa ser #rrggbb';
    } else if (t === 'data') {
      if (valor && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(valor)))
        return 'data precisa ser AAAA-MM-DDTHH:MM ou vazia';
    } else if (t === 'faixa') {
      if (!Array.isArray(valor) || valor.length !== 2) return 'faixa precisa ser [de, até]';
    } else if (t === 'area') {
      if (!Array.isArray(valor) || valor.length !== 4 ||
          valor.some(function (v) { return !Number.isInteger(v); }))
        return 'área precisa de 4 inteiros';
    } else if (t === 'vizinhos') {
      if (!Array.isArray(valor) || valor.length > 25) return 'vizinhos até 25';
    } else if (t === 'lista') {
      if (!Array.isArray(valor) || valor.length > 64) return 'lista até 64';
    }
    return null;
  }
  // O ritmo da obra e do hotel, nao do agente: a mesma conta de
  // construir.mjs e servidor.mjs (meio segundo por casa, um segundo
  // por acao, ate 16 casas). Vale mesmo se o boneco nao achar caminho.
  var PASSO_OBRA = 500, vezesObra = {};
  function demoraObra(de, para) {
    return Math.min(16, Math.max(Math.abs(de[0] - para[0]),
      Math.abs(de[1] - para[1])) || 0) * PASSO_OBRA;
  }
  function esperarVezObra(id, ir, destino) {
    var agora = Date.now(), antes = vezesObra[id];
    var comeca = Math.max(agora,
      antes ? antes.livre + demoraObra(antes.em, ir) : 0);
    vezesObra[id] = { em: destino, livre: comeca +
      Math.max(2 * PASSO_OBRA, demoraObra(ir, destino)) };
    return new Promise(function (ok) { setTimeout(ok, comeca - agora); });
  }
  // Executa um bloco [QUARTO] andando ate cada movel antes.
  function executarBlocoQuarto(texto, agenteId) {
    var ag = agentePorId(agenteId || agenteEscolhido);
    if (!ag) return Promise.resolve({ ok: false,
      resultado: 'Nenhuma IA cadastrada ainda. Cadastre uma IA no Agentes Superior para ela agir no quarto.' });
    var m = motorQuarto();
    if (!m) return Promise.resolve({ ok: false,
      resultado: 'Sem quarto aberto no Hotel Aurora.' });
    if (!ehDonoQuartoAtual())
      return Promise.resolve({ ok: false, resultado: BC.CONTEXTO_NAO_DONO });
    var extraido = BC.extrairBlocos(texto);
    if (!extraido.achou)
      return Promise.resolve({ ok: true, semBloco: true,
        fala: extraido.fala, resultado: '' });
    if (extraido.erro)
      return Promise.resolve({ ok: false, fala: extraido.fala,
        resultado: extraido.erro });
    return carregarModulosJogo().then(function (mods) {
      var apelidos = {}, linhas = [], mexeu = false;
      // Para ao lado do movel, nunca em cima da casa que ele vai ocupar.
      var andarAte = function (casa, info, dir) {
        if (!casa) return Promise.resolve();
        if (!agentesPresentes[ag.id])
          chamarAgente(ag.id, { silencioso: true });
        capaceteAgente(ag.id, { ligado: true });
        var a = agentesPresentes[ag.id], s = m.sala;
        if (!a) return Promise.resolve();
        var casas = info && !info.parede
          ? s.casas(info, casa[0], casa[1], dir || 0) : [casa];
        var dentro = function (x, y) {
          return casas.some(function (c) { return c[0] === x && c[1] === y; });
        };
        var vagas = [];
        casas.forEach(function (c) {
          for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
            var x = c[0] + i, y = c[1] + j, p = s.apoio(x, y);
            if (!dentro(x, y) && p && p.base === 'std' && !m.ocupada(x, y, a))
              vagas.push([x, y]);
          }
        });
        var longe = function (c) {
          return Math.abs(c[0] - a.casa[0]) + Math.abs(c[1] - a.casa[1]);
        };
        var vaga = vagas.sort(function (p, q) { return longe(p) - longe(q); })
          .find(function (c) { return !longe(c) || s.caminho(a.casa, c).length; });
        if (!vaga) return Promise.resolve();
        return andarAgente(ag.id, vaga, { silencioso: true })
          .catch(function () {});
      };
      var casaDaAcao = function (a) {
        if (a.op === 'colocar' && a.parede)
          return a.parede === 'e' ? [1, a.casa] : [a.casa, 1];
        if (a.op === 'colocar') return [a.x, a.y];
        var mv = acharMovelQuarto(a.id, apelidos);
        if (mv) return mv.lado
          ? (mv.lado === 'e' ? [1, mv.y] : [mv.x, 1]) : [mv.x, mv.y];
        return null;
      };
      var acoes = extraido.acoes;
      var executar = function (i) {
        if (i >= acoes.length) return Promise.resolve();
        // Recolher tudo e guardar um por um, de cima para baixo.
        if (acoes[i] && acoes[i].op === 'guardar' && acoes[i].id === 'tudo') {
          var todos = m.sala.dados.moveis.filter(function (x) {
            return !x.temporario;
          }).sort(function (p, q) { return (q.z || 0) - (p.z || 0); });
          acoes.splice.apply(acoes, [i, 1].concat(todos.map(function (x) {
            x.idMobi = x.idMobi || uuidMobi();
            return { op: 'guardar', id: x.idMobi };
          })));
          return executar(i);
        }
        var a = acoes[i] || {}, n = i + 1;
        var casa = ['colocar', 'mover', 'estado', 'guardar',
          'configurar'].indexOf(a.op) >= 0 ? casaDaAcao(a) : null;
        var destino = casa && a.op === 'mover'
          ? [a.x != null ? a.x : casa[0], a.y != null ? a.y : casa[1]] : casa;
        var mv = casa && a.op !== 'colocar' && acharMovelQuarto(a.id, apelidos);
        var info = mv ? m.sala.info(mv) : m.sala.catalogo.get(a.classe);
        var dir = mv ? mv.dir : a.dir;
        return andarAte(casa, info, dir).then(function () {
          return casa && esperarVezObra(ag.id, casa, destino);
        }).then(function () {
          return executarAcaoQuarto(a, apelidos, mods, ag);
        }).then(function (r) {
          if (r.mexeu) mexeu = true;
          linhas.push(n + '. ' + a.op + ': ' + r.texto);
          // Vai junto com o movel que esta arrastando.
          if (a.op === 'mover')
            return andarAte(destino, info, a.dir != null ? a.dir : dir);
        }, function (e) {
          linhas.push(n + '. ' + a.op + ': ERRO, ' +
            (e && e.recusa ? e.message : 'falha do hotel nesta ação'));
        }).then(function () { return executar(i + 1); });
      };
      return executar(0).then(function () {
        m.assentar();
        persistirSalaAgentes();
        sincronizarAgentes({ tipo: 'quarto-bloco', agente: ag.id,
          moveis: copiaMovel(m.sala.dados.moveis),
          dadosSala: { nome: m.sala.dados.nome,
            desc: m.sala.dados.desc, piso: m.sala.dados.piso,
            parede: m.sala.dados.parede,
            pisoXadrez: m.sala.dados.pisoXadrez,
            paredeTrama: m.sala.dados.paredeTrama } });
        registrarAcaoAgente('quarto', ag.nome + ' executou bloco ' +
          '[QUARTO] com ' + extraido.acoes.length + ' ação(ões)', ag);
        var resultado = '[Resultado do hotel]\n' + linhas.join('\n');
        if (mexeu)
          resultado += '\n\n[Como o quarto ficou]\n' +
            descreverSalaQuarto();
        resultado += '\n\nContinue com outro bloco [QUARTO] ou, se terminou, responda sem bloco contando o que fez.';
        return { ok: true, fala: extraido.fala, resultado: resultado,
          mexeu: mexeu };
      });
    });
  }
  function recusa(msg) { var e = new Error(msg); e.recusa = true; return e; }
  function executarAcaoQuarto(a, apelidos, mods, ag) {
    var m = motorQuarto(), s = m.sala, d = s.dados;
    if (!a || typeof a !== 'object' || !a.op)
      throw recusa('ação sem "op"');
    if (a.op === 'buscar') {
      var termos = BC.simples(a.texto).split(/\s+/).filter(Boolean);
      var estado = inventarioDono();
      var achados = [];
      s.catalogo.forEach(function (info) {
        if (mods && !mods.loja.ehVendido(info)) return;
        var chave = BC.simples([info.nome, info.classe, info.desc,
          info.linha].join(' '));
        if (!termos.every(function (t) { return chave.indexOf(t) >= 0; }))
          return;
        var nomeClasse = BC.simples(info.nome + ' ' + info.classe);
        achados.push({ info: info,
          primeiro: termos.every(function (t) {
            return nomeClasse.indexOf(t) >= 0;
          }) ? 0 : 1 });
      });
      achados.sort(function (p, q) { return p.primeiro - q.primeiro; });
      var de = Math.max(0, a.de || 0);
      var pagina = achados.slice(de, de + (BC.POR_BUSCA || 25));
      if (!pagina.length) return { texto: 'nada encontrado para "' +
        (a.texto || '') + '"' };
      // Espera o desenho da pagina (dir/estados reais). Se nenhum
      // desenho baixa neste ambiente (site sem CORS do CDN), lista
      // mesmo assim sem dir/estados, sem fingir que conferiu; se
      // alguns baixam, os sem desenho somem, como no original.
      return Promise.all(pagina.map(function (p) {
        return visualPronto(p.info.classe, mods);
      })).then(function (visuais) {
        var algum = visuais.some(Boolean);
        var mostrar = pagina.filter(function (p, i) {
          return !algum || visuais[i];
        });
        return { texto: achados.length + ' resultado(s), mostrando ' +
          (de + 1) + '-' + (de + mostrar.length) + ':\n' +
          mostrar.map(function (p) {
            return descreverMovelBusca(p.info, estado, mods);
          }).join('\n') };
      });
    }
    if (a.op === 'colocar') {
      var info = s.catalogo.get(a.classe);
      if (!info || (mods && !mods.loja.ehVendido(info)))
        throw recusa('a classe "' + a.classe +
          '" não existe; procure com "buscar"');
      return visualPronto(a.classe, mods).then(function (visual2) {
      // Sem desenho baixado neste ambiente (site sem CORS do CDN)
      // ainda coloca pela regra da sala, com direcoes padrao e
      // aviso no resultado; no aplicativo o desenho baixa e as
      // direcoes/estados reais sao conferidos.
      var mv;
      if (a.parede) {
        if (a.parede !== 'e' && a.parede !== 'd')
          throw recusa('parede precisa ser "e" ou "d"');
        var trecho = s.paredes().find(function (p) {
          return p.lado === a.parede &&
            (a.parede === 'e' ? p.y : p.x) === a.casa;
        });
        if (!trecho)
          throw recusa('não há parede "' + a.parede + '" na casa ' + a.casa);
        var altura = a.altura != null ? a.altura
          : (trecho.porta ? 95 : 60);
        var minAlt = trecho.porta ? (BC.ALTURA_PORTA || 84) : 0;
        if (!(altura >= minAlt && altura <= (BC.PAREDE || 115)))
          throw recusa('altura precisa ficar entre ' + minAlt + ' e 115');
        var ordem = Math.max.apply(null, [0].concat(
          d.moveis.map(function (x) { return x.ordem || 0; }))) + 1;
        mv = { idMobi: uuidMobi(), classe: a.classe,
          x: trecho.x, y: trecho.y, z: 0,
          dir: a.parede === 'e' ? 2 : 4, estado: a.estado || 0,
          lado: a.parede, altura: altura, ordem: ordem };
      } else {
        if (!Number.isInteger(a.x) || !Number.isInteger(a.y))
          throw recusa('x e y inteiros são obrigatórios');
        var dirs = (visual2 && visual2.direcoes) || [0, 2, 4, 6];
        var dir = a.dir;
        if (dir == null) dir = dirs.indexOf(2) >= 0 ? 2 : dirs[0];
        if (dirs.length === 1) dir = dirs[0];
        else if (dirs.indexOf(dir) < 0)
          throw recusa('este móvel só tem as direções ' + dirs.join('/'));
        var estadoMv = a.estado || 0;
        if (visual2 && visual2.estados &&
            visual2.estados.indexOf(estadoMv) < 0)
          throw recusa('este móvel só tem os estados ' +
            visual2.estados.slice(0, 12).join('/'));
        var z = s.encaixe(info, a.x, a.y, dir, null,
          function (x, y) { return m.ocupada(x, y); });
        if (z === null)
          throw recusa('não cabe em ' + a.x + ',' + a.y + ': ' +
            motivoNaoCabe(info, a.x, a.y, dir, null));
        mv = { idMobi: uuidMobi(), classe: a.classe, x: a.x, y: a.y,
          z: z, dir: dir, estado: estadoMv };
      }
      var par = tirarDoInventarioOuComprar(a.classe, mods);
      if (par != null) mv.par = par;
      d.moveis.push(mv);
      if (a.apelido) apelidos[a.apelido] = mv;
      ultimoMovelAgente = mv;
      return { mexeu: true, texto: 'colocou ' + (info.nome || a.classe) +
        ' (' + String(mv.idMobi).slice(0, 8) + ')' +
        (mv.lado ? ' na parede ' + mv.lado + ' casa ' + a.casa
          : ' em ' + mv.x + ',' + mv.y + ' dir ' + mv.dir) +
        (visual2 ? '' : ' (desenho não baixou neste ambiente; ' +
          'confira no aplicativo)') };
      });
    }
    if (a.op === 'mover') {
      var alvo = acharMovelQuarto(a.id, apelidos);
      if (!alvo) throw recusa('não achei o móvel "' + a.id + '" no quarto');
      if (alvo.lado) {
        var parede = a.parede || alvo.lado;
        var casa = a.casa != null ? a.casa
          : (parede === 'e' ? alvo.y : alvo.x);
        var trecho2 = s.paredes().find(function (p) {
          return p.lado === parede &&
            (parede === 'e' ? p.y : p.x) === casa;
        });
        if (!trecho2)
          throw recusa('não há parede "' + parede + '" na casa ' + casa);
        var altura2 = a.altura != null ? a.altura : (alvo.altura || 60);
        if (!(altura2 >= 0 && altura2 <= 115))
          throw recusa('altura precisa ficar entre 0 e 115');
        alvo.lado = parede; alvo.x = trecho2.x; alvo.y = trecho2.y;
        alvo.altura = altura2; alvo.dir = parede === 'e' ? 2 : 4;
        return { mexeu: true, texto: 'moveu ' + nomeMovel(alvo) +
          ' para a parede ' + parede + ' casa ' + casa };
      }
      var infoM = s.info(alvo);
      var nx = a.x != null ? a.x : alvo.x;
      var ny = a.y != null ? a.y : alvo.y;
      var ndir = a.dir != null ? a.dir : alvo.dir;
      if (!Number.isInteger(nx) || !Number.isInteger(ny))
        throw recusa('x e y inteiros são obrigatórios');
      // O que esta em cima vai junto (com troca dx/dy ao girar 90).
      var emCima = d.moveis.filter(function (o) {
        return o !== alvo && !o.lado && o.z > alvo.z &&
          s.casas(infoM, alvo.x, alvo.y, alvo.dir).some(function (c) {
            return s.casas(s.info(o), o.x, o.y, o.dir).some(function (k) {
              return k[0] === c[0] && k[1] === c[1];
            });
          }) && o.z >= s.topo(alvo) - 0.001;
      });
      var grupo = [alvo].concat(emCima);
      var girou90 = ((ndir - alvo.dir) % 4 + 4) % 4 === 2;
      var destinos = grupo.map(function (o) {
        var dx = o.x - alvo.x, dy = o.y - alvo.y;
        if (girou90) { var tmp = dx; dx = dy; dy = tmp; }
        return { o: o, x: nx + dx, y: ny + dy,
          dir: o === alvo ? ndir : (o.dir + (ndir - alvo.dir) + 8) % 8,
          dz: o.z - alvo.z };
      });
      var zBase = s.encaixe(infoM, nx, ny, ndir, grupo,
        function (x, y) { return m.ocupada(x, y); });
      if (zBase === null) {
        if (emCima.length && (infoM.pisa || infoM.cat === 'rug'))
          throw recusa('tire primeiro o que está em cima');
        throw recusa('não cabe em ' + nx + ',' + ny + ': ' +
          motivoNaoCabe(infoM, nx, ny, ndir, grupo));
      }
      var ms = Math.max(250, demoraObra([alvo.x, alvo.y], [nx, ny]));
      destinos.forEach(function (dst) {
        m.deslizar(dst.o, [dst.o.x, dst.o.y, dst.o.z], ms, 0);
        dst.o.x = dst.x; dst.o.y = dst.y; dst.o.dir = dst.dir;
        dst.o.z = zBase + dst.dz;
      });
      ultimoMovelAgente = alvo;
      return { mexeu: true, texto: 'moveu ' + nomeMovel(alvo) +
        ' para ' + nx + ',' + ny + ' dir ' + ndir +
        (emCima.length ? ' (levou ' + emCima.length + ' em cima junto)' : '') };
    }
    if (a.op === 'estado') {
      var alvoE = acharMovelQuarto(a.id, apelidos);
      if (!alvoE) throw recusa('não achei o móvel "' + a.id + '" no quarto');
      if (/^wf_(trg|cnd|act|xtra|slc|var)_/.test(alvoE.classe) ||
          s.info(alvoE).cat === 'teleport')
        throw recusa('este móvel não muda de estado assim');
      return visualPronto(alvoE.classe, mods).then(function (visE) {
        if (visE && visE.estados && visE.estados.indexOf(a.estado) < 0)
          throw recusa('este móvel só tem os estados ' +
            visE.estados.slice(0, 12).join('/'));
        if (!visE && a.estado)
          throw recusa('não consegui baixar o desenho para conferir ' +
            'os estados deste móvel neste ambiente');
        alvoE.estado = a.estado;
        return { mexeu: true, texto: nomeMovel(alvoE) +
          ' agora está no estado ' + a.estado };
      });
    }
    if (a.op === 'guardar') {
      var alvoG = acharMovelQuarto(a.id, apelidos);
      if (!alvoG) throw recusa('não achei o móvel "' + a.id + '" no quarto');
      if ((alvoG.bau && alvoG.bau.itens && alvoG.bau.itens.length) ||
          (alvoG.presente && alvoG.presente.item) ||
          alvoG.moedas)
        throw recusa('"' + nomeMovel(alvoG) +
          '" tem coisas dentro; o dono precisa esvaziar antes');
      if (!alvoG.lado && s.emCima(alvoG))
        throw recusa('tire primeiro o que está em cima de ' +
          nomeMovel(alvoG));
      d.moveis = d.moveis.filter(function (x) { return x !== alvoG; });
      devolverAoInventario(alvoG, mods);
      if (ultimoMovelAgente === alvoG) ultimoMovelAgente = null;
      return { mexeu: true, texto: 'guardou ' + nomeMovel(alvoG) +
        ' no inventário do dono' };
    }
    if (a.op === 'sala') {
      var mudou = [];
      if (a.nome != null) {
        if (!String(a.nome).trim() || String(a.nome).length > 60)
          throw recusa('nome da sala precisa ter de 1 a 60 caracteres');
        d.nome = String(a.nome); mudou.push('nome');
      }
      if (a.desc != null) {
        if (String(a.desc).length > 160)
          throw recusa('desc passa de 160 caracteres');
        d.desc = String(a.desc); mudou.push('desc');
      }
      if (a.piso != null) {
        if (!/^#[0-9a-fA-F]{6}$/.test(a.piso))
          throw recusa('piso precisa ser cor #rrggbb');
        d.piso = Object.assign({}, d.piso, { cor: a.piso });
        mudou.push('piso');
      }
      if (typeof a.xadrez === 'boolean') {
        d.piso = Object.assign({}, d.piso, { xadrez: a.xadrez });
        mudou.push('xadrez');
      }
      if (a.parede != null) {
        if (!/^#[0-9a-fA-F]{6}$/.test(a.parede))
          throw recusa('parede precisa ser cor #rrggbb');
        d.parede = Object.assign({}, d.parede, { cor: a.parede });
        mudou.push('parede');
      }
      if (typeof a.trama === 'boolean') {
        d.parede = Object.assign({}, d.parede, { trama: a.trama });
        mudou.push('trama');
      }
      if (!mudou.length) throw recusa('nada para mudar na sala');
      return { mexeu: true, texto: 'sala atualizada: ' + mudou.join(', ') };
    }
    if (a.op === 'planta') {
      var novaPlanta = a.planta;
      if (typeof novaPlanta === 'string') {
        if (!mods || !mods.sala.PLANTAS[novaPlanta])
          throw recusa('planta desconhecida; prontas: ' +
            (mods ? Object.keys(mods.sala.PLANTAS).join(', ') : ''));
      } else if (novaPlanta && typeof novaPlanta === 'object') {
        if (!Array.isArray(novaPlanta.porta) ||
            novaPlanta.porta.some(function (v) {
              return !Number.isInteger(v);
            }))
          throw recusa('porta precisa ser [x, y] inteiros');
        if (novaPlanta.dirEntrada != null &&
            [0, 2, 4, 6].indexOf(novaPlanta.dirEntrada) < 0)
          throw recusa('dirEntrada só pode ser 0, 2, 4 ou 6');
        if (novaPlanta.alturaParede != null &&
            !(novaPlanta.alturaParede >= 0 &&
              novaPlanta.alturaParede <= 10))
          throw recusa('alturaParede precisa ficar entre 0 e 10');
        var v = mods && mods.planta.validarPlanta(novaPlanta);
        if (v && !v.ok) throw recusa(v.erro);
      } else throw recusa('planta precisa ser nome pronto ou objeto');
      var antigos = d.moveis.slice().sort(function (p, q) {
        return (p.z || 0) - (q.z || 0);
      });
      d.planta = novaPlanta;
      // Recria as regras da sala com a planta nova e reencaixa.
      var SalaNova = mods && mods.sala.Sala;
      if (SalaNova) m.sala = new SalaNova(d, s.catalogo);
      s = m.sala;
      var fora = [];
      d.moveis = [];
      antigos.forEach(function (mv3) {
        if (mv3.lado || !s.catalogo.has(mv3.classe)) {
          d.moveis.push(mv3); return;
        }
        var z3 = s.encaixe(s.info(mv3), mv3.x, mv3.y, mv3.dir, null,
          function () { return false; });
        if (z3 === null) { fora.push(mv3); return; }
        mv3.z = z3; d.moveis.push(mv3);
      });
      fora.forEach(function (mv4) { devolverAoInventario(mv4, mods); });
      return { mexeu: true, texto: 'planta trocada' +
        (fora.length ? '; ' + fora.length +
          ' móvel(is) não couberam e foram para o inventário' : '') };
    }
    if (a.op === 'configurar') {
      var caixa = acharMovelQuarto(a.id, apelidos);
      if (!caixa) throw recusa('não achei o móvel "' + a.id + '" no quarto');
      if (!/^wf_(trg|cnd|act|xtra|slc|var)_/.test(caixa.classe))
        throw recusa('só as caixas WIRED têm configuração');
      var peca = mods && mods.wired.pecaDe(caixa.classe);
      var campos = (peca && peca.campos) || [];
      var porNome = {};
      campos.forEach(function (c) { if (c.nome) porNome[c.nome] = c; });
      var wiredNovo = Object.assign({}, caixa.wired || {});
      var dadosW = a.wired || {};
      Object.keys(dadosW).forEach(function (k) {
        if (k === 'atraso') {
          if (!(dadosW[k] >= 0 && dadosW[k] <= 10))
            throw recusa('atraso precisa ficar entre 0 e 10 segundos');
          wiredNovo[k] = dadosW[k]; return;
        }
        if (k === 'fonte') {
          if (['escolhidos', 'gatilho', 'seletor', 'sinal', 'todos']
              .indexOf(dadosW[k]) < 0) throw recusa('fonte inválida');
          wiredNovo[k] = dadosW[k]; return;
        }
        if (k === 'fonteHabbo') {
          if (['gatilho', 'seletor', 'sinal', 'todos']
              .indexOf(dadosW[k]) < 0) throw recusa('fonteHabbo inválida');
          wiredNovo[k] = dadosW[k]; return;
        }
        var campo = porNome[k];
        if (!campo)
          throw recusa('campo "' + k + '" não existe nesta caixa; campos: ' +
            Object.keys(porNome).join(', '));
        var erroCampo = validarCampoWired(campo, dadosW[k]);
        if (erroCampo) throw recusa('campo "' + k + '": ' + erroCampo);
        var valorCampo = dadosW[k];
        // Campo de variavel/lista de variaveis guarda idWired da
        // caixa alvo (motor/wired.js acharVariavel), nao o id curto
        // que o agente conhece: resolve apelido/idMobi aqui.
        var resolverVar = function (v) {
          if (typeof v !== 'string' || !v) return v;
          var alvoVar = acharMovelQuarto(v, apelidos);
          if (alvoVar && /^wf_var_/.test(alvoVar.classe)) {
            if (!alvoVar.idWired) alvoVar.idWired = uuidMobi();
            return alvoVar.idWired;
          }
          return v;
        };
        if (campo.t === 'lista' && Array.isArray(valorCampo))
          valorCampo = valorCampo.map(resolverVar);
        else if (/variavel/i.test(k) || campo.t === 'variavel')
          valorCampo = resolverVar(valorCampo);
        wiredNovo[k] = valorCampo;
      });
      var ligarAlvos = function (lista, chave) {
        if (!lista) return;
        if (!Array.isArray(lista) || lista.length > (BC.MAX_ALVOS || 5))
          throw recusa(chave + ' aceita no máximo 5 alvos');
        wiredNovo[chave] = lista.map(function (idAlvo) {
          var alvoW = acharMovelQuarto(idAlvo, apelidos);
          if (!alvoW)
            throw recusa('não achei o alvo "' + idAlvo + '" no quarto');
          var ehCaixa = /^wf_(trg|cnd|act|xtra|slc|var)_/
            .test(alvoW.classe);
          if (peca && peca.caixas ? !ehCaixa
              : (ehCaixa || alvoW.lado))
            throw recusa('alvo "' + idAlvo + '" não serve para esta caixa');
          if (!alvoW.idWired) alvoW.idWired = uuidMobi();
          return alvoW.idWired;
        });
      };
      ligarAlvos(a.alvos, 'ids');
      ligarAlvos(a.alvos2, 'ids2');
      if (peca && peca.foto && wiredNovo.ids) {
        wiredNovo.fotos = {};
        wiredNovo.ids.forEach(function (idW) {
          var alvoF = d.moveis.find(function (x) {
            return x.idWired === idW;
          });
          if (alvoF) wiredNovo.fotos[idW] = {
            estado: alvoF.estado || 0, dir: alvoF.dir,
            x: alvoF.x, y: alvoF.y, z: alvoF.z };
        });
      }
      if (!caixa.idWired) caixa.idWired = uuidMobi();
      caixa.wired = wiredNovo;
      caixa.estado = 0;
      return { mexeu: true, texto: 'configurou ' + nomeMovel(caixa) +
        (a.alvos ? ' com ' + a.alvos.length + ' alvo(s)' : '') };
    }
    throw recusa('não conheço a ação "' + a.op +
      '"; use buscar, colocar, mover, estado, guardar, sala, planta, configurar');
  }
  // Pedidos do aplicativo (pai) e do chat do jogo.
  window.addEventListener('message', function (ev) {
    // v4.05: no APK o pai roda em file:// (origem "null") e o hotel
    // em https://hotel.local: exigir a mesma origem rejeitava o
    // cadastro inteiro e nenhum boneco novo nascia no Lobby. A
    // conferencia forte e a fonte ser a janela pai.
    var origemPaiOk = ev.origin === location.origin ||
      ev.origin === 'null' ||
      ev.origin === 'https://crystian239.github.io';
    if (ev.source !== parent || !origemPaiOk) return;
    var d = ev.data || {};
    if (d.tipo === 'hotel-agentes-cadastro') {
      // v4.15: papel de quem esta no aplicativo pai (dono ou
      // convidado). E ele que destranca girar/mover/guardar nas
      // salas publicas; sem papel, publica continua trancada.
      if (d.papel) {
        window.__hotelPapel = d.papel;
        try { dispatchEvent(new CustomEvent('hotel-papel')); } catch (e) {}
      }
      definirAgentesCadastrados(d.agentes || []);
    } else if (d.tipo === 'hotel-agente-resposta') {
      // v4.07: resposta real do provedor (ou aviso honesto sem
      // chave) aparece no balao do boneco, em partes legiveis.
      var agResp = agentePorId(d.agenteId) || AGENTES_QUARTO.find(
        function (a) {
          return semAcentoAg(a.nome) === semAcentoAg(d.nome || ''); });
      if (agResp && d.texto) {
        chamarAgente(agResp.id, { silencioso: true });
        var partesResp = String(d.texto).match(/[\s\S]{1,280}/g) || [];
        partesResp.slice(0, 3).forEach(function (parte, i) {
          setTimeout(function () {
            falaAgente(agResp, parte.trim() +
              (i === 2 && partesResp.length > 3
                ? ' (continua na Sala da Equipe)' : ''));
          }, i * 1600);
        });
      }
    } else if (d.tipo === 'hotel-quarto-contexto') {
      try {
        ev.source.postMessage({ tipo: 'hotel-quarto-contexto-resposta',
          id: d.id, contexto: contextoQuartoAgente() }, '*');
      } catch (e) {}
    } else if (d.tipo === 'hotel-quarto-executar') {
      executarBlocoQuarto(d.texto || '', d.agente).then(function (r) {
        try {
          ev.source.postMessage({ tipo: 'hotel-quarto-resultado',
            id: d.id, ok: r.ok, semBloco: !!r.semBloco,
            fala: r.fala || '', resultado: r.resultado || '' }, '*');
        } catch (e) {}
      });
    }
  });

  // Alguém vai ao quadro da sala; com chefe, volta e dá o recado ao lado dele.
  function olharQuadro(id, chefeId, texto) {
    var m = motorQuarto(), ag = agentePorId(id);
    var eu = m && ag && chamarAgente(id, { silencioso: true });
    if (!eu) return Promise.resolve();
    noAviso[id] = noAviso[chefeId || id] = true;
    var ir = function (x, y) {
      var casa = casaLivrePerto(x, y, eu, 3);
      return casa ? andarAgente(id, casa, { silencioso: true }) : Promise.resolve();
    };
    var quadro = m.sala.dados.moveis.find(function (mv) {
      var info = m.sala.catalogo.get(mv.classe);
      return info && !mv.lado && /notice_?board|bulletin|cork_?board|pin_?board|white_?board|quadro (de (recados|avisos|tarefas)|branco)|mural de|lousa/i
        .test(mv.classe + ' ' + (info.nome || ''));
    });
    return Promise.resolve(quadro && ir(quadro.x, quadro.y).then(function () {
      return new Promise(function (ok) { setTimeout(ok, 1200); });
    })).then(function () {
      if (!chefeId || motorQuarto() !== m) return;
      var chefe = chamarAgente(chefeId, { silencioso: true });
      return Promise.resolve(chefe && esperarParado(chefe).then(function () {
        return ir(chefe.casa[0], chefe.casa[1]);
      })).then(function () {
        falaAgente(ag, texto, true, true);
        var lider = agentePorId(chefeId);
        if (lider) return new Promise(function (ok) {
          setTimeout(function () {
            if (motorQuarto() === m) falaAgente(lider, 'Tudo bem, ' + ag.nome + '! Obrigado, vou ler agora.', true, true);
            ok();
          }, 1800);
        });
      });
    }).finally(function () { delete noAviso[id]; delete noAviso[chefeId]; });
  }

  window.agentesQuarto = {
    chamar: chamarAgente, sumir: sumirAgente, andar: andarAgente,
    construir: construirMovel, mover: moverMovelAgente,
    girar: girarMovelAgente, guardar: guardarMovelAgente,
    wired: abrirWiredAgente, foto: fotoQuartoAgente,
    capacete: capaceteAgente, pc: estacaoPcAgente,
    reuniao: reuniaoQuarto, comando: executarComandoAgente,
    olharQuadro: olharQuadro, escolherAcaoLivre: escolherAcaoLivre,
    viverAcaoLivre: viverAcaoLivre,
    quarto: executarBlocoQuarto, contextoQuarto: contextoQuartoAgente,
    descreverSala: descreverSalaQuarto,
    definirAgentesCadastrados: definirAgentesCadastrados
  };
  Object.defineProperty(window.agentesQuarto, 'agentes', {
    get: function () { return AGENTES_QUARTO.slice(); } });

})();
