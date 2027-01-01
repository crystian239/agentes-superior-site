import { tocar } from './som.js';
// Painel de Economia: carteira, preços, presentes, mercado, trocas (9 espaços, 2 etapas) e clubes (HC/BC).
import { pedir } from './conta-ui.js';
import {
    BONUS_HC_DIARIO, PRECO_BC, PRECO_HC, adicionarItemTroca, alternarAceiteTroca, bcAtivo,
    comprarItem, confirmarTroca, criarTroca, definirCreditosTroca, filtrarOfertas, hcAtivo,
    precoDe, removerItemTroca, resgatarCredito, taxaMercado, tetoPrecoMercado,
} from './motor/economia.js';
import { guardar, tirar } from './motor/inventario.js';

export function ligarEconomia({ estado, catalogo, novo, avisar, salvar, contarNovos, notificar, onProgresso, icone, getChat }) {
    const painel = document.querySelector('#economia');
    const corpo = painel.querySelector('.eco-corpo');
    const abas = [...painel.querySelectorAll('.abas button')];
    let aba = 'carteira';
    let ofertas = [];
    let troca = null;
    let trocaOnline = null;
    const hdrs = () => ({ 'Content-Type': 'application/json' });

    function aplicarCarteira(c) {
        if (!c) return;
        estado.moedas = { creditos: c.creditos, duckets: c.duckets, diamantes: c.diamantes };
        estado.hcAte = c.hcAte; estado.bcAte = c.bcAte;
        estado.bcUsados = c.bcUsados; estado.bcLimite = c.bcLimite;
        estado.vendasMercado = c.vendas;
        salvar();
    }

    async function sincronizar() {
        const r = await pedir('/economia').then(x => x.ok ? x.json() : null).catch(() => null);
        if (r) { aplicarCarteira(r.carteira); ofertas = r.mercado ?? []; }
    }

    async function comprarDoCatalogo(info, qtd, { usarBc = false, presente = null } = {}) {
        const r = await pedir('/economia', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'comprar', classe: info.classe, cat: info.cat, linha: info.linha, qtd, usarBc }),
        }).then(async x => ({ ok: x.ok, data: await x.json() })).catch(() => null);
        let res;
        if (r) {
            if (!r.ok) { avisar(r.data.erro || 'Saldo insuficiente.'); return false; }
            aplicarCarteira(r.data.carteira); res = r.data;
        } else {
            const loc = comprarItem(estado.moedas, info, qtd, { usarBc, ehHc: hcAtivo(estado) });
            if (!loc.ok) { avisar(loc.erro); return false; }
            res = loc;
        }
        estado.historicoEconomia ??= [];
        estado.historicoEconomia.unshift(`${qtd}× ${info.nome} (${res.custo.moeda === 'bc' ? 'BC' : `-${res.custo.valor} ${res.custo.moeda}`}${res.cashback ? `, +${res.cashback}c HC` : ''})`);
        if (estado.historicoEconomia.length > 20) estado.historicoEconomia.length = 20;
        let enviados = 0;
        if (presente?.para) {
            const p = await pedir('/economia', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ acao: 'presentear', para: presente.para, classe: info.classe, mensagem: presente.msg }),
            }).catch(() => null);
            if (p?.ok) {
                enviados = 1;
                avisar(`Presente enviado para ${presente.para}!`);
                notificar?.('economia', `Você enviou ${info.nome} para ${presente.para}.`);
            } else avisar(`${presente.para} não está no hotel agora. O presente ficou no seu inventário.`, 6000);
        } else {
            avisar(`${qtd}× ${info.nome} no inventário.${res.cashback ? ` Cashback HC: +${res.cashback}c.` : ''}`);
        }
        onProgresso?.('colecionador', qtd);
        salvar();
        return { enviados };
    }

    async function resgatarMobiCredito(classe) {
        const r = await pedir('/economia', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'resgatar_credito', classe }),
        }).then(async x => ({ ok: x.ok, data: await x.json() })).catch(() => null);
        if (r?.ok) { aplicarCarteira(r.data.carteira); return r.data.valor; }
        const loc = resgatarCredito(estado.moedas, classe);
        if (loc.ok) salvar();
        return loc.ok ? loc.valor : 0;
    }

    function renderizarCarteira() {
        const m = estado.moedas;
        const hc = hcAtivo(estado), bc = bcAtivo(estado);
        corpo.replaceChildren(
            novo('div', { className: 'eco-saldos' },
                novo('div', {}, novo('small', { textContent: 'Créditos' }), novo('strong', { textContent: `${m.creditos}c` })),
                novo('div', {}, novo('small', { textContent: 'Duckets' }), novo('strong', { textContent: `${m.duckets}dk` })),
                novo('div', {}, novo('small', { textContent: 'Diamantes' }), novo('strong', { textContent: `${m.diamantes}dm` })),
            ),
            novo('p', { className: 'vazio-txt', textContent: `HC: ${hc ? 'Ativo' : 'Inativo'} · BC: ${bc ? `Ativo (${estado.bcUsados ?? 0}/${estado.bcLimite ?? 250})` : 'Inativo'} · Vendas: ${estado.vendasMercado ?? 0}` }),
            novo('h3', { textContent: 'Histórico recente' }),
            ...(estado.historicoEconomia?.length ? estado.historicoEconomia.slice(0, 8).map(t => novo('p', { className: 'eco-linha', textContent: t })) : [novo('p', { className: 'vazio-txt', textContent: 'Nenhuma movimentação ainda.' })]),
        );
    }

    function renderizarMercado() {
        const busca = novo('input', { placeholder: 'Filtrar mercado…' });
        const ordem = novo('select', {}, new Option('Mais barato', 'barato'), new Option('Mais caro', 'caro'), new Option('Recente', 'recente'));
        const listaEl = novo('div', { className: 'eco-lista' });
        const desenharLista = () => {
            const filtradas = filtrarOfertas(ofertas, { texto: busca.value, ordem: ordem.value });
            listaEl.replaceChildren(...(filtradas.length ? filtradas.map(o => {
                const meu = o.vendedorId === estado.donoId;
                return novo('div', { className: 'com-item' },
                    icone(o.classe),
                    novo('div', { style: 'flex:1;min-width:0' }, novo('strong', { textContent: o.nome }), novo('small', { textContent: `${o.preco}c · ${o.vendedor}` })),
                    novo('button', { type: 'button', textContent: meu ? 'Cancelar' : 'Comprar', onclick: async () => {
                        if (meu) {
                            const r = await pedir('/economia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'cancelar_mercado', id: o.id }) }).then(x => x.ok ? x.json() : null).catch(() => null);
                            if (r) { ofertas = r.mercado; guardar(estado.inventario, o.classe, 1); contarNovos(); salvar(); desenharLista(); avisar('Anúncio cancelado e item devolvido.'); }
                        } else {
                            const r = await pedir('/economia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'comprar_mercado', id: o.id }) }).then(async x => ({ ok: x.ok, data: await x.json() })).catch(() => null);
                            if (!r?.ok) return avisar(r?.data?.erro || 'Erro ao comprar no mercado.');
                            aplicarCarteira(r.data.carteira); ofertas = r.data.mercado; tocar('moeda');
                            guardar(estado.inventario, o.classe, 1); contarNovos(); onProgresso?.('comerciante', 1); salvar();
                            avisar(`Você comprou ${o.nome} por ${o.preco}c!`); desenharLista();
                        }
                    } }),
                );
            }) : [novo('p', { className: 'vazio-txt', textContent: 'Nenhuma oferta encontrada.' })]));
        };
        busca.oninput = ordem.onchange = desenharLista;

        const invClasses = Object.keys(estado.inventario);
        const selItem = novo('select', {}, ...(invClasses.length ? invClasses.map(c => new Option(catalogo.get(c)?.nome ?? c, c)) : [new Option('Inventário vazio', '')]));
        const precoIn = novo('input', { type: 'number', min: 1, max: tetoPrecoMercado(estado.vendasMercado ?? 0), value: 5 });
        const formAn = novo('form', { className: 'lado-form' }, selItem, precoIn, novo('button', { type: 'submit', textContent: 'Anunciar', disabled: !invClasses.length }));
        formAn.onsubmit = async e => {
            e.preventDefault();
            const classe = selItem.value, preco = +precoIn.value || 1;
            if (!classe || !estado.inventario[classe]) return;
            const info = catalogo.get(classe);
            const r = await pedir('/economia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'anunciar', classe, nome: info?.nome ?? classe, preco }) }).then(async x => ({ ok: x.ok, data: await x.json() })).catch(() => null);
            if (!r?.ok) return avisar(r?.data?.erro || 'Não foi possível anunciar.');
            tirar(estado.inventario, classe); contarNovos(); aplicarCarteira(r.data.carteira); ofertas = r.data.mercado;
            salvar(); avisar(`Anunciado por ${preco}c (taxa ${taxaMercado(preco)}c).`); renderizarMercado();
        };

        desenharLista();
        corpo.replaceChildren(
            novo('div', { className: 'lado' }, busca, ordem),
            listaEl,
            novo('h3', { textContent: `Anunciar item (teto: ${tetoPrecoMercado(estado.vendasMercado ?? 0)}c)` }),
            formAn,
        );
    }

    function renderizarTrocaOnline() {
        const chat = getChat?.(), t = trocaOnline;
        const souA = t.a.id === chat?.id, euT = souA ? t.a : t.b, outroT = souA ? t.b : t.a;
        const inv = Object.keys(estado.inventario);
        const sel = novo('select', {}, ...(inv.length ? inv.map(c => new Option(catalogo.get(c)?.nome ?? c, c)) : [new Option('Sem itens', '')]));
        const credIn = novo('input', { type: 'number', min: 0, max: estado.moedas.creditos, value: euT.creditos || 0, style: 'width:76px' });
        const enviarAcao = (acao, extra = {}) => pedir('/troca', {
            method: 'POST', headers: hdrs(),
            body: JSON.stringify({ chave: chat.chave, id: t.id, acao, ...extra }),
        }).catch(() => {});
        credIn.onchange = () => enviarAcao('creditos', { valor: +credIn.value || 0 });
        const prontos = t.a.aceito && t.b.aceito;
        corpo.replaceChildren(
            novo('p', { className: 'vazio-txt', textContent: `Troca ao vivo com ${outroT.nome} (2 etapas)` }),
            novo('div', { className: 'lado' }, sel, novo('button', { type: 'button', textContent: 'Ofertar', disabled: !inv.length || euT.itens.length >= 9, onclick: () => sel.value && enviarAcao('adicionar', { classe: sel.value }) }), novo('label', {}, ' +c ', credIn)),
            novo('h3', { textContent: `Sua oferta (${euT.aceito ? 'Aceita' : 'Pendente'}${euT.confirmado ? ' · Confirmada' : ''})` }),
            novo('div', { className: 'troca-grade' }, ...euT.itens.map((c, i) => novo('button', { type: 'button', title: 'Remover', textContent: catalogo.get(c)?.nome ?? c, onclick: () => enviarAcao('remover', { indice: i }) }))),
            novo('h3', { textContent: `Oferta de ${outroT.nome} (${outroT.creditos}c · ${outroT.aceito ? 'Aceita' : 'Pendente'})` }),
            novo('div', { className: 'troca-grade' }, ...outroT.itens.map(c => novo('span', { textContent: catalogo.get(c)?.nome ?? c }))),
            novo('div', { className: 'acoes' },
                novo('button', { type: 'button', textContent: euT.aceito ? 'Cancelar aceite' : 'Aceitar', onclick: () => enviarAcao('aceitar') }),
                novo('button', { type: 'button', className: 'primario', textContent: 'Confirmar troca', disabled: !prontos || euT.confirmado, onclick: () => enviarAcao('confirmar') }),
                novo('button', { type: 'button', textContent: 'Cancelar', onclick: () => enviarAcao('cancelar') }),
            ),
        );
    }

    function receberTroca(t) {
        const chat = getChat?.();
        if (!t) return;
        if (t.cancelada) {
            trocaOnline = null;
            avisar('A troca foi cancelada.');
            if (!painel.hidden && aba === 'trocas') renderizar();
            return;
        }
        if (t.concluida) {
            const souA = t.a.id === chat?.id, euT = souA ? t.a : t.b, outroT = souA ? t.b : t.a;
            for (const c of euT.itens) tirar(estado.inventario, c);
            for (const c of outroT.itens) guardar(estado.inventario, c, 1);
            estado.moedas.creditos = Math.max(0, estado.moedas.creditos - euT.creditos + outroT.creditos);
            contarNovos(); onProgresso?.('comerciante', 1); salvar();
            trocaOnline = null;
            avisar(`Troca ao vivo com ${outroT.nome} concluída!`);
            sincronizar().then(() => { if (!painel.hidden) renderizar(); });
            return;
        }
        trocaOnline = t; aba = 'trocas';
        if (painel.hidden) { painel.hidden = false; }
        renderizar();
    }

    function renderizarTroca() {
        if (trocaOnline) return renderizarTrocaOnline();
        if (!troca) {
            troca = criarTroca(estado.nome, 'Corretor Aurora');
            adicionarItemTroca(troca, 'b', 'chair_plasto*3');
            definirCreditosTroca(troca, 'b', 5);
        }
        const inv = Object.keys(estado.inventario);
        const sel = novo('select', {}, ...(inv.length ? inv.map(c => new Option(catalogo.get(c)?.nome ?? c, c)) : [new Option('Sem itens', '')]));
        const credA = novo('input', { type: 'number', min: 0, value: troca.creditosA, style: 'width:70px' });
        credA.onchange = () => { definirCreditosTroca(troca, 'a', credA.value); renderizarTroca(); };
        const addBtn = novo('button', { type: 'button', textContent: 'Ofertar', disabled: !inv.length || troca.concluida, onclick: () => {
            if (sel.value && adicionarItemTroca(troca, 'a', sel.value)) renderizarTroca();
        } });
        const gradeA = novo('div', { className: 'troca-grade' }, ...troca.itensA.map((c, i) => novo('button', { type: 'button', title: 'Remover', textContent: catalogo.get(c)?.nome ?? c, onclick: () => { removerItemTroca(troca, 'a', i); renderizarTroca(); } })));
        const gradeB = novo('div', { className: 'troca-grade' }, ...troca.itensB.map(c => novo('span', { textContent: catalogo.get(c)?.nome ?? c })));
        const prontos = troca.aceitoA && troca.aceitoB;
        corpo.replaceChildren(
            novo('p', { className: 'vazio-txt', textContent: `Troca com ${troca.b} (2 etapas, até 9 itens cada)` }),
            novo('div', { className: 'lado' }, sel, addBtn, novo('label', {}, ' +c ', credA)),
            novo('h3', { textContent: `Sua oferta (${troca.aceitoA ? 'Aceita' : 'Pendente'})` }), gradeA,
            novo('h3', { textContent: `Oferta de ${troca.b} (${troca.creditosB}c)` }), gradeB,
            novo('div', { className: 'acoes' },
                novo('button', { type: 'button', textContent: troca.aceitoA ? 'Cancelar aceite' : 'Aceitar', disabled: troca.concluida, onclick: () => {
                    alternarAceiteTroca(troca, 'a');
                    if (troca.aceitoA) troca.aceitoB = true;
                    renderizarTroca();
                } }),
                novo('button', { type: 'button', className: 'primario', textContent: 'Confirmar troca', disabled: !prontos || troca.concluida, onclick: async () => {
                    confirmarTroca(troca, 'a'); confirmarTroca(troca, 'b');
                    for (const c of troca.itensA) tirar(estado.inventario, c);
                    for (const c of troca.itensB) guardar(estado.inventario, c, 1);
                    const r = await pedir('/economia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'troca_concluir', creditosA: troca.creditosA }) }).then(x => x.ok ? x.json() : null).catch(() => null);
                    if (r) aplicarCarteira(r.carteira);
                    else estado.moedas.creditos = Math.max(0, estado.moedas.creditos - troca.creditosA + troca.creditosB);
                    contarNovos(); onProgresso?.('comerciante', 1); salvar();
                    avisar('Troca concluída!');
                    troca = null; renderizarTroca();
                } }),
            ),
        );
    }

    function renderizarClubes() {
        const hc = hcAtivo(estado), bc = bcAtivo(estado);
        const assinar = async tipo => {
            const r = await pedir('/economia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'assinar_clube', tipo }) }).then(async x => ({ ok: x.ok, data: await x.json() })).catch(() => null);
            if (!r?.ok) return avisar(r?.data?.erro || 'Saldo insuficiente.');
            aplicarCarteira(r.data.carteira);
            const emb = tipo === 'hc' ? 'HC_AURORA' : 'BC_AURORA';
            estado.emblemasDesbloqueados ??= ['AURORA'];
            if (!estado.emblemasDesbloqueados.includes(emb)) estado.emblemasDesbloqueados.push(emb);
            salvar(); avisar(`${tipo === 'hc' ? 'Habbo Club' : 'Builders Club'} ativo por 30 dias!`); renderizarClubes();
        };
        corpo.replaceChildren(
            novo('div', { className: 'clube-card' },
                novo('h3', { textContent: `Habbo Club (${hc ? `Ativo até ${new Date(estado.hcAte).toLocaleDateString('pt-BR')}` : `${PRECO_HC}c / 30d`})` }),
                novo('p', { textContent: '10% de cashback nas compras em créditos, bônus diário de 50c, chat colorido (@red@, @blue@…) e emblema HC.' }),
                novo('div', { className: 'acoes' },
                    novo('button', { type: 'button', textContent: hc ? 'Renovar +30d' : 'Assinar HC', onclick: () => assinar('hc') }),
                    ...(hc ? [novo('button', { type: 'button', textContent: `Bônus +${BONUS_HC_DIARIO}c`, onclick: async () => {
                        const r = await pedir('/economia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'bonus_hc' }) }).then(async x => ({ ok: x.ok, data: await x.json() })).catch(() => null);
                        if (!r?.ok) return avisar(r?.data?.erro || 'Bônus indisponível.');
                        aplicarCarteira(r.data.carteira); avisar(`Você recebeu +${BONUS_HC_DIARIO}c do Habbo Club!`); renderizarClubes();
                    } })] : []),
                ),
            ),
            novo('div', { className: 'clube-card' },
                novo('h3', { textContent: `Builders Club (${bc ? `${estado.bcUsados ?? 0}/${estado.bcLimite ?? 250} usados` : `${PRECO_BC}c / 30d`})` }),
                novo('p', { textContent: 'Empréstimo de móveis do catálogo (+250 de limite por assinatura) e emblema de construtor.' }),
                novo('button', { type: 'button', textContent: bc ? 'Renovar +250 limite' : 'Assinar BC', onclick: () => assinar('bc') }),
            ),
        );
    }

    function renderizar() {
        abas.forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
        ({ carteira: renderizarCarteira, mercado: renderizarMercado, trocas: renderizarTroca, clubes: renderizarClubes })[aba]?.();
    }
    abas.forEach(b => { b.onclick = () => { aba = b.dataset.aba; renderizar(); }; });

    return {
        abrir(qual, parceiro) {
            if (qual) aba = qual;
            if (parceiro) {
                aba = 'trocas';
                const chat = getChat?.();
                if (chat?.chave && typeof parceiro === 'string') {
                    pedir('/troca', {
                        method: 'POST', headers: hdrs(),
                        body: JSON.stringify({ acao: 'iniciar', chave: chat.chave, paraNome: parceiro }),
                    }).then(r => {
                        if (!r.ok) { troca = criarTroca(estado.nome, parceiro); adicionarItemTroca(troca, 'b', 'lamp_basic'); renderizar(); }
                    }).catch(() => { troca = criarTroca(estado.nome, parceiro); adicionarItemTroca(troca, 'b', 'lamp_basic'); renderizar(); });
                } else {
                    troca = criarTroca(estado.nome, parceiro); adicionarItemTroca(troca, 'b', 'lamp_basic');
                }
            }
            sincronizar().then(() => { if (!painel.hidden) renderizar(); });
            renderizar();
        },
        sincronizar,
        receberTroca,
        comprarDoCatalogo,
        resgatarMobiCredito,
        precoDe,
        hcAtivo: () => hcAtivo(estado),
        bcAtivo: () => bcAtivo(estado),
    };
}
