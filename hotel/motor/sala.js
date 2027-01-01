// Regras da sala, sem desenho: plantas, alturas, empilhamento e caminhos.
import { MODELOS } from './modelos.js';

// Cada linha é um y e cada caractere um x: 0-9 e a-w são a altura do piso, x é vazio. A porta fica fora da parede.
export const PLANTAS = {
    pequena: { nome: 'Pequena', porta: [0, 3], mapa: ['x0000000', 'x0000000', 'x0000000', '00000000', 'x0000000', 'x0000000', 'x0000000', 'x0000000'] },
    ampla: { nome: 'Ampla', porta: [0, 5], mapa: Array.from({ length: 13 }, (_, y) => (y === 5 ? '0' : 'x') + '0'.repeat(14)) },
    palco: { nome: 'Com palco', porta: [0, 7], mapa: Array.from({ length: 12 }, (_, y) => (y === 7 ? '0' : 'x') + (y < 4 ? '1' : '0').repeat(12)) },
    bilheteria_grande: { nome: 'Bilheteria grande', porta: [0, 10], mapa: Array.from({ length: 20 }, (_, y) => (y === 10 ? '0' : 'x') + '0'.repeat(25)) },
    policia: { nome: 'Base policial', porta: [0, 15], mapa: Array.from({ length: 20 }, (_, y) => (y === 15 ? '0' : 'x') + (y < 5 ? '1' : '0').repeat(18)) },
    mezanino: {
        nome: 'Mezanino', porta: [0, 9], mapa: Array.from({ length: 13 }, (_, y) => (y === 9 ? '0' : 'x')
            + (y < 4 ? '2'.repeat(12) : y === 4 ? '000011110000' : '0'.repeat(12))),
    },
    ele: { nome: 'Em L', porta: [0, 4], mapa: Array.from({ length: 14 }, (_, y) => (y === 4 ? '0' : 'x') + (y < 7 ? '0'.repeat(13) : '0'.repeat(7) + 'x'.repeat(6))) },
};
// O JavaScript põe as chaves numéricas na frente; o Habbo mostra as letras primeiro.
for (const [m, [x, y, mapa]] of Object.entries(MODELOS).sort(([a], [b]) => (a < 'a') - (b < 'a'))) PLANTAS[`modelo_${m}`] = { nome: `Modelo ${m.toUpperCase()}`, porta: [x, y], mapa: mapa.split('|') };
// Plantas com áreas que no Habbo só se alcançam por teleporte.
export const SEPARADAS = ['n', 'z', '0', '1', '4', '7'].map(m => `modelo_${m}`);
// Casas da planta, sem contar a da porta.
export const casasDa = planta => (PLANTAS[planta] ?? planta).mapa.join('').replaceAll('x', '').length - 1;

const VIZINHOS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
// Quanto o colchão desenhado fica abaixo da altura que o catálogo dá para a cama.
export const COLCHAO = 1;
// O catálogo dá 1 a estas mesas, mas o tampo desenhado fica a .4.
export const MESA_BAIXA = /^(js_|hc_)?exe_s_table$/, TAMPO_BAIXO = .4;
const SUBIDA = 1.1, DESCIDA = 3, TETO = 40;

export const direcaoPara = (dx, dy) => [[7, 0, 1], [6, 0, 2], [5, 4, 3]][Math.sign(dy) + 1][Math.sign(dx) + 1];

export class Sala {
    #grade = null;
    #congelado = 0;
    constructor(dados, catalogo) {
        this.dados = dados; this.catalogo = catalogo;
        const p = PLANTAS[dados.planta] ?? dados.planta;   // nome de uma planta ou a própria planta
        this.porta = p.porta;
        this.piso = p.mapa.map(l => [...l].map(c => c === 'x' ? null : parseInt(c, 36)));
        this.largura = this.piso[0].length; this.fundo = this.piso.length;
        this.degraus = this.piso.map((l, y) => l.map((h, x) => h === null ? null
            : VIZINHOS.slice(0, 4).find(([dx, dy]) => this.base(x + dx, y + dy) === h + 1) ?? null));
        // Quarto salvo com a altura antiga: baixa o que ficou flutuando em cima da mesa.
        for (const mesa of dados.moveis ?? []) {
            if (!MESA_BAIXA.test(mesa.classe) || !this.info(mesa)) continue;
            const tampo = this.casas(this.info(mesa), mesa.x, mesa.y, mesa.dir).join(' ').split(' ');
            const acima = this.chao().filter(m => m !== mesa && m.z > mesa.z && this.info(m) && this.casas(this.info(m), m.x, m.y, m.dir).some(c => tampo.includes(c.join())));
            if (Math.abs(Math.min(...acima.map(m => m.z)) - mesa.z - 1) < .001) for (const m of acima) m.z -= 1 - TAMPO_BAIXO;
        }
    }

    congelarIndice() {
        if (++this.#congelado > 1) return;
        const g = new Map();
        for (const m of this.dados.moveis) {
            if (m.lado) continue;
            const info = this.info(m);
            if (!info) continue;
            for (const [cx, cy] of this.casas(info, m.x, m.y, m.dir)) {
                const k = `${cx},${cy}`;
                let lista = g.get(k);
                if (!lista) g.set(k, lista = []);
                lista.push(m);
            }
        }
        for (const lista of g.values()) lista.sort((a, b) => a.z - b.z || this.topo(a) - this.topo(b));
        this.#grade = g;
    }

    liberarIndice() {
        if (this.#congelado > 0 && --this.#congelado === 0) this.#grade = null;
    }

    base(x, y) { return this.piso[y]?.[x] ?? null; }
    info(m) { return this.catalogo.get(m.classe); }
    chao() { return this.dados.moveis.filter(m => !m.lado); }

    casas(info, x, y, dir) {
        const [w, h] = dir % 4 === 2 ? [info.y, info.x] : [info.x, info.y], l = [];
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) l.push([x + i, y + j]);
        return l;
    }

    // Móveis sobre a casa, de baixo para cima. "menos" é um móvel ou uma lista deles.
    em(x, y, menos) {
        if (this.#grade) {
            const lista = this.#grade.get(`${x},${y}`) ?? [];
            if (menos == null) return lista;
            const fora = [menos].flat();
            return lista.filter(m => !fora.includes(m));
        }
        const fora = [menos].flat();
        return this.chao().filter(m => !fora.includes(m) && this.casas(this.info(m), m.x, m.y, m.dir).some(c => c[0] === x && c[1] === y))
            .sort((a, b) => a.z - b.z || this.topo(a) - this.topo(b));
    }

    topo(m) { return m.z + this.info(m).altura; }
    emCima(m) { return !m.lado && this.casas(this.info(m), m.x, m.y, m.dir).some(c => this.em(...c).at(-1) !== m); }
    aberto(m) { return ['gate', 'teleport'].includes(this.info(m).cat) && m.estado === 1; }

    // Como um avatar fica nesta casa, ou null se não pode ficar.
    apoio(x, y) {
        const h = this.base(x, y);
        if (h === null) return null;
        const m = this.em(x, y).at(-1);
        if (!m) return { z: h + (this.degraus[y][x] ? .5 : 0), base: 'std' };
        const i = this.info(m);
        // O desenho sentado já inclui meia casa de altura.
        if (i.senta) return { z: this.topo(m) - .5, base: 'sit', movel: m };
        if (i.deita) return { z: this.topo(m) - COLCHAO, base: 'lay', movel: m };
        if (i.pisa) return { z: this.topo(m), base: 'std', movel: m };
        if (this.aberto(m)) return { z: m.z, base: 'std', movel: m };
        return null;
    }

    // Casas que uma pessoa ocupa ao usar esta: na cama, a faixa inteira, do travesseiro aos pés.
    lugar(x, y) {
        const { base, movel: m } = this.apoio(x, y) ?? {};
        if (base !== 'lay') return [[x, y]];
        return this.casas(this.info(m), m.x, m.y, m.dir).filter(c => m.dir % 4 === 2 ? c[1] === y : c[0] === x);
    }

    // Lugares do móvel que podem ser usados: um por assento, um por lado da cama.
    lugares(m) {
        return this.casas(this.info(m), m.x, m.y, m.dir).filter(c => this.apoio(...c)?.movel === m)
            .map(c => this.lugar(...c)).filter((l, i, t) => t.findIndex(o => o[0].join() === l[0].join()) === i);
    }

    // Altura de quem passa pela casa, sem contar a do assento.
    #passo(x, y) {
        const a = this.apoio(x, y);
        return a && (a.base === 'std' ? a.z : a.movel.z);
    }

    // Caminho até o lugar da casa pedida. ocupada(x, y) diz se há outro avatar na casa; saidas são as casas de onde dá para partir.
    caminho(de, para, ocupada = () => false, saidas = [de]) {
        this.congelarIndice();
        try {
            const alvos = this.lugar(...para), igual = (a, b) => a[0] === b[0] && a[1] === b[1];
            if (!this.apoio(...para) || alvos.some(c => ocupada(...c) || saidas.some(o => igual(o, c)))) return [];
            const passaOcupada = this.dados.atravessar ? () => false : ocupada;
            const r = this.#rota(saidas, alvos, passaOcupada, []);
            // Sem passagem pelo piso, vai por cima do próprio sofá ou cama.
            return r.length ? r : this.#rota(saidas, alvos, passaOcupada, [this.apoio(...de)?.movel, this.apoio(...para).movel]);
        } finally {
            this.liberarIndice();
        }
    }

    // Busca em largura nas 8 direções.
    #rota(saidas, alvos, ocupada, atravessa) {
        const veio = new Map(saidas.map(c => [c.join(), null])), fila = [...saidas];
        const passa = (x, y) => { const p = this.apoio(x, y); return !!p && (p.base === 'std' || atravessa.includes(p.movel)) && !ocupada(x, y); };
        for (const [x, y] of fila) {
            for (const [dx, dy] of VIZINHOS) {
                const a = x + dx, b = y + dy, k = `${a},${b}`, alvo = alvos.some(c => c[0] === a && c[1] === b);
                if (veio.has(k) || !(alvo || passa(a, b))) continue;
                if (dx && dy && !(passa(x + dx, y) && passa(x, y + dy))) continue;
                const sobe = this.#passo(a, b) - (this.#passo(x, y) ?? this.base(x, y));
                if (sobe > SUBIDA || sobe < -DESCIDA) continue;
                veio.set(k, [x, y]);
                if (alvo) {
                    const r = [];
                    for (let c = [a, b]; veio.get(c.join()); c = veio.get(c.join())) r.unshift(c);
                    return r;
                }
                fila.push([a, b]);
            }
        }
        return [];
    }

    // Altura em que o móvel assentaria, ou null se não cabe.
    encaixe(info, x, y, dir, menos, ocupada = () => false) {
        let z = 0, piso = null;
        for (const [a, b] of this.casas(info, x, y, dir)) {
            const h = this.base(a, b);
            if (h === null || piso !== null && h !== piso || this.degraus[b][a] || a === this.porta[0] && b === this.porta[1]) return null;
            if (ocupada(a, b) && !(info.pisa || info.senta || info.deita)) return null;
            piso = h;
            const t = this.em(a, b, menos).at(-1);
            if (t && !(this.info(t).empilha || this.info(t).pisa)) return null;
            z = Math.max(z, t ? this.topo(t) : h);
        }
        return z > TETO ? null : z;
    }

    // Trechos de parede: lado 'e' corre ao longo de y (à esquerda), 'd' ao longo de x (à direita).
    paredes() {
        const l = [], daPorta = (x, y) => x === this.porta[0] && y === this.porta[1];
        for (let y = 0; y < this.fundo; y++) {
            const x = this.piso[y].findIndex((h, i) => h !== null && !daPorta(i, y));
            if (x >= 0) l.push({ lado: 'e', x, y, porta: daPorta(x - 1, y) });
        }
        for (let x = 0; x < this.largura; x++) {
            const y = this.piso.findIndex((lin, j) => (lin[x] ?? null) !== null && !daPorta(x, j));
            if (y >= 0) l.push({ lado: 'd', x, y, porta: false });
        }
        return l.sort((a, b) => a.x + a.y - b.x - b.y);
    }
}
