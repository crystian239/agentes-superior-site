import { Bundle, tela } from './nitro.js';

const CABECA = ['hd', 'fc', 'ey', 'hr', 'hrb', 'fa', 'ea', 'ha', 'he'];
const TRONCO = ['bd', 'sh', 'lg', 'ch', 'cp', 'wa', 'ca', 'cc'];
const ESQ = ['lh', 'ls', 'lc'], DIR = ['rh', 'rs', 'rc'];
const TROCA = { lh: 'rh', ls: 'rs', lc: 'rc', rh: 'lh', rs: 'ls', rc: 'lc' };
// Do fundo para a frente, em cada direção que existe desenhada; 4, 5 e 6 são o espelho de 2, 1 e 0.
const ORDEM = {
    0: [...ESQ, ...TRONCO, ...CABECA, ...DIR],
    1: [...ESQ, ...TRONCO, ...CABECA, ...DIR],
    2: [...ESQ, ...TRONCO, ...CABECA, ...DIR],
    3: [...TRONCO, 'hd', 'lh', 'ls', 'rh', 'rs', 'fc', 'ey', 'hr', 'hrb', 'lc', 'rc', 'fa', 'ea', 'ha', 'he'],
    7: [...ESQ, ...DIR, ...TRONCO, ...CABECA],
};
const REGIAO = Object.fromEntries([['head', CABECA], ['torso', TRONCO], ['leftarm', ESQ], ['rightarm', DIR]].flatMap(([r, l]) => l.map(t => [t, r])));
const ACAO = { Default: 'std', Move: 'wlk', CarryItem: 'crr', UseItem: 'drk', Wave: 'wav', Sit: 'sit' };
const DEITADO = { std: 'lay', spk: 'lsp', sml: 'lsm', agr: 'lag', srp: 'lsr', sad: 'lsa', eyb: 'ley' };
const ESPELHO = 64;
export const TELA = { w: 160, h: 176, x: 48, y: 136 };   // origem do corpo dentro da imagem composta
export const PLACAS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '♥', '☠', '!', '⚽', '☺', '🟥', '🟨'];

export function centroDaMao({ data, width, height }) {
    let soma = 0, n = 0, topo = -1;
    for (let y = 0; y < height; y++) {
        if (topo >= 0 && y >= topo + 6) break;
        for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] < 128) continue;
            if (topo < 0) topo = y;
            soma += x;
            n++;
        }
    }
    return n ? [Math.round(soma / n), topo + 4] : [Math.floor(width / 2), 4];
}

function desenharPlaca(ctx, x, y, numero) {
    ctx.fillStyle = '#473524';
    ctx.fillRect(x - 1, y - 15, 4, 18);
    ctx.fillStyle = '#ce9c57';
    ctx.fillRect(x, y - 15, 2, 18);
    ctx.fillStyle = '#3c3025';
    ctx.fillRect(x - 13, y - 34, 28, 23);
    ctx.fillStyle = '#d5ad72';
    ctx.fillRect(x - 12, y - 33, 26, 21);
    ctx.fillStyle = '#fff5db';
    ctx.fillRect(x - 10, y - 31, 22, 17);
    if (numero >= 16) {
        ctx.fillStyle = numero === 16 ? '#d43737' : '#e4b923';
        ctx.fillRect(x - 4, y - 29, 10, 13);
    } else {
        ctx.fillStyle = [11, 13].includes(numero) ? '#b52a40' : '#38302c';
        ctx.font = 'bold 13px Verdana';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(PLACAS[numero], x + 1, y - 22);
    }
}

export function normalizarDirPose(base, dir) {
    const d = ((dir % 8) + 8) % 8;
    const espelho = d >= 4 && d <= 6;
    if (base === 'lay') return { dBase: 2, espelho };
    if (base === 'sit') return { dBase: d === 0 || d === 6 || d === 7 ? 0 : 2, espelho };
    return { dBase: espelho ? 6 - d : d, espelho };
}

export class Figurino {
    #libs = new Map(); #prontas = new Map(); #partes = new Map();
    constructor(figura) { this.dados = figura; }

    analisar(texto) {
        return texto.split('.').map(p => p.split('-')).filter(p => this.dados.tipos[p[0]] && p[1])
            .map(([tipo, id, ...cores]) => ({ tipo, id: +id, cores: cores.map(Number) }));
    }

    conjunto(tipo, id) { return this.dados.tipos[tipo]?.conjuntos.find(c => c.id === id); }

    // Partes visíveis da figura, já com biblioteca e cor resolvidas.
    partes(figura) {
        if (this.#partes.has(figura)) return this.#partes.get(figura);
        const saida = {}, some = new Set();
        for (const { tipo, id, cores } of this.analisar(figura)) {
            const c = this.conjunto(tipo, id);
            if (!c) continue;
            c.esconde.forEach(t => some.add(t));
            const paleta = this.dados.cores[this.dados.tipos[tipo].paleta];
            for (const p of c.partes) {
                const cor = p.cor && p.tipo !== 'ey' ? paleta.find(k => k.id === (cores[p.cor - 1] ?? cores[0])) ?? paleta[0] : null;
                const lib = this.dados.partes[`${p.tipo}:${p.id}`];
                if (lib) (saida[p.tipo] ??= []).push({ id: p.id, lib, cor: cor && parseInt(cor.hex, 16) });
            }
        }
        some.forEach(t => delete saida[t]);
        this.#partes.set(figura, saida);
        return saida;
    }

    #lib(nome) {
        // v4.39: peca que falhou uma vez (404/rede) nao fica morta a
        // sessao inteira: na proxima chamada tenta baixar de novo.
        const antes = this.#libs.get(nome);
        if (antes?.pronta && !antes.bundle && Date.now() - (antes.falhouEm || 0) > 15000)
            this.#libs.delete(nome);
        if (!this.#libs.has(nome)) {
            const vaga = { bundle: null, pronta: false };
            // Uma peça que não existe na origem some do avatar, sem derrubar o resto.
            vaga.espera = Bundle.baixar(`/assets/roupas/${encodeURIComponent(nome)}.nitro`).then(b => { vaga.bundle = b; }, e => { vaga.falhouEm = Date.now(); console.warn(e.message); }).then(() => { vaga.pronta = true; });
            this.#libs.set(nome, vaga);
        }
        return this.#libs.get(nome);
    }

    async carregar(figura) {
        await Promise.all(Object.values(this.partes(figura)).flat().map(p => this.#lib(p.lib).espera));
    }

    #sprite(parte, tipo, acoes, dir, quadro) {
        const b = this.#lib(parte.lib).bundle;
        for (const a of acoes) for (const q of quadro ? [quadro, 0] : [0]) {
            const s = b?.sprite(`h_${a}_${tipo}_${parte.id}_${dir}_${q}`, parte.cor);
            if (s) return s;
        }
    }

    // pose: { base: std|wlk|sit|lay, quadro, cabeca, aceno, beijo, placa, riso, curtir, rosto, fala, pisca, danca }
    compor(figura, dir, pose) {
        const chave = JSON.stringify([figura, dir, pose]);
        if (this.#prontas.has(chave)) return this.#prontas.get(chave);
        const partes = this.partes(figura);
        if (Object.values(partes).flat().some(p => !this.#lib(p.lib).pronta)) return null;
        const c = tela(TELA.w, TELA.h), ctx = c.getContext('2d', { willReadFrequently: true });
        const deitado = pose.base === 'lay';
        let placaFrente = null;

        const { espelho: espelhoCorpo } = normalizarDirPose(pose.base, dir);
        for (const t of ORDEM[espelhoCorpo ? 6 - dir : dir]) {
            if (pose.somenteCabeca && !CABECA.includes(t)) continue;
            const tipo = espelhoCorpo ? TROCA[t] ?? t : t, regiao = REGIAO[t], passo = pose.danca?.[REGIAO[tipo]];
            const d = ((regiao === 'head' ? pose.cabeca ?? dir : dir) + (passo?.dd ?? 0) + 8) % 8;
            const norm = normalizarDirPose(passo ? 'std' : pose.base, d);
            const espelho = norm.espelho, dBase = norm.dBase;
            let acao = passo ? ACAO[passo.acao] ?? 'std' : regiao === 'head' ? 'std' : pose.base, quadro = passo ? passo.quadro : pose.quadro ?? 0;
            if (t === 'ey' && pose.pisca) acao = 'eyb';
            else if (pose.rosto && (t === 'fc' || t === 'ey')) acao = pose.rosto;
            else if (pose.fala && regiao === 'head') { acao = 'spk'; quadro = pose.fala - 1; }
            const acoes = deitado ? [DEITADO[acao] ?? 'lay', 'lay'] : [acao, 'std'];
            // Os gestos usam o braço do próprio avatar, inclusive nas direções espelhadas.
            const naBoca = !deitado && (pose.beijo || pose.riso) && DIR.includes(tipo);
            const beber = !deitado && !naBoca && pose.beber && DIR.includes(tipo);
            const segurando = !deitado && !naBoca && !beber && pose.item && DIR.includes(tipo);
            const erguido = !deitado && (pose.aceno || pose.placa != null || pose.curtir) && ESQ.includes(tipo);
            for (const p of partes[tipo] ?? []) {
                let s, virar = false;
                const gestoAcoes = naBoca ? ['blw', 'drk'] : beber ? ['drk', 'crr'] : segurando ? ['crr'] : erguido ? (pose.placa != null ? ['sig', 'wav'] : pose.curtir ? ['respect', 'wav'] : ['wav']) : null;
                const gestoQ = naBoca ? (pose.beijo || 1) - 1 : erguido ? (pose.aceno || 1) - 1 : 0;
                if (gestoAcoes) {
                    s = this.#sprite(p, tipo, gestoAcoes, d, gestoQ);
                    if (!s && espelho) {
                        s = this.#sprite(p, TROCA[tipo] ?? tipo, gestoAcoes, dBase, gestoQ);
                        if (s) virar = true;
                    }
                }
                const seguraPlaca = s && (tipo === 'lh' || virar && (TROCA[tipo] ?? tipo) === 'lh') && pose.placa != null;
                if (!s) {
                    // Em pé, a sequência de quadros de caminhada não vale para a peça parada.
                    s = this.#sprite(p, espelho ? TROCA[tipo] ?? tipo : tipo, acoes, dBase, quadro);
                    virar = espelho;
                }
                if (!s) continue;
                const riso = !deitado && pose.riso && (regiao === 'head' || naBoca) ? pose.riso - 1 + (naBoca ? 2 : 0) : 0;
                const y = TELA.y + s.y + (passo?.dy ?? 0) - riso, dx = passo?.dx ?? 0;
                if (virar) {
                    ctx.save(); ctx.translate(TELA.x + ESPELHO - s.x + dx, y); ctx.scale(-1, 1);
                    ctx.drawImage(s.imagem, 0, 0); ctx.restore();
                } else {
                    const x = TELA.x + s.x + dx;
                    if (seguraPlaca) {
                        const [maoX, maoY] = centroDaMao(s.imagem.getContext('2d').getImageData(0, 0, s.w, s.h));
                        if ([2, 3, 4].includes(dir)) placaFrente = [x + maoX, y + maoY];
                        else desenharPlaca(ctx, x + maoX, y + maoY, pose.placa);
                    }
                    ctx.drawImage(s.imagem, x, y);
                }
            }
        }
        if (placaFrente) desenharPlaca(ctx, placaFrente[0], placaFrente[1], pose.placa);
        // Nao guarda desenho faltando peca: quando ela baixar, compoe de novo.
        if (Object.values(partes).flat().every(p => this.#lib(p.lib).bundle)) {
            if (this.#prontas.size >= 2000) this.#prontas.delete(this.#prontas.keys().next().value);
            this.#prontas.set(chave, c);
        }
        return c;
    }
}
