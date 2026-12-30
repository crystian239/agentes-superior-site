import { guardar } from './inventario.js';

// O Habbo cataloga vários teleportes como "outros", e chama de teleporte três mobis que não funcionam em par.
const SEM_PAR = ['bb_rnd_tele', 'change_state_on_step', 'random_teleport'];
export const ehTeleporte = ({ classe, nome, cat }) => cat === 'teleport' ? !SEM_PAR.includes(classe)
    : cat === 'other' && (/(?<!_no)tele(port)?(_dark|_white)?$/.test(classe) || /^Tele(porte?|transporte) /.test(nome));

// Casa do teleporte por onde se entra e a casa em frente a ela: 0 olha para -y, 2 para +x, 4 para +y e 6 para -x.
export function entradaDe({ x, y, dir }, info) {
    const a = x + (dir === 2 ? info.y - 1 : 0), b = y + (dir === 4 ? info.y - 1 : 0);
    return { dentro: [a, b], frente: [[a, b - 1], [a + 1, b], [a, b + 1], [a - 1, b]][dir / 2] };
}

// Onde está o outro teleporte do par: { sala, movel }, ou null se não está em sala nenhuma.
export function acharPar(salas, movel) {
    if (movel.par == null) return null;
    for (const [sala, { moveis }] of salas.entries()) {
        const outro = moveis.find(m => m !== movel && m.par === movel.par);
        if (outro) return { sala, movel: outro };
    }
    return null;
}

// Forma pares com os teleportes comprados antes de eles virem em par; se sobrar um, o par dele vai para o inventário.
export function formarPares(salas, inventario, catalogo, novoPar) {
    const soltos = new Map(), solto = (classe, dar) => soltos.set(classe, [...soltos.get(classe) ?? [], dar]);
    const noInventario = classe => id => { (inventario[classe].pares ??= []).push(id); };
    for (const { moveis } of salas) for (const m of moveis)
        if (m.par == null && catalogo.get(m.classe).cat === 'teleport') solto(m.classe, id => { m.par = id; });
    for (const [classe, i] of Object.entries(inventario))
        if (catalogo.get(classe).cat === 'teleport') for (let k = i.pares?.length ?? 0; k < i.n; k++) solto(classe, noInventario(classe));
    for (const [classe, l] of soltos) {
        if (l.length % 2) { guardar(inventario, classe); l.push(noInventario(classe)); }
        for (let k = 0; k < l.length; k += 2) { const id = novoPar(); l[k](id); l[k + 1](id); }
    }
}
