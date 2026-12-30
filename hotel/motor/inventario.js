// Inventário: { classe: { n, novos, pares } }, onde "novos" são os que a pessoa ainda não viu e "pares" os números dos teleportes.
// O mais recente fica no fim.
export function guardar(inventario, classe, n = 1, pares = []) {
    const antes = inventario[classe] ?? { n: 0, novos: 0 };
    delete inventario[classe];
    inventario[classe] = { n: antes.n + n, novos: antes.novos + n };
    const todos = [...antes.pares ?? [], ...pares];
    if (todos.length) inventario[classe].pares = todos;
}

// Tira um da classe e devolve { par }, ou null se não havia nenhum. Sai o teleporte que chegou por último, então dois seguidos formam par.
export function tirar(inventario, classe) {
    const i = inventario[classe];
    if (!i) return null;
    const par = i.pares?.pop();
    if (--i.n) i.novos = Math.min(i.novos, i.n); else delete inventario[classe];
    return { par };
}
