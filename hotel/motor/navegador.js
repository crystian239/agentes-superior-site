export const simples = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Salas que têm todas as palavras do texto no campo pedido: 'tudo', 'nome' ou 'etiqueta'.
export function acharSalas(salas, campo, texto) {
    const palavras = simples(texto).split(/\s+/).filter(Boolean);
    return salas.filter(({ nome, desc = '', categoria = '', etiquetas = [] }) => {
        const onde = simples({ nome: [nome], etiqueta: etiquetas, tudo: [nome, desc, categoria, ...etiquetas] }[campo].join(' '));
        return palavras.every(p => onde.includes(p));
    });
}
