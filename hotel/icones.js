// Logo, cabeça do boneco e ícones dos botões do visual, em pixels. Os da barra são imagens, em icones/barra.
import { TELA } from './motor/avatar.js';

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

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

const PIXELS = {
    seta: ['.....##...', '....#f#...', '...#ff####', '..#ffffff#', '.#fffffff#', '#ffffffff#', '.#ddddddd#', '..#dddddd#', '...#dd####', '....#d#...', '.....##...'],
    desfazer: ['...##.......', '..#b#.......', '.#bb######..', '#bbbbbbbbb#.', '.#bb#####bb#', '..#b#...#bb#', '...##...#bb#', '....#####bb#', '....#bbbbb#.', '....######..'],
    lixeira: ['....###....', '...#...#...', '.#########.', '#ddddddddd#', '.#########.', '.#fdfdfdf#.', '.#fdfdfdf#.', '.#fdfdfdf#.', '.#fdfdfdf#.', '.#fdfdfdf#.', '..#######..'],
    dado: ['.#########.', '#fffffffff#', '#f##fff##f#', '#f##fff##f#', '#fffffffff#', '#fff###fff#', '#fffffffff#', '#f##fff##f#', '#f##fff##f#', '#fffffffff#', '.#########.'],
    nenhum: ['.##....##.', '#rr#..#rr#', '#rrr##rrr#', '.#rrrrrr#.', '..#rrrr#..', '..#rrrr#..', '.#rrrrrr#.', '#rrr##rrr#', '#rr#..#rr#', '.##....##.'],
};
const CORES = { '#': '#000', a: '#ffee92', b: '#ffcb1f', c: '#d98a12', d: '#8f9499', f: '#e9ebee', g: '#a9bcc6', r: '#d9341f' };
function pixels(ctx, nome, x0 = 0, y0 = 0) {
    PIXELS[nome].forEach((linha, y) => [...linha].forEach((p, x) => { if (CORES[p]) { ctx.fillStyle = CORES[p]; ctx.fillRect(x0 + x, y0 + y, 1, 1); } }));
}
export const simples = nome => () => { const c = tela(PIXELS[nome][0].length * 2, PIXELS[nome].length * 2), ctx = c.getContext('2d'); ctx.scale(2, 2); pixels(ctx, nome); return c; };

const ICONES = { seta: simples('seta'), desfazer: simples('desfazer'), lixeira: simples('lixeira'), dado: simples('dado') };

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
