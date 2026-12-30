// Câmera de fotos do Hotel Aurora: filtros, legenda, som de obturador, download PNG e álbum local.
const FILTROS = {
    normal: 'none',
    sepia: 'sepia(0.85) contrast(1.05)',
    pb: 'grayscale(1) contrast(1.15)',
    vintage: 'sepia(0.45) contrast(1.2) saturate(0.8)',
    quente: 'saturate(1.35) brightness(1.06)',
    noturno: 'brightness(0.75) contrast(1.2) hue-rotate(190deg) saturate(0.85)',
};

export function ligarCamera({ motor, estado, novo, avisar, salvar, notificar, onFoto }) {
    const painel = document.querySelector('#camera');
    const previa = painel.querySelector('#camera-previa');
    const ctx = previa.getContext('2d');
    const filtroSel = painel.querySelector('[name=filtro]');
    const legendaIn = painel.querySelector('[name=legenda]');
    const album = painel.querySelector('.camera-album');
    let audioCtx = null;
    let capturada = null;

    function obturador() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            audioCtx ??= new Ctx();
            const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
            o.type = 'square'; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(220, t + .07);
            g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + .08);
            o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + .09);
        } catch { /* áudio opcional */ }
    }

    function renderizarPrevia() {
        if (!capturada) return;
        ctx.clearRect(0, 0, previa.width, previa.height);
        ctx.save();
        ctx.filter = FILTROS[filtroSel.value] ?? 'none';
        ctx.drawImage(capturada, 0, 0, previa.width, previa.height);
        ctx.restore();
    }

    function capturar() {
        const src = motor.canvas;
        if (!src?.width || !src?.height) return;
        const c = document.createElement('canvas');
        c.width = previa.width; c.height = previa.height;
        const ratio = Math.max(c.width / src.width, c.height / src.height);
        const sw = c.width / ratio, sh = c.height / ratio;
        const sx = (src.width - sw) / 2, sy = (src.height - sh) / 2;
        c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
        capturada = c;
        renderizarPrevia();
    }

    function renderizarAlbum() {
        const fotos = estado.fotos ?? [];
        if (!fotos.length) {
            album.replaceChildren(novo('p', { className: 'vazio-txt', textContent: 'Nenhuma foto no álbum ainda.' }));
            return;
        }
        album.replaceChildren(...fotos.map((f, i) => novo('figure', { className: 'foto-item' },
            novo('img', { src: f.img, alt: f.legenda || 'Foto do hotel' }),
            novo('figcaption', {}, novo('span', { textContent: f.legenda || new Date(f.hora).toLocaleDateString('pt-BR') }),
                novo('button', { type: 'button', textContent: '×', title: 'Excluir foto', onclick: () => {
                    estado.fotos.splice(i, 1); salvar(); renderizarAlbum();
                } })),
        )));
    }

    filtroSel.onchange = renderizarPrevia;
    painel.querySelector('[data-cam=atualizar]').onclick = capturar;
    painel.querySelector('[data-cam=tirar]').onclick = () => {
        if (!capturada) capturar();
        renderizarPrevia();
        obturador();
        previa.classList.remove('flash'); void previa.offsetWidth; previa.classList.add('flash');
        const mini = document.createElement('canvas');
        mini.width = 320; mini.height = 214;
        mini.getContext('2d').drawImage(previa, 0, 0, 320, 214);
        estado.fotos ??= [];
        estado.fotos.unshift({ img: mini.toDataURL('image/jpeg', .68), legenda: legendaIn.value.trim().slice(0, 60), filtro: filtroSel.value, hora: Date.now() });
        if (estado.fotos.length > 12) estado.fotos.length = 12;
        salvar(); renderizarAlbum();
        notificar?.('camera', 'Foto salva no álbum!');
        onFoto?.();
        avisar('Foto salva no álbum!');
    };
    painel.querySelector('[data-cam=baixar]').onclick = () => {
        if (!capturada) capturar();
        renderizarPrevia();
        const a = document.createElement('a');
        a.href = previa.toDataURL('image/png');
        a.download = `aurora-foto-${Date.now()}.png`;
        a.click();
    };

    return {
        abrir() { capturar(); renderizarAlbum(); },
    };
}
