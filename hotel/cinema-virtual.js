/* Sala de Cinema Virtual do Cinema Aurora / Bilheteria.
   Catálogo de vídeos de demonstração gratuitos e open-source
   (Blender Foundation), com cards na bilheteria, busca por
   título e sessão em tela cheia num iframe.
   Para trocar a fonte depois, basta preencher CATALOG_API_URL
   com o endereço de um JSON próprio no formato
   { "items": [ { id, type, title, year, rating, poster,
   cinema_url_clean } ] } — sem endereço, usa o catálogo de
   demonstração abaixo. PLAYER_URL_PADRAO é o padrão da URL do
   player: {cinema_url_clean}, {id} e {type} são trocados
   pelos dados do item escolhido.
   Minimizar a sessão não para o vídeo: ele segue tocando, espelhado e sincronizado na tela cine_screen dentro do jogo (igual aos trailers), e o
   botão "Abrir telão" traz o mesmo vídeo de volta. Tudo que
   for escolhido aqui passa DENTRO do telão (o mesmo painel do
   botão Assistir), nunca numa tela separada. Sair da sessão
   limpa o iframe (about:blank) e fecha o player. Sair do
   Cinema/Bilheteria também encerra, para o som não vazar. */
(function () {
  'use strict';
  if (window.__cinemaVirtualAurora) return;
  window.__cinemaVirtualAurora = true;

  /* ===== Configuração DarkFlix API ===== */
  var CATALOG_API_URL = 'https://darkflix3.github.io/darkflix/api/catalogo.json';
  var PLAYER_URL_PADRAO = '{cinema_url_clean}';
  var DARKFLIX_CINEMA_BASE = 'https://darkflix3.github.io/darkflix/cinema.html';
  var TMDB_API_KEY = '1084015975402c8b0a0b81e807d2f7c8';

  var CATALOGO_DEMO = {
    items: [
      { id: 1003596, type: 'movie', title: 'Vingadores: Doutor Destino', year: '2026', rating: 6.5,
        poster: 'https://image.tmdb.org/t/p/w500/aSzeVbyyU65420A1646YfHcf6Zt.jpg',
        cinema_url_clean: DARKFLIX_CINEMA_BASE + '?id=1003596&type=movie&hud=0' },
      { id: 157336, type: 'movie', title: 'Interestelar', year: '2014', rating: 8.5,
        poster: 'https://image.tmdb.org/t/p/w500/tR1XVa5bxgdh2bRw2u0DzrgkO2l.jpg',
        cinema_url_clean: DARKFLIX_CINEMA_BASE + '?id=157336&type=movie&hud=0' },
      { id: 533535, type: 'movie', title: 'Deadpool & Wolverine', year: '2024', rating: 7.6,
        poster: 'https://image.tmdb.org/t/p/w500/cJFqqiDYprqExaXatu4AaoMzDG2.jpg',
        cinema_url_clean: DARKFLIX_CINEMA_BASE + '?id=533535&type=movie&hud=0' }
    ]
  };

  var itens = CATALOGO_DEMO.items.slice();
  var itensBusca = null;
  var buscaTimer = null;
  var fonte = 'DarkFlix API';
  var atual = null;          // item da sessão aberta
  var sessaoAberta = false, sessaoMinimizada = false;
  var catalogoAberto = false;
  var ultimoEvento = '';     // último postMessage do player
  var salaAtual = '';        // 'Cinema Aurora' | 'Bilheteria do Cinema' | ''
  var noTelao = false;       // vídeo da sessão dentro do telão
  window.__salaCinemaVirtualEstado = { ativa: false, minimizada: false };
  function sincronizarFlag() {
    window.__salaCinemaVirtualEstado.ativa = sessaoAberta;
    window.__salaCinemaVirtualEstado.minimizada = sessaoMinimizada;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function urlPlayer(item) {
    return PLAYER_URL_PADRAO
      .replace('{cinema_url_clean}', item.cinema_url_clean || '')
      .replace('{id}', encodeURIComponent(item.id))
      .replace('{type}', encodeURIComponent(item.type || 'movie'));
  }

  /* ---------- tela ---------- */
  var estilo = document.createElement('style');
  estilo.textContent =
    '#cinema-virtual-abrir{position:fixed;bottom:64px;left:12px;' +
    'z-index:95;font-family:system-ui,sans-serif;font-weight:900;font-size:13px;cursor:pointer;' +
    'color:#fff7e0;background:#571f2e;border:2px solid #ffe9a8;border-radius:999px;' +
    'padding:9px 16px;box-shadow:0 8px 24px rgba(0,0,0,.55)}' +
    '#cinema-virtual-abrir[hidden]{display:none}' +
    '#cinema-virtual{position:fixed;inset:0;z-index:80;display:flex;align-items:center;' +
    'justify-content:center;background:rgba(10,4,14,.72);font-family:system-ui,sans-serif}' +
    '#cinema-virtual[hidden]{display:none}' +
    '#cinema-virtual .cv-painel{width:min(680px,94vw);max-height:92dvh;overflow:auto;' +
    'background:#160a18;border:3px solid #571f2e;border-radius:16px;color:#fff7e0;' +
    'box-shadow:0 18px 54px rgba(0,0,0,.7);padding:12px}' +
    '#cinema-virtual .cv-topo{display:flex;align-items:center;gap:8px}' +
    '#cinema-virtual .cv-topo h2{flex:1;margin:0;font-size:17px}' +
    '#cinema-virtual button{font-family:inherit;font-weight:800;border-radius:9px;' +
    'border:2px solid rgba(255,233,168,.35);background:#2a1430;color:#ffe9a8;' +
    'cursor:pointer;min-height:38px;padding:6px 12px;font-size:13px}' +
    '#cinema-virtual .cv-busca{width:100%;box-sizing:border-box;margin:10px 0;padding:10px 12px;' +
    'border-radius:10px;border:2px solid rgba(255,233,168,.35);background:#241026;' +
    'color:#fff7e0;font-size:14px;font-family:inherit}' +
    '#cinema-virtual .cv-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
    '#cinema-virtual .cv-card{background:#241026;border:2px solid rgba(255,233,168,.25);' +
    'border-radius:12px;overflow:hidden;text-align:left;padding:0;color:#fff7e0;width:100%}' +
    '#cinema-virtual .cv-card img{width:100%;aspect-ratio:2/3;object-fit:cover;display:block;background:#000}' +
    '#cinema-virtual .cv-card .cv-info{padding:8px}' +
    '#cinema-virtual .cv-card b{display:block;font-size:13.5px;line-height:1.25}' +
    '#cinema-virtual .cv-card small{color:#ffe9a8;font-size:12px}' +
    '#cinema-virtual .cv-card .cv-assistir{display:block;margin-top:7px;text-align:center;' +
    'background:#1d6b2a;border:2px solid #a6f750;border-radius:8px;padding:6px;font-weight:900}' +
    '#cinema-virtual .cv-rodape{margin-top:10px;font-size:11px;color:#cbbfa5}' +
    '#cinema-virtual .cv-vazio{padding:18px;text-align:center;color:#ffe9a8}' +
    '#sessao-cinema{position:fixed;inset:0;z-index:90;background:#000;' +
    'font-family:system-ui,sans-serif;color:#fff7e0;display:flex;flex-direction:column}' +
    '#sessao-cinema[hidden]{display:none}' +
    '#sessao-cinema .cv-barra{display:flex;align-items:center;gap:6px;padding:7px 9px;' +
    'background:linear-gradient(#571f2e,#3a1220);font-weight:800;font-size:13px}' +
    '#sessao-cinema .cv-barra .cv-nome{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#sessao-cinema button{font-family:inherit;font-weight:800;border-radius:9px;' +
    'border:2px solid rgba(255,233,168,.35);background:#2a1430;color:#ffe9a8;' +
    'cursor:pointer;min-height:38px;padding:6px 11px;font-size:12.5px;flex:none}' +
    '#sessao-cinema .sair{background:#7a1f1f;border-color:#ffb3a8;color:#fff}' +
    '#sessao-cinema iframe,#sessao-cinema video{flex:1;width:100%;border:0;background:#000;min-height:0}' +
    '#sessao-cinema [hidden]{display:none}' +
    '#cinema-virtual-jogo{position:fixed;left:0;top:0;z-index:41;width:192px;height:136px;transform-origin:0 0;pointer-events:none;background:#000;overflow:hidden}' +
    '#cinema-virtual-jogo[hidden]{display:none}' +
    '#cinema-virtual-jogo video{width:100%;height:100%;object-fit:cover;display:block}' +
    '#sessao-cinema-abrir{position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:91;' +
    'font-family:system-ui,sans-serif;font-weight:900;font-size:13px;cursor:pointer;color:#fff7e0;' +
    'background:#1d6b2a;border:2px solid #a6f750;border-radius:999px;padding:9px 16px;' +
    'box-shadow:0 8px 24px rgba(0,0,0,.55)}' +
    '#sessao-cinema-abrir[hidden]{display:none}' +
    '#telao-cinema .quadro video,#telao-cinema .quadro iframe.cv-player{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}' +
    '#cv-telao-controles{display:flex;gap:4px;padding:5px 6px 6px}' +
    '#cv-telao-controles[hidden]{display:none}' +
    '#cv-telao-controles button{flex:1}' +
    '#cv-telao-controles .sair{background:#7a1f1f;border-color:#ffb3a8;color:#fff}' +
    '@media (max-height:500px){#cinema-virtual-abrir{bottom:60px}' +
    '#cinema-virtual .cv-grade{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}' +
    '#cinema-virtual .cv-card img{aspect-ratio:16/10}}';
  (document.head || document.documentElement).appendChild(estilo);

  var abrirBtn = document.createElement('button');
  abrirBtn.id = 'cinema-virtual-abrir';
  abrirBtn.type = 'button';
  abrirBtn.hidden = true;
  abrirBtn.textContent = '▶ Assistir — Sala de Cinema Virtual';

  var catalogo = document.createElement('section');
  catalogo.id = 'cinema-virtual';
  catalogo.hidden = true;
  catalogo.setAttribute('aria-label', 'Sala de Cinema Virtual');
  catalogo.innerHTML =
    '<div class="cv-painel"><div class="cv-topo"><h2>🍿 Sala de Cinema Virtual</h2>' +
    '<button type="button" data-cv="fechar-catalogo">Fechar</button></div>' +
    '<input class="cv-busca" type="search" placeholder="Buscar filme pelo título…" ' +
    'aria-label="Buscar filme pelo título">' +
    '<div class="cv-grade"></div>' +
    '<div class="cv-rodape"></div></div>';

  var sessao = document.createElement('section');
  sessao.id = 'sessao-cinema';
  sessao.hidden = true;
  sessao.setAttribute('aria-label', 'Sessão de cinema');
  sessao.innerHTML =
    '<div class="cv-barra"><span aria-hidden="true">🎬</span><span class="cv-nome"></span>' +
    '<button type="button" data-cv="trocar">🔀 Trocar vídeo</button>' +
    '<button type="button" data-cv="minimizar" title="Minimizar a sessão" ' +
    'aria-label="Minimizar a sessão">– Minimizar</button>' +
    '<button type="button" data-cv="sair" class="sair">Sair da Sessão</button></div>' +
    '<iframe id="sessao-cinema-player" title="Player da sessão de cinema" ' +
    'allow="autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" ' +
    'referrerpolicy="no-referrer-when-downgrade" allowfullscreen ' +
    'style="width:100%;height:100%;border:0;background:#000"></iframe>' +
    '<video id="sessao-cinema-video" title="Vídeo da sessão de cinema" controls playsinline hidden></video>';

  var reabrirBtn = document.createElement('button');
  reabrirBtn.id = 'sessao-cinema-abrir';
  reabrirBtn.type = 'button';
  reabrirBtn.hidden = true;
  reabrirBtn.textContent = '🎬 Abrir sessão';

  var telaJogo = document.createElement('div');
  telaJogo.id = 'cinema-virtual-jogo';
  telaJogo.hidden = true;
  telaJogo.setAttribute('aria-hidden', 'true');
  telaJogo.innerHTML = '<video id="cinema-virtual-jogo-video" muted playsinline></video>';
  function montar() {
    if (!document.body) return;
    [abrirBtn, catalogo, sessao, reabrirBtn, telaJogo].forEach(function (el) {
      if (!el.isConnected) document.body.appendChild(el);
    });
  }
  function player() { return document.getElementById('sessao-cinema-player'); }
  function videoPrincipal() { return document.getElementById('sessao-cinema-video'); }
  function videoJogo() { return document.getElementById('cinema-virtual-jogo-video'); }
  var quadroPosicao = null, sincronia = null, posicaoJogo = null;
  /* Mesma matriz dos trailers: retângulo interno 192x136 da
     cine_screen, seguindo câmera/zoom/arrasto a cada quadro. */
  function posicionarTelaJogo() {
    quadroPosicao = null;
    if (!sessaoAberta) {
      telaJogo.hidden = true; posicaoJogo = null; return;
    }
    // Agenda o proximo quadro ANTES de qualquer saida: comecar a
    // sessao na Bilheteria e entrar no Cinema depois precisa
    // reacender a tela do jogo (era o bug da v4.23).
    quadroPosicao = requestAnimationFrame(posicionarTelaJogo);
    if (salaAtual !== 'Cinema Aurora') {
      telaJogo.hidden = true; posicaoJogo = null; return;
    }
    var motor = window.motor;
    var movel = motor && motor.sala && motor.sala.dados &&
      motor.sala.dados.moveis.find(function (m) {
        return m.classe.split('*')[0] === 'cine_screen';
      });
    if (!motor || !movel || !motor.paraTela) {
      telaJogo.hidden = true; posicaoJogo = null; return;
    }
    var espelho = movel.dir === 2;
    var origemMundo = [(movel.x - movel.y) * 32, (movel.x + movel.y) * 16 - (movel.z || 0) * 32];
    var canto = espelho ? [-160, -74] : [-32, -170];
    var zoom = motor.camera.zoom;
    var tela = motor.paraTela(origemMundo[0] + canto[0], origemMundo[1] + canto[1]);
    var ret = motor.canvas.getBoundingClientRect();
    var x = ret.left + tela[0], y = ret.top + tela[1];
    var inclinacao = (espelho ? -0.5 : 0.5) * zoom;
    telaJogo.style.transform = 'matrix(' + zoom + ',' + inclinacao +
      ',0,' + zoom + ',' + x + ',' + y + ')';
    telaJogo.hidden = false;
    posicaoJogo = { x: x, y: y, zoom: zoom, inclinacao: inclinacao, dir: movel.dir };
  }
  function sincronizarJogo() {
    var v = videoPrincipal(), j = videoJogo();
    if (!sessaoAberta || !v || !j || v.hidden) return;
    j.muted = true;
    if (!j.seeking && j.readyState >= 2 &&
        Math.abs((j.currentTime || 0) - (v.currentTime || 0)) > 1.2) {
      try { j.currentTime = v.currentTime || 0; } catch (e) {}
    }
    j.playbackRate = v.playbackRate || 1;
    if (v.paused || v.ended) { if (!j.paused) j.pause(); }
    else if (j.paused) j.play().catch(function () {});
  }
  function ligarEspelhoJogo() {
    if (!quadroPosicao) quadroPosicao = requestAnimationFrame(posicionarTelaJogo);
    if (!sincronia) sincronia = setInterval(sincronizarJogo, 500);
  }

  /* ---------- catálogo DarkFlix ---------- */
  function listaAtiva() {
    return itensBusca !== null ? itensBusca : itens;
  }
  function mapearTmdb(r, tipoFixo) {
    var tipo = tipoFixo || (r.media_type === 'tv' ? 'tv' : 'movie');
    var ano = (r.release_date || r.first_air_date || '').slice(0, 4);
    var urlLimpa = DARKFLIX_CINEMA_BASE + '?id=' + r.id + '&type=' + tipo + (tipo === 'tv' ? '&s=1&e=1' : '') + '&hud=0';
    return {
      id: r.id,
      type: tipo,
      title: r.title || r.name || 'Sem título',
      original_title: r.original_title || r.original_name || '',
      year: ano,
      rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
      poster: r.poster_path ? 'https://image.tmdb.org/t/p/w500' + r.poster_path : '',
      cinema_url_clean: urlLimpa
    };
  }
  function desenharCatalogo() {
    var busca = catalogo.querySelector('.cv-busca').value.trim().toLowerCase();
    var grade = catalogo.querySelector('.cv-grade');
    var origem = listaAtiva();
    var visiveis = itensBusca !== null ? origem : origem.filter(function (item) {
      return !busca || String(item.title || '').toLowerCase().indexOf(busca) >= 0 ||
        String(item.original_title || '').toLowerCase().indexOf(busca) >= 0;
    });
    grade.innerHTML = visiveis.length ? visiveis.map(function (item) {
      return '<button type="button" class="cv-card" data-cv-filme="' + esc(item.id) + '">' +
        (item.poster ? '<img src="' + esc(item.poster) + '" alt="Cartaz de ' +
          esc(item.title) + '" loading="lazy">' : '') +
        '<span class="cv-info"><b>' + esc(item.title) + '</b>' +
        '<small>' + esc(item.year) +
        (item.rating != null ? ' · ⭐ ' + esc(item.rating) : '') + '</small>' +
        '<span class="cv-assistir">▶ Assistir</span></span></button>';
    }).join('') : '<div class="cv-vazio">Nenhum título encontrado. Tente outro nome.</div>';
    catalogo.querySelector('.cv-rodape').textContent =
      'Catálogo: ' + fonte + ' · ' + visiveis.length + ' título(s).';
  }
  function buscarNaDarkFlix(termo) {
    if (!termo || termo.length < 2 || !window.fetch) {
      itensBusca = null;
      desenharCatalogo();
      return;
    }
    var url = 'https://api.themoviedb.org/3/search/multi?api_key=' + TMDB_API_KEY +
      '&language=pt-BR&query=' + encodeURIComponent(termo);
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      var res = (data.results || []).filter(function (x) { return x.media_type !== 'person'; }).slice(0, 18);
      itensBusca = res.map(function (r) { return mapearTmdb(r); });
      fonte = 'DarkFlix Busca';
      desenharCatalogo();
    }).catch(function () {
      itensBusca = null;
      desenharCatalogo();
    });
  }
  function carregarCatalogo() {
    if (!window.fetch) { desenharCatalogo(); return; }
    fetch(CATALOG_API_URL + '?t=' + Date.now()).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      if (data && Array.isArray(data.items) && data.items.length) {
        itens = data.items;
        fonte = 'DarkFlix API (' + itens.length + ' títulos)';
      }
      desenharCatalogo();
    }).catch(function () {
      fetch('https://api.themoviedb.org/3/trending/all/week?api_key=' + TMDB_API_KEY + '&language=pt-BR')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var res = (d.results || []).filter(function (x) { return x.media_type !== 'person' && x.poster_path; });
          if (res.length) {
            itens = res.map(function (r) { return mapearTmdb(r); });
            fonte = 'DarkFlix Catálogo';
          }
          desenharCatalogo();
        }).catch(function () { desenharCatalogo(); });
    });
  }
  function abrirCatalogo() {
    montar();
    catalogoAberto = true;
    catalogo.hidden = false;
    desenharCatalogo();
    carregarCatalogo();
  }
  function fecharCatalogo() {
    catalogoAberto = false;
    catalogo.hidden = true;
  }

  /* ---------- sessão ---------- */
  /* Pausa o telão de trailers para não tocar dois áudios juntos;
     o trailer continua minimizado na tela do jogo. */
  function camadaTrailers(visivel) {
    var camada = document.getElementById('tela-cinema-jogo');
    if (camada) camada.style.visibility = visivel ? '' : 'hidden';
  }
  function pausarTrailers() {
    var pausar = document.querySelector('[data-telao="pausar-tocar"]');
    if (pausar && pausar.textContent.indexOf('Pausar') >= 0) pausar.click();
    // Não minimiza: o próprio telão passa a mostrar a sessão.
  }
  function telaoEl() { return document.getElementById('telao-cinema'); }
  function controlesVirtual() {
    var caixa = telaoEl();
    if (!caixa) return null;
    var c = document.getElementById('cv-telao-controles');
    if (!c) {
      c = document.createElement('div');
      c.id = 'cv-telao-controles';
      c.innerHTML =
        '<button type="button" data-cv="trocar">🔀 Trocar vídeo</button>' +
        '<button type="button" data-cv="minimizar">– Minimizar</button>' +
        '<button type="button" data-cv="sair" class="sair">Sair da Sessão</button>';
      c.addEventListener('click', acaoSessao);
      caixa.appendChild(c);
    }
    return c;
  }
  /* Tudo que é colocado na Sala de Cinema Virtual passa no
     telão: o player entra no quadro do telão, os controles de
     trailer somem e o botão Abrir telão segue este vídeo. */
  function mostrarNoTelao(item) {
    var caixa = telaoEl();
    if (!caixa) return false;
    var quadro = caixa.querySelector('.quadro');
    if (!quadro) return false;
    noTelao = true;
    ['#telao-player', '#telao-tocar'].forEach(function (sel) {
      var el = caixa.querySelector(sel);
      if (el) el.style.display = 'none';
    });
    ['.categorias', '.controles', '.rodape'].forEach(function (sel) {
      var el = caixa.querySelector(sel);
      if (el) el.style.display = 'none';
    });
    var btnAssistir = document.getElementById('cinema-virtual-telao');
    if (btnAssistir) btnAssistir.style.display = 'none';
    var nome = caixa.querySelector('.topo .nome');
    if (nome) nome.textContent = '▶ Passando agora: ' + item.title +
      (item.year ? ' (' + item.year + ')' : '');
    var v = videoPrincipal(), iframe = player();
    iframe.classList.add('cv-player');
    quadro.appendChild(v);
    quadro.appendChild(iframe);
    var c = controlesVirtual();
    if (c) c.hidden = false;
    var abrirTrailer = document.getElementById('telao-abrir');
    if (abrirTrailer) abrirTrailer.hidden = true;
    caixa.hidden = sessaoMinimizada;
    return true;
  }
  function restaurarTelao() {
    var caixa = telaoEl();
    noTelao = false;
    var v = videoPrincipal(), iframe = player();
    if (v) sessao.appendChild(v);
    if (iframe) sessao.appendChild(iframe);
    if (!caixa) return;
    ['#telao-player', '#telao-tocar'].forEach(function (sel) {
      var el = caixa.querySelector(sel);
      if (el) el.style.display = '';
    });
    ['.categorias', '.controles', '.rodape'].forEach(function (sel) {
      var el = caixa.querySelector(sel);
      if (el) el.style.display = '';
    });
    var btnAssistir = document.getElementById('cinema-virtual-telao');
    if (btnAssistir) btnAssistir.style.display = '';
    var c = document.getElementById('cv-telao-controles');
    if (c) c.hidden = true;
    caixa.hidden = salaAtual !== 'Cinema Aurora';
  }
  function assistir(item) {
    if (!item) return;
    montar();
    conferirSala(); // salaAtual fresco mesmo clicando rapido
    pausarTrailers();
    camadaTrailers(false);
    atual = item;
    sessaoAberta = true;
    sessaoMinimizada = false;
    fecharCatalogo();
    sessao.querySelector('.cv-nome').textContent =
      'Passando agora: ' + item.title + (item.year ? ' (' + item.year + ')' : '');
    sessao.hidden = true; // quem mostra é o telão
    reabrirBtn.hidden = true;
    sincronizarFlag();
    mostrarNoTelao(item);
    var iframe = player();
    /* Troca de vídeo sem recarregar a página: avisa o player
       por postMessage e aponta o iframe para o novo vídeo. */
    try {
      if (iframe.contentWindow)
        iframe.contentWindow.postMessage(
          { action: 'play', id: item.id, type: item.type || 'movie', hud: 0 }, '*');
    } catch (e) {}
    var url = urlPlayer(item), v = videoPrincipal(), j = videoJogo();
    if (/\.(mp4|webm)(\?|$)/i.test(url)) {
      /* Vídeo direto: player principal controlável + espelho mudo
         na tela do jogo, mesmo ponto/pausa/velocidade. */
      iframe.src = 'about:blank'; iframe.hidden = true;
      v.hidden = false; v.src = url;
      j.src = url; j.muted = true;
      v.play().catch(function () {});
      j.play().catch(function () {});
      ligarEspelhoJogo(); sincronizarJogo();
    } else {
      v.pause(); v.removeAttribute('src'); v.load(); v.hidden = true;
      j.pause(); j.removeAttribute('src'); j.load(); telaJogo.hidden = true;
      iframe.hidden = false; iframe.src = url;
    }
  }
  function sairDaSessao() {
    var iframe = player();
    if (iframe) iframe.src = 'about:blank';
    [videoPrincipal(), videoJogo()].forEach(function (v) {
      if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    });
    telaJogo.hidden = true;
    camadaTrailers(true);
    sessaoAberta = false;
    sessaoMinimizada = false;
    atual = null;
    sessao.hidden = true;
    reabrirBtn.hidden = true;
    sincronizarFlag();
    restaurarTelao();
  }
  function minimizarSessao() {
    if (!sessaoAberta) return;
    sessaoMinimizada = true; // minimizar não para: o vídeo segue tocando
    sessao.hidden = true;
    var caixa = telaoEl();
    if (caixa) caixa.hidden = true;
    reabrirBtn.hidden = false;
    reabrirBtn.textContent = '🎬 Abrir telão' +
      (atual ? ': ' + atual.title : '');
    sincronizarFlag();
  }
  function acaoSessao(ev) {
    var b = ev.target.closest ? ev.target.closest('[data-cv]') : null;
    if (!b) return;
    if (b.dataset.cv === 'sair') sairDaSessao();
    else if (b.dataset.cv === 'minimizar') minimizarSessao();
    else if (b.dataset.cv === 'trocar') abrirCatalogo();
  }

  /* Eventos do player (ready/loaded/error) via postMessage. */
  window.addEventListener('message', function (event) {
    if (!event.data || (event.data.source !== 'darkflix-cinema' && event.data.source !== 'cinema-virtual')) return;
    ultimoEvento = String(event.data.event || '');
    if (ultimoEvento === 'error' && atual)
      sessao.querySelector('.cv-nome').textContent =
        '📡 Este vídeo não abriu aqui — toque em Trocar vídeo ou Sair da Sessão';
  });

  ['canplay', 'playing', 'seeked', 'ratechange'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (e.target && (e.target.id === 'sessao-cinema-video' ||
                       e.target.id === 'cinema-virtual-jogo-video'))
        sincronizarJogo();
    }, true);
  });
  abrirBtn.addEventListener('click', abrirCatalogo);
  reabrirBtn.addEventListener('click', function () {
    sessaoMinimizada = false;
    reabrirBtn.hidden = true;
    sessao.hidden = true;
    var caixa = telaoEl();
    if (caixa && atual) { mostrarNoTelao(atual); caixa.hidden = false; }
    sincronizarFlag();
  });
  // O "–" do telão, durante a sessão, minimiza a sessão (não o trailer).
  document.addEventListener('click', function (ev) {
    if (!sessaoAberta) return;
    var b = ev.target.closest ? ev.target.closest('[data-telao="fechar"]') : null;
    if (!b) return;
    ev.stopPropagation(); ev.preventDefault();
    minimizarSessao();
  }, true);
  catalogo.querySelector('.cv-busca').addEventListener('input', function () {
    var termo = this.value.trim();
    if (!termo) {
      itensBusca = null;
      fonte = 'DarkFlix API';
      desenharCatalogo();
      return;
    }
    desenharCatalogo();
    clearTimeout(buscaTimer);
    buscaTimer = setTimeout(function () { buscarNaDarkFlix(termo); }, 350);
  });
  catalogo.addEventListener('click', function (ev) {
    if (ev.target === catalogo) { fecharCatalogo(); return; }
    var fechar = ev.target.closest ? ev.target.closest('[data-cv="fechar-catalogo"]') : null;
    if (fechar) { fecharCatalogo(); return; }
    var card = ev.target.closest ? ev.target.closest('[data-cv-filme]') : null;
    if (!card) return;
    var pool = listaAtiva().concat(itens);
    var item = pool.find(function (i) { return String(i.id) === card.dataset.cvFilme; });
    assistir(item);
  });
  sessao.addEventListener('click', acaoSessao);

  /* ---------- só na Bilheteria e no Cinema Aurora ---------- */
  function botaoNoTelao() {
    var controles = document.querySelector('#telao-cinema .topo');
    if (!controles || document.getElementById('cinema-virtual-telao')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'cinema-virtual-telao';
    b.textContent = '🍿 Assistir';
    b.title = 'Assistir na Sala de Cinema Virtual';
    b.addEventListener('click', abrirCatalogo);
    controles.insertBefore(b, controles.lastElementChild);
  }
  function conferirSala() {
    botaoNoTelao();
    var titulo = document.querySelector('#titulo strong');
    var nome = titulo ? titulo.textContent.trim() : '';
    var dentro = nome === 'Cinema Aurora' || nome === 'Bilheteria do Cinema';
    if (dentro) montar();
    if (nome === salaAtual) {
      abrirBtn.hidden = !dentro || sessaoAberta || catalogoAberto;
      if (sessaoAberta && nome === 'Cinema Aurora') ligarEspelhoJogo();
      return;
    }
    salaAtual = nome;
    if (dentro) {
      abrirBtn.hidden = sessaoAberta;
      if (sessaoAberta && atual) {
        mostrarNoTelao(atual); // telão segue a sessão entre os cômodos
        reabrirBtn.hidden = !sessaoMinimizada;
        if (nome === 'Cinema Aurora') { ligarEspelhoJogo(); sincronizarJogo(); }
      }
    } else {
      abrirBtn.hidden = true;
      fecharCatalogo();
      if (sessaoAberta) sairDaSessao(); // som não vaza para outros cômodos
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
  window.__cinemaVirtual = {
    estado: function () {
      var iframe = player();
      return { sala: salaAtual, fonte: fonte, totalItens: itens.length,
               catalogoAberto: catalogoAberto, sessaoAberta: sessaoAberta,
               sessaoMinimizada: sessaoMinimizada,
               atual: atual ? { id: atual.id, title: atual.title } : null,
               iframeSrc: iframe ? iframe.src : '',
               iframeAllow: iframe ? iframe.getAttribute('allow') : '',
               ultimoEvento: ultimoEvento,
               botaoVisivel: !abrirBtn.hidden,
               noTelao: noTelao,
               telaoVisivel: !!(telaoEl() && !telaoEl().hidden),
               abrirTexto: reabrirBtn.textContent,
               videoNoTelao: !!(videoPrincipal() &&
                 videoPrincipal().closest && videoPrincipal().closest('#telao-cinema')),
               videoSrc: videoPrincipal() ? videoPrincipal().src : '',
               tempo: videoPrincipal() ? videoPrincipal().currentTime : 0,
               principalPausado: videoPrincipal() ? videoPrincipal().paused : true,
               jogoPausado: videoJogo() ? videoJogo().paused : true,
               telaJogo: { visivel: !telaJogo.hidden, posicao: posicaoJogo,
                           transform: telaJogo.style.transform || '',
                           tempo: videoJogo() ? videoJogo().currentTime : 0,
                           mudo: videoJogo() ? videoJogo().muted : true } };
    },
    abrirCatalogo: abrirCatalogo,
    assistir: function (id) {
      var pool = listaAtiva().concat(itens);
      assistir(pool.find(function (i) { return String(i.id) === String(id); }));
    },
    sair: sairDaSessao,
    minimizar: minimizarSessao
  };
})();

/**
 * DarkFlix Cinema Virtual Plugin (Auto-Protector + Sincronia Telao 3D)
 * - Garante catalogo completo da DarkFlix (55+ titulos + busca dinamica)
 * - Espelha o proprio iframe da sessao dentro da cine_screen (telao 3D do jogo)
 *   quando minimizado no Cinema Aurora, sem recarregar o video.
 */
(function () {
  'use strict';
  if (window.__darkflixCinemaPlugin) return;
  window.__darkflixCinemaPlugin = true;
  // Desativa o telão antigo de trailers do YouTube para não conflitar com a Sala de Cinema
  window.__trailersCinemaAurora = true;

  var CATALOG_URL = 'https://darkflix3.github.io/darkflix/api/catalogo.json';
  var CINEMA_BASE = 'https://darkflix3.github.io/darkflix/cinema.html';
  var TMDB_KEY = '1084015975402c8b0a0b81e807d2f7c8';

  var catalogItems = [];
  var searchItems = null;
  var searchTimer = null;
  var dfSessionActive = false;
  var dfMinimized = false;
  var currentItem = null;
  var rafId = null;

  // CSS para transformar #sessao-cinema no telao isometrico do jogo sem recarregar o iframe
  var style = document.createElement('style');
  style.textContent =
    '#sessao-cinema.df-no-telao{' +
    'left:0 !important;top:0 !important;right:auto !important;bottom:auto !important;' +
    'width:192px !important;height:136px !important;z-index:55 !important;' +
    'transform-origin:0 0 !important;pointer-events:none !important;' +
    'overflow:hidden !important;background:#000 !important}' +
    '#sessao-cinema.df-no-telao .cv-barra{display:none !important}' +
    '#sessao-cinema.df-no-telao #sessao-cinema-player{' +
    'flex:none !important;width:480px !important;height:340px !important;' +
    'transform:scale(0.4) !important;transform-origin:0 0 !important;' +
    'border:0 !important;display:block !important}' +
    '#sessao-cinema.df-telao-oculto{opacity:0 !important;pointer-events:none !important;transform:translate(-9999px,-9999px) !important}';
  (document.head || document.documentElement).appendChild(style);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function mapTmdb(r) {
    var tipo = r.media_type === 'tv' ? 'tv' : 'movie';
    var ano = (r.release_date || r.first_air_date || '').slice(0, 4);
    var urlLimpa = CINEMA_BASE + '?id=' + r.id + '&type=' + tipo + (tipo === 'tv' ? '&s=1&e=1' : '') + '&hud=0';
    return {
      id: r.id,
      type: tipo,
      title: r.title || r.name || 'Sem título',
      original_title: r.original_title || r.original_name || '',
      year: ano,
      rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
      poster: r.poster_path ? 'https://image.tmdb.org/t/p/w500' + r.poster_path : '',
      cinema_url_clean: urlLimpa
    };
  }

  function loadCatalog(cb) {
    if (catalogItems.length) { cb(); return; }
    fetch(CATALOG_URL + '?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && Array.isArray(d.items) && d.items.length) {
          catalogItems = d.items;
        }
        cb();
      })
      .catch(function () {
        fetch('https://api.themoviedb.org/3/trending/all/week?api_key=' + TMDB_KEY + '&language=pt-BR')
          .then(function (r) { return r.json(); })
          .then(function (d) {
            catalogItems = (d.results || []).filter(function (x) { return x.media_type !== 'person' && x.poster_path; }).map(mapTmdb);
            cb();
          })
          .catch(cb);
      });
  }

  function renderGrid(root) {
    var grade = root.querySelector('.cv-grade');
    var rodape = root.querySelector('.cv-rodape');
    var buscaEl = root.querySelector('.cv-busca');
    if (!grade) return;

    var q = buscaEl ? buscaEl.value.trim().toLowerCase() : '';
    var list = searchItems !== null ? searchItems : catalogItems.filter(function (it) {
      return !q || String(it.title || '').toLowerCase().indexOf(q) >= 0 ||
        String(it.original_title || '').toLowerCase().indexOf(q) >= 0;
    });

    if (!list.length) {
      grade.innerHTML = '<div class="cv-vazio">Nenhum título encontrado. Tente outro nome.</div>';
    } else {
      grade.innerHTML = list.map(function (item) {
        return '<button type="button" class="cv-card" data-df-id="' + esc(item.id) + '" data-df-type="' + esc(item.type || 'movie') + '">' +
          (item.poster ? '<img src="' + esc(item.poster) + '" alt="Cartaz de ' + esc(item.title) + '" loading="lazy">' : '') +
          '<span class="cv-info"><b>' + esc(item.title) + '</b>' +
          '<small>' + esc(item.year || '') + (item.rating != null ? ' · ⭐ ' + esc(item.rating) : '') + '</small>' +
          '<span class="cv-assistir">▶ Assistir</span></span></button>';
      }).join('');
    }
    if (rodape) {
      rodape.textContent = 'Catálogo: DarkFlix API · ' + list.length + ' título(s).';
    }
  }

  function getRoomName() {
    var t = document.querySelector('#titulo strong');
    return t ? t.textContent.trim() : '';
  }

  function suppressTrailers() {
    var sessao = document.getElementById('sessao-cinema');
    var sp = document.getElementById('sessao-cinema-player');
    if (sessao && sp && sp.parentElement !== sessao) {
      sessao.appendChild(sp);
    }
    ['telao-cinema', 'telao-abrir', 'telao-jogo'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.hidden = true;
      el.style.display = 'none';
      var ifr = el.querySelector && el.querySelector('iframe:not(#sessao-cinema-player)');
      if (ifr && ifr.src && ifr.src !== 'about:blank') ifr.src = 'about:blank';
    });
  }

  function syncVirtualApiState() {
    var cv = window.__cinemaVirtual;
    if (!cv || cv.__dfWrapped || typeof cv.estado !== 'function') return;
    var origEstado = cv.estado;
    var origSair = cv.sair;
    var origMinimizar = cv.minimizar;
    cv.estado = function () {
      var st = origEstado.call(cv) || {};
      if (dfSessionActive) {
        st.sessaoAberta = true;
        st.sessaoMinimizada = dfMinimized;
        st.atual = currentItem ? { id: currentItem.id, title: currentItem.title } : st.atual;
        st.fonte = 'DarkFlix API';
      }
      return st;
    };
    if (typeof origSair === 'function') {
      cv.sair = function () {
        if (dfSessionActive) closeDarkFlixSession();
        return origSair.apply(cv, arguments);
      };
    }
    if (typeof origMinimizar === 'function') {
      cv.minimizar = function () {
        if (dfSessionActive) { minimizeToGameScreen(); return; }
        return origMinimizar.apply(cv, arguments);
      };
    }
    cv.__dfWrapped = true;
  }

  function updateGameScreenPosition() {
    rafId = null;
    var sessao = document.getElementById('sessao-cinema');
    if (!dfSessionActive || !dfMinimized || !sessao) return;

    rafId = requestAnimationFrame(updateGameScreenPosition);
    suppressTrailers();

    var sala = getRoomName();
    if (sala !== 'Cinema Aurora' && sala !== 'Bilheteria do Cinema') {
      closeDarkFlixSession();
      return;
    }

    var motor = window.motor;
    var movel = motor && motor.sala && motor.sala.dados &&
      motor.sala.dados.moveis.find(function (m) {
        return m.classe && m.classe.split('*')[0] === 'cine_screen';
      });

    if (sala !== 'Cinema Aurora' || !motor || !movel || !motor.paraTela || !motor.canvas) {
      sessao.classList.add('df-telao-oculto');
      return;
    }

    var espelho = movel.dir === 2;
    var origemMundo = [(movel.x - movel.y) * 32, (movel.x + movel.y) * 16 - (movel.z || 0) * 32];
    var canto = espelho ? [-160, -74] : [-32, -170];
    var zoom = motor.camera.zoom;
    var tela = motor.paraTela(origemMundo[0] + canto[0], origemMundo[1] + canto[1]);
    var ret = motor.canvas.getBoundingClientRect();
    var x = ret.left + tela[0];
    var y = ret.top + tela[1];
    var inclinacao = (espelho ? -0.5 : 0.5) * zoom;

    sessao.classList.remove('df-telao-oculto');
    sessao.style.transform = 'matrix(' + zoom + ',' + inclinacao + ',0,' + zoom + ',' + x + ',' + y + ')';
  }

  function startScreenSync() {
    if (!rafId) rafId = requestAnimationFrame(updateGameScreenPosition);
  }

  function stopScreenSync() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function minimizeToGameScreen() {
    var sessao = document.getElementById('sessao-cinema');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !dfSessionActive) return;
    dfMinimized = true;
    sessao.hidden = false;
    sessao.classList.add('df-no-telao');
    if (reabrir) {
      reabrir.hidden = false;
      reabrir.textContent = '🎬 Abrir sessão' + (currentItem ? ': ' + currentItem.title : '');
    }
    startScreenSync();
  }

  function restoreFullscreenSession() {
    var sessao = document.getElementById('sessao-cinema');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !dfSessionActive) return;
    dfMinimized = false;
    stopScreenSync();
    sessao.classList.remove('df-no-telao', 'df-telao-oculto');
    sessao.style.transform = '';
    sessao.hidden = false;
    if (reabrir) reabrir.hidden = true;
  }

  function closeDarkFlixSession() {
    dfSessionActive = false;
    dfMinimized = false;
    currentItem = null;
    stopScreenSync();
    var sessao = document.getElementById('sessao-cinema');
    var iframe = document.getElementById('sessao-cinema-player');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (iframe) iframe.src = 'about:blank';
    if (sessao) {
      sessao.classList.remove('df-no-telao', 'df-telao-oculto');
      sessao.style.transform = '';
      sessao.hidden = true;
    }
    if (reabrir) reabrir.hidden = true;
  }

  function openDarkFlixSession(root, item) {
    if (!item) return;
    currentItem = item;
    dfSessionActive = true;
    dfMinimized = false;
    stopScreenSync();
    root.hidden = true;

    // Pausa e oculta o telão de trailers para não tocar dois áudios nem aparecer por cima
    suppressTrailers();

    var sessao = document.getElementById('sessao-cinema');
    var iframe = document.getElementById('sessao-cinema-player');
    var video = document.getElementById('sessao-cinema-video');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !iframe) return;

    sessao.classList.remove('df-no-telao', 'df-telao-oculto');
    sessao.style.transform = '';
    if (iframe.parentElement !== sessao) {
      sessao.appendChild(iframe);
    }

    var nomeEl = sessao.querySelector('.cv-nome');
    if (nomeEl) nomeEl.textContent = 'Passando agora: ' + item.title + (item.year ? ' (' + item.year + ')' : '');

    if (video) {
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
      video.hidden = true;
    }
    var telaJogo = document.getElementById('cinema-virtual-jogo');
    if (telaJogo) telaJogo.hidden = true;

    sessao.hidden = false;
    sessao.style.display = 'flex';
    if (reabrir) reabrir.hidden = true;
    iframe.hidden = false;
    iframe.style.display = 'block';
    iframe.src = item.cinema_url_clean || (CINEMA_BASE + '?id=' + encodeURIComponent(item.id) + '&type=' + encodeURIComponent(item.type || 'movie') + '&hud=0');
  }

  function bindDocumentControls() {
    if (document.__dfDocControlsBound) return;
    document.__dfDocControlsBound = true;
    document.addEventListener('click', function (ev) {
      var t = ev.target;

      // Interceptar clique em QUALQUER card de filme (#cinema-virtual) antes do cinema-virtual.js antigo
      var card = t && t.closest ? t.closest('#cinema-virtual [data-df-id], #cinema-virtual [data-cv-filme]') : null;
      if (card) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        var cid = card.dataset.dfId || card.dataset.cvFilme;
        var ctitle = (card.querySelector('b') && card.querySelector('b').textContent) || 'Filme';
        var pool = (searchItems || []).concat(catalogItems);
        var item = pool.find(function (i) { return String(i.id) === String(cid); }) || {
          id: cid,
          type: card.dataset.dfType || 'movie',
          title: ctitle,
          year: '',
          cinema_url_clean: CINEMA_BASE + '?id=' + encodeURIComponent(cid) + '&type=' + encodeURIComponent(card.dataset.dfType || 'movie') + '&hud=0'
        };
        openDarkFlixSession(document.getElementById('cinema-virtual'), item);
        return;
      }

      if (!dfSessionActive) return;
      var reabrir = t && t.closest ? t.closest('#sessao-cinema-abrir') : null;
      if (reabrir) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        restoreFullscreenSession();
        return;
      }
      var b = t && t.closest ? t.closest('#sessao-cinema [data-cv]') : null;
      if (!b) return;
      if (b.dataset.cv === 'minimizar') {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        minimizeToGameScreen();
      } else if (b.dataset.cv === 'sair') {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        closeDarkFlixSession();
      } else if (b.dataset.cv === 'trocar') {
        dfMinimized = false;
        stopScreenSync();
        var sessao = document.getElementById('sessao-cinema');
        if (sessao) {
          sessao.classList.remove('df-no-telao', 'df-telao-oculto');
          sessao.style.transform = '';
        }
      }
    }, true);
  }
  bindDocumentControls();

  function bindSessionControls() {
    bindDocumentControls();
  }

  function attachPlugin(root) {
    if (!root || root.dataset.dfBound) return;
    root.dataset.dfBound = '1';

    var busca = root.querySelector('.cv-busca');
    if (busca) {
      busca.placeholder = 'Buscar filme ou série pelo título…';
      busca.addEventListener('input', function () {
        var termo = busca.value.trim();
        if (!termo) {
          searchItems = null;
          renderGrid(root);
          return;
        }
        renderGrid(root);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          if (termo.length < 2) return;
          fetch('https://api.themoviedb.org/3/search/multi?api_key=' + TMDB_KEY + '&language=pt-BR&query=' + encodeURIComponent(termo))
            .then(function (r) { return r.json(); })
            .then(function (d) {
              searchItems = (d.results || []).filter(function (x) { return x.media_type !== 'person'; }).slice(0, 18).map(mapTmdb);
              renderGrid(root);
            })
            .catch(function () {});
        }, 320);
      });
    }

    root.addEventListener('click', function (ev) {
      var card = ev.target.closest ? ev.target.closest('[data-df-id]') : null;
      if (!card) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      var pool = (searchItems || []).concat(catalogItems);
      var item = pool.find(function (i) { return String(i.id) === card.dataset.dfId; });
      openDarkFlixSession(root, item);
    }, true);

    loadCatalog(function () { renderGrid(root); });

    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!root.hidden) {
          loadCatalog(function () { renderGrid(root); });
        }
      }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function ensureCatalogButton() {
    var sala = getRoomName();
    var dentro = sala === 'Cinema Aurora' || sala === 'Bilheteria do Cinema';
    var cat = document.getElementById('cinema-virtual');
    var catAberto = !!(cat && !cat.hidden);
    var btn = document.getElementById('cinema-virtual-abrir');
    if (!btn) {
      if (!dentro || !document.body) return;
      btn = document.createElement('button');
      btn.id = 'cinema-virtual-abrir';
      btn.type = 'button';
      btn.style.cssText = 'position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:95;font-family:system-ui,sans-serif;font-weight:900;font-size:13px;cursor:pointer;color:#fff7e0;background:#571f2e;border:2px solid #ffe9a8;border-radius:999px;padding:9px 16px;box-shadow:0 8px 24px rgba(0,0,0,.55);';
      btn.addEventListener('click', function () {
        if (window.__cinemaVirtual && typeof window.__cinemaVirtual.abrirCatalogo === 'function') {
          window.__cinemaVirtual.abrirCatalogo();
        } else if (cat) {
          cat.hidden = false;
        }
      });
      document.body.appendChild(btn);
    }
    btn.textContent = '🍿 Escolher Filme';
    btn.hidden = !dentro || dfSessionActive || catAberto;
    btn.style.display = btn.hidden ? 'none' : '';
  }

  function scan() {
    suppressTrailers();
    ensureCatalogButton();
    if (dfSessionActive) {
      var s = document.getElementById('sessao-cinema');
      var ifr = document.getElementById('sessao-cinema-player');
      if (s) {
        s.hidden = false;
        s.style.display = 'flex';
      }
      if (ifr) {
        ifr.hidden = false;
        ifr.style.display = 'block';
      }
    }
    var root = document.getElementById('cinema-virtual');
    if (root) attachPlugin(root);
    bindSessionControls();
    syncVirtualApiState();
  }

  scan();
  setInterval(scan, 1000);
})();
