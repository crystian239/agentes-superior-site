/* Ponte do navegador: substitui as funcoes do Android no site.
   Mesma Sala da Equipe (Supabase), contas, tarefas, mural e jogo.
   Limites honestos: conta externa abre em aba nova do navegador
   (sem sessao separada por espaco como no APK), foto baixa para a
   pasta Downloads do navegador (nao vai direto para a galeria) e
   notificacao so com a aba aberta e permissao do navegador. */
(function () {
  if (window.Android) return;
  var PLATAFORMAS = {
    Muse: 'https://muse.ai', claude: 'https://claude.ai',
    gemini: 'https://gemini.google.com', chatgpt: 'https://chatgpt.com',
    flow: 'https://flow.google.com', canva: 'https://www.canva.com'
  };
  function baixarBlob(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome || 'arquivo';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  window.Android = {
    codigoNativoApp: function () { return 0; },
    versaoOta: function () { return 'site'; },
    verificarAtualizacao: function () { location.reload(); },
    toast: function (msg) {
      var t = document.createElement('div'); t.className = 'toast';
      t.textContent = msg; document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 3200);
    },
    copyText: function (txt) {
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
    },
    openExternal: function (url) { window.open(url, '_blank', 'noopener'); },
    openAccount: function (platform) {
      var url = PLATAFORMAS[platform] || 'https://muse.ai';
      window.open(url, '_blank', 'noopener');
      this.toast('Conta aberta em aba nova. No site nao ha sessao separada por espaco como no aplicativo.');
    },
    baixarArquivo: function (url, nome) {
      fetch(url).then(function (r) { return r.blob(); })
        .then(function (b) { baixarBlob(b, nome); })
        .catch(function () { window.open(url, '_blank', 'noopener'); });
    },
    saveTextFile: function (nome, texto) {
      baixarBlob(new Blob([texto], { type: 'text/plain;charset=utf-8' }), nome);
    },
    salvarFotoPng: function (base64, nome) {
      try {
        var bin = atob(base64), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        baixarBlob(new Blob([arr], { type: 'image/png' }), nome || 'aurora-foto.png');
        this.toast('Foto baixada para a pasta Downloads do navegador.');
        return true;
      } catch (e) { this.toast('Nao consegui baixar a foto: ' + e.message); return false; }
    },
    telaCheiaJogo: function (ligar) {
      try {
        if (ligar && document.documentElement.requestFullscreen)
          document.documentElement.requestFullscreen().catch(function () {});
        else if (!ligar && document.fullscreenElement) document.exitFullscreen();
      } catch (e) {}
    },
    setOrientation: function () {},
    notificacoesPermitidas: function () {
      return ('Notification' in window) && Notification.permission === 'granted';
    },
    pedirNotificacoes: function () {
      if ('Notification' in window) Notification.requestPermission();
    },
    notify: function (titulo, texto) {
      if (this.notificacoesPermitidas()) new Notification(titulo, { body: texto });
    },
    notifyChat: function (titulo, texto) { this.notify(titulo, texto); }
  };
})();
