// Regras puras do editor de planta (:floor), sem DOM.
export const MAX_LADO = 32;
export const ALTURAS = '0123456789abcdefghijklmnopqrstuvw';

const PALETA = [
    '#989865', '#87a86b', '#6ea88b', '#5d9fb0', '#5a82c4', '#746dc4', '#9e68b8', '#c46894',
    '#c96f62', '#d48d55', '#d9b54e', '#b6c94f', '#72bd57', '#4fb8a3', '#4da2d4', '#6d7de0',
    '#9f71e0', '#d66ec7', '#e06e8c', '#e38d66', '#e6b865', '#d2dc6e', '#92de7a', '#6adbc8',
    '#7cc7f0', '#97a7f5', '#c199f5', '#ed9ce0', '#f5a2b8', '#f5bc9c', '#f5da9c', '#e6e6c8', '#ffffff',
];

export const corDaAltura = ch => {
    if (ch === 'x') return '#1a1d21';
    const i = ALTURAS.indexOf(ch);
    return i >= 0 ? PALETA[i] : '#1a1d21';
};

export const casasDaPlanta = p => (p?.mapa ?? []).join('').replaceAll('x', '').length - (p?.porta ? 1 : 0);

export function validarPlanta(p) {
    if (!p || !Array.isArray(p.mapa) || !p.mapa.length || p.mapa.length > MAX_LADO) {
        return { ok: false, erro: `A planta deve ter entre 1 e ${MAX_LADO} linhas.`, casas: 0 };
    }
    const larg = p.mapa[0]?.length ?? 0;
    if (!larg || larg > MAX_LADO) {
        return { ok: false, erro: `A planta deve ter entre 1 e ${MAX_LADO} colunas.`, casas: 0 };
    }
    const re = new RegExp(`^[x${ALTURAS}]+$`);
    for (const linha of p.mapa) {
        if (typeof linha !== 'string' || linha.length !== larg || !re.test(linha)) {
            return { ok: false, erro: 'Use apenas x (vazio), 0-9 ou a-w (altura), com linhas de mesmo tamanho.', casas: 0 };
        }
    }
    const [px, py] = p.porta ?? [-1, -1];
    if (py < 0 || py >= p.mapa.length || px < 0 || px >= larg || p.mapa[py][px] === 'x') {
        return { ok: false, erro: 'A porta precisa ficar sobre uma casa válida do piso.', casas: 0 };
    }
    const casas = casasDaPlanta(p);
    if (casas < 1) return { ok: false, erro: 'A planta precisa de pelo menos 2 casas (porta + piso).', casas: 0 };
    return { ok: true, erro: null, casas };
}

export function pintarCasa(mapa, x, y, ch) {
    if (y < 0 || y >= mapa.length || x < 0 || x >= (mapa[0]?.length ?? 0)) return mapa;
    const novo = ch === 'x' || ALTURAS.includes(ch) ? ch : '0';
    return mapa.map((l, j) => j === y ? l.slice(0, x) + novo + l.slice(x + 1) : l);
}

export function ajustarAltura(mapa, x, y, delta) {
    if (y < 0 || y >= mapa.length || x < 0 || x >= (mapa[0]?.length ?? 0)) return mapa;
    const atual = mapa[y][x];
    if (atual === 'x') return delta > 0 ? pintarCasa(mapa, x, y, '0') : mapa;
    const i = ALTURAS.indexOf(atual);
    if (i < 0) return mapa;
    const prox = Math.max(0, Math.min(ALTURAS.length - 1, i + delta));
    return pintarCasa(mapa, x, y, ALTURAS[prox]);
}

export function redimensionarMapa(mapa, largura, altura) {
    const w = Math.max(1, Math.min(MAX_LADO, Math.round(largura)));
    const h = Math.max(1, Math.min(MAX_LADO, Math.round(altura)));
    return Array.from({ length: h }, (_, y) => {
        const linha = mapa[y] ?? '';
        if (linha.length >= w) return linha.slice(0, w);
        return linha + '0'.repeat(w - linha.length);
    });
}

export const exportarPlanta = planta => (planta?.mapa ?? []).join('\n');

export function importarPlanta(texto, portaAtual) {
    const brutas = String(texto ?? '').split(/\r?\n/).map(l => l.trim().toLowerCase()).filter(Boolean).slice(0, MAX_LADO);
    if (!brutas.length) return null;
    const w = Math.max(1, Math.min(MAX_LADO, Math.max(...brutas.map(l => l.length))));
    const valid = new Set(['x', ...ALTURAS]);
    const mapa = brutas.map(l => [...l.slice(0, w).padEnd(w, 'x')].map(c => valid.has(c) ? c : 'x').join(''));
    let porta = portaAtual;
    if (!porta || porta[1] < 0 || porta[1] >= mapa.length || porta[0] < 0 || porta[0] >= w || mapa[porta[1]][porta[0]] === 'x') {
        porta = null;
        outer: for (let x = 0; x < w; x++) for (let y = 0; y < mapa.length; y++) {
            if (mapa[y][x] !== 'x') { porta = [x, y]; break outer; }
        }
    }
    const planta = { porta: porta ?? [0, 0], mapa };
    return validarPlanta(planta).ok ? planta : null;
}
