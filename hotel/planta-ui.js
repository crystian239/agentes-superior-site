// Editor visual de planta (:floor).
import { ALTURAS, MAX_LADO, ajustarAltura, corDaAltura, exportarPlanta, importarPlanta, pintarCasa, redimensionarMapa, validarPlanta } from './motor/planta.js';
import { PLANTAS } from './motor/sala.js';

export function ligarEditorPlanta({ motor, novo, avisar, aplicarPlanta }) {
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
    let pintando = false;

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
        infoEl.textContent = v.ok ? `${modelo.mapa[0].length}×${modelo.mapa.length} · ${v.casas} casas · Porta (${modelo.porta[0]}, ${modelo.porta[1]})` : v.erro;
        infoEl.classList.toggle('erro', !v.ok);
    }

    function aplicarCelula(x, y) {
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

    function renderizar() {
        const w = modelo.mapa[0].length;
        grade.style.gridTemplateColumns = `repeat(${w}, 1fr)`;
        const celulas = [];
        for (let y = 0; y < modelo.mapa.length; y++) {
            for (let x = 0; x < w; x++) {
                const ch = modelo.mapa[y][x];
                const ehPorta = x === modelo.porta[0] && y === modelo.porta[1];
                const b = novo('button', {
                    type: 'button',
                    className: `cel${ehPorta ? ' porta' : ''}${ch === 'x' ? ' vazia' : ''}`,
                    title: `(${x}, ${y}) ${ch === 'x' ? 'vazio' : `altura ${ALTURAS.indexOf(ch)}`}${ehPorta ? ' — porta' : ''}`,
                    textContent: ehPorta ? 'P' : ch === 'x' ? '' : ch,
                });
                b.style.background = corDaAltura(ch);
                b.onpointerdown = e => { e.preventDefault(); pintando = true; aplicarCelula(x, y); };
                b.onpointerenter = () => { if (pintando && ferr !== 'porta') aplicarCelula(x, y); };
                celulas.push(b);
            }
        }
        grade.replaceChildren(...celulas);
        atualizarTexto();
    }

    addEventListener('pointerup', () => { pintando = false; });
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
        modelo.dirEntrada = +dirSelect.value || 2;
        modelo.alturaParede = Math.max(0, Math.min(10, +paredeInput.value || 3.6));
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
            renderizar();
            painel.hidden = false;
        },
        fechar() { painel.hidden = true; },
    };
}
