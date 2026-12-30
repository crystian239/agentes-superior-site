// Regras puras das esteiras (rollers), sem DOM.
const DELTA = { 0: [0, -1], 2: [1, 0], 4: [0, 1], 6: [-1, 0] };

export const ehEsteira = info => info?.cat === 'roller';

// Calcula e aplica um ciclo das esteiras sobre móveis e avatares parados.
// Retorna { moveis: [{ m, de, para }], avatares: [{ a, de, para }] } para animação.
export function passoEsteiras(sala, avatares = [], ocupada = () => false) {
    const esteiras = sala.chao().filter(m => ehEsteira(sala.info(m)));
    const movidosMoveis = new Set();
    const movidosAvatares = new Set();
    const movMoveis = [];
    const movAvatares = [];

    for (const r of esteiras) {
        const d = DELTA[r.dir] ?? DELTA[r.dir - (r.dir % 2)];
        if (!d) continue;
        const nx = r.x + d[0], ny = r.y + d[1];
        if (sala.base(nx, ny) === null || (nx === sala.porta[0] && ny === sala.porta[1])) continue;

        const pilha = sala.em(r.x, r.y);
        const idxR = pilha.indexOf(r);
        const acima = idxR >= 0 ? pilha.slice(idxR + 1).filter(b => !movidosMoveis.has(b)) : [];
        if (acima.length) {
            const dest = sala.em(nx, ny);
            const rDest = [...dest].reverse().find(m => ehEsteira(sala.info(m)));
            const baseZ = rDest ? sala.topo(rDest) : null;
            const infoPrimeiro = sala.info(acima[0]);
            const bloqueado = avatares.some(a => a.casa?.[0] === nx && a.casa?.[1] === ny) && !(infoPrimeiro.pisa || infoPrimeiro.senta || infoPrimeiro.deita);
            const destTopo = dest.at(-1);
            const podeEmpilhar = !destTopo || sala.info(destTopo).empilha || sala.info(destTopo).pisa;
            if (!bloqueado && podeEmpilhar) {
                const novoBase = baseZ ?? (destTopo ? sala.topo(destTopo) : sala.base(nx, ny));
                const deltaZ = novoBase - sala.topo(r);
                const planos = acima.map(b => ({ b, z: Math.max(0, b.z + deltaZ) }));
                if (planos.every(p => p.z <= 40)) {
                    for (const { b, z } of planos) {
                        movidosMoveis.add(b);
                        movMoveis.push({ m: b, de: [b.x, b.y, b.z], para: [nx, ny, z] });
                    }
                }
            }
        }

        const sobreR = avatares.filter(a => !a.de && !a.caminho?.length && a.casa?.[0] === r.x && a.casa?.[1] === r.y && !movidosAvatares.has(a));
        for (const a of sobreR) {
            if (!sala.apoio(nx, ny) || ocupada(nx, ny, a)) continue;
            movidosAvatares.add(a);
            movAvatares.push({ a, de: [...a.casa], para: [nx, ny] });
        }
    }

    for (const { m, para } of movMoveis) {
        [m.x, m.y, m.z] = para;
    }
    return { moveis: movMoveis, avatares: movAvatares };
}
