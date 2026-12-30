// Itens de mão clássicos, máquinas de venda, comidas, bebidas e dados.
// Tupla: [id, nome, tipoVisual, cor]
export const ITENS_MAO = [
    [0, 'Nenhum', 'copo', '#000000'],
    [1, 'Chá', 'copo', '#8b5a2b'],
    [2, 'Suco', 'copo', '#f5a623'],
    [3, 'Cenoura', 'comida', '#ff7f11'],
    [4, 'Sorvete', 'casquinha', '#ffc0cb'],
    [5, 'Leite', 'copo', '#f5f5f5'],
    [6, 'Groselha', 'copo', '#d9264e'],
    [7, 'Água', 'copo', '#6cd4ff'],
    [8, 'Café', 'copo', '#5a3825'],
    [9, 'Descafeinado', 'copo', '#6f4e37'],
    [10, 'Latte', 'copo', '#c69c6d'],
    [11, 'Mocha', 'copo', '#4b2c20'],
    [14, 'Café coado', 'copo', '#3e2723'],
    [15, 'Chocolate quente', 'copo', '#6f3e20'],
    [16, 'Cappuccino', 'copo', '#a67b5b'],
    [19, 'Refrigerante', 'garrafa', '#d62828'],
    [20, 'Câmera', 'camera', '#333333'],
    [21, 'Hambúrguer', 'comida', '#d99b43'],
    [24, 'Água com gás', 'garrafa', '#a8e6ff'],
    [25, 'Poção do amor', 'pocao', '#e0579d'],
    [26, 'Calippo', 'casquinha', '#70e000'],
    [27, 'Rosa', 'flor', '#d90429'],
    [28, 'Girassol', 'flor', '#ffb703'],
    [29, 'Fatia de bolo', 'comida', '#f7b2bd'],
    [30, 'Sushi', 'comida', '#ff6b6b'],
    [31, 'Pizza', 'comida', '#f4a261'],
    [33, 'Habbo Cola', 'garrafa', '#7a2c1c'],
    [40, 'Suco de laranja', 'copo', '#ffbe0b'],
    [42, 'Café gelado', 'copo', '#8d6e63'],
    [44, 'Picolé', 'casquinha', '#ff758f'],
];

const POR_ID = new Map(ITENS_MAO.map(([id, nome, tipo, cor]) => [id, { id, nome, tipo, cor }]));
export const infoItemMao = id => POR_ID.get(id) ?? null;

export const ehDado = info => info?.cat === 'fortuna' || /(^|_)dice|dado/i.test(info?.classe ?? '');
export const ehMaquinaOuComida = info => ['vending_machine', 'food'].includes(info?.cat)
    || /(fridge|cooler|samovar|coffee|tea|drinks|bar_basic|bar_polyfon|bar_armas)/i.test(info?.classe ?? '');

const um = l => l[Math.floor(Math.random() * l.length)];

export function itemDeMobi(info, aleatorio = Math.random) {
    const chave = `${info?.classe ?? ''} ${info?.nome ?? ''}`.toLowerCase();
    const pegar = l => l[Math.floor(aleatorio() * l.length)];
    if (/rose|rosa/.test(chave)) return 27;
    if (/sunflower|girassol/.test(chave)) return 28;
    if (/samovar|tea|bule|cha\b|chá/.test(chave)) return 1;
    if (/coffee|cafe|café|espresso|mocha|latte|cappuccino/.test(chave)) return pegar([8, 10, 11, 15, 16, 42]);
    if (/icecream|sorvete|picole|picolé|calippo/.test(chave)) return pegar([4, 26, 44]);
    if (/cake|bolo|doces|tray/.test(chave)) return 29;
    if (/sushi|salmon|salmao|salmão|sashimi|jp_/.test(chave)) return 30;
    if (/pizza/.test(chave)) return 31;
    if (/burger|hamburguer|hambúrguer|turkey|peru/.test(chave)) return 21;
    if (/carrot|cenoura/.test(chave)) return 3;
    if (/sink|pia|water|agua|água|fountain/.test(chave)) return pegar([7, 24]);
    if (/cola|soda|refri|drinks|drinque|champanhe/.test(chave)) return pegar([19, 33, 6]);
    if (/fridge|geladeira|frigobar|cooler|bar_/.test(chave)) return pegar([2, 5, 6, 7, 19, 33, 40]);
    if (/potion|pocao|poção|love|amor/.test(chave)) return 25;
    if (/camera|câmera/.test(chave)) return 20;
    if (info?.cat === 'food') return pegar([21, 29, 30, 31]);
    return um([2, 7, 8, 19, 40]);
}
