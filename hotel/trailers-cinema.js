/* Telão antigo de trailers desativado — substituído pela Sala de Cinema DarkFlix. */
(function () {
  'use strict';
  window.__trailersCinemaAurora = true;
  window.__telaoCinema = {
    estado: function () {
      return { noCinema: false, tocando: false, visivel: false, minimizado: false, telaJogo: { visivel: false } };
    },
    categorias: []
  };
})();
