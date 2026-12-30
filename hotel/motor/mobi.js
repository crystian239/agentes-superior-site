import { Bundle, tela } from './nitro.js';

export const QPS = 24;   // quadros por segundo das animações do Habbo

// Cronômetros e placares: o estado é o número, e cada camada mostra um dígito dele.
const DIGITOS = {
    seconds_sprite: n => n % 60 % 10, ten_seconds_sprite: n => n % 60 / 10, minutes_sprite: n => n / 60 % 10, ten_minutes_sprite: n => n / 600 % 10,
    ones_sprite: n => n % 10, tens_sprite: n => n / 10 % 10, hundreds_sprite: n => n / 100 % 10,
};

// Escolhe o quadro de uma camada em um dado instante (em ticks).
export function quadroDaCamada(camada, tick) {
    const seqs = Object.values(camada?.frameSequences ?? {}).map(s => Object.values(s.frames ?? {})).filter(s => s.length);
    if (!seqs.length) return { id: 0 };
    const passo = Math.floor(tick / (camada.frameRepeat || 1)), n = seqs[0].length;
    if (camada.random) return seqs[0][(Math.imul(passo + 1, 2654435761) >>> 16) % n];
    const volta = Math.floor(passo / n);
    if (camada.loopCount && volta >= camada.loopCount) return seqs[0][n - 1];
    const s = seqs[volta % seqs.length];
    return s[passo % s.length];
}

export class Mobi {
    static #abertos = new Map();
    static abrir(classe) {
        const base = classe.split('*')[0];
        if (!this.#abertos.has(base)) {
            const p = Bundle.baixar(`/assets/furni/${encodeURIComponent(base)}.nitro`).then(b => new Mobi(b));
            p.catch(() => this.#abertos.delete(base));
            this.#abertos.set(base, p);
        }
        return this.#abertos.get(base);
    }

    constructor(bundle) {
        this.bundle = bundle;
        this.nome = bundle.json.name;
        this.v = bundle.json.visualizations.find(v => v.size === 64);
        if (!this.v) throw new Error(`${this.nome} não tem visual em tamanho 64`);
        this.direcoes = Object.keys(this.v.directions ?? { 0: {} }).map(Number).sort((a, b) => a - b);
        this.numerico = Object.values(this.v.layers ?? {}).some(l => DIGITOS[l.tag]);
        // Animações a partir de 100 são transições entre estados.
        const ids = Object.keys(this.v.animations ?? {}).map(Number).filter(i => i < 100 && this.v.animations[i].transitionTo == null);
        this.estados = [...new Set([0, ...ids])].sort((a, b) => a - b);
    }

    direcao(d) { return this.direcoes.includes(d) ? d : this.direcoes[0]; }

    // Duração, em ticks, da transição que leva ao estado (0 se não houver).
    transicao(estado) {
        const a = this.v.animations?.[100 + estado];
        return a ? Math.max(1, ...Object.values(a.layers ?? {}).map(c =>
            Math.max(0, ...Object.values(c.frameSequences ?? {}).map(s => Object.keys(s.frames ?? {}).length)) * (c.frameRepeat || 1))) : 0;
    }

    camadas(dir, estado, cor, tick) {
        dir = this.direcao(dir);
        const v = this.v, saida = [];
        const t = this.transicao(estado), anim = v.animations?.[this.numerico ? 0 : tick < t ? 100 + estado : estado];
        if (tick >= t) tick -= t;
        const sombra = this.bundle.sprite(`${this.nome}_64_sd_${dir}_0`);
        if (sombra) saida.push({ ...sombra, z: -1000, alfa: .19, sombra: true });
        for (let i = 0; i < v.layerCount; i++) {
            const c = { ...v.layers?.[i], ...v.directions?.[dir]?.layers?.[i] };
            const q = DIGITOS[c.tag] ? { id: Math.floor(DIGITOS[c.tag](estado)) } : quadroDaCamada(anim?.layers?.[i], tick);
            const s = this.bundle.sprite(`${this.nome}_64_${String.fromCharCode(97 + i)}_${dir}_${q.id}`, v.colors?.[cor]?.layers?.[i]?.color ?? null);
            if (s) saida.push({
                ...s, x: s.x + (c.x ?? 0) + (q.x ?? 0), y: s.y + (c.y ?? 0) + (q.y ?? 0),
                z: (c.z ?? 0) + i, alfa: (c.alpha ?? 255) / 255, soma: c.ink === 'ADD', furado: !!c.ignoreMouse, tag: c.tag,
            });
        }
        return saida;
    }

    // O ícone que vem dentro do arquivo do móvel, ou null.
    icone(cor) {
        const v = this.bundle.json.visualizations.find(v => v.size === 1), l = [];
        for (let i = 0; i < (v?.layerCount ?? 1); i++) {
            const s = this.bundle.sprite(`${this.nome}_icon_${String.fromCharCode(97 + i)}`, v?.colors?.[cor]?.layers?.[i]?.color ?? null);
            if (s) l.push(s);
        }
        if (!l.length) return null;
        const x = Math.min(...l.map(s => s.x)), y = Math.min(...l.map(s => s.y));
        const c = tela(Math.max(...l.map(s => s.x + s.w)) - x, Math.max(...l.map(s => s.y + s.h)) - y), ctx = c.getContext('2d');
        for (const s of l) ctx.drawImage(s.imagem, s.x - x, s.y - y);
        return c;
    }

    // Retângulo ocupado pelo desenho no estado inicial.
    limites(dir) {
        const c = this.camadas(dir, 0, 0, 1e6).filter(s => !s.sombra && s.w > 1);
        if (!c.length) return { x: 0, y: 0, w: 1, h: 1 };
        const x = Math.min(...c.map(s => s.x)), y = Math.min(...c.map(s => s.y));
        return { x, y, w: Math.max(...c.map(s => s.x + s.w)) - x, h: Math.max(...c.map(s => s.y + s.h)) - y };
    }
}
