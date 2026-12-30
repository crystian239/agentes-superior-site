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
      '#fala select#modo{flex:none;width:76px;max-width:76px}' +
      '#fala select#destino{flex:0 1 110px;min-width:0}' +
      '#fala input{flex:1 1 0;min-width:40px}' +
      '#fala button[type=submit]{display:block;flex:none;' +
      'padding:4px 8px;font-size:12px}' +
      '[data-painel=historico]{width:40px;min-width:40px;' +
      'max-width:40px;height:44px;padding:0;flex:none;overflow:hidden}' +
      '[data-painel=historico] :is(img,canvas){max-width:36px;' +
      'max-height:40px;object-fit:contain}' +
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
      '[data-painel=historico]{width:34px;min-width:34px;max-width:34px}' +
      '[data-painel=historico] :is(img,canvas){max-width:31px}' +
      '#fala select#modo{width:66px;max-width:66px;font-size:11px;' +
      'padding:4px 2px}' +
      '#fala button[type=submit]{padding:4px 6px;font-size:11px}}';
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
          furni[base] = CDN + '/derived/furni/' + m.rev + '/' + base + '/' + base + '.nitro';
          var icone = m.classe.replace('*', '_') + '_icon.png';
          icones[icone] = CDN + '/images.habbo.com/dcr/hof_furni/' + m.rev + '/' + icone;
        });
        Object.keys(figura.revisoes).forEach(function (lib) {
          roupas[lib] = CDN + '/derived/clothing/' + lib + '/' + figura.revisoes[lib] + '/' + lib + '.nitro';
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
          // Icone de botao nao precisa CORS (nao entra na foto da
          // camera) e o CDN nao manda a permissao: pedir CORS aqui
          // derrubava o desenho e sobrava o texto de reserva.
          if (valor.indexOf('/assets/icones/') !== 0) {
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
    var e = estadoSalvo() || {};
    return (e.nome && e.nome !== 'Dono') ? e.nome
      : 'Dono-' + meuId.slice(2, 6);
  }
  var ws = null, wsRef = 0, wsPronto = false, filaWs = [];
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
        Object.keys(leaves).forEach(function (k) { delete c.presenca[k]; });
        if (c.aoPresenca) c.aoPresenca();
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
    wsEnviar({ topic: topico, event: 'phx_join', ref: String(++wsRef),
      payload: { config: { broadcast: { self: false },
        presence: { key: meuId } } } });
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
    wsEnviar({ topic: topico, event: 'presence', ref: String(++wsRef),
      payload: { type: 'presence', event: 'track', payload: dados } });
  }

  var salaAtual = null, topicoSala = null, fonteChat = null;
  var minhaChave = 'chave-' + meuId;
  var pessoasSala = {};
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

  function aoEventoSala(evento, d) {
    if (d.deId === meuId) return;
    if (evento === 'fala') {
      if (d.para && d.para !== meuId) return;
      entregar({ modo: d.modo || 'falar', texto: d.texto, nome: d.nome,
        de: d.deId, para: d.para ? meuNome() : undefined,
        x: d.x, y: d.y });
    } else if (evento === 'agentes-quarto') aplicarRemotoAgentes(d);
    else if (evento === 'avatar') entregar({ avatar: d.avatar });
    else if (evento === 'salaEvento') entregar({ salaEvento: d.ev });
    else if (evento === 'interacao') entregar({ interacao: d });
    else if (evento === 'wiredSync') entregar({ wiredSync: d });
    else if (evento === 'troca') {
      if (d.a.id === meuId || d.b.id === meuId) {
        trocas[d.id] = d; entregar({ troca: d });
      }
    } else if (evento === 'troca-acao') aplicarAcaoTroca(d, true);
  }
  function aoPresencaSala() {
    var c = canais[topicoSala]; if (!c) return;
    pessoasSala = {};
    Object.keys(c.presenca).forEach(function (id) {
      var p = c.presenca[id];
      pessoasSala[id] = { id: id, nome: p.nome || id,
        avatar: p.avatar || {} };
    });
    listaPessoas();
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
    pessoasSala[meuId] = avatar;
    topicoSala = canal('hotel-sala-' + salaAtual, aoEventoSala,
      aoPresencaSala);
    var self = this;
    setTimeout(function () {
      if (fonteChat !== self) return;
      entregar({ chave: minhaChave, id: meuId });
      marcarPresenca(topicoSala,
        { nome: meuNome(), avatar: avatar, sala: salaAtual });
      marcarPresenca(topicoGeral,
        { nome: meuNome(), sala: salaAtual });
      listaPessoas();
      entregarHistorico(); // v3.96: amizades/DMs guardados
    }, 350);
  };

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
    salasRedeCache[copia.id] = copia;
    return sondarPersistencia().then(function (modo) {
      if (modo === 'tabelas')
        return rpc('hotel_salvar_sala', { p_id: copia.id,
          p_dono_id: meuId, p_nome: copia.nome || 'Sala',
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
    // Vendi: credito (preco menos taxa de 1%) entra no proximo salvar.
    var taxa = Math.max(1, Math.ceil((d.preco || 0) * 0.01));
    creditarPendente(Math.max(0, (d.preco || 0) - taxa));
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
  function enviarPedidoAgente(tipo, texto, lugar) {
    var pedido = { id: 'ag-' + Date.now().toString(36) + '-' +
        Math.random().toString(36).slice(2, 8),
      deId: meuId, deNome: meuNome(),
      tipo: String(tipo || 'agente').slice(0, 40),
      texto: String(texto || '').slice(0, 1000),
      lugar: lugar || null, sala: salaAtual || '',
      status: 'pendente', criadoEm: Date.now() };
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
                criadoEm: Date.parse(e.criado_em) || 0 };
            });
          }).catch(function () { return []; });
        });
      if (modo === 'storage') return storageLerPasta('eventos/');
      return [];
    }).then(function (lista) {
      var limite = Date.now() - 2 * 3600000;
      return (lista || []).filter(function (e) {
        return e && (e.criadoEm || 0) > limite;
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
      var fala = { deId: meuId, nome: meuNome(), modo: corpo.modo,
        texto: String(corpo.texto || '').slice(0, 500),
        para: corpo.para, x: corpo.x, y: corpo.y };
      // v3.98: :agente ... e comando dos bonecos no quarto (ver
      // secao Agentes no quarto): executa aqui e nao vira fala.
      var comandoAgente = fala.texto.trim().match(/^:agentes?\b\s*(.*)$/i);
      if (comandoAgente) {
        executarComandoAgente(comandoAgente[1] || '');
        return respostaJson({ ok: true });
      }
      // v3.97: @nome na fala chama o agente da equipe (tarefa na
      // Sala). A fala continua aparecendo na sala, como sempre.
      if (/^@\S+/.test(fala.texto.trim()))
        enviarPedidoAgente('@' + fala.texto.trim().slice(1)
          .split(/\s+/)[0], fala.texto.trim(),
          [fala.x, fala.y]);
      if (topicoSala) difundir(topicoSala, 'fala', fala);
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
        var av = Object.assign({}, corpo); delete av.chave;
        pessoasSala[meuId] = av;
        if (topicoSala) {
          difundir(topicoSala, 'avatar',
            { deId: meuId, avatar: Object.assign({ id: meuId,
              nome: meuNome() }, av) });
          marcarPresenca(topicoSala,
            { nome: meuNome(), avatar: av, sala: salaAtual });
        }
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/interacao' && metodo === 'POST') {
      if (topicoSala) difundir(topicoSala, 'interacao',
        { deId: meuId, deNome: meuNome(), paraId: corpo.para,
          tipo: corpo.tipo, item: corpo.item });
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
    if (rota === '/amizade' && metodo === 'POST') {
      difundir(topicoGeral, 'amizade',
        { acao: corpo.acao, de: meuNome(), paraNome: corpo.para });
      persistirAmizade(corpo.acao, corpo.para);
      return respostaJson({ ok: true });
    }
    if (rota === '/mensagens' && metodo === 'POST') {
      var textoDm = String(corpo.texto || '').slice(0, 500);
      difundir(topicoGeral, 'dm',
        { de: meuNome(), paraNome: corpo.para,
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
        var preco = Math.max(1, Math.floor(+corpo.preco || 0));
        var oferta = { id: 'of-' + Date.now().toString(36) + '-' +
            Math.random().toString(36).slice(2, 8),
          classe: String(corpo.classe || ''), nome: corpo.nome ||
            corpo.classe, preco: preco, vendedor: meuNome(),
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
              { erro: 'Só o vendedor cancela o anúncio.' }, 403);
          if (corpo.acao === 'comprar_mercado' && minha)
            return respostaJson(
              { erro: 'Você não pode comprar o próprio anúncio.' },
              400);
          var carteira = carteiraDe(estadoEco);
          if (corpo.acao === 'comprar_mercado' &&
              carteira.creditos < alvo.preco)
            return respostaJson(
              { erro: 'Saldo insuficiente de créditos.' }, 400);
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
              { erro: 'Habbo Club inativo.' }, 400);
          var hoje = new Date().toDateString();
          if (est2._bonusHcDia === hoje)
            return respostaJson(
              { erro: 'Bônus de hoje já resgatado.' }, 400);
          est2._bonusHcDia = hoje;
          est2.moedas.creditos = (est2.moedas.creditos || 0) + 50;
        } else if (corpo.tipo === 'hc') {
          if ((est2.moedas.creditos || 0) < 50)
            return respostaJson({ erro: 'Saldo insuficiente.' }, 400);
          est2.moedas.creditos -= 50;
          est2.hcAte = Math.max(agora, est2.hcAte || 0) + trintaDias;
        } else if (corpo.tipo === 'bc') {
          if ((est2.moedas.creditos || 0) < 30)
            return respostaJson({ erro: 'Saldo insuficiente.' }, 400);
          est2.moedas.creditos -= 30;
          if ((est2.bcAte || 0) > agora) {
            est2.bcAte += trintaDias;
            est2.bcLimite = (est2.bcLimite || 250) + 250;
          } else {
            est2.bcAte = agora + trintaDias;
            est2.bcUsados = 0; est2.bcLimite = 250;
          }
        } else return respostaJson({ erro: 'Clube desconhecido.' },
          400);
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
          { erro: 'Destinatário offline.' }, 404);
        difundir(topicoGeral, 'presente', { paraNome: corpo.para,
          de: meuNome(), classe: corpo.classe });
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
          minutos: corpo.minutos || 5, sala: corpo.sala,
          deNome: meuNome() });
      }
      return respostaJson({ ok: true });
    }
    if (rota === '/agente' && metodo === 'POST') {
      if (!String(corpo.texto || '').trim())
        return respostaJson({ erro: 'Pedido vazio.' }, 400);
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
      var evento = { id: 'ev-' + Date.now().toString(36) + '-' +
          Math.random().toString(36).slice(2, 8),
        salaId: corpo.salaId, salaNome: corpo.salaNome,
        titulo: String(corpo.titulo || '').slice(0, 60),
        desc: String(corpo.desc || '').slice(0, 160),
        categoria: corpo.categoria || 'Festas', dono: meuNome(),
        minutos: corpo.minutos || 60, criadoEm: Date.now() };
      return sondarPersistencia().then(function (modo) {
        if (modo === 'tabelas')
          return rpc('hotel_promover_evento', { p_id: evento.id,
            p_sala_id: evento.salaId, p_sala_nome: evento.salaNome,
            p_titulo: evento.titulo, p_descricao: evento.desc,
            p_categoria: evento.categoria, p_dono: evento.dono,
            p_de_id: meuId, p_minutos: evento.minutos });
        if (modo === 'storage')
          return storageGravar('eventos/' + evento.id + '.json',
            evento);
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
      if (!chaveVar) return respostaJson({ erro: 'sem chave' }, 400);
      var arquivoVar = 'wired-var/' +
        encodeURIComponent(String(chaveVar).slice(0, 120)) + '.json';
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
          return respostaJson({ valor: valor });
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
      }).then(function () { return respostaJson({ ok: true }); });
    }
    if (rota === '/construir') {
      // Nenhum codigo do jogo chama esta rota; sem equivalente
      // honesto fora do servidor Node dele.
      return Promise.reject(new TypeError(
        'Recurso do servidor Node ainda nao ligado'));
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
  var AGENTES_QUARTO = [
    { id: 'muse', nome: 'Muse Principal', funcao: 'Gerente',
      cor: '#2e9e4f', corFigura: 84,
      // menino, cabelo castanho cacheado, roupa verde
      figura: 'hd-180-10.hr-893-45.ch-255-84.lg-280-110.sh-305-62' },
    { id: 'programador', nome: 'Programador', funcao: 'Programação',
      cor: '#2f6fd0', corFigura: 82,
      // menina, cabelo preto longo, roupa azul
      figura: 'hd-600-10.hr-515-61.ch-630-82.lg-710-110.sh-735-62' },
    { id: 'revisor', nome: 'Revisor', funcao: 'Revisão',
      cor: '#d9a400', corFigura: 93,
      // menino, cabelo loiro, roupa amarela
      figura: 'hd-180-10.hr-100-35.ch-255-93.lg-280-82.sh-305-62' },
    { id: 'testador', nome: 'Testador', funcao: 'Testes',
      cor: '#a04fd0', corFigura: 72,
      // menina, cabelo vermelho longo, roupa roxa/rosa
      figura: 'hd-600-10.hr-520-48.ch-630-76.lg-710-72.sh-735-62' },
    { id: 'visual', nome: 'Visual', funcao: 'Visual e arte',
      cor: '#7b3fd4', corFigura: 76,
      // menino, cabelo branco, roupa roxa
      figura: 'hd-180-10.hr-110-49.ch-255-76.lg-280-110.sh-305-92' },
    { id: 'gemini', nome: 'Gemini', funcao: 'Pesquisa e apoio',
      cor: '#5b8def', corFigura: 75,
      figura: 'hd-185-10.hr-130-42.ch-255-75.lg-280-82.sh-305-62' }
  ];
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
  } catch (e) { agentesChamados = {}; }
  if (!Object.keys(agentesChamados).length)
    AGENTES_QUARTO.forEach(function (a) { agentesChamados[a.id] = true; });
  var registroAgentes = [];
  try {
    registroAgentes = JSON.parse(localStorage.getItem(
      'hotel-agentes-registro') || '[]');
  } catch (e) { registroAgentes = []; }
  var ultimoMovelAgente = null;
  var seguirAlvo = null; // {tipo:'agente'|'pessoa', id, nome}
  var agenteEscolhido = 'muse';
  var salaMotorVista = null;
  var reuniaoRodando = false;

  function agentePorId(id) {
    return AGENTES_QUARTO.find(function (a) { return a.id === id; }) ||
      AGENTES_QUARTO[0];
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
    difundir(topicoSala, 'agentes-quarto', Object.assign(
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
  function falaAgente(ag, texto, sincronizar) {
    var a = agentesPresentes[ag.id];
    if (a) a.fala = Math.min(4, .6 + texto.length * .06);
    entregar({ modo: 'falar', texto: texto, nome: ag.nome,
      de: 'agente-' + ag.id,
      x: a ? a.casa[0] : undefined, y: a ? a.casa[1] : undefined });
    if (sincronizar !== false)
      sincronizarAgentes({ tipo: 'fala', agente: ag.id, texto: texto,
        casa: a ? a.casa.slice() : null });
  }
  function criarAvatarAgente(ag, casa) {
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
    agentesPresentes[ag.id] = a;
    try { m.figurino.carregar(ag.figura); } catch (e) {}
    return a;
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
    if (!m) {
      if (!opts.remoto)
        anunciarQuarto('Entre num quarto primeiro para chamar ' +
          ag.nome + '.');
      return null;
    }
    var existente = agentesPresentes[id];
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
    var casa = (opts.casa && m.sala.apoio(opts.casa[0], opts.casa[1]) &&
        !m.ocupada(opts.casa[0], opts.casa[1]))
      ? opts.casa : casaLivrePerto(perto[0] + desvio[0],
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
    var ag = agentePorId(id);
    var m = motorQuarto();
    if (!m) { anunciarQuarto('Entre num quarto primeiro.'); return; }
    if (!agentesPresentes[id]) chamarAgente(id, { silencioso: true });
    var pc = m.sala.dados.moveis.find(ehComputador);
    if (!pc) {
      anunciarQuarto('Não há computador no quarto; ' + ag.nome +
        ' vai colocar um.');
      pc = construirMovel('computer_flatscreen', id);
      if (!pc) return;
    }
    // Cadeira ao lado do PC: senta nela; sem cadeira, fica em pe.
    var cadeira = null;
    m.sala.dados.moveis.forEach(function (x) {
      var info = m.sala.catalogo.get(x.classe);
      if (info && info.senta &&
          Math.abs(x.x - pc.x) + Math.abs(x.y - pc.y) <= 2)
        cadeira = x;
    });
    var destino = cadeira ? [cadeira.x, cadeira.y]
      : casaLivrePerto(pc.x + 1, pc.y, agentesPresentes[id], 3);
    andarAgente(id, destino, { silencioso: true }).then(function (ok) {
      var a = agentesPresentes[id];
      if (!ok || !a) return; // andar ja anunciou a falha
      var dx = Math.sign(pc.x - a.casa[0]),
        dy = Math.sign(pc.y - a.casa[1]);
      a.dir = [[7, 0, 1], [6, a.dir, 2], [5, 4, 3]][dy + 1][dx + 1];
      a.fala = 2;
      registrarAcaoAgente('pc', ag.nome + ' foi para a estação PC (' +
        nomeMovel(pc) + ')', ag);
      if (a.base === 'sit') {
        anunciarQuarto(ag.nome + ' sentou na estação PC.');
        falaAgente(ag, 'Sentado no PC, trabalhando em ' +
          ag.funcao.toLowerCase() + '.');
      } else {
        anunciarQuarto(ag.nome + ' está em pé junto ao PC ' +
          '(sem cadeira livre ao lado).');
        falaAgente(ag, 'Estou no PC, em pé mesmo. ' +
          'Uma cadeira ao lado ajudaria!');
      }
    });
  }

  // ---- Reuniao no quarto
  function opiniaoAgente(ag, pauta) {
    var p = pauta || 'o próximo passo';
    var textos = {
      muse: 'Minha opinião sobre "' + p + '": a gente decide o ' +
        'essencial agora, divide por função e eu acompanho até entregar.',
      programador: 'Sobre "' + p + '": dá para fazer; eu começo pela ' +
        'parte que destrava o resto e deixo o caminho pronto.',
      revisor: 'Sobre "' + p + '": antes de aprovar, confiro se está ' +
        'completo e se nada aprovado foi mexido sem pedir.',
      testador: 'Sobre "' + p + '": só considero pronto depois de ' +
        'testar no aparelho, do jeito que o dono usa.',
      visual: 'Sobre "' + p + '": cuido para ficar bonito e legível ' +
        'na tela pequena, sem tampar o quarto.',
      gemini: 'Sobre "' + p + '": pesquisei o caminho mais curto; ' +
        'apoio a equipe com o que faltar de informação.'
    };
    return textos[ag.id] || textos.muse;
  }
  function reuniaoQuarto(pauta) {
    pauta = String(pauta || '').trim() || 'o próximo passo da equipe';
    var m = motorQuarto();
    if (!m) { anunciarQuarto('Entre num quarto primeiro.'); return; }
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
      anunciarQuarto('Nenhum agente conseguiu entrar para a reunião.');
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
      var opinioes = [];
      var fila = Promise.resolve();
      presentes.forEach(function (ag) {
        fila = fila.then(function () {
          var texto = opiniaoAgente(ag, pauta);
          opinioes.push({ agente: ag.nome, funcao: ag.funcao,
            texto: texto });
          falaAgente(ag, texto);
          return new Promise(function (r) { setTimeout(r, 2600); });
        });
      });
      return fila.then(function () {
        var conclusao = 'Conclusão da reunião sobre "' + pauta +
          '": cada um cuida da sua parte (' +
          presentes.map(function (a) { return a.nome; }).join(', ') +
          '), o Gerente acompanha e só anuncia depois de feito e ' +
          'testado.';
        falaAgente(agentePorId('muse'), conclusao);
        registrarAcaoAgente('reuniao', 'Reunião sobre "' + pauta +
          '" com ' + presentes.length + ' agentes',
          agentePorId('muse'));
        try {
          if (window.parent && window.parent !== window)
            window.parent.postMessage({ tipo: 'hotel-reuniao-quarto',
              pauta: pauta, opinioes: opinioes, conclusao: conclusao,
              sala: salaAtual || '', em: Date.now() }, '*');
        } catch (e) {}
        anunciarQuarto('Reunião concluída e registrada. ' +
          'A conclusão foi enviada para o aplicativo.');
        reuniaoRodando = false;
      });
    }).catch(function () { reuniaoRodando = false; });
  }

  // ---- Outro cliente aplicou: replica sem eco nem anuncio local
  function aplicarRemotoAgentes(d) {
    if (!d || d.deId === meuId) return;
    var ag = agentePorId(d.agente || 'muse');
    if (d.tipo === 'chamar') chamarAgente(ag.id,
      { remoto: true, casa: d.casa });
    else if (d.tipo === 'sumir') sumirAgente(ag.id, { remoto: true });
    else if (d.tipo === 'andar') andarAgente(ag.id, d.destino,
      { remoto: true, silencioso: true });
    else if (d.tipo === 'fala') {
      if (!agentesPresentes[ag.id])
        chamarAgente(ag.id, { remoto: true, casa: d.casa });
      falaAgente(ag, d.texto || '', false);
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
    atualizarBarraAgentes();
  }

  // ---- Comandos do chat: :agente ...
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
      construirMovel(arg || 'chair_plasto', agId);
    else if (cmd === 'mover') moverMovelAgente(movelAlvo(), agId);
    else if (cmd === 'girar') girarMovelAgente(movelAlvo(), agId);
    else if (cmd === 'guardar' || cmd === 'recolher')
      guardarMovelAgente(movelAlvo(), agId);
    else if (cmd === 'wired') abrirWiredAgente(arg || null, agId);
    else if (cmd === 'foto') fotoQuartoAgente(agId);
    else if (cmd === 'reuniao') reuniaoQuarto(arg);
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
    AGENTES_QUARTO.forEach(function (a) {
      var o = document.createElement('option');
      o.value = a.id; o.textContent = a.nome + ' · ' + a.funcao;
      selAgente.appendChild(o);
    });
    selAgente.value = agenteEscolhido;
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
      listaAgentes: listaAgentes, alvoInfo: alvoInfo,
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
    var lista = uiAgentes.lista;
    lista.innerHTML='';
    Object.keys(pessoasSala).forEach(function (id) {
      var p = pessoasSala[id];
      var nome = id === meuId ? meuNome() : (p.nome || 'Visitante');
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
    if (uiAgentes.selAgente.value !== agenteEscolhido)
      uiAgentes.selAgente.value = agenteEscolhido;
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
  setInterval(function () {
    montarUiAgentes();
    var m = motorQuarto();
    if (!m) return;
    if (m.sala !== salaMotorVista) {
      salaMotorVista = m.sala;
      ultimoMovelAgente = null;
      Object.keys(agentesPresentes).forEach(function (id) {
        if (m.avatares.indexOf(agentesPresentes[id]) < 0)
          delete agentesPresentes[id];
      });
      AGENTES_QUARTO.forEach(function (ag) {
        if (agentesChamados[ag.id] && !agentesPresentes[ag.id])
          chamarAgente(ag.id, { silencioso: true });
      });
      atualizarPainelAgentes();
    }
  }, 900);
  setInterval(atualizarBarraAgentes, 2500);
  document.addEventListener('pointerdown', function (ev) {
    // Arrastar a cena para de seguir; tocar na barra/painel nao.
    if (seguirAlvo && ev.target && ev.target.id === 'cena') {
      seguirAlvo = null;
      atualizarBarraAgentes();
    }
  }, true);
  window.agentesQuarto = {
    chamar: chamarAgente, sumir: sumirAgente, andar: andarAgente,
    construir: construirMovel, mover: moverMovelAgente,
    girar: girarMovelAgente, guardar: guardarMovelAgente,
    wired: abrirWiredAgente, foto: fotoQuartoAgente,
    capacete: capaceteAgente, pc: estacaoPcAgente,
    reuniao: reuniaoQuarto, comando: executarComandoAgente,
    agentes: AGENTES_QUARTO
  };

})();
