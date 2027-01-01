// Editor visual de planta (:floor).
import { ALTURAS, MAX_LADO, ajustarAltura, casaEm, exportarPlanta, importarPlanta, pintarCasa, redimensionarMapa, validarPlanta } from './motor/planta.js';
import { noMundo } from './motor/motor.js';
import { PLANTAS, Sala } from './motor/sala.js';

export function ligarEditorPlanta({ motor, avisar, aplicarPlanta }) {
    const painel = document.querySelector('#editor-planta');
    const grade = painel.querySelector('.planta-grade');
    const ferrBtns = [...painel.querySelectorAll('[data-ferr]')];
    const altInput = painel.querySelector('[name=altura]');
    const altValor = painel.querySelector('.altura-valor');
    const largInput = painel.querySelector('[name=largura]');
    const altMapaInput = painel.querySelector('[name=linhas]');
    const dirSelect = painel.querySelector('[name=dirEntrada]');
    const paredeInput = painel.querySelector('[name=alturaParede]');
    const textoArea = painel.querySelector('textarea');
    const infoEl = painel.querySelector('.planta-info');

    let modelo = null;   // { porta: [x, y], mapa: string[], dirEntrada, alturaParede }
    let ferr = 'pintar';
    // alvo: a sala de quando o arrasto começou, para o piso que sobe ou desce não fugir do mouse
    let alvo = null, ultima = '', cursor = [0, 0], cena, visao;
    const alturaParede = () => paredeInput.value === '' ? 3.6 : Math.max(0, Math.min(10, +paredeInput.value));

    const clonarPlanta = p => {
        const base = typeof p === 'string' ? PLANTAS[p] : p;
        return {
            porta: [...(base?.porta ?? [0, 0])],
            mapa: [...(base?.mapa ?? ['0000', '0000'])],
            dirEntrada: base?.dirEntrada ?? 2,
            alturaParede: base?.alturaParede ?? 3.6,
        };
    };

    function atualizarTexto() {
        textoArea.value = exportarPlanta(modelo);
        const v = validarPlanta(modelo);
        const ch = modelo.mapa[cursor[1]]?.[cursor[0]];
        infoEl.textContent = v.ok ? `${modelo.mapa[0].length}×${modelo.mapa.length} · ${v.casas} casas · Porta (${modelo.porta[0]}, ${modelo.porta[1]})${ch ? ` · Casa (${cursor[0]}, ${cursor[1]}) ${ch === 'x' ? 'vazia' : `altura ${ALTURAS.indexOf(ch)}`}` : ''}` : v.erro;
        infoEl.classList.toggle('erro', !v.ok);
    }

    function aplicarCelula(x, y) {
        cursor = [x, y];
        if (ferr === 'porta') {
            if (modelo.mapa[y]?.[x] !== 'x') modelo.porta = [x, y];
        } else if (ferr === 'apagar') {
            if (x === modelo.porta[0] && y === modelo.porta[1]) return;
            modelo.mapa = pintarCasa(modelo.mapa, x, y, 'x');
        } else if (ferr === 'subir') {
            modelo.mapa = ajustarAltura(modelo.mapa, x, y, 1);
        } else if (ferr === 'descer') {
            modelo.mapa = ajustarAltura(modelo.mapa, x, y, -1);
        } else {
            modelo.mapa = pintarCasa(modelo.mapa, x, y, ALTURAS[+altInput.value] ?? '0');
        }
        renderizar();
    }

    // A mesma pintura do quarto, com as cores dele.
    function renderizar() {
        const { dados, catalogo } = motor.sala;
        cena = { sala: new Sala({ ...dados, planta: { ...modelo, alturaParede: alturaParede() }, moveis: [] }, catalogo) };
        motor.pintarSala.call(cena);
        desenhar();
        atualizarTexto();
    }

    function desenhar() {
        const { sala, fundoSala: f } = cena, d = devicePixelRatio || 1, lados = sala.largura + sala.fundo;
        const l = grade.clientWidth, a = grade.clientHeight;
        if (!alvo || !visao) {   // o quarto não muda de lugar no meio do arrasto; as casas vazias também aparecem
            const x0 = Math.min(f.x, -sala.fundo * 32), y0 = Math.min(f.y, -16), x1 = Math.max(f.x + f.imagem.width, sala.largura * 32), y1 = Math.max(f.y + f.imagem.height, lados * 16 - 16);
            const k = Math.min(2, l / (x1 - x0), a / (y1 - y0));
            visao = { k, x: l / 2 - (x0 + x1) / 2 * k, y: a / 2 - (y0 + y1) / 2 * k };
        }
        grade.width = Math.round(l * d); grade.height = Math.round(a * d);
        const ctx = grade.getContext('2d'), { k, x, y } = visao;
        ctx.setTransform(k * d, 0, 0, k * d, x * d, y * d);
        ctx.drawImage(f.imagem, f.x, f.y);
        const centro = (i, j) => noMundo(i, j, (sala.base(i, j) ?? 0) + (sala.degraus[j][i] ? .5 : 0));
        const contorno = (i, j, cor, largura) => {
            const [cx, cy] = centro(i, j);
            ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 32, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 32, cy); ctx.closePath();
            ctx.strokeStyle = cor; ctx.lineWidth = largura; ctx.stroke();
        };
        const escrever = (t, i, j) => {
            const [cx, cy] = centro(i, j);
            ctx.font = 'bold 15px Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const w = ctx.measureText(t).width + 8;
            ctx.fillStyle = '#000a'; ctx.fillRect(cx - w / 2, cy - 9, w, 18); ctx.fillStyle = '#fff'; ctx.fillText(t, cx, cy);
        };
        sala.piso.forEach((linha, j) => linha.forEach((h, i) => { if (h === null) contorno(i, j, '#ffffff6e', 1); }));
        contorno(...modelo.porta, '#ff6a50', 3); escrever('P', ...modelo.porta);
        const [i, j] = cursor;
        if (!sala.piso[j] || i >= sala.largura) return;
        contorno(i, j, '#fff', 3);
        if (sala.base(i, j) !== null && String(cursor) !== String(modelo.porta)) escrever(String(sala.base(i, j)), i, j);
    }

    function passar(e) {
        const r = grade.getBoundingClientRect();
        const casa = casaEm(alvo ?? cena.sala, (e.clientX - r.left - grade.clientLeft - visao.x) / visao.k, (e.clientY - r.top - grade.clientTop - visao.y) / visao.k);
        if (!casa || String(casa) === ultima) return;
        ultima = String(casa);
        if (alvo) return aplicarCelula(...casa);
        cursor = casa; desenhar(); atualizarTexto();
    }
    const soltar = () => { if (!alvo) return; alvo = null; desenhar(); };
    grade.onpointerdown = e => { grade.setPointerCapture(e.pointerId); alvo = cena.sala; ultima = ''; passar(e); };
    grade.onpointermove = passar;
    grade.onpointerup = grade.onpointercancel = soltar;
    grade.onkeydown = e => {
        const passo = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!passo && e.key !== ' ') return;
        e.preventDefault(); e.stopPropagation();
        if (!passo) return aplicarCelula(...cursor);
        const [x, y] = [cursor[0] + passo[0], cursor[1] + passo[1]];
        if (modelo.mapa[y]?.[x]) { cursor = [x, y]; desenhar(); atualizarTexto(); }
    };
    paredeInput.oninput = renderizar;
    addEventListener('resize', () => { if (!painel.hidden) desenhar(); });
    ferrBtns.forEach(b => {
        b.onclick = () => {
            ferr = b.dataset.ferr;
            ferrBtns.forEach(o => o.setAttribute('aria-pressed', o === b));
        };
    });
    altInput.oninput = () => { altValor.textContent = altInput.value; };
    painel.querySelector('[data-acao=redimensionar]').onclick = () => {
        const w = Math.max(2, Math.min(MAX_LADO, +largInput.value || 8));
        const h = Math.max(2, Math.min(MAX_LADO, +altMapaInput.value || 8));
        modelo.mapa = redimensionarMapa(modelo.mapa, w, h);
        modelo.porta = [Math.min(modelo.porta[0], w - 1), Math.min(modelo.porta[1], h - 1)];
        if (modelo.mapa[modelo.porta[1]][modelo.porta[0]] === 'x') modelo.mapa = pintarCasa(modelo.mapa, modelo.porta[0], modelo.porta[1], '0');
        renderizar();
    };
    painel.querySelector('[data-acao=importar]').onclick = () => {
        const imp = importarPlanta(textoArea.value, modelo.porta);
        if (!imp) return avisar('Texto de planta inválido.');
        modelo.mapa = imp.mapa; modelo.porta = imp.porta;
        largInput.value = modelo.mapa[0].length; altMapaInput.value = modelo.mapa.length;
        renderizar();
    };
    painel.querySelector('[data-acao=aplicar]').onclick = () => {
        modelo.dirEntrada = +dirSelect.value;
        modelo.alturaParede = alturaParede();
        const v = validarPlanta(modelo);
        if (!v.ok) return avisar(v.erro);
        aplicarPlanta({ porta: [...modelo.porta], mapa: [...modelo.mapa], dirEntrada: modelo.dirEntrada, alturaParede: modelo.alturaParede });
        painel.hidden = true;
    };
    painel.querySelector('.fechar').onclick = () => { painel.hidden = true; };
    painel.querySelector('[data-acao=cancelar]').onclick = () => { painel.hidden = true; };

    return {
        abrir() {
            if (!motor.sala) return;
            modelo = clonarPlanta(motor.sala.dados.planta);
            largInput.value = modelo.mapa[0].length;
            altMapaInput.value = modelo.mapa.length;
            dirSelect.value = modelo.dirEntrada;
            paredeInput.value = modelo.alturaParede;
            altValor.textContent = altInput.value;
            ferrBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.ferr === ferr));
            cursor = [...modelo.porta];
            painel.hidden = false;   // o desenho precisa do tamanho na tela
            renderizar();
        },
        fechar() { painel.hidden = true; },
    };
}
