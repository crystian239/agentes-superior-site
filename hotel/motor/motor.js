import { tela } from './nitro.js';
import { Mobi, QPS } from './mobi.js';
import { TELA } from './avatar.js';
import { infoItemMao } from './itens-mao.js';
export { PLACAS } from './avatar.js';
import { direcaoPara, COLCHAO } from './sala.js';

const PAREDE = 115, ALTURA_PORTA = 84, ESPESSURA = .25, PASSO = .5;   // PASSO: segundos por casa
// Peso de cada eixo na ordem de desenho, segundo a câmera do Habbo.
const PROF_CASA = 612, PROF_Z = 408, PROF_CAMADA = .707;
// Ajuste, em pixels, do corpo sentado e do deitado em relação ao assento e ao colchão.
const SENTADO = { y: 16 }, DEITADO = { x: 31, y: 22 };
// Quem deita fica por cima do colchão e da coberta (camadas até 1274) e atrás da borda da frente e do saco de dormir (1342 ou mais).
const PROF_PE = 10, PROF_DEITADO = 1300;
// Os sofás do Habbo avançam 1000 por assento nas camadas; quem senta acompanha, para ficar entre a almofada e o encosto ou o braço.
const PROF_ASSENTO = 1000 * PROF_CAMADA;

// Centro da casa (x, y) na altura z, em pixels do mundo.
const hexDe = rgb => `#${rgb.match(/\d+/g).map(v => (+v).toString(16).padStart(2, '0')).join('')}`;
export const noMundo = (x, y, z = 0) => [(x - y) * 32, (x + y) * 16 - z * 32];
export const atalhoMobi = e => e.altKey ? 'mover' : e.ctrlKey || e.metaKey ? 'guardar' : e.shiftKey ? 'girar' : null;
const profundidade = (x, y, z) => (x + y) * PROF_CASA + z * PROF_Z;
export const profSentado = (m, x, y) => profundidade(m.x, m.y, m.z) + (x + y - m.x - m.y) * PROF_ASSENTO + PROF_PE;

// Profundidade ajustada para evitar z-fighting em tapetes e melhorar sobreposição de mobis maiores.
export function profundidadeMobi(m, info, x = m.x, y = m.y, z = m.z, chao = 0) {
    const prof = profundidade(x, y, z);
    if (!info) return prof;
    if (info.pisa && info.altura <= .1) {
        // Rente ao chão, vale a pilha e não a casa: senão o piso da casa da frente cobre o tapete que está em cima dele.
        const pilha = Math.max(0, z - chao);
        return pilha <= .1001 ? -4e5 + pilha * 2e6 + (info.cat === 'rug' ? 3000 : 0) + x + y : prof - 30;
    }
    if (!info.senta && !info.deita) {
        const [w, h] = m.dir % 4 === 2 ? [info.y, info.x] : [info.x, info.y];
        if (w > 1 || h > 1) {
            let bias = ((w - 1) + (h - 1)) * .5 * PROF_CASA;
            if (info.empilha) bias = Math.min(bias, Math.max(0, info.altura * PROF_Z - 40));
            return prof + bias;
        }
    }
    return prof;
}

export const noQuadro = (p, vis) => p.x + p.w >= vis.x0 && p.x <= vis.x1 && p.y + p.h >= vis.y0 && p.y <= vis.y1;

const cacheMascotes = new Map();
function obterCanvasMascote(a) {
    const esp = a.especie || 'cachorro', cor = a.corPet || '#c58b4e', espelho = a.dir >= 4 && a.dir <= 6 ? -1 : 1;
    const chave = `${esp}|${cor}|${espelho}|${!!a.noChao}|${!!a.dormindo}`;
    if (!cacheMascotes.has(chave)) {
        const c = tela(64, 64);
        desenharMascote(c.getContext('2d'), a, 32, 54);
        if (cacheMascotes.size >= 128) cacheMascotes.delete(cacheMascotes.keys().next().value);
        cacheMascotes.set(chave, c);
    }
    return cacheMascotes.get(chave);
}

const tom = (hex, f) => `rgb(${[1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).join()})`;

function poligono(ctx, pontos, cor, linha) {
    ctx.beginPath();
    pontos.forEach(p => ctx.lineTo(p[0], p[1]));
    ctx.closePath();
    ctx.fillStyle = cor; ctx.fill();
    if (linha) { ctx.strokeStyle = linha; ctx.stroke(); }
}

// Polígono convexo sem suavização, linha a linha: o Habbo desenha a sala com pixels inteiros.
function chapa(ctx, pontos, cor) {
    ctx.fillStyle = cor;
    const ys = pontos.map(p => p[1]);
    for (let y = Math.round(Math.min(...ys)); y < Math.round(Math.max(...ys)); y++) {
        const xs = pontos.flatMap(([ax, ay], i) => {
            const [bx, by] = pontos[(i + 1) % pontos.length], m = y + .5;
            return (ay <= m) !== (by <= m) ? [ax + (bx - ax) * (m - ay) / (by - ay)] : [];
        });
        if (xs.length) { const a = Math.round(Math.min(...xs)); ctx.fillRect(a, y, Math.round(Math.max(...xs)) - a, 1); }
    }
}

function bloco(ctx, x0, y0, x1, y1, z, base, cor) {
    const p = noMundo;
    chapa(ctx, [p(x0, y1, z), p(x1, y1, z), p(x1, y1, base), p(x0, y1, base)], tom(cor, .87));
    chapa(ctx, [p(x1, y0, z), p(x1, y1, z), p(x1, y1, base), p(x1, y0, base)], tom(cor, .73));
    chapa(ctx, [p(x0, y0, z), p(x1, y0, z), p(x1, y1, z), p(x0, y1, z)], cor);
}

export class Avatar {
    constructor(nome, figura, x, y, dir = 2) {
        Object.assign(this, { nome, figura, x, y, z: 0, dir, casa: [x, y], caminho: [], base: 'std', andou: 0, danca: 0, aceno: 0, fala: 0, rosto: null, rostoAte: 0 });
    }
    parar() { this.caminho = []; }
    levantar() { this.noChao = this.dormindo = false; this.danca = 0; this.gesto = null; }
}

function desenharGesto(ctx, a, x, y, tempo, reduzir) {
    const t = reduzir ? 0 : tempo;
    ctx.save();
    ctx.textAlign = 'center'; ctx.font = 'bold 14px Verdana'; ctx.lineWidth = 3;
    ctx.strokeStyle = '#14232a'; ctx.fillStyle = '#fff';
    if (a.dormindo) {
        for (let i = 0; i < 3; i++) {
            const f = (t * .6 + i / 3) % 1, dx = Math.round(10 * f), dy = Math.round(25 * f);
            ctx.font = `bold ${10 + Math.round(6 * f)}px Verdana`;
            ctx.globalAlpha = Math.min(1, (1 - f) * 4);
            ctx.strokeText('z', x + dx, y - dy); ctx.fillText('z', x + dx, y - dy);
        }
    } else if (a.gesto === 'Beijo' && a.restante < 1.55) {
        const f = reduzir ? .6 : 1 - a.restante / 1.55;
        x += Math.round([1, 1, 1, 0, -1, -1, -1, 0][a.dir] * (19 + 28 * f));
        y += Math.round(51 - 43 * f);
        ctx.globalAlpha = Math.min(1, a.restante * 3);
        ctx.fillStyle = '#a82149';
        ctx.fillRect(x - 5, y - 4, 4, 1); ctx.fillRect(x + 1, y - 4, 4, 1);
        for (const [i, w] of [6, 6, 5, 4, 3, 2, 1].entries()) ctx.fillRect(x - w, y + i - 3, w * 2, 1);
        ctx.fillStyle = '#ff567a'; ctx.fillRect(x - 5, y - 3, 10, 2); ctx.fillRect(x - 3, y - 1, 6, 2);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y - 3, 2, 1);
    }
    ctx.restore();
}

function desenharEfeitoAvatar(ctx, a, x, y, tempo, reduzir) {
    const t = reduzir ? 0 : tempo, id = a.efeitoId;
    ctx.save();
    if (id === 1) { // Holofote
        const g = ctx.createLinearGradient(x, y - 140, x, y + 6);
        g.addColorStop(0, 'rgba(255,244,179,.08)');
        g.addColorStop(1, 'rgba(255,244,179,.38)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - 14, y - 140); ctx.lineTo(x + 14, y - 140); ctx.lineTo(x + 28, y + 4); ctx.lineTo(x - 28, y + 4); ctx.closePath(); ctx.fill();
    } else if (id === 2 || id === 14) { // Hoverboard azul / Prancha dourada
        ctx.fillStyle = id === 14 ? '#e5b228' : '#3a9fe8';
        ctx.fillRect(x - 18, y - 4, 36, 6);
        ctx.fillStyle = '#fff9'; ctx.fillRect(x - 12, y - 3, 24, 2);
    } else if (id === 3) { // Disco voador
        ctx.fillStyle = '#8fa4b8'; ctx.fillRect(x - 22, y - 6, 44, 7);
        ctx.fillStyle = '#73f5ff'; ctx.fillRect(x - 14, y - 9, 28, 3);
    } else if (id === 12) { // Gelo
        ctx.fillStyle = 'rgba(130,220,255,.38)'; ctx.strokeStyle = '#d4f6ff';
        ctx.fillRect(x - 16, y - 78, 32, 80); ctx.strokeRect(x - 16, y - 78, 32, 80);
    } else if (id === 15) { // Escudo azul
        ctx.strokeStyle = '#47a8ff'; ctx.fillStyle = 'rgba(71,168,255,.16)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y - 44, 22, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (id === 17) { // Arco-íris
        ['#ff4d4d', '#ffaa22', '#ffef4d', '#4dd45a', '#4da6ff', '#a855f7'].forEach((cor, i) => {
            ctx.strokeStyle = cor; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x, y - 34, 22 + i * 2, Math.PI, 0); ctx.stroke();
        });
    } else if (id !== 13) { // Partículas (Centelha, Tocha, Jetpack, Borboletas, Vagalumes, Corações, Moscas, Raio, Fogo)
        const cor = { 4: '#ffe066', 5: '#ff8a24', 6: '#ff6d3d', 7: '#ff9ce6', 8: '#e3ff70', 9: '#ff4f7a', 10: '#333', 11: '#49ff68', 16: '#ff5222' }[id] ?? '#ffe066';
        ctx.fillStyle = cor;
        for (let i = 0; i < 4; i++) {
            const ang = t * 3 + i * Math.PI / 2;
            const px = Math.round(x + Math.cos(ang) * 18);
            const py = Math.round(y - 46 + Math.sin(ang * 1.4) * 20);
            ctx.fillRect(px - 2, py - 2, 4, 4);
        }
    }
    ctx.restore();
}

function desenharItemMao(ctx, a, x, y) {
    const info = infoItemMao(a.handitem);
    if (!info) return;
    const lado = [1, 1, 1, 0, -1, -1, -1, 0][a.dir] || 1;
    const hx = Math.round(x + lado * 13), hy = Math.round(y - (a.bebendo > 0 ? 18 : 0));
    ctx.save();
    if (info.tipo === 'flor') {
        ctx.fillStyle = '#2d8a3e'; ctx.fillRect(hx - 1, hy - 2, 2, 9);
        ctx.fillStyle = info.cor; ctx.fillRect(hx - 4, hy - 9, 8, 8);
        ctx.fillStyle = '#ffef99'; ctx.fillRect(hx - 1, hy - 6, 2, 2);
    } else if (info.tipo === 'casquinha') {
        ctx.fillStyle = '#d49a6a'; ctx.fillRect(hx - 3, hy - 1, 6, 7);
        ctx.fillStyle = info.cor; ctx.fillRect(hx - 4, hy - 8, 8, 8);
        ctx.fillStyle = '#fff9'; ctx.fillRect(hx - 2, hy - 7, 2, 3);
    } else if (info.tipo === 'garrafa') {
        ctx.fillStyle = '#14232a'; ctx.fillRect(hx - 4, hy - 8, 8, 13); ctx.fillRect(hx - 2, hy - 12, 4, 4);
        ctx.fillStyle = info.cor; ctx.fillRect(hx - 3, hy - 7, 6, 11); ctx.fillRect(hx - 1, hy - 11, 2, 4);
        ctx.fillStyle = '#fff9'; ctx.fillRect(hx - 2, hy - 5, 1, 6);
    } else if (info.tipo === 'comida') {
        ctx.fillStyle = '#14232a'; ctx.fillRect(hx - 6, hy - 5, 12, 9);
        ctx.fillStyle = info.cor; ctx.fillRect(hx - 5, hy - 4, 10, 7);
        ctx.fillStyle = '#fff7'; ctx.fillRect(hx - 4, hy - 3, 4, 2);
    } else if (info.tipo === 'camera') {
        ctx.fillStyle = '#14232a'; ctx.fillRect(hx - 6, hy - 5, 12, 9);
        ctx.fillStyle = '#444'; ctx.fillRect(hx - 5, hy - 4, 10, 7);
        ctx.fillStyle = '#9be7ff'; ctx.fillRect(hx - 2, hy - 2, 4, 4);
    } else if (info.tipo === 'pocao') {
        ctx.fillStyle = '#14232a'; ctx.fillRect(hx - 4, hy - 4, 8, 9); ctx.fillRect(hx - 2, hy - 9, 4, 5);
        ctx.fillStyle = info.cor; ctx.fillRect(hx - 3, hy - 3, 6, 7);
        ctx.fillStyle = '#fff9'; ctx.fillRect(hx - 2, hy - 2, 2, 3);
    } else {
        ctx.fillStyle = '#14232a'; ctx.fillRect(hx - 5, hy - 8, 10, 12);
        ctx.fillStyle = info.cor; ctx.fillRect(hx - 4, hy - 7, 8, 10);
        ctx.fillStyle = '#fff9'; ctx.fillRect(hx - 3, hy - 6, 2, 5);
    }
    ctx.restore();
}

function desenharMascote(ctx, a, x, y) {
    const cor = a.corPet || '#c58b4e', esp = a.especie || 'cachorro';
    const px = Math.round(x), py = Math.round(y + (a.noChao ? 6 : 0));
    const espelho = a.dir >= 4 && a.dir <= 6 ? -1 : 1;
    ctx.save();
    ctx.translate(px, py); ctx.scale(espelho, 1);
    ctx.fillStyle = '#0003'; ctx.fillRect(-13, -3, 26, 6);
    if (esp === 'pinguim') {
        ctx.fillStyle = cor; ctx.fillRect(-9, -28, 18, 24);
        ctx.fillStyle = '#f5f5f5'; ctx.fillRect(-6, -20, 12, 14);
        ctx.fillStyle = '#ff9900'; ctx.fillRect(6, -22, 6, 4); ctx.fillRect(-7, -4, 6, 4); ctx.fillRect(2, -4, 6, 4);
    } else if (esp === 'coelho') {
        ctx.fillStyle = cor; ctx.fillRect(-9, -18, 18, 15); ctx.fillRect(-7, -30, 5, 13); ctx.fillRect(2, -30, 5, 13);
        ctx.fillStyle = '#f2a6b3'; ctx.fillRect(-6, -28, 3, 9); ctx.fillRect(3, -28, 3, 9);
    } else if (esp === 'dragao') {
        ctx.fillStyle = cor; ctx.fillRect(-12, -22, 24, 18); ctx.fillRect(4, -32, 12, 12); ctx.fillRect(-18, -14, 7, 5);
        ctx.fillStyle = '#ffae34'; ctx.fillRect(-10, -28, 10, 8); ctx.fillRect(14, -27, 4, 3);
    } else if (esp === 'gato') {
        ctx.fillStyle = cor; ctx.fillRect(-10, -18, 20, 14); ctx.fillRect(2, -28, 11, 11); ctx.fillRect(-16, -24, 5, 12);
        ctx.fillRect(2, -33, 4, 5); ctx.fillRect(9, -33, 4, 5);
    } else {
        ctx.fillStyle = cor; ctx.fillRect(-12, -19, 24, 15); ctx.fillRect(3, -30, 12, 12); ctx.fillRect(-17, -19, 6, 4);
        ctx.fillStyle = '#5a3825'; ctx.fillRect(1, -28, 4, 9); ctx.fillRect(13, -23, 3, 3);
    }
    ctx.fillStyle = a.dormindo ? '#333' : '#111';
    ctx.fillRect(6, esp === 'pinguim' ? -24 : -26, 3, a.dormindo ? 1 : 3);
    ctx.restore();
}

function desenharEtiqueta(ctx, a, x, y) {
    const txt = a.tipo === 'visitante' ? a.nome : `[${a.tipo === 'pet' ? 'PET' : 'BOT'}] ${a.nome}`;
    ctx.save();
    ctx.font = 'bold 10px Verdana';
    const w = Math.ceil(ctx.measureText(txt).width) + 8;
    ctx.fillStyle = a.tipo === 'pet' ? '#4a3520d8' : a.tipo === 'visitante' ? '#1c5a63d8' : '#183847d8';
    ctx.fillRect(Math.round(x - w / 2), Math.round(y - 12), w, 14);
    ctx.strokeStyle = '#fff6'; ctx.strokeRect(Math.round(x - w / 2), Math.round(y - 12), w, 14);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, Math.round(x), Math.round(y - 5));
    ctx.restore();
}

export function quadroGiro(dir, anterior, segundos) {
    const t = segundos / .2;
    if (t >= 1) return { dir, dx: 0, dy: 0 };
    return {
        dir: t < .5 ? anterior : dir,
        dx: Math.round(4 * Math.sin(2 * Math.PI * t)),
        dy: -Math.round(32 * t * (1 - t)) || 0,
    };
}

// Desenho coberto por uma cor, para o efeito WIRED de realce.
const tingidos = new WeakMap();
function tingido(imagem, cor, forca) {
    const chave = cor + forca, feitos = tingidos.get(imagem) ?? new Map();
    if (!feitos.has(chave)) {
        const c = tela(imagem.width, imagem.height), ctx = c.getContext('2d');
        ctx.drawImage(imagem, 0, 0);
        ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = forca; ctx.fillStyle = cor; ctx.fillRect(0, 0, c.width, c.height);
        if (feitos.size > 8) feitos.clear();
        tingidos.set(imagem, feitos.set(chave, c));
    }
    return feitos.get(chave);
}

// Mobi escolhido em uma peça WIRED: contorno branco e corpo cinza, como no Habbo.
const realces = new WeakMap();
function realce(imagem) {
    if (!realces.has(imagem)) {
        const { width: w, height: h } = imagem, c = tela(w, h), d = imagem.getContext('2d').getImageData(0, 0, w, h);
        for (let i = 0; i < d.data.length; i += 4) d.data.fill(d.data[i] || d.data[i + 1] || d.data[i + 2] ? 153 : 255, i, i + 3);
        c.getContext('2d').putImageData(d, 0, 0);
        realces.set(imagem, c);
    }
    return realces.get(imagem);
}

export class Motor {
    #giros = new WeakMap();
    #deslizes = new WeakMap();   // móvel ou avatar -> de onde vem, em quanto tempo e com que curva
    #hoverCache = null;
    aparencias = new WeakMap();  // móvel -> { alfa, atravessa, cor, forca } postos pelo WIRED
    cliques = new WeakMap();     // móvel -> { modo, semSelecao, semUso } postos por wf_act_click_conf
    posicoes = new WeakMap();    // bola em movimento -> [x, y, piso, altura do voo], posta pela física
    fisica = null;               // quem move bolas e discos a cada quadro
    cameraTravada = false;
    tremor = { x: 0, y: 0 };
    metricas = { total: 0, desenhados: 0, cortados: 0, avatares: 0 };
    constructor(canvas, figurino, dancas, eventos) {
        Object.assign(this, { canvas, figurino, dancas, eventos, ctx: canvas.getContext('2d') });
        this.reduzir = matchMedia('(prefers-reduced-motion: reduce)');
        this.sala = null; this.avatares = []; this.tempo = 0;
        this.camera = { x: 0, y: 0, zoom: 1 };
        this.mouse = null; this.colocando = null; this.selecionado = null; this.desenhados = [];
        this.efeitos = {};      // nome -> quadros prontos
        this.marcados = null;   // mobis escolhidos na janela do WIRED, ou null com ela fechada
        this.visuais = new Map();   // classe -> Mobi pronto, ou null enquanto carrega ou se falhou
        this.#entrada();
        new ResizeObserver(() => this.#redimensionar()).observe(canvas);
        this.#redimensionar();
        let antes = performance.now();
        const quadro = agora => {
            const dt = Math.min((agora - antes) / 1000, .1); antes = agora;
            if (this.sala) { this.atualizar(dt); this.desenhar(); }
            requestAnimationFrame(quadro);
        };
        requestAnimationFrame(quadro);
    }

    // ---------- Sala e câmera

    entrar(sala, avatares) {
        this.sala = sala; this.avatares = avatares;
        this.colocando = null; this.selecionar(null);
        this.pintarSala();
        avatares.forEach(a => { a.levantar(); this.#pousar(a); });
        this.centralizar();
    }

    centralizar() {
        const f = this.fundoSala, m = 40;
        const cabe = Math.min(this.largura / (f.imagem.width + m), this.altura / (f.imagem.height + m));
        // Só zooms que mantêm o pixel inteiro, menos em telas pequenas.
        this.camera.zoom = cabe >= 2 ? 2 : cabe >= 1 ? 1 : Math.max(.3, cabe);
        this.camera.x = f.x + f.imagem.width / 2; this.camera.y = f.y + f.imagem.height / 2;
    }

    #redimensionar() {
        const r = this.canvas.getBoundingClientRect(), d = devicePixelRatio || 1;
        this.largura = r.width; this.altura = r.height;
        this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    }

    paraTela(x, y) {
        const { camera: c } = this;
        return [(x - c.x) * c.zoom + this.largura / 2, (y - c.y) * c.zoom + this.altura / 2];
    }
    paraMundo(x, y) {
        const { camera: c } = this;
        return [(x - this.largura / 2) / c.zoom + c.x, (y - this.altura / 2) / c.zoom + c.y];
    }

    zoom(fator, px = this.largura / 2, py = this.altura / 2) {
        const [mx, my] = this.paraMundo(px, py), c = this.camera;
        c.zoom = Math.max(.3, Math.min(4, c.zoom * fator));
        c.x = mx - (px - this.largura / 2) / c.zoom; c.y = my - (py - this.altura / 2) / c.zoom;
    }

    // Piso e paredes só mudam com a sala, então ficam prontos em uma imagem.
    pintarSala() {
        const s = this.sala, { cor: piso } = s.dados.piso, parede = s.dados.parede.cor;
        let maior = 0; const cantos = [];
        s.piso.forEach((l, y) => l.forEach((h, x) => { if (h !== null) { maior = Math.max(maior, h); cantos.push([x, y, h]); } }));
        const paredePx = s.dados.planta?.alturaParede != null ? Math.max(0, s.dados.planta.alturaParede) * 32 : PAREDE;
        const xs = cantos.map(([x, y]) => (x - y) * 32), ys = cantos.map(([x, y]) => (x + y) * 16);
        const x0 = Math.min(...xs) - 48, y0 = Math.min(...ys) - maior * 32 - paredePx - 32;
        const c = tela(Math.max(...xs) + 48 - x0, Math.max(...ys) + 32 - y0), ctx = c.getContext('2d');
        ctx.translate(-x0, -y0);

        this.paredes = s.dados.parede?.oculta ? [] : s.paredes();
        const alto = maior + paredePx / 32, e = .5, t = ESPESSURA;
        for (const { lado, x, y, porta } of this.paredes) {
            const h = s.base(x, y), de = porta ? h + ALTURA_PORTA / 32 : h - ESPESSURA;
            // Tons medidos nos papéis de parede do Habbo: direita .97, esquerda .78, topo .6, pontas 1 e .8.
            const p = noMundo, [a, b] = lado === 'e' ? [[x - e, y + e], [x - e, y - e]] : [[x - e, y - e], [x + e, y - e]];
            const face = lado === 'e' ? .78 : .97, [tx, ty] = lado === 'e' ? [-t, 0] : [0, -t], q = lado === 'e' ? a : b;
            chapa(ctx, [p(...a, de), p(...b, de), p(...b, alto), p(...a, alto)], tom(parede, face));
            if (s.dados.parede.trama) {
                ctx.fillStyle = tom(parede, face * .87);
                const [[ax, topo], [, base]] = [p(...a, alto), p(...a, de)];
                for (let i = 0; i < 32; i++) for (let v = topo + (lado === 'e' ? -1 : 1) * (i + .5) / 2 | 0, fim = v + base - topo, k = v + (v & 1) + ((i >> 1) + (ax >> 5)) % 2; k < fim; k += 2) ctx.fillRect(ax + i, k, 1, 1);
            }
            chapa(ctx, [p(...q, de), p(...q, alto), p(q[0] + tx, q[1] + ty, alto), p(q[0] + tx, q[1] + ty, de)], tom(parede, lado === 'e' ? 1 : .8));
            chapa(ctx, [p(...a, alto), p(...b, alto), p(b[0] + tx, b[1] + ty, alto), p(a[0] + tx, a[1] + ty, alto)], tom(parede, .6));
            // Fecha o topo no canto em que as duas paredes se encontram.
            if (lado === 'd' && this.paredes.some(q => q.lado === 'e' && q.x === x && q.y === y)) chapa(ctx, [p(x - e - t, y - e - t, alto), p(x - e, y - e - t, alto), p(x - e, y - e, alto), p(x - e - t, y - e, alto)], tom(parede, .6));
        }

        cantos.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
        for (const [x, y, h] of cantos) {
            const cor = s.dados.piso.xadrez && (x + y) % 2 ? tom(piso, .88) : tom(piso, 1), hex = hexDe(cor);
            const d = s.degraus[y][x];
            // A lateral desce até o piso vizinho quando ele é mais baixo.
            const fundo = Math.min(h - ESPESSURA, ...[s.base(x + 1, y), s.base(x, y + 1)].filter(v => v !== null));
            if (!d) {
                bloco(ctx, x - e, y - e, x + e, y + e, h, fundo, hex);
                // Rejunte de 1 pixel no contorno da casa, no tom do piso inicial do Habbo.
                const [cx, cy] = noMundo(x, y, h);
                ctx.fillStyle = tom(hex, .935);
                for (let i = 0; i < 16; i++) for (const lado of [-1, 1]) ctx.fillRect(cx - 1 + lado * 2 * i, cy - 16 + i, 2, 1);
                continue;
            }
            // Quatro degraus subindo na direção do vizinho mais alto, desenhados de trás para a frente.
            const n = [0, 1, 2, 3];
            for (const i of d[0] + d[1] < 0 ? n.reverse() : n) {
                const z = h + (i + 1) / 5, a = i / 4 - e, b = a + .25;
                if (d[0]) bloco(ctx, x + (d[0] > 0 ? a : -b), y - e, x + (d[0] > 0 ? b : -a), y + e, z, fundo, hex);
                else bloco(ctx, x - e, y + (d[1] > 0 ? a : -b), x + e, y + (d[1] > 0 ? b : -a), z, fundo, hex);
            }
        }
        this.fundoSala = { imagem: c, x: x0, y: y0 };
    }

    // ---------- Avatares

    // Casas que o avatar toma agora.
    #tomadas(a) { return a.base === 'lay' ? this.sala.lugar(...a.casa) : [a.casa]; }
    ocupada(x, y, menos) { return this.avatares.some(a => a !== menos && this.#tomadas(a).some(c => c[0] === x && c[1] === y)); }

    andar(a, x, y) {
        if (this.sala.lugar(x, y).some(c => c[0] === a.casa[0] && c[1] === a.casa[1])) { a.parar(); return true; }
        const c = this.sala.caminho(a.casa, [x, y], (i, j) => this.ocupada(i, j, a), this.#tomadas(a));
        // No meio de um passo, termina a casa atual antes de seguir a rota nova.
        a.caminho = c;
        if (c.length) a.levantar();
        return c.length > 0;
    }

    #pousar(a) {
        const p = this.sala.apoio(...a.casa);
        // Entra na cama por qualquer casa livre, mas deita com a cabeça no travesseiro.
        [a.casa] = this.sala.lugar(...a.casa);
        [a.x, a.y] = a.casa;
        a.base = p?.base ?? 'std';
        a.z = p?.z ?? this.sala.base(...a.casa) ?? 0;
        if (p?.movel && a.base !== 'std') a.dir = a.base === 'lay' ? (p.movel.dir % 4 === 0 ? 4 : 2) : p.movel.dir;
        if (a.base !== 'std') { a.danca = 0; a.noChao = false; }
        a.de = null;
    }

    // Mostra o móvel ou o avatar indo de um ponto até onde ele já está.
    deslizar(quem, de, ms = 500, curva = 0) {
        if (!this.reduzir.matches) this.#deslizes.set(quem, { de, inicio: this.tempo, dura: ms / 1000, curva });
    }
    #onde(quem) {
        const { x, y, z } = quem, d = this.#deslizes.get(quem), t = d ? (this.tempo - d.inicio) / d.dura : 1;
        if (t >= 1) { this.#deslizes.delete(quem); return [x, y, z, 0]; }
        return [...[x, y, z].map((v, i) => d.de[i] + (v - d.de[i]) * t), Math.sin(Math.PI * t) * d.curva * 8];
    }

    // Leva o avatar direto para outra casa, sem andar.
    levar(a, casa, ms, curva) {
        const de = [a.x, a.y, a.z];
        a.parar(); a.levantar(); a.casa = casa; this.#pousar(a);
        if (ms) this.deslizar(a, de, ms, curva);
    }

    // Depois de mexer nos móveis, todos se reacomodam.
    assentar() {
        for (const [i, a] of this.avatares.entries()) {
            if (a.de) { a.caminho = []; continue; }
            this.#pousar(a);
            // Girar a cama pode juntar dois no mesmo lado: o segundo vai para um lugar livre do móvel.
            const antes = this.avatares.slice(0, i), livre = c => !antes.some(o => o.casa[0] === c[0] && o.casa[1] === c[1]);
            const m = this.sala.apoio(...a.casa)?.movel, l = !livre(a.casa) && m && this.sala.lugares(m).find(l => livre(l[0]));
            if (l) { a.casa = l[0]; this.#pousar(a); }
        }
    }

    atualizar(dt) {
        this.tempo += dt;
        for (const a of this.avatares) {
            for (const k of ['aceno', 'fala', 'bebendo']) a[k] = Math.max(0, (a[k] ?? 0) - dt);
            if (a.gesto && (a.restante -= dt) <= 0) a.gesto = null;
            let resto = dt;
            while (resto > 0) {
                if (!a.de) {
                    const prox = a.caminho.shift();
                    if (!prox) break;
                    // O mundo pode ter mudado desde que a rota foi traçada.
                    const destino = a.caminho.at(-1) ?? prox, livre = this.sala.apoio(...prox);
                    const meus = [this.sala.apoio(...a.casa)?.movel, this.sala.apoio(...destino)?.movel];
                    if (!livre || this.ocupada(...prox, a) || livre.base !== 'std' && !meus.includes(livre.movel)) { a.parar(); this.#pousar(a); break; }
                    // Quem está deitado levanta pela casa da cama mais perto da saída.
                    const longe = c => Math.hypot(c[0] - prox[0], c[1] - prox[1]);
                    const sai = this.#tomadas(a).reduce((p, c) => longe(c) < longe(p) ? c : p);
                    a.de = [...sai, a.z]; a.para = [...prox, livre.z];
                    a.dir = direcaoPara(prox[0] - sai[0], prox[1] - sai[1]);
                    a.casa = prox; a.base = 'wlk'; a.t = 0;
                }
                const u = Math.min(resto, PASSO - a.t);
                a.t += u; a.andou += u; resto -= u;
                const f = a.t / PASSO;
                [a.x, a.y, a.z] = a.de.map((v, i) => v + (a.para[i] - v) * f);
                if (a.t >= PASSO - 1e-9) {
                    const origem = a.de;
                    a.de = null;
                    if (!a.caminho.length) { this.#pousar(a); }
                    else [a.x, a.y] = a.casa;
                    this.eventos.passo?.(origem, a.casa, a);
                }
            }
        }
        this.fisica?.atualizar(dt);
    }

    #pose(a) {
        const tick = Math.floor(this.tempo * QPS), p = { base: a.base, quadro: a.base === 'wlk' ? Math.floor(a.andou * 8) % 4 : 0 };
        if (a.noChao) p.base = 'sit';
        if (a.danca && a.base === 'std') {
            const d = this.dancas[a.danca - 1];
            p.danca = d[Math.floor(tick / 2) % d.length];
        }
        if (a.aceno) p.aceno = Math.floor(tick / 4) % 2 + 1;
        if (a.gesto === 'Placa') p.placa = a.placa;
        if (a.gesto === 'Curtir') p.curtir = true;
        if (a.gesto === 'Beijo' && a.restante > .9) {
            p.beijo = a.restante > 1.55 ? 1 : 2;
            p.rosto = 'blw'; p.pisca = 1;
        } else if (a.gesto === 'Rir') {
            const r = Math.floor((2 - a.restante) * QPS) % 6;
            p.rosto = 'sml';
            if (a.restante > .25) p.riso = this.reduzir.matches || r >= 2 ? 1 : 2;
            if (r < 3 && p.riso) p.pisca = 1;
        } else if (a.rosto && this.tempo < a.rostoAte) p.rosto = a.rosto;
        else if (a.fala) p.fala = Math.floor(tick / 4) % 2 + 1;
        if (a.dormindo || this.tempo % 4 < .12) p.pisca = 1;
        if (a.handitem > 0) p.item = true;
        if (a.bebendo > 0) p.beber = true;
        return p;
    }

    // ---------- Desenho

    guardarEfeitos(dados) {
        for (const [nome, quadros] of Object.entries(dados)) this.efeitos[nome] = quadros.map(({ w, h, x, y, rgba }) => {
            const imagem = tela(w, h), pixels = Uint8ClampedArray.from(atob(rgba), c => c.charCodeAt(0));
            imagem.getContext('2d').putImageData(new ImageData(pixels, w, h), 0, 0);
            return { imagem, w, h, x, y };
        });
    }

    visual(classe) {
        if (!this.visuais.has(classe)) {
            this.visuais.set(classe, null);
            Mobi.abrir(classe).then(m => this.visuais.set(classe, m), e => this.eventos.falha?.(classe, e));
        }
        return this.visuais.get(classe);
    }

    #cor(classe) { return +(classe.split('*')[1] ?? 0); }

    #pecas(m, extra) {
        const v = this.visual(m.classe);
        if (!v) return [];
        const alvo = extra?.fantasma ? this.colocando : m;
        const giro = this.#giros.get(alvo);
        let dir = m.dir, dx = 0, dy = 0;
        if (giro) {
            const dt = this.tempo - giro.inicio;
            ({ dir, dx, dy } = quadroGiro(dir, giro.dir, dt));
            if (dt >= .2) this.#giros.delete(alvo);
        }
        const camadas = v.camadas(dir, m.estado ?? 0, this.#cor(m.classe), Math.floor((this.tempo - (m.desde ?? -1e4)) * QPS));
        // Se todas as camadas ignoram o mouse, o móvel ainda precisa poder ser clicado.
        const furado = !camadas.every(c => c.furado);
        const { alfa = 1, atravessa = false, cor, forca } = this.aparencias.get(m) ?? {};
        const ignoraClique = atravessa || this.cliques.get(m)?.modo === 1;
        let x, y, prof, profSombra, voo = 0;
        if (m.lado) {
            // Itens de parede são guardados pelo centro do desenho.
            const l = v.limites(v.direcao(m.dir)), [cx, cy] = this.#pontoParede(m);
            x = Math.round(cx - l.x - l.w / 2); y = Math.round(cy - l.y - l.h / 2);
            prof = profSombra = -1e6 + (m.ordem ?? 0) * 100 + ((m.linha ?? 0) + (m.pos ?? 0)) * .1;
        } else {
            // A bola no ar sobe, mas a sombra fica no chão.
            const f = this.posicoes.get(m), [a, b, z, pulo] = f ? [f[0], f[1], f[2], 0] : this.#onde(m);
            if (f) voo = Math.round(f[3] * 32);
            [x, y] = noMundo(a, b, z).map(Math.round); y -= Math.round(pulo);
            prof = profundidadeMobi(m, this.sala.info(m), a, b, z, this.sala.base(Math.round(a), Math.round(b)) ?? z);
            profSombra = prof < -1e5 ? prof : profundidade(a, b, z) - 500;
        }
        const marcado = this.marcados?.has(m);
        return camadas.map(c => ({ ...c, ...(!c.soma && !c.sombra && (marcado ? { imagem: realce(c.imagem) } : cor && { imagem: tingido(c.imagem, cor, forca) })), ...extra, alfa: c.alfa * (extra?.alfa ?? (marcado ? 1 : alfa)), x: x + c.x + dx, y: y + c.y + dy - (c.sombra ? 0 : voo), prof: (c.sombra ? profSombra : prof) + c.z * PROF_CAMADA, furado: furado && c.furado || ignoraClique && !this.marcados, movel: m }));
    }

    #pontoParede({ lado, linha, pos, alt }) {
        const [x, y] = lado === 'e' ? noMundo(linha - .5, pos) : noMundo(pos, linha - .5);
        return [x, y - alt];
    }

    desenhar() {
        const { ctx, camera: c } = this, d = devicePixelRatio || 1, z = c.zoom * d;
        const tx = this.tremor?.x ?? 0, ty = this.tremor?.y ?? 0;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.setTransform(z, 0, 0, z, Math.round(this.canvas.width / 2 - (c.x + tx) * z), Math.round(this.canvas.height / 2 - (c.y + ty) * z));
        ctx.imageSmoothingEnabled = c.zoom < 1;
        ctx.drawImage(this.fundoSala.imagem, this.fundoSala.x, this.fundoSala.y);

        const margem = 64, [vx0, vy0] = this.paraMundo(-margem, -margem), [vx1, vy1] = this.paraMundo(this.largura + margem, this.altura + margem);
        const vis = { x0: vx0 + tx, y0: vy0 + ty, x1: vx1 + tx, y1: vy1 + ty };

        this.sala.congelarIndice();
        let lista;
        try {
            lista = this.sala.dados.moveis.filter(m => m !== this.colocando?.movel).flatMap(m => this.#pecas(m));
            for (const a of this.avatares) {
                if (a.tipo === 'pet') {
                    const [ax, ay, az, pulo] = this.#onde(a);
                    const [x, y] = noMundo(ax, ay, az), prof = profundidade(ax, ay, az) + PROF_PE;
                    const puloPet = a.gesto === 'Pular' && a.restante ? 40 * a.restante * (1 - a.restante) : 0;
                    lista.push({ imagem: obterCanvasMascote(a), w: 64, h: 64, x: Math.round(x) - 32, y: Math.round(y - pulo - puloPet) - 54, alfa: 1, prof, avatar: a });
                    continue;
                }
                const imagem = this.figurino.compor(a.figura, a.noChao ? Math.round(a.dir / 2) * 2 % 8 : a.dir, this.#pose(a));
                if (!imagem) continue;
                const [ax, ay, az, pulo] = this.#onde(a);
                let [x, y] = noMundo(ax, ay, az), prof = profundidade(ax, ay, az) + PROF_PE;
                y -= pulo;
                if (a.noChao) y += SENTADO.y;
                else if (a.base === 'sit') { y += SENTADO.y; const apoio = this.sala.apoio(...a.casa)?.movel; if (apoio) prof = profSentado(apoio, a.x, a.y); }
                else if (a.base === 'lay') {
                    x += a.dir === 2 ? DEITADO.x : -DEITADO.x; y += DEITADO.y;
                    const m = this.sala.apoio(...a.casa)?.movel;
                    if (m) prof = profundidade(m.x, m.y, m.z) + PROF_DEITADO + (a.x + a.y - m.x - m.y) * PROF_CASA;
                }
                if (a.gesto === 'Pular' && !this.reduzir.matches) y -= 112 * a.restante * (1 - a.restante);
                const alfaAvatar = a.efeitoId === 13 ? .45 : 1;
                lista.push({ imagem, w: TELA.w, h: TELA.h, x: Math.round(x) - TELA.x - 32, y: Math.round(y) - TELA.y, alfa: alfaAvatar, prof, avatar: a });
                const e = a.efeito, q = e && this.tempo < e.ate && this.efeitos[e.nome]?.[Math.floor((this.tempo - e.desde) * QPS / 2)];
                if (q) lista.push({ ...q, x: Math.round(x) - 32 + q.x, y: Math.round(y) + q.y, alfa: 1, soma: true, furado: true, prof: prof + .1 });
            }
            const g = this.colocando;
            if (g?.alvo) lista.push(...this.#pecas({ ...g.item, ...g.alvo, estado: g.item.estado ?? 0 }, { alfa: g.alvo.valido ? .7 : .3, fantasma: true }));
            for (let k = 0; k < lista.length; k++) lista[k].ordem = k;
            lista.sort((a, b) => a.prof - b.prof || a.ordem - b.ordem);
            this.desenhados = lista;

            let alfaAtual = 1, compAtual = 'source-over', desenhadosVis = 0, cortados = 0;
            const pintar = p => {
                if (!noQuadro(p, vis)) { cortados++; return; }
                desenhadosVis++;
                if (ctx.globalAlpha !== p.alfa && alfaAtual !== p.alfa) { ctx.globalAlpha = alfaAtual = p.alfa; }
                const comp = p.soma ? 'lighter' : 'source-over';
                if (compAtual !== comp) { ctx.globalCompositeOperation = compAtual = comp; }
                ctx.drawImage(p.imagem, p.x, p.y);
            };
            let i = 0;
            for (; i < lista.length && lista[i].prof < -5e5; i++) pintar(lista[i]);
            if (alfaAtual !== 1) { ctx.globalAlpha = alfaAtual = 1; }
            if (compAtual !== 'source-over') { ctx.globalCompositeOperation = compAtual = 'source-over'; }
            for (const [x, y] of this.area ?? []) { const z = this.sala.base(x, y); if (z !== null) poligono(ctx, [noMundo(x - .5, y - .5, z), noMundo(x + .5, y - .5, z), noMundo(x + .5, y + .5, z), noMundo(x - .5, y + .5, z)], '#ffd24a60', '#ffd24a'); }
            if (this.mouse && !this.arrasto?.moveu) this.#cursor();
            for (; i < lista.length; i++) pintar(lista[i]);
            if (alfaAtual !== 1) ctx.globalAlpha = 1;
            if (compAtual !== 'source-over') ctx.globalCompositeOperation = 'source-over';
            for (const p of lista) if (p.avatar && noQuadro(p, vis)) {
                const a = p.avatar;
                if (a.tipo === 'pet') {
                    desenharEtiqueta(ctx, a, p.x + 32, p.y + 12);
                    if (a.dormindo || a.gesto) desenharGesto(ctx, a, p.x + 32, p.y + 6, this.tempo, this.reduzir.matches);
                    continue;
                }
                const ax = p.x + TELA.x + 32, ay = p.y + TELA.y;
                if (a.efeitoId > 0) desenharEfeitoAvatar(ctx, a, ax, ay, this.tempo, this.reduzir.matches);
                if (a.handitem > 0) desenharItemMao(ctx, a, ax, ay - (a.base === 'lay' ? 12 : 44));
                if (a.tipo === 'bot' || a.tipo === 'pet' || a.tipo === 'visitante') desenharEtiqueta(ctx, a, ax, ay - (a.base === 'lay' ? 68 : 108));
                if (a.dormindo || a.gesto) desenharGesto(ctx, a, ax, ay - (a.base === 'lay' ? 66 : 103), this.tempo, this.reduzir.matches);
            }
            this.metricas = { total: lista.length, desenhados: desenhadosVis, cortados, avatares: this.avatares.length };
        } finally {
            this.sala.liberarIndice();
        }
        ctx.setTransform(d, 0, 0, d, 0, 0);
        this.eventos.posDesenho?.(ctx, this);
    }

    #cursor() {
        const { ctx, sala, colocando: g } = this;
        let casas = [], z, cor = '#ffffff';
        if (g) {
            if (!g.alvo || g.alvo.lado) return;
            casas = sala.casas(g.info, g.alvo.x, g.alvo.y, g.alvo.dir); z = g.alvo.z; cor = g.alvo.valido ? '#8dff9a' : '#ff6b6b';
        } else {
            const [px, py] = this.mouse, hc = this.#hoverCache;
            let m;
            if (hc && hc.px === px && hc.py === py && this.tempo - hc.tempo <= .12) m = hc.movel;
            else { m = this.alvoEm(px, py)?.movel ?? null; this.#hoverCache = { px, py, tempo: this.tempo, movel: m }; }
            const c = this.casaEm(px, py);
            casas = m && !m.lado && this.#lugaresPerto(m, px, py)[0] || (c ? [c] : []);
            if (!casas.length) return;
            const a = sala.apoio(...casas[0]); z = a ? a.movel?.z ?? a.z : sala.base(...casas[0]);
        }
        ctx.lineWidth = 2;
        for (const [x, y] of casas) poligono(ctx, [noMundo(x - .5, y - .5, z), noMundo(x + .5, y - .5, z), noMundo(x + .5, y + .5, z), noMundo(x - .5, y + .5, z)], `${cor}30`, cor);
        ctx.lineWidth = 1;
    }

    // ---------- Ponteiro

    // Casa do piso sob um ponto da tela; se duas se sobrepõem, vale a da frente.
    casaEm(px, py) {
        const [mx, my] = this.paraMundo(px, py), s = this.sala;
        const delta = mx / 32;
        let achada = null;
        for (let y = 0; y < s.fundo; y++) {
            const xMin = Math.max(0, Math.floor(y + delta - 1)), xMax = Math.min(s.largura - 1, Math.ceil(y + delta + 1));
            for (let x = xMin; x <= xMax; x++) {
                const h = s.base(x, y);
                if (h === null) continue;
                const [cx, cy] = noMundo(x, y, h);
                if (Math.abs(mx - cx) / 32 + Math.abs(my - cy) / 16 <= 1 && (!achada || x + y >= achada[0] + achada[1])) achada = [x, y];
            }
        }
        return achada;
    }

    // Ponto da parede sob o cursor.
    paredeEm(px, py) {
        const [mx, my] = this.paraMundo(px, py);
        for (const { lado, x, y, porta } of [...this.paredes].reverse()) {
            const linha = lado === 'e' ? x : y, pos = lado === 'e' ? linha - .5 - mx / 32 : mx / 32 + linha - .5;
            if (Math.abs(pos - (lado === 'e' ? y : x)) > .5) continue;
            const alt = (linha - .5 + pos) * 16 - my, piso = this.sala.base(x, y) * 32;
            if (alt >= piso + (porta ? ALTURA_PORTA : 0) && alt <= this.altoParede()) return { lado, linha, pos, alt, dir: lado === 'e' ? 2 : 4 };
        }
        return null;
    }
    altoParede() { return Math.max(...this.sala.piso.flat().map(h => h ?? 0)) * 32 + PAREDE; }

    // O que está desenhado sob o ponto, com precisão de pixel.
    alvoEm(px, py) {
        const [mx, my] = this.paraMundo(px, py);
        for (let i = this.desenhados.length - 1; i >= 0; i--) {
            const p = this.desenhados[i], x = Math.floor(mx - p.x), y = Math.floor(my - p.y);
            if (p.fantasma || p.sombra || p.furado || x < 0 || y < 0 || x >= p.w || y >= p.h) continue;
            if (p.imagem.getContext('2d').getImageData(x, y, 1, 1).data[3] > 40) return p;
        }
        return null;
    }

    selecionar(m) { this.selecionado = m; this.eventos.selecao?.(m); }

    // ---------- Móveis

    // item novo ({ classe }) ou um que já está na sala.
    colocar(item, info, movel = null) {
        this.selecionar(null);
        this.colocando = { item: { classe: item.classe, estado: item.estado ?? 0 }, info, movel, dir: item.dir ?? null, alvo: null };
        this.#mirar();
    }
    cancelar() { this.colocando = null; }

    #mirar() {
        const g = this.colocando;
        if (!g || !this.mouse) return;
        if (g.info.parede) { const p = this.paredeEm(...this.mouse); g.alvo = p && { ...p, valido: true }; return; }
        const v = this.visual(g.item.classe), c = this.casaEm(...this.mouse);
        if (!c) { g.alvo = null; return; }
        const dir = v ? v.direcao(g.dir ?? 2) : g.dir ?? 0;
        const z = this.sala.encaixe(g.info, c[0], c[1], dir, g.movel, (x, y) => this.ocupada(x, y));
        g.alvo = { x: c[0], y: c[1], dir, z: z ?? this.sala.base(...c), valido: z !== null && !!v };
    }

    girar(m = null) {
        const g = this.colocando, v = this.visual((g?.item ?? m)?.classe);
        if (!v || v.direcoes.length < 2 || g?.info.parede) return false;
        const prox = d => v.direcoes[(v.direcoes.indexOf(v.direcao(d)) + 1) % v.direcoes.length];
        const animar = (alvo, dir) => {
            if (v.direcoes.length > 1 && !this.reduzir.matches)
                this.#giros.set(alvo, { dir, inicio: this.tempo });
        };
        if (g) { animar(g, g.dir ?? 2); g.dir = prox(g.dir ?? 2); this.#mirar(); return true; }
        if (m.lado) return false;
        const dir = prox(m.dir), z = this.sala.encaixe(this.sala.info(m), m.x, m.y, dir, m, (x, y) => this.ocupada(x, y));
        if (z === null || this.temAlgoEmCima(m)) return false;
        animar(m, m.dir);
        Object.assign(m, { dir, z }); this.assentar();
        return true;
    }

    temAlgoEmCima(m) { return this.sala.emCima(m); }

    // Vai para o próximo estado ou, com outro passo, para o que estiver a essa distância.
    usar(m, passo = 1) {
        const v = this.visual(m.classe);
        if (!v || v.estados.length < 2) return false;
        if (this.sala.aberto(m) && this.sala.casas(this.sala.info(m), m.x, m.y, m.dir).some(c => this.ocupada(...c))) return false;
        m.estado = v.estados[(v.estados.indexOf(m.estado ?? 0) + passo + v.estados.length) % v.estados.length];
        m.desde = this.tempo;
        return true;
    }

    #entrada() {
        const el = this.canvas, dedos = new Map();
        const ponto = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        el.addEventListener('pointerdown', e => {
            if (!this.sala) return;
            el.setPointerCapture(e.pointerId);
            dedos.set(e.pointerId, ponto(e));
            this.mouse = ponto(e); this.#mirar();
            this.arrasto = { inicio: ponto(e), camera: { ...this.camera }, moveu: dedos.size > 1, botao: e.button, atalho: atalhoMobi(e) };
            if (e.button === 0 && dedos.size === 1 && atalhoMobi(e) === 'mover' && !this.colocando && !this.marcados && !this.eventos.marcarCasa) {
                const m = this.alvoEm(...this.mouse)?.movel;
                if (m) {
                    e.preventDefault();
                    this.eventos.atalho?.('mover', m);
                    this.arrasto.mobi = true;
                }
            }
        });
        el.addEventListener('pointermove', e => {
            if (!this.sala) return;
            const p = ponto(e);
            if (dedos.size === 2 && dedos.has(e.pointerId)) {
                const dist = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
                const antes = dist(); dedos.set(e.pointerId, p);
                const [a, b] = [...dedos.values()];
                this.zoom(dist() / antes, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
                return;
            }
            this.mouse = p; this.#mirar();
            const a = this.arrasto;
            if (!a || !dedos.has(e.pointerId)) return;
            const dx = p[0] - a.inicio[0], dy = p[1] - a.inicio[1];
            if (Math.hypot(dx, dy) > 6) a.moveu = true;
            if (a.moveu && !a.mobi && !this.cameraTravada) { this.camera.x = a.camera.x - dx / this.camera.zoom; this.camera.y = a.camera.y - dy / this.camera.zoom; }
        });
        const soltar = e => {
            dedos.delete(e.pointerId);
            const a = this.arrasto;
            if (dedos.size) return;
            this.arrasto = null;
            if (a?.mobi) {
                if (e.type === 'pointercancel') this.cancelar();
                else if (a.moveu && this.colocando) {
                    this.mouse = ponto(e); this.#mirar();
                    if (this.colocando.alvo?.valido) this.#clique(...this.mouse, null);
                    else this.cancelar();
                }
                return;
            }
            if (e.type === 'pointerup' && a && !a.moveu && a.botao === 0) this.#clique(...ponto(e), a.atalho);
        };
        el.addEventListener('pointerup', e => {
            if (this.colocando?.arrasto && e.button === 0) {
                this.mouse = ponto(e); this.#mirar();
                if (this.colocando.alvo?.valido) this.#clique(...this.mouse, null);
                else { this.cancelar(); this.eventos.cancelouArrasto?.(); }
                return;
            }
            soltar(e);
        });
        el.addEventListener('pointercancel', soltar);
        el.addEventListener('pointerleave', () => { this.mouse = null; });
        el.addEventListener('wheel', e => {
            e.preventDefault();
            if (this.sala && !this.cameraTravada) this.zoom(e.deltaY < 0 ? 1.25 : .8, ...ponto(e));
        }, { passive: false });
        el.addEventListener('dblclick', e => {
            if (atalhoMobi(e)) return;
            const m = this.sala && !this.colocando && this.alvoEm(...ponto(e));
            if (m?.movel) this.eventos.usar?.(m.movel, m.tag);
        });
    }

    // Lugares do móvel, do mais perto ao mais longe do ponto da tela.
    #lugaresPerto(m, px, py) {
        const [mx, my] = this.paraMundo(px, py), { senta } = this.sala.info(m);
        // No assento vale quase só a posição lateral: o encosto e a frente pertencem ao mesmo lugar.
        const dist = ([x, y]) => { const q = noMundo(x, y, this.sala.apoio(x, y).z); return Math.hypot(q[0] - mx, (q[1] - my) * (senta ? .25 : 2)); };
        return this.sala.lugares(m).map(l => [Math.min(...l.map(dist)), l]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
    }

    #clique(px, py, atalho) {
        const g = this.colocando;
        if (g) {
            if (atalho === 'girar') { this.girar(); return; }
            if (g.alvo?.valido) { const { valido, ...lugar } = g.alvo; this.eventos.colocado?.(g, lugar); }
            return;
        }
        const p = this.alvoEm(px, py), m = p?.movel;
        if (this.eventos.marcarCasa) { const c = this.casaEm(px, py); if (c) this.eventos.marcarCasa(c); return; }
        if (m && this.marcados) { this.eventos.marcar?.(m); return; }
        if (m && atalho) { this.eventos.atalho?.(atalho, m); return; }
        if (!m || !this.cliques.get(m)?.semSelecao) this.selecionar(m ?? null);
        this.eventos.clicou?.({ mobi: m, avatar: p?.avatar, casa: !m && !p?.avatar ? this.casaEm(px, py) : null });
        if (p?.avatar) return;
        // Clicar em cadeira, cama ou tapete também leva o avatar até a casa mais próxima do clique.
        const casa = this.casaEm(px, py);
        if (m && !m.lado) {
            // Se o lugar clicado estiver ocupado ou sem acesso, tenta o seguinte.
            this.#lugaresPerto(m, px, py).some(l => this.eventos.andar?.(...l[0]));
            return;
        }
        if (casa && !m) this.eventos.andar?.(...casa);
    }
}
