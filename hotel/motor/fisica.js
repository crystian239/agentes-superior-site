// Física de bolas e discos: rolam, quicam em paredes, móveis e pessoas, batem entre si e são chutados por quem passa.
// Posições em casas (x, y) e alturas em casas (1 = 32 px). Velocidades em casas por segundo.

const TIPOS = [
    // Bola de futebol e bolinhas de mascote: quicam um pouco e param em poucas casas.
    { re: /^(fball_ball\d?|toy1|pet_toy_ball)(\*|$)/, atrito: 1.1, freio: .5, parede: .65, quique: .45, gravidade: 26, chute: 7, conduz: 3.3, alto: 4.2 },
    // Bola de praia: leve, sobe alto, quica muito e perde velocidade rápido.
    { re: /^bw_bball(\*|$)/, atrito: 1.7, freio: .4, parede: .8, quique: .7, gravidade: 11, chute: 5.5, conduz: 3, alto: 5 },
    // Discos de hóquei e do Banzai: deslizam rente ao chão e quase não perdem força nas tabelas.
    { re: /^(bb|es)_puck(\*|$)/, atrito: .3, freio: .35, parede: .9, quique: 0, gravidade: 0, chute: 8, conduz: 3.6, alto: 0 },
];
export const tipoFisico = classe => TIPOS.find(t => t.re.test(classe)) ?? null;

const GOL = /^fball_goal_([rgby])/;
const RAIO = .2, SUBIDA = .3, PASSO_MAX = .15, ESPERA = .35;

export class Fisica {
    #estados = new WeakMap();
    #sala = null;
    bolas = [];
    constructor(motor, eventos = {}) { Object.assign(this, { motor, eventos }); }

    // Altura em que a bola rola nesta casa, ou null se ali há parede, porta ou móvel que barra.
    chao(x, y) {
        const s = this.motor.sala, h = s.base(x, y);
        if (h === null || x === s.porta[0] && y === s.porta[1]) return null;
        const topo = s.em(x, y, this.bolas).at(-1);
        if (!topo) return h + (s.degraus[y][x] ? .5 : 0);
        if (GOL.test(topo.classe)) return topo.z;   // a rede deixa a bola entrar
        return s.info(topo)?.pisa ? s.topo(topo) : null;
    }

    #estado(m) {
        let e = this.#estados.get(m);
        // Alguém mudou a bola de lugar (mão, WIRED, outra sala): recomeça parada onde ela está.
        if (!e || e.cx !== m.x || e.cy !== m.y) {
            e = { x: m.x, y: m.y, cx: m.x, cy: m.y, h: 0, vx: 0, vy: 0, vz: 0, piso: m.z, espera: 0, parada: true, gol: null };
            this.#estados.set(m, e); this.motor.posicoes.delete(m);
        }
        return e;
    }

    // Empurra a bola: dx, dy dão a direção; forca em casas por segundo; alto é o impulso para cima.
    chutar(m, dx, dy, forca, alto = 0) {
        const t = tipoFisico(m.classe), e = this.#estado(m), n = Math.hypot(dx, dy);
        if (!t || !n) return;
        Object.assign(e, { vx: dx / n * forca, vy: dy / n * forca, vz: Math.max(e.vz, t.gravidade ? alto : 0), espera: ESPERA, parada: false });
    }

    atualizar(dt) {
        const { motor } = this, sala = motor.sala;
        if (!sala) return;
        if (sala !== this.#sala) { this.#sala = sala; this.#estados = new WeakMap(); }
        this.bolas = sala.dados.moveis.filter(m => !m.lado && m !== motor.colocando?.movel && tipoFisico(m.classe));
        if (!this.bolas.length) return;
        const lista = this.bolas.map(m => [m, this.#estado(m), tipoFisico(m.classe)]);
        for (const [, e] of lista) e.espera = Math.max(0, e.espera - dt);
        this.#chutes(lista);
        // Passos curtos para nenhuma bola atravessar uma parede ou outra bola num quadro lento.
        const rapida = Math.max(...lista.map(([, e]) => Math.hypot(e.vx, e.vy)));
        const n = Math.min(12, Math.max(1, Math.ceil(rapida * dt / PASSO_MAX))), h = dt / n;
        for (let i = 0; i < n; i++) {
            for (const [m, e, t] of lista) if (!e.parada) this.#mover(m, e, t, h);
            this.#batidas(lista);
        }
    }

    // Quem anda e encosta na bola a leva junto; se a casa dela era o destino, chuta com força.
    #chutes(lista) {
        for (const a of this.motor.avatares) {
            if (!a.de) continue;
            const dx = a.para[0] - a.de[0], dy = a.para[1] - a.de[1], n = Math.hypot(dx, dy);
            if (!n) continue;
            const ux = dx / n, uy = dy / n;
            for (const [m, e, t] of lista) {
                if (e.espera > 0 || e.h > .6) continue;
                const rx = e.x - a.x, ry = e.y - a.y, d = Math.hypot(rx, ry);
                if (d > .6 || rx * ux + ry * uy < -.05) continue;   // atrás de quem anda não conta
                const destino = !a.caminho.length && a.casa[0] === Math.round(e.x) && a.casa[1] === Math.round(e.y);
                // A direção mistura o passo com o lado em que a bola foi tocada.
                this.chutar(m, ux + rx * .6, uy + ry * .6, destino ? t.chute : t.conduz, destino ? t.alto : t.alto * .25);
                this.eventos.chute?.(m, a, destino);
            }
        }
    }

    #mover(m, e, t, dt) {
        // Altura: sobe, cai e quica.
        if (t.gravidade && (e.h > 0 || e.vz > 0)) {
            e.vz -= t.gravidade * dt; e.h += e.vz * dt;
            if (e.h <= 0) { e.h = 0; e.vz = -e.vz * t.quique; if (e.vz < 1.2) e.vz = 0; }
        }
        const noChao = e.h === 0, v = Math.hypot(e.vx, e.vy);
        if (v) {
            const nova = Math.max(0, v * Math.exp(-(noChao ? t.atrito : .15) * dt) - (noChao ? t.freio : 0) * dt);
            e.vx *= nova / v; e.vy *= nova / v;
        }

        const cx = Math.round(e.x), cy = Math.round(e.y), aqui = e.piso + e.h;
        const pode = (x, y) => {
            if (x === cx && y === cy) return true;
            const z = this.chao(x, y);
            return z !== null && z - aqui <= SUBIDA;
        };
        let nx = e.x + e.vx * dt, ny = e.y + e.vy * dt, bateu = false;
        // A borda da bola encosta antes do centro.
        const bx = Math.round(nx + Math.sign(e.vx) * RAIO), by = Math.round(ny + Math.sign(e.vy) * RAIO);
        if (bx !== cx && !pode(bx, cy)) { e.vx = -e.vx * t.parede; nx = e.x; bateu = true; }
        if (by !== cy && !pode(cx, by)) { e.vy = -e.vy * t.parede; ny = e.y; bateu = true; }
        if (!bateu && bx !== cx && by !== cy && !pode(bx, by)) { e.vx = -e.vx * t.parede; e.vy = -e.vy * t.parede; nx = e.x; ny = e.y; bateu = true; }
        if (bateu) this.eventos.batida?.(m);
        e.x = nx; e.y = ny;

        const tx = Math.round(e.x), ty = Math.round(e.y);
        if (tx !== e.cx || ty !== e.cy) {
            const z = this.chao(tx, ty) ?? e.piso;
            // Descer um degrau vira queda; subir um tapete só ergue a bola.
            if (t.gravidade) e.h = Math.max(0, e.h + e.piso - z);
            Object.assign(m, { x: tx, y: ty, z }); Object.assign(e, { cx: tx, cy: ty, piso: z });
            const rede = this.motor.sala.em(tx, ty, this.bolas).find(o => GOL.test(o.classe));
            if (rede && e.gol !== rede) {
                e.vx *= .15; e.vy *= .15;
                this.eventos.gol?.(rede.classe.match(GOL)[1], m, rede);
            }
            e.gol = rede ?? null;
        }

        // Devagar, assenta no centro da casa, como os móveis do Habbo.
        const lenta = Math.hypot(e.vx, e.vy);
        if (e.h === 0 && e.vz === 0 && lenta < .6) {
            const k = Math.min(1, dt * 7);
            e.x += (tx - e.x) * k; e.y += (ty - e.y) * k;
            e.vx *= 1 - k; e.vy *= 1 - k;
            if (lenta < .05 && Math.abs(e.x - tx) < .01 && Math.abs(e.y - ty) < .01) {
                Object.assign(e, { x: tx, y: ty, vx: 0, vy: 0, parada: true });
                this.motor.posicoes.delete(m);
                this.eventos.parou?.(m);
                return;
            }
        }
        this.motor.posicoes.set(m, [e.x, e.y, e.piso, e.h]);
    }

    // Bola contra bola e bola contra quem está parado no caminho.
    #batidas(lista) {
        for (let i = 0; i < lista.length; i++) {
            const [, a, ta] = lista[i];
            for (let j = i + 1; j < lista.length; j++) {
                const [, b, tb] = lista[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
                if (d >= RAIO * 2.4 || Math.abs(a.h - b.h) > .5) continue;
                // Duas assentando na mesma casa ficam juntas, sem se empurrar para sempre.
                if (Math.hypot(a.vx, a.vy) < .6 && Math.hypot(b.vx, b.vy) < .6) continue;
                const nx = d ? dx / d : 1, ny = d ? dy / d : 0, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                const sobra = (RAIO * 2.4 - d) / 2;
                a.x -= nx * sobra; a.y -= ny * sobra; b.x += nx * sobra; b.y += ny * sobra;
                a.parada = b.parada = false;
                if (rel <= 0) continue;
                const imp = rel * (1 + Math.min(ta.parede, tb.parede)) / 2;
                a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
            }
        }
        for (const p of this.motor.avatares) {
            if (p.de) continue;
            for (const [m, e, t] of lista) {
                if (e.parada || e.h > .8) continue;
                const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
                if (d >= .45 || !d) continue;
                const nx = dx / d, ny = dy / d, vn = e.vx * nx + e.vy * ny;
                if (vn < 0) { e.vx -= (1 + t.parede * .6) * vn * nx; e.vy -= (1 + t.parede * .6) * vn * ny; this.eventos.batida?.(m); }
            }
        }
    }
}
