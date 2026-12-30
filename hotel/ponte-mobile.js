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
                '). Tente de novo no navegador.' }, '*');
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
      var local = mapa[arquivo] || mapa[chave] || null;
      if (!local) return null;
      // Site: sprites iniciais vao no proprio site (o CDN nao libera
      // leitura pelo navegador); o resto tenta o CDN como no app.
      var nomeLocal = (pasta === 'roupas' ? chave + '.nitro' : arquivo);
      return fetchOriginal('sprites/' + nomeLocal, {method:'HEAD'}).then(function(r){
        return r.ok ? 'sprites/' + nomeLocal : local;
      }).catch(function(){ return local; });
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
  // Limites honestos: sem tabela nova no banco, salas de outros e
  // economia/mercado entre jogadores nao persistem no servidor
  // (progresso segue no aparelho); agentes @nome/Kanban do app
  // Windows seguem fora. SQL pronto em api/hotel-servidor.sql.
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
  }, null);

  function aoEventoSala(evento, d) {
    if (d.deId === meuId) return;
    if (evento === 'fala') {
      if (d.para && d.para !== meuId) return;
      entregar({ modo: d.modo || 'falar', texto: d.texto, nome: d.nome,
        de: d.deId, para: d.para ? meuNome() : undefined,
        x: d.x, y: d.y });
    } else if (evento === 'avatar') entregar({ avatar: d.avatar });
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
    } else if (d.acao === 'aceitar') { eu.aceito = !eu.aceito; eu.confirmado = false; }
    else if (d.acao === 'confirmar') {
      if (!t.a.aceito || !t.b.aceito) return null;
      eu.confirmado = true;
      if (t.a.confirmado && t.b.confirmado) t.concluida = true;
    }
    difundir(topicoSala, 'troca', t);
    entregar({ troca: t });
    if (t.concluida || t.cancelada) delete trocas[t.id];
    return t;
  }

  var fetchPonte = window.fetch;
  window.fetch = function (entrada, opcoes) {
    var url = typeof entrada === 'string' ? entrada
      : (entrada && entrada.url) || '';
    var caminho = url.replace(/^https?:\/\/[^/]+/, '');
    var rota = caminho.split('?')[0];
    var metodo = ((opcoes && opcoes.method) || 'GET').toUpperCase();
    var corpo = {};
    try { corpo = JSON.parse((opcoes && opcoes.body) || '{}'); } catch (e) {}
    if (rota === '/chat' && metodo === 'POST') {
      var fala = { deId: meuId, nome: meuNome(), modo: corpo.modo,
        texto: String(corpo.texto || '').slice(0, 500),
        para: corpo.para, x: corpo.x, y: corpo.y };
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
      return respostaJson({ ok: true });
    }
    if (rota === '/mensagens' && metodo === 'POST') {
      difundir(topicoGeral, 'dm',
        { de: meuNome(), paraNome: corpo.para,
          texto: String(corpo.texto || '').slice(0, 500),
          hora: Date.now() });
      return respostaJson({ ok: true });
    }
    if (rota === '/salas' && metodo === 'GET') {
      var q2 = new URLSearchParams(caminho.split('?')[1] || '');
      if (q2.get('id'))
        return respostaJson({ sala: salasRedeCache[q2.get('id')] || null });
      return respostaJson({ salas: Object.values(salasRedeCache) });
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
        salasRedeCache[corpo.sala.id] = corpo.sala;
        try { localStorage.setItem('hotel-superior-salas-rede',
          JSON.stringify(salasRedeCache)); } catch (e) {}
        difundir(topicoGeral, 'sala-salva', { sala: corpo.sala });
        return respostaJson({ ok: true, id: corpo.sala.id });
      }
      if (corpo.acao === 'excluir') {
        delete salasRedeCache[corpo.salaId];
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
    if (rota === '/economia' || rota === '/eventos' ||
        rota === '/moderacao' || rota === '/agente' ||
        rota === '/construir' || rota === '/wired-var' ||
        rota === '/salas-acesso') {
      // Sem tabela/servidor Node: recusa honesta, jogo segue local.
      return Promise.reject(new TypeError(
        'Recurso do servidor Node ainda nao ligado'));
    }
    return fetchPonte(entrada, opcoes);
  };
  wsConectar();

})();
