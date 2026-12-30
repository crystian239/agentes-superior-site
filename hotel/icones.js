// Logo e ícones da barra, em pixels, na ordem e no estilo da barra do Habbo. Os móveis e bichos são ícones do HabboAssets.
import { TELA } from './motor/avatar.js';

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const imagem = classe => new Promise((ok, falha) => Object.assign(new Image(), { onload() { ok(this); }, onerror: falha, src: `/assets/icones/${classe}_icon.png` }));

const LETRAS = {
    A: ['.###.', '##.##', '##.##', '#####', '##.##', '##.##'], E: ['#####', '##...', '####.', '##...', '##...', '#####'],
    H: ['##.##', '##.##', '#####', '#####', '##.##', '##.##'], L: ['##...', '##...', '##...', '##...', '##...', '#####'],
    O: ['.###.', '##.##', '##.##', '##.##', '##.##', '.###.'], R: ['####.', '##.##', '##.##', '####.', '##.##', '##.##'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..'], U: ['##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
};

// Letras em relevo: contorno preto, lateral laranja e frente amarela, mais clara em cima.
export function logo() {
    const c = tela(116, 46), ctx = c.getContext('2d');
    const escrever = (texto, x, y, p, lado) => {
        const pontos = [...texto].flatMap((l, i) => LETRAS[l].flatMap((linha, j) => [...linha].flatMap((v, k) => v === '#' ? [[x + (i * 6 + k) * p, y + j * p, j]] : [])));
        ctx.fillStyle = '#000'; for (const [a, b] of pontos) ctx.fillRect(a - 1, b - 1, p + lado + 2, p + lado + 2);
        for (let d = lado; d; d--) { ctx.fillStyle = d === lado ? '#b8430f' : '#ee7a1c'; for (const [a, b] of pontos) ctx.fillRect(a + d, b + d, p, p); }
        for (const [a, b, j] of pontos) { ctx.fillStyle = j < 3 ? '#ffe65c' : '#ffcb1f'; ctx.fillRect(a, b, p, p); }
    };
    escrever('HOTEL', 26, 2, 2, 1); escrever('AURORA', 2, 21, 3, 3);
    return c;
}

// Sala vista de cima, coluna por coluna para não borrar: r é metade da largura e h a altura das paredes.
function comodo(ctx, cx, cy, r, h, [esquerda, direita, piso], borda) {
    const colunas = (r, h, extra, cor) => {
        for (let x = -r; x < r; x++) {
            const d = Math.floor(Math.abs(x + .5) / 2), alto = Math.floor(r / 2);
            const y0 = cy - alto + d, y1 = cy + alto - d;
            const [parede, chao] = cor ? [cor, cor] : [x < 0 ? esquerda : direita, piso];
            ctx.fillStyle = parede; ctx.fillRect(cx + x, y0 - h - extra, 1, h + extra);
            ctx.fillStyle = chao; ctx.fillRect(cx + x, y0, 1, y1 - y0 + extra);
        }
    };
    colunas(r + 2, h, 1, '#000'); colunas(r + 1, h, 0, borda); colunas(r, h, -1);
}

const PIXELS = {
    balao: ['................###.', '............####ddd#', '........####fffdffd#', '....####ffffffffffd#', '.###fffffffffffffff#', '#dffffffffffffff.ff#', '#dffffffffff.fgg.ff#', '#dffffff.ggfffgg.ff#', '#dff.ggfffggfffffff#', '#dff.ggfffffffffff##', '#dffffffffffff####..', '#dffffffff####f#....', '#dfffff###..#ff#....', '#d#####......#f#....', '.#............##....'],
    sino: ['.......##.......', '......#aa#......', '.....#aaaa#.....', '....#aabbbb#....', '...#aabbbbbb#...', '...#aabbbbbb#...', '...#aabbbbbc#...', '...#aabbbbbc#...', '...#abbbbbbc#...', '..#aabbbbbbcc#..', '..#abbbbbbbcc#..', '.#aabbbbbbbbcc#.', '#aaabbbbbbbbccc#', '################', '......#cc#......', '.......##.......'],
    chave: ['....#####.......', '...#aaaaa#......', '..#aabbbbc#.....', '..#ab###bc#.....', '..#ab#.#bc#.....', '..#ab###bc#.....', '..#abbbbcc#.....', '...#abbcc#......', '....##bc#.......', '.....#bc#.......', '.....#bc###.....', '.....#bcccc#....', '.....#bc##......', '.....#bc###.....', '.....#bcccc#....', '......#####.....'],
    seta: ['.....##...', '....#f#...', '...#ff####', '..#ffffff#', '.#fffffff#', '#ffffffff#', '.#ddddddd#', '..#dddddd#', '...#dd####', '....#d#...', '.....##...'],
    desfazer: ['...##.......', '..#b#.......', '.#bb######..', '#bbbbbbbbb#.', '.#bb#####bb#', '..#b#...#bb#', '...##...#bb#', '....#####bb#', '....#bbbbb#.', '....######..'],
    lixeira: ['....###....', '...#...#...', '.#########.', '#ddddddddd#', '.#########.', '.#fdfdfdf#.', '.#fdfdfdf#.', '.#fdfdfdf#.', '.#fdfdfdf#.', '.#fdfdfdf#.', '..#######..'],
    dado: ['.#########.', '#fffffffff#', '#f##fff##f#', '#f##fff##f#', '#fffffffff#', '#fff###fff#', '#fffffffff#', '#f##fff##f#', '#f##fff##f#', '#fffffffff#', '.#########.'],
    nenhum: ['.##....##.', '#rr#..#rr#', '#rrr##rrr#', '.#rrrrrr#.', '..#rrrr#..', '..#rrrr#..', '.#rrrrrr#.', '#rrr##rrr#', '#rr#..#rr#', '.##....##.'],
    carrinho: ['##....................', '#g##..................', '.##gg#................', '...#g#...............#', '...#gg##############gg', '....#g..g..g..g..g..g#', '....#gggggggggggggggg#', '....#g..g..g..g..g.g#.', '.....#ggggggggggggg#..', '.....#g############...', '.....#gg###########...', '......#gggggggggggg#..', '......#############...', '......#cc#....#cc#....', '......#cc#....#cc#....', '.......##......##.....'],
};
const CORES = { '#': '#000', a: '#ffee92', b: '#ffcb1f', c: '#d98a12', d: '#8f9499', f: '#e9ebee', g: '#a9bcc6', r: '#d9341f' };
function pixels(ctx, nome, x0 = 0, y0 = 0) {
    PIXELS[nome].forEach((linha, y) => [...linha].forEach((p, x) => { if (CORES[p]) { ctx.fillStyle = CORES[p]; ctx.fillRect(x0 + x, y0 + y, 1, 1); } }));
}
export const simples = nome => () => { const c = tela(PIXELS[nome][0].length * 2, PIXELS[nome].length * 2), ctx = c.getContext('2d'); ctx.scale(2, 2); pixels(ctx, nome); return c; };

const ICONES = {
    balao: simples('balao'), sino: simples('sino'), chave: simples('chave'),
    seta: simples('seta'), desfazer: simples('desfazer'), lixeira: simples('lixeira'), dado: simples('dado'),
    salas() {
        const c = tela(46, 32), ctx = c.getContext('2d');
        comodo(ctx, 23, 10, 7, 6, ['#8d979c', '#737d82', '#b9c2c6'], '#4c5559');
        comodo(ctx, 9, 17, 7, 6, ['#a04a52', '#87343d', '#d9454f'], '#5d2028');
        comodo(ctx, 37, 17, 7, 6, ['#8a7a34', '#6f6126', '#c9c52f'], '#4b4218');
        comodo(ctx, 23, 23, 12, 10, ['#d98a55', '#bb6a38', '#ffd34d'], '#fbeccb');
        return c;
    },
    async catalogo() {
        const c = tela(34, 36), ctx = c.getContext('2d'), pato = await imagem('duck');
        ctx.drawImage(pato, 9, 0); pixels(ctx, 'carrinho', 3, 19);
        return c;
    },
    async inventario() {
        const c = tela(46, 40), ctx = c.getContext('2d');
        const [a, b, d] = await Promise.all(['chair_plasto_1', 'chair_norja_8', 'chair_plasto_10'].map(imagem));
        comodo(ctx, 23, 27, 20, 15, ['#4d4039', '#3a2f2a', '#5f5047'], '#8d7f74');
        ctx.drawImage(b, 23 - (b.width >> 1), 3); ctx.drawImage(a, 5, 12); ctx.drawImage(d, 41 - d.width, 12);
        return c;
    },
};

// A cabeça do boneco, como no botão "eu" do Habbo.
export function cabeca(figurino, figura) {
    const c = tela(40, 40), corpo = figurino.compor(figura, 2, { base: 'std' });
    if (corpo) c.getContext('2d').drawImage(corpo, -(TELA.x + 32 - 20), -(TELA.y - 86));
    return c;
}

export function porIcones() {
    for (const b of document.querySelectorAll('[data-icone]')) {
        Promise.resolve(ICONES[b.dataset.icone]()).then(c => { c.ariaHidden = 'true'; b.prepend(c); })
            .catch(() => { b.prepend(b.title || b.textContent); });   // sem o desenho, o botão mostra o nome
    }
}
