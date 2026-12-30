// Regras puras de economia: preços, saldo, créditos, presentes, trocas (9 espaços), mercado e clubes.
export const MAX_TROCA = 9;
export const PRECO_HC = 50;
export const PRECO_BC = 30;
export const BONUS_HC_DIARIO = 50;
export const COTA_BC_INICIAL = 250;

export function valorMobiCredito(classe) {
    const m = String(classe ?? '').match(/^CF_(\d+)_/i);
    return m ? +m[1] : 0;
}

export function precoDe(info) {
    const classe = info?.classe ?? '', cat = info?.cat ?? '', linha = info?.linha ?? '';
    const cf = valorMobiCredito(classe);
    if (cf > 0) return { moeda: 'creditos', valor: cf, diamantes: 0 };
    if (/^(rare|bonusrare|diamond|nft|collectibles)/.test(linha) || cat === 'trophy') {
        return { moeda: 'creditos', valor: 25, diamantes: linha === 'diamond' ? 25 : 0 };
    }
    if (cat === 'teleport') return { moeda: 'creditos', valor: 6, diamantes: 0 };
    if (cat.startsWith('wired') || /^wf_/.test(classe)) return { moeda: 'creditos', valor: 3, diamantes: 0 };
    if (['games', 'leaderboards', 'roller'].includes(cat)) return { moeda: 'creditos', valor: 5, diamantes: 0 };
    if (['food', 'plants', 'rug'].includes(cat)) return { moeda: 'duckets', valor: 20, diamantes: 0 };
    return { moeda: 'creditos', valor: 2, diamantes: 0 };
}

export const hcAtivo = (estado, agora = Date.now()) => (estado?.hcAte ?? 0) > agora;
export const bcAtivo = (estado, agora = Date.now()) => (estado?.bcAte ?? 0) > agora;
export const calcularCashbackHc = (valor, ehHc) => ehHc ? Math.floor(Math.max(0, valor) * .1) : 0;

export function comprarItem(carteira, info, qtd = 1, { usarBc = false, ehHc = false } = {}) {
    const n = Math.max(1, Math.min(100, Math.floor(qtd || 1)));
    const p = precoDe(info);
    if (usarBc) {
        const limite = carteira.bcLimite ?? COTA_BC_INICIAL;
        const usados = carteira.bcUsados ?? 0;
        if (usados + n > limite) return { ok: false, erro: `Limite do Builders Club atingido (${usados}/${limite}).` };
        carteira.bcUsados = usados + n;
        return { ok: true, custo: { moeda: 'bc', valor: n, diamantes: 0 }, cashback: 0, itemRecebido: info.classe, qtd: n };
    }
    const total = p.valor * n, totalDiam = p.diamantes * n;
    if ((carteira[p.moeda] ?? 0) < total) return { ok: false, erro: `Saldo insuficiente de ${p.moeda} (${carteira[p.moeda] ?? 0}/${total}).` };
    if (totalDiam > 0 && (carteira.diamantes ?? 0) < totalDiam) return { ok: false, erro: `Saldo insuficiente de diamantes (${carteira.diamantes ?? 0}/${totalDiam}).` };
    carteira[p.moeda] = (carteira[p.moeda] ?? 0) - total;
    if (totalDiam > 0) carteira.diamantes = (carteira.diamantes ?? 0) - totalDiam;
    const cashback = p.moeda === 'creditos' ? calcularCashbackHc(total, ehHc) : 0;
    if (cashback > 0) carteira.creditos += cashback;
    return { ok: true, custo: { moeda: p.moeda, valor: total, diamantes: totalDiam }, cashback, itemRecebido: info.classe, qtd: n };
}

export function resgatarCredito(carteira, classe) {
    const v = valorMobiCredito(classe);
    if (v <= 0) return { ok: false, valor: 0 };
    carteira.creditos = (carteira.creditos ?? 0) + v;
    return { ok: true, valor: v };
}

export function embrulharPresente(classe, de, para, mensagem = '') {
    return {
        classe: 'present_gen1',
        estado: 0,
        presente: { item: classe, de: String(de || 'Visitante').slice(0, 18), para: String(para || '').slice(0, 18), msg: String(mensagem || '').slice(0, 120) },
    };
}

export function desembrulharPresente(mobi) {
    if (!mobi?.presente?.item) return null;
    return { ...mobi.presente };
}

// ---------- Trocas em 2 etapas (9 espaços por lado)

export function criarTroca(a, b) {
    return { a, b, itensA: [], itensB: [], creditosA: 0, creditosB: 0, aceitoA: false, aceitoB: false, confirmadoA: false, confirmadoB: false, concluida: false };
}

function resetarAceites(t) {
    t.aceitoA = t.aceitoB = t.confirmadoA = t.confirmadoB = false;
}

export function adicionarItemTroca(t, lado, classe) {
    const lista = lado === 'a' ? t.itensA : t.itensB;
    if (t.concluida || lista.length >= MAX_TROCA) return false;
    lista.push(classe);
    resetarAceites(t);
    return true;
}

export function removerItemTroca(t, lado, idx) {
    const lista = lado === 'a' ? t.itensA : t.itensB;
    if (t.concluida || idx < 0 || idx >= lista.length) return false;
    lista.splice(idx, 1);
    resetarAceites(t);
    return true;
}

export function definirCreditosTroca(t, lado, valor) {
    if (t.concluida) return false;
    const v = Math.max(0, Math.floor(Number(valor) || 0));
    if (lado === 'a') t.creditosA = v; else t.creditosB = v;
    resetarAceites(t);
    return true;
}

export function alternarAceiteTroca(t, lado) {
    if (t.concluida) return false;
    if (lado === 'a') t.aceitoA = !t.aceitoA; else t.aceitoB = !t.aceitoB;
    if (!t.aceitoA || !t.aceitoB) t.confirmadoA = t.confirmadoB = false;
    return true;
}

export function confirmarTroca(t, lado) {
    if (t.concluida || !t.aceitoA || !t.aceitoB) return false;
    if (lado === 'a') t.confirmadoA = true; else t.confirmadoB = true;
    if (t.confirmadoA && t.confirmadoB) t.concluida = true;
    return true;
}

// ---------- Marketplace

export const taxaMercado = preco => Math.max(1, Math.ceil(Math.max(1, preco) * .01));
export const tetoPrecoMercado = (vendas = 0) => vendas >= 100 ? 100000 : vendas >= 40 ? 10000 : vendas >= 15 ? 1000 : vendas >= 5 ? 100 : 10;

export function filtrarOfertas(ofertas = [], { texto = '', min = 0, max = Infinity, ordem = 'barato' } = {}) {
    const q = texto.trim().toLowerCase();
    const res = ofertas.filter(o => {
        if (q && !`${o.nome ?? ''} ${o.classe ?? ''}`.toLowerCase().includes(q)) return false;
        if (o.preco < (min || 0)) return false;
        if (max != null && max !== '' && Number.isFinite(+max) && o.preco > +max) return false;
        return true;
    });
    if (ordem === 'caro') res.sort((a, b) => b.preco - a.preco);
    else if (ordem === 'recente') res.sort((a, b) => (b.criada ?? 0) - (a.criada ?? 0));
    else res.sort((a, b) => a.preco - b.preco);
    return res;
}
