// Painel de Jogos, Eventos, Conquistas, Missões e Emblemas.
import { pedir } from './conta-ui.js';
import {
    CONQUISTAS, EMBLEMAS, encerrarPartida, entrarEquipePortao, explodirFreeze,
    iniciarPartida, nivelJogador, obterMissoes, pisarBanzai, registrarProgresso, resgatarMissao,
} from './motor/jogos.js';
import { EQUIPES } from './motor/wired.js';

export function ligarJogos({ motor, eu, estado, novo, avisar, salvar, getSalaAtual, entrarSala, salasPublicas, notificar }) {
    const painel = document.querySelector('#jogos');
    const corpo = painel.querySelector('.jogos-corpo');
    const abas = [...painel.querySelectorAll('.abas button')];
    let aba = 'partidas';
    let partida = null;
    let eventos = [];

    function avancar(chave, delta = 1) {
        const ganhas = registrarProgresso(estado, chave, delta);
        for (const g of ganhas) {
            notificar?.('conquista', `Conquista ${g.nome} (Nv ${g.tier})! +${g.xp} XP, +${g.dk}dk`);
            avisar(`Conquista desbloqueada: ${g.nome} (Tier ${g.tier})!`);
        }
        salvar();
    }

    async function atualizarEventos() {
        const r = await pedir('/eventos').then(x => x.ok ? x.json() : null).catch(() => null);
        if (r) eventos = r.eventos ?? [];
        return eventos;
    }

    // O placar muda sem refazer a janela: o foco e o clique de quem está nela continuam valendo.
    let placarNa = () => {};
    setInterval(() => {
        if (!partida?.ativa) return;
        partida.restante--;
        if (partida.restante <= 0) finalizarPartida(); else placarNa();
    }, 1000);

    function comecarPartida(tipo, dica) {
        // Os pisos e blocos da partida anterior voltam ao começo.
        for (const m of motor.sala?.dados.moveis ?? []) if (tipo === 'banzai' ? m.classe === 'bb_patch1' : tipo === 'freeze' && m.classe === 'es_box') { m.estado = 0; m.desde = motor.tempo; delete m.quebrado; }
        partida = iniciarPartida(tipo, 90);
        eu.equipe = eu.equipe || 1;
        avisar(dica);
        renderizarPartidas();
    }

    function finalizarPartida() {
        if (!partida) return;
        const r = encerrarPartida(partida);
        estado.xp = (estado.xp ?? 0) + r.recompensaXp;
        estado.moedas.duckets = (estado.moedas.duckets ?? 0) + r.recompensaDk;
        avancar('campeao', 1);
        const msg = r.vencedor ? `Fim de jogo! Vencedor: Time ${EQUIPES[r.vencedor]} (${r.pontos} pts).` : 'Fim de jogo!';
        notificar?.('jogo', `${msg} +${r.recompensaXp} XP, +${r.recompensaDk}dk`);
        avisar(msg);
        salvar();
        if (aba === 'partidas') renderizarPartidas();
    }

    function renderizarPartidas() {
        const titulo = novo('strong'), pontos = [1, 2, 3, 4].map(() => novo('strong'));
        placarNa = () => {
            titulo.textContent = `${{ banzai: 'Banzai', freeze: 'Freeze', futebol: 'Futebol' }[partida.tipo]} · ${partida.ativa ? `${partida.restante}s` : 'Encerrada'}`;
            pontos.forEach((p, i) => { p.textContent = String(partida.placar[i + 1] ?? 0); });
        };
        if (partida) placarNa(); else placarNa = () => {};
        const placarHtml = partida ? novo('div', { className: 'jogo-placar' }, titulo,
            novo('div', { className: 'eco-saldos' }, ...pontos.map((p, i) => novo('div', {}, novo('small', { textContent: EQUIPES[i + 1] }), p))),
        ) : novo('p', { className: 'vazio-txt', textContent: 'Nenhuma partida em andamento.' });
        const botoes = novo('div', { className: 'acoes' },
            novo('button', { type: 'button', textContent: 'Banzai', onclick: () => comecarPartida('banzai', 'Banzai iniciado! Ande sobre os pisos para pintar com a cor do seu time.') }),
            novo('button', { type: 'button', textContent: 'Freeze', onclick: () => comecarPartida('freeze', 'Freeze iniciado! Dê dois cliques no piso da arena para jogar a bola de neve.') }),
            novo('button', { type: 'button', textContent: 'Futebol', onclick: () => comecarPartida('futebol', 'Futebol iniciado! Cada gol vale um ponto.') }),
            ...(partida?.ativa ? [novo('button', { type: 'button', textContent: 'Encerrar', onclick: finalizarPartida })] : []),
        );
        const arena = salasPublicas.find(s => s.id === 'pub-arena');
        corpo.replaceChildren(
            placarHtml, botoes,
            ...(arena ? [novo('button', { type: 'button', textContent: 'Ir para Arena Wired & Esteiras', onclick: () => { entrarSala(arena); } })] : []),
        );
    }

    function renderizarEventos() {
        const sala = getSalaAtual();
        const titIn = novo('input', { placeholder: 'Título do evento', maxLength: 60, required: true });
        const descIn = novo('input', { placeholder: 'Descrição', maxLength: 160 });
        const form = novo('form', { className: 'grupo-form' }, titIn, descIn, novo('button', { type: 'submit', textContent: 'Promover evento aqui', disabled: !sala || sala.publica }));
        form.onsubmit = async e => {
            e.preventDefault();
            if (!sala?.id) return;
            const r = await pedir('/eventos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'promover', salaId: sala.id, salaNome: sala.nome, titulo: titIn.value, desc: descIn.value, categoria: sala.categoria ?? 'Festas', minutos: 60 }) }).then(x => x.ok ? x.json() : null).catch(() => null);
            if (!r) return avisar('Só o dono da sala promove eventos nela.');
            eventos = r.eventos; avancar('anfitriao', 1); avisar('Evento promovido!'); renderizarEventos();
        };
        const lista = eventos.map(ev => novo('div', { className: 'com-item' },
            novo('div', { style: 'flex:1;min-width:0' }, novo('strong', { textContent: ev.titulo }), novo('small', { textContent: `${ev.salaNome} · ${ev.dono}` })),
            novo('button', { type: 'button', textContent: 'Entrar', onclick: () => {
                entrarSala([...estado.salas, ...salasPublicas].find(x => x.id === ev.salaId) ?? { id: ev.salaId, nome: ev.salaNome, remota: true });
            } }),
        ));
        corpo.replaceChildren(novo('h3', { textContent: 'Promover evento' }), form, novo('h3', { textContent: 'Eventos ativos' }), ...(lista.length ? lista : [novo('p', { className: 'vazio-txt', textContent: 'Nenhum evento ativo agora.' })]));
    }

    function renderizarConquistas() {
        const nv = nivelJogador(estado.xp ?? 0);
        const topo = novo('div', { className: 'pet-card' },
            novo('strong', { textContent: `Nível ${nv.nivel} · ${nv.xpNoNivel}/${nv.xpNecessario} XP` }),
            novo('div', { className: 'pet-barra' }, novo('span', { style: `width:${Math.round(nv.progresso * 100)}%;background:#f0b429` })),
        );
        const lista = CONQUISTAS.map(c => {
            const atual = estado.progresso?.[c.chave] ?? 0, tier = estado.conquistasGanhas?.[c.chave] ?? 0;
            const meta = c.metas[Math.min(tier, c.metas.length - 1)];
            return novo('div', { className: 'com-item' },
                novo('div', { style: 'flex:1;min-width:0' }, novo('strong', { textContent: `${c.nome} (${tier}/3)` }), novo('small', { textContent: `${c.desc} · ${atual}/${meta}` })),
                novo('span', { textContent: tier >= 3 ? 'Completa' : `${Math.min(100, Math.round(atual * 100 / meta))}%` }),
            );
        });
        corpo.replaceChildren(topo, ...lista);
    }

    function renderizarMissoes() {
        const lista = obterMissoes(estado);
        corpo.replaceChildren(...lista.map(m => novo('div', { className: 'com-item' },
            novo('div', { style: 'flex:1;min-width:0' },
                novo('strong', { textContent: `${m.diaria ? '[Diária] ' : ''}${m.titulo}` }),
                novo('small', { textContent: `${m.desc} · ${m.atual}/${m.meta} (+${m.xp}XP, +${m.dk}dk)` }),
            ),
            novo('button', { type: 'button', textContent: m.resgatada ? 'Feita' : 'Resgatar', disabled: m.resgatada || m.atual < m.meta, onclick: () => {
                const r = resgatarMissao(estado, m.id);
                if (r.ok) { salvar(); avisar(`Missão concluída! +${r.xp} XP, +${r.dk}dk.`); renderizarMissoes(); }
            } }),
        )));
    }

    function renderizarEmblemas() {
        const desbl = new Set(estado.emblemasDesbloqueados ?? ['AURORA']);
        const ativos = new Set(estado.emblemas ?? []);
        corpo.replaceChildren(
            novo('p', { className: 'vazio-txt', textContent: 'Clique para equipar ou remover do perfil (até 5).' }),
            novo('div', { className: 'emb-grade' }, ...EMBLEMAS.map(e => {
                const tem = desbl.has(e.codigo);
                const b = novo('button', { type: 'button', disabled: !tem, title: e.desc, textContent: e.nome, onclick: () => {
                    if (ativos.has(e.codigo)) estado.emblemas = estado.emblemas.filter(x => x !== e.codigo);
                    else if (estado.emblemas.length < 5) estado.emblemas.push(e.codigo);
                    else return avisar('Máximo de 5 emblemas ativos.');
                    salvar(); renderizarEmblemas();
                } });
                b.style.borderColor = e.cor; b.setAttribute('aria-pressed', ativos.has(e.codigo));
                return b;
            })),
        );
    }

    function renderizar() {
        abas.forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
        ({ partidas: renderizarPartidas, eventos: renderizarEventos, conquistas: renderizarConquistas, missoes: renderizarMissoes, emblemas: renderizarEmblemas })[aba]?.();
    }
    abas.forEach(b => { b.onclick = () => { aba = b.dataset.aba; if (aba === 'eventos') atualizarEventos().then(renderizar); else renderizar(); }; });

    return {
        abrir(qual) { if (qual) aba = qual; if (aba === 'eventos') atualizarEventos().then(renderizar); renderizar(); },
        avancar,
        atualizarEventos,
        getEventos: () => eventos,
        aoPisarJogo(mobi) {
            if (!mobi) return;
            const eqGate = entrarEquipePortao(mobi.classe);
            if (eqGate) { eu.equipe = eqGate; avisar(`Você entrou no time ${EQUIPES[eqGate]}!`); }
            if (mobi.classe === 'es_exit') { eu.equipe = 0; avisar('Você saiu da arena.'); }
            if (mobi.classe === 'bb_patch1' && partida?.ativa) {
                const r = pisarBanzai(mobi, eu.equipe || 1, partida.placar);
                if (r.mudou) { mobi.desde = motor.tempo; placarNa(); }
            }
        },
        // Cada placar do time na sala sobe um; devolve os que mudaram.
        aoGol(cor, bola) {
            const placares = motor.sala.dados.moveis.filter(m => m.classe === `fball_score_${cor}`);
            for (const m of placares) { m.estado = ((m.estado ?? 0) + 1) % 100; m.desde = motor.tempo; }
            if (partida?.ativa && partida.tipo === 'futebol') { partida.placar['_rgby'.indexOf(cor)]++; placarNa(); }
            avisar(`GOL! ${motor.sala.info(bola)?.nome ?? 'A bola'} entrou na trave ${{ r: 'vermelha', g: 'verde', b: 'azul', y: 'amarela' }[cor]}${placares.length ? ` (${placares[0].estado})` : ''}.`);
            salvar();
            return placares;
        },
        aoUsarJogo(mobi) {
            if (mobi.classe === 'es_tile' && partida?.ativa) {
                const r = explodirFreeze([mobi.x, mobi.y], motor.sala.dados.moveis, motor.avatares, eu.equipe || 1, partida.placar);
                placarNa();
                avisar(`Bola de neve! ${r.quebrados.length} bloco(s) quebrado(s).`);
                return true;
            }
            if (mobi.classe === 'bb_rnd_tele') {
                const outros = motor.sala.dados.moveis.filter(x => x.classe === 'bb_rnd_tele' && x !== mobi);
                if (outros.length) {
                    const dest = outros[Math.floor(Math.random() * outros.length)];
                    motor.levar(eu, [dest.x, dest.y], 0, 0);
                }
                return true;
            }
            return false;
        },
    };
}
