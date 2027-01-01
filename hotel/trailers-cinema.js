/* Telão de trailers do Cinema Aurora.
   Sistema antigo do cinema (v3.53), trazido para a tela do
   Cinema Aurora no Hotel: 19 trailers oficiais incorporados do
   YouTube, dos canais dos estúdios, nas categorias Marvel, DC,
   Avatar, Terror, Aventura, Era do Gelo e Misturado.
   Nada é baixado nem guardado no aparelho: o vídeo toca direto
   do YouTube, com a marca e os controles dele.
   Como no sistema antigo: começa sem som (autoplay mudo é o que
   o Android aceita), o botão grande "Tocar trailer com som"
   libera o som no toque, um trailer atrás do outro, e sair da
   sala pausa o telão sem vazar som para os outros cômodos. */
(function () {
  'use strict';
  if (window.__trailersCinemaAurora) return;
  window.__trailersCinemaAurora = true;

  var CATEGORIAS = [
    { id: 'marvel', nome: 'Marvel', icone: '🦸', trailers: [
      { id: 'TcMBFSGVi1c', titulo: 'Vingadores: Ultimato', canal: 'Marvel Entertainment' },
      { id: 'JfVOs4VSpmA', titulo: 'Homem-Aranha: Sem Volta Para Casa', canal: 'Sony Pictures' },
      { id: '73_1biulkYk', titulo: 'Deadpool & Wolverine', canal: 'Marvel Entertainment' },
      { id: 'u3V5KDHRQvk', titulo: 'Guardiões da Galáxia Vol. 3', canal: 'Marvel Entertainment' } ] },
    { id: 'dc', nome: 'DC', icone: '🦇', trailers: [
      { id: 'mqqft2x_Aa4', titulo: 'Batman', canal: 'Warner Bros.' },
      { id: 'Ox8ZLF6cGM0', titulo: 'Superman', canal: 'DC' },
      { id: 'zAGVQLHvwOY', titulo: 'Coringa', canal: 'Warner Bros.' } ] },
    { id: 'avatar', nome: 'Avatar', icone: '🌊', trailers: [
      { id: 'd9MyW72ELq0', titulo: 'Avatar: O Caminho da Água', canal: 'Avatar' },
      { id: '5PSNL1qE6VY', titulo: 'Avatar', canal: '20th Century Studios' } ] },
    { id: 'terror', nome: 'Terror', icone: '👻', trailers: [
      { id: 'FnCdOQsX5kc', titulo: 'It: A Coisa', canal: 'Warner Bros.' },
      { id: 'bMgfsdYoEEo', titulo: 'Invocação do Mal: O Último Ritual', canal: 'Warner Bros.' },
      { id: 'WR7cc5t7tv8', titulo: 'Um Lugar Silencioso', canal: 'Paramount Pictures' } ] },
    { id: 'aventura', nome: 'Aventura', icone: '🗺️', trailers: [
      { id: '2QKg5SZ_35I', titulo: 'Jumanji: Bem-Vindo à Selva', canal: 'Sony Pictures' },
      { id: 'RFinNxS5KN4', titulo: 'Jurassic World', canal: 'Universal Pictures' },
      { id: 'eQfMbSe7F2g', titulo: 'Indiana Jones e a Relíquia do Destino', canal: 'Lucasfilm' },
      { id: 'Way9Dexny3w', titulo: 'Duna: Parte Dois', canal: 'Warner Bros.' } ] },
    { id: 'era-do-gelo', nome: 'Era do Gelo', icone: '🦣', trailers: [
      { id: 'e67Qtn_3hkc', titulo: 'A Era do Gelo: Ponto de Ebulição', canal: 'Disney' },
      { id: 'Ohq6NmKMja8', titulo: 'A Era do Gelo: O Big Bang', canal: '20th Century Studios' },
      { id: '6CR1QzHmoWs', titulo: 'A Era do Gelo: O Big Bang (trailer 1)', canal: '20th Century Studios' } ] }
  ];
  function misturados() {
    var filas = CATEGORIAS.map(function (c) { return c.trailers.slice(); });
    var saida = [], restam = true;
    while (restam) {
      restam = false;
      filas.forEach(function (fila) {
        var t = fila.shift();
        if (t) { saida.push(t); restam = true; }
      });
    }
    return saida;
  }
  function categoria(id) {
    if (id === 'misturado')
      return { id: 'misturado', nome: 'Misturado', icone: '🍿', trailers: misturados() };
    for (var i = 0; i < CATEGORIAS.length; i++)
      if (CATEGORIAS[i].id === id) return CATEGORIAS[i];
    return CATEGORIAS[0];
  }
  var TODAS = CATEGORIAS.concat([
    { id: 'misturado', nome: 'Misturado', icone: '🍿', trailers: misturados() } ]);

  var cfg = {};
  try { cfg = JSON.parse(localStorage.getItem('trailerCinemaAurora') || '{}'); } catch (e) {}
  var catId = cfg.categoria || 'misturado';
  var indice = Math.max(0, cfg.indice | 0);
  var querSom = false;          // som só depois do toque no botão
  var tocando = false, pronto = false, player = null;
  var carregadoId = '', errosSeguidos = 0, vigia = null;
  var noCinema = false, fechadoPeloDono = false, apiPedida = false;
  var modoDireto = false, apiVigia = null;

  function salvarCfg() {
    try {
      localStorage.setItem('trailerCinemaAurora',
        JSON.stringify({ categoria: catId, indice: indice }));
    } catch (e) {}
  }
  function atual() {
    var lista = categoria(catId).trailers;
    indice = ((indice % lista.length) + lista.length) % lista.length;
    return lista[indice];
  }
  /* Se o bilhete da bilheteria for de um filme da lista antiga,
     o telão já abre no trailer dele. */
  function trailerDoBilhete() {
    try {
      var estado = JSON.parse(localStorage.getItem('hotel') || '{}');
      var filme = (estado.bilheteCinema && estado.bilheteCinema.filme) ||
                  estado.filmeCinema || '';
      if (!filme) return false;
      for (var i = 0; i < TODAS.length; i++) {
        for (var j = 0; j < TODAS[i].trailers.length; j++) {
          if (TODAS[i].trailers[j].titulo.toLowerCase() ===
              String(filme).trim().toLowerCase()) {
            catId = TODAS[i].id; indice = j; return true;
          }
        }
      }
    } catch (e) {}
    return false;
  }

  /* ---------- tela ---------- */
  var estilo = document.createElement('style');
  estilo.textContent =
    '#telao-cinema{position:fixed;top:52px;left:50%;transform:translateX(-50%);' +
    'z-index:60;width:min(500px,58vw);background:#160a18;border:3px solid #571f2e;' +
    'border-radius:14px;box-shadow:0 14px 44px rgba(0,0,0,.65);overflow:hidden;' +
    'font-family:system-ui,sans-serif;color:#fff7e0}' +
    '#telao-cinema[hidden]{display:none}' +
    '#telao-cinema .topo{display:flex;align-items:center;gap:6px;padding:5px 8px;' +
    'background:linear-gradient(#571f2e,#3a1220);font-size:12.5px;font-weight:800}' +
    '#telao-cinema .topo .nome{flex:1;min-width:0;white-space:nowrap;overflow:hidden;' +
    'text-overflow:ellipsis}' +
    '#telao-cinema .quadro{position:relative;aspect-ratio:16/9;background:#000}' +
    '#telao-cinema .quadro iframe,#telao-cinema .quadro>div{position:absolute;inset:0;' +
    'width:100%;height:100%;border:0}' +
    '#telao-tocar{position:absolute;inset:0;z-index:3;width:100%;height:100%;border:0;' +
    'cursor:pointer;color:#fff7e0;font-family:inherit;' +
    'background:radial-gradient(circle at 50% 45%,rgba(58,16,48,.45),rgba(0,0,0,.78) 80%)}' +
    '#telao-tocar .circulo{display:flex;align-items:center;justify-content:center;' +
    'width:64px;height:64px;margin:0 auto 8px;border-radius:50%;font-size:30px;' +
    'background:rgba(20,90,35,.95);border:3px solid #a6f750;box-shadow:0 6px 22px rgba(0,0,0,.65)}' +
    '#telao-tocar b{display:block;font-size:16px;text-shadow:0 2px 8px #000}' +
    '#telao-tocar small{display:block;margin-top:3px;font-size:11.5px;color:#ffe9a8}' +
    '#telao-cinema .categorias{display:flex;gap:4px;padding:5px 6px 0;overflow-x:auto;' +
    'scrollbar-width:none}' +
    '#telao-cinema .categorias::-webkit-scrollbar{display:none}' +
    '#telao-cinema button{font-family:inherit;font-weight:800;border-radius:9px;' +
    'border:2px solid rgba(255,233,168,.35);background:#2a1430;color:#ffe9a8;' +
    'cursor:pointer;min-height:36px;padding:5px 9px;font-size:12px;flex:none}' +
    '#telao-cinema button.ativa{background:#1d6b2a;border-color:#a6f750;color:#fff}' +
    '#telao-cinema .controles{display:flex;gap:4px;padding:5px 6px 6px}' +
    '#telao-cinema .controles button{flex:1}' +
    '#telao-cinema .controles .principal{background:#1d6b2a;border-color:#a6f750;color:#fff}' +
    '#telao-cinema .rodape{padding:0 8px 6px;font-size:10.5px;color:#cbbfa5}' +
    '#telao-abrir{position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:60;' +
    'font-family:system-ui,sans-serif;font-weight:900;font-size:13px;cursor:pointer;' +
    'color:#fff7e0;background:#571f2e;border:2px solid #ffe9a8;border-radius:999px;' +
    'padding:9px 16px;box-shadow:0 8px 24px rgba(0,0,0,.55)}' +
    '#telao-abrir[hidden]{display:none}' +
    '@media (max-height:500px){#telao-cinema{top:46px;width:min(345px,46vw)}' +
    '#telao-cinema .rodape{display:none}#telao-cinema button{min-height:32px;font-size:11px;padding:4px 7px}'+
    '#telao-tocar .circulo{width:48px;height:48px;font-size:22px;margin-bottom:5px}'+
    '#telao-tocar b{font-size:14px}}';
  (document.head || document.documentElement).appendChild(estilo);

  var caixa = document.createElement('section');
  caixa.id = 'telao-cinema';
  caixa.hidden = true;
  caixa.setAttribute('aria-label', 'Telão de trailers do Cinema Aurora');
  caixa.innerHTML =
    '<div class="topo"><span aria-hidden="true">🎬</span>' +
    '<span class="nome"></span>' +
    '<button type="button" data-telao="fechar" aria-label="Fechar o telão">✖</button></div>' +
    '<div class="quadro"><div id="telao-player"></div>' +
    '<button type="button" id="telao-tocar" aria-label="Tocar trailer com som">' +
    '<span class="circulo">▶</span><b>Tocar trailer com som</b>' +
    '<small>Toque aqui para começar a sessão</small></button></div>' +
    '<nav class="categorias" aria-label="Categorias de trailers"></nav>' +
    '<div class="controles">' +
    '<button type="button" data-telao="anterior">⏮ Antes</button>' +
    '<button type="button" data-telao="pausar-tocar" class="principal">▶ Tocar</button>' +
    '<button type="button" data-telao="proximo">Depois ⏭</button>' +
    '<button type="button" data-telao="som">🔇 Sem som</button>' +
    '<button type="button" data-telao="tela-cheia">⛶ Tela cheia</button>' +
    '<button type="button" data-telao="youtube">YouTube</button></div>' +
    '<div class="rodape">Trailers oficiais dos canais dos estúdios no YouTube, ' +
    'um atrás do outro. Precisa de internet.</div>';

  var abrir = document.createElement('button');
  abrir.id = 'telao-abrir';
  abrir.type = 'button';
  abrir.hidden = true;
  abrir.textContent = '🎬 Assistir trailers';

  function montar() {
    if (!document.body) return;
    if (!caixa.isConnected) document.body.appendChild(caixa);
    if (!abrir.isConnected) document.body.appendChild(abrir);
    desenhar();
  }

  var navCategorias = caixa.querySelector('.categorias');
  TODAS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.dataset.categoria = c.id;
    b.textContent = c.icone + ' ' + c.nome;
    b.addEventListener('click', function () {
      catId = c.id; indice = 0; errosSeguidos = 0;
      salvarCfg(); carregar(true); desenhar();
    });
    navCategorias.appendChild(b);
  });

  function desenhar() {
    var cat = categoria(catId), t = atual();
    caixa.querySelector('.nome').textContent =
      (tocando ? '▶ Passando agora: ' : '🎞 No telão: ') + t.titulo +
      ' · ' + cat.nome + ' (' + (indice + 1) + '/' + cat.trailers.length + ')';
    navCategorias.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('ativa', b.dataset.categoria === catId);
    });
    caixa.querySelector('[data-telao="pausar-tocar"]').textContent =
      tocando ? '⏸ Pausar' : '▶ Tocar';
    caixa.querySelector('[data-telao="som"]').textContent =
      querSom ? '🔊 Com som' : '🔇 Sem som';
    document.getElementById('telao-tocar').style.display =
      querSom && (tocando || (modoDireto && carregadoId)) ? 'none' : '';
  }

  /* ---------- player oficial incorporado ---------- */
  function pedirApi() {
    if (apiPedida) return;
    apiPedida = true;
    var anterior = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (anterior) try { anterior(); } catch (e) {}
      criarPlayer();
    };
    if (window.YT && window.YT.Player) { criarPlayer(); return; }
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.referrerPolicy = 'strict-origin-when-cross-origin';
    tag.onerror = function () { usarIframeDireto(); };
    document.head.appendChild(tag);
    clearTimeout(apiVigia);
    apiVigia = setTimeout(function () {
      if (!pronto) usarIframeDireto();
    }, 8000);
  }
  /* Reserva: se a API do YouTube não carregar (rede/proxy), o
     trailer entra pelo iframe oficial de incorporação, com os
     controles do próprio YouTube. */
  function usarIframeDireto() {
    if (pronto || modoDireto) return;
    modoDireto = true;
    if (noCinema && !fechadoPeloDono) carregarDireto();
    desenhar();
  }
  function carregarDireto() {
    var t = atual();
    carregadoId = t.id;
    var velho = document.getElementById('telao-player');
    var iframe = document.createElement('iframe');
    iframe.id = 'telao-player';
    iframe.title = 'Trailer oficial: ' + t.titulo;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + t.id +
      '?autoplay=1&mute=' + (querSom ? '0' : '1') +
      '&controls=1&rel=0&playsinline=1&hl=pt-BR';
    if (velho) velho.replaceWith(iframe);
    else caixa.querySelector('.quadro').prepend(iframe);
  }
  function criarPlayer() {
    if (player || !window.YT || !window.YT.Player) return;
    player = new YT.Player('telao-player', {
      width: '100%', height: '100%',
      playerVars: {
        autoplay: 0, controls: 0, rel: 0, modestbranding: 1,
        playsinline: 1, iv_load_policy: 3, cc_load_policy: 1,
        enablejsapi: 1, hl: 'pt-BR',
        origin: location.origin, widget_referrer: location.href
      },
      events: {
        onReady: function () {
          pronto = true;
          if (noCinema && !fechadoPeloDono) carregar(false);
        },
        onStateChange: function (ev) {
          if (ev.data === YT.PlayerState.PLAYING) {
            tocando = true; errosSeguidos = 0; pararVigia();
            ligarSomSePedido(); // som só depois de tocar de verdade
          } else if (ev.data === YT.PlayerState.PAUSED) {
            tocando = false;
          } else if (ev.data === YT.PlayerState.ENDED) {
            tocando = false; avancar(1); // um atrás do outro
          }
          desenhar();
        },
        onAutoplayBlocked: function () {
          tocando = false; desenhar(); // botão grande já está na tela
        },
        onError: function () {
          tocando = false; pararVigia();
          errosSeguidos++;
          // trailer que o estúdio não deixa incorporar: pula
          if (noCinema && errosSeguidos < 4) avancar(1);
          else caixa.querySelector('.nome').textContent =
            '📡 Este trailer não abriu aqui — toque em Próximo ou no YouTube';
          desenhar();
        }
      }
    });
  }
  function ligarSomSePedido() {
    if (!player) return;
    try {
      if (querSom) { player.unMute(); player.setVolume(85); }
      else player.mute();
    } catch (e) {}
  }
  function pararVigia() { if (vigia) { clearInterval(vigia); vigia = null; } }
  function iniciarVigia() {
    pararVigia();
    var segundos = 0;
    vigia = setInterval(function () {
      if (!noCinema || tocando) { pararVigia(); return; }
      segundos += 2;
      if (segundos === 4 || segundos === 8) {
        try { player.mute(); player.playVideo(); } catch (e) {}
      } else if (segundos >= 12) {
        pararVigia(); desenhar(); // botão grande continua na tela
      }
    }, 2000);
  }
  function carregar(forcar) {
    if (!noCinema || fechadoPeloDono) return;
    pedirApi();
    if (modoDireto) { carregarDireto(); desenhar(); return; }
    if (!pronto || !player) return; // onReady carrega
    var t = atual();
    if (!forcar && carregadoId === t.id && tocando) {
      ligarSomSePedido(); desenhar(); return;
    }
    carregadoId = t.id;
    tocando = false;
    try {
      player.mute(); // começa mudo sempre; o som liga ao tocar
      player.loadVideoById({ videoId: t.id, startSeconds: 0 });
      player.playVideo();
    } catch (e) {}
    iniciarVigia();
    desenhar();
  }
  function avancar(passo) {
    var lista = categoria(catId).trailers;
    indice = (((indice + passo) % lista.length) + lista.length) % lista.length;
    salvarCfg(); carregar(true); desenhar();
  }
  function pausar() {
    pararVigia();
    if (modoDireto) {
      var iframe = document.getElementById('telao-player');
      if (iframe && iframe.tagName === 'IFRAME') iframe.src = 'about:blank';
      carregadoId = '';
    }
    try { if (player && pronto) player.pauseVideo(); } catch (e) {}
    tocando = false;
  }

  caixa.querySelector('#telao-tocar').addEventListener('click', function () {
    // Toque de verdade no telão: é o gesto que libera o som.
    querSom = true; errosSeguidos = 0;
    pedirApi();
    if (modoDireto) carregarDireto();
    else if (pronto && player) {
      try {
        if (carregadoId !== atual().id) carregar(true);
        player.unMute(); player.setVolume(85); player.playVideo();
      } catch (e) {}
      iniciarVigia();
    }
    desenhar();
  });
  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-telao]') : null;
    if (!b) return;
    var acao = b.dataset.telao;
    if (acao === 'fechar') {
      fechadoPeloDono = true; pausar();
      caixa.hidden = true; abrir.hidden = !noCinema;
    } else if (acao === 'anterior') avancar(-1);
    else if (acao === 'proximo') avancar(1);
    else if (acao === 'pausar-tocar') {
      if (tocando) pausar();
      else {
        querSom = true; pedirApi();
        if (modoDireto) carregarDireto();
        else if (pronto && player) {
          try {
            if (carregadoId !== atual().id) carregar(true);
            player.unMute(); player.setVolume(85); player.playVideo();
          } catch (e) {}
          iniciarVigia();
        }
      }
      desenhar();
    } else if (acao === 'som') {
      querSom = !querSom; ligarSomSePedido(); desenhar();
    } else if (acao === 'tela-cheia') {
      var quadro = caixa.querySelector('.quadro');
      try {
        if (quadro.requestFullscreen) quadro.requestFullscreen();
        else if (player && player.getIframe) player.getIframe().requestFullscreen();
      } catch (e) {}
    } else if (acao === 'youtube') {
      window.open('https://www.youtube.com/watch?v=' + atual().id, '_blank');
    }
  });
  abrir.addEventListener('click', function () {
    fechadoPeloDono = false;
    abrir.hidden = true; caixa.hidden = false;
    carregar(false); desenhar();
  });

  /* ---------- só no Cinema Aurora ---------- */
  function conferirSala() {
    var titulo = document.querySelector('#titulo strong');
    var nome = titulo ? titulo.textContent.trim() : '';
    var dentro = nome === 'Cinema Aurora';
    if (dentro === noCinema) {
      if (dentro && !caixa.isConnected) montar();
      return;
    }
    noCinema = dentro;
    montar();
    if (dentro) {
      fechadoPeloDono = false;
      trailerDoBilhete();
      caixa.hidden = false; abrir.hidden = true;
      carregar(false); desenhar();
    } else {
      pausar(); // som não vaza para os outros cômodos
      caixa.hidden = true; abrir.hidden = true;
    }
  }
  function vigiarTitulo() {
    montar(); conferirSala();
    var titulo = document.querySelector('#titulo strong');
    if (titulo && window.MutationObserver) {
      new MutationObserver(conferirSala)
        .observe(titulo, { childList: true, characterData: true, subtree: true });
    }
    setInterval(conferirSala, 1500);
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', vigiarTitulo);
  else vigiarTitulo();

  // Para teste/inspeção, sem fingir estado.
  window.__telaoCinema = {
    estado: function () {
      return { noCinema: noCinema, categoria: catId, indice: indice,
               trailer: atual(), tocando: tocando, querSom: querSom,
               carregadoId: carregadoId, pronto: pronto, modoDireto: modoDireto,
               visivel: !caixa.hidden };
    },
    categorias: TODAS.map(function (c) {
      return { id: c.id, nome: c.nome, total: c.trailers.length };
    })
  };
})();
