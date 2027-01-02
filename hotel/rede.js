// Sincronização em tempo real de avatares, mobis, salas e WIRED com o servidor multiplayer.
import { pedir } from './conta-ui.js';

export function ligarRede({ motor, eu, estado, catalogo, figurino, getSalaAtual, getChat, avisar, salvar, contarNovos, devolver, wired }) {
    let timerAvatar = null;
    let pendenteAvatar = {};

    function enviarAvatar(extra = {}, imediato = false) {
        const chat = getChat?.();
        if (!chat?.chave) return;
        const base = {
            chave: chat.chave,
            nome: eu.nome, // v4.38 etiqueta do amigo
            figura: eu.figura,
            lema: eu.lema || '',
            x: eu.casa[0], y: eu.casa[1], z: eu.z,
            dir: eu.dir,
            base: eu.base,
            noChao: !!eu.noChao,
            dormindo: !!eu.dormindo,
            danca: eu.danca || 0,
            gesto: eu.gesto || null,
            placa: eu.placa ?? 0,
            handitem: eu.handitem || 0,
            bebendo: eu.bebendo || 0,
            efeitoId: eu.efeitoId || 0,
            aceno: eu.aceno || 0,
        };
        Object.assign(pendenteAvatar, base, extra);
        const disparar = () => {
            timerAvatar = null;
            const corpo = { ...pendenteAvatar };
            pendenteAvatar = {};
            pedir('/presenca', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(corpo),
            }).catch(() => {});
        };
        if (imediato) { clearTimeout(timerAvatar); disparar(); }
        else if (!timerAvatar) timerAvatar = setTimeout(disparar, 16) // v4.40 sem delay;
    }

    function receberAvatar(ev) {
        if (!motor.sala || !ev?.id) return;
        const a = motor.avatares.find(x => x.idSessao === ev.id);
        if (!a) return;
        if (ev.nome) a.nome = ev.nome;
        if (ev.figura && ev.figura !== a.figura) {
            a.figura = ev.figura;
            figurino.carregar(ev.figura);
        }
        if (ev.lema != null) a.lema = ev.lema;
        if (typeof ev.dir === 'number') a.dir = ev.dir;
        if (typeof ev.danca === 'number') a.danca = ev.danca;
        if (typeof ev.noChao === 'boolean') a.noChao = ev.noChao;
        if (typeof ev.dormindo === 'boolean') a.dormindo = ev.dormindo;
        if (ev.gesto !== undefined) {
            a.gesto = ev.gesto;
            if (ev.gesto) a.restante = ev.gesto === 'Pular' ? 1 : ev.gesto === 'Placa' ? 5 : 2;
        }
        if (typeof ev.placa === 'number') a.placa = ev.placa;
        if (typeof ev.handitem === 'number') a.handitem = ev.handitem;
        if (typeof ev.bebendo === 'number') a.bebendo = ev.bebendo;
        if (typeof ev.efeitoId === 'number') a.efeitoId = ev.efeitoId;
        if (typeof ev.aceno === 'number' && ev.aceno > 0) a.aceno = ev.aceno;
        if (Array.isArray(ev.destino) && ev.destino.length === 2) {
            if (!motor.andar(a, ev.destino[0], ev.destino[1])) motor.levar(a, ev.destino, 250);
        } else if (typeof ev.x === 'number' && typeof ev.y === 'number') {
            // v4.38 interpolacao: passo a passo o boneco ANDA ate a
            // casa nova (animacao do motor), nao teleporta deslizando.
            // So leva direto se ficou longe demais (entrou agora /
            // perdeu muitos passos).
            const dist = Math.hypot(a.casa[0] - ev.x, a.casa[1] - ev.y);
            if (dist > 3) motor.levar(a, [ev.x, ev.y], 250);
            else if (dist > 0.5 && !motor.andar(a, ev.x, ev.y))
                motor.levar(a, [ev.x, ev.y], 250);
        }
    }

    function enviarSalaOp(op, payload = {}) {
        const chat = getChat?.(), sala = getSalaAtual?.();
        if (!chat?.chave || !sala?.id) return;
        pedir('/salas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'movel', chave: chat.chave, sala: sala.id, op, ...payload }),
        }).catch(() => {});
    }

    function localizarMovelLocal(moveis, ev) {
        if (ev.movelId) {
            const i = moveis.findIndex(m => m.idMobi === ev.movelId);
            if (i >= 0) return i;
        }
        if (ev.movel?.classe) {
            const i = moveis.findIndex(m => m.classe === ev.movel.classe && (m.lado ? m.lado === ev.movel.lado && m.linha === ev.movel.linha && m.pos === ev.movel.pos : m.x === ev.movel.x && m.y === ev.movel.y && m.z === ev.movel.z));
            if (i >= 0) return i;
        }
        if (typeof ev.indice === 'number' && moveis[ev.indice]) return ev.indice;
        return -1;
    }

    function receberSalaEvento(ev) {
        const sala = motor.sala;
        if (!sala || !ev?.op) return;
        const moveis = sala.dados.moveis;
        if (ev.op === 'colocar' && ev.movel && catalogo.has(ev.movel.classe)) {
            moveis.push({ ...ev.movel });
            motor.visual(ev.movel.classe);
            motor.assentar();
        } else if (ev.op === 'mover') {
            const i = localizarMovelLocal(moveis, ev);
            if (i >= 0 && ev.lugar) {
                const m = moveis[i], de = m.lado ? null : [m.x, m.y, m.z];
                Object.assign(m, ev.lugar);
                if (de) motor.deslizar(m, de, Math.max(250, ev.ms || 0), 0);
                motor.assentar();
            }
        } else if (ev.op === 'girar') {
            const i = localizarMovelLocal(moveis, ev);
            if (i >= 0) {
                Object.assign(moveis[i], { ...(ev.dir != null && { dir: ev.dir }), ...(ev.z != null && { z: ev.z }) });
                motor.assentar();
            }
        } else if (ev.op === 'guardar') {
            const i = localizarMovelLocal(moveis, ev);
            if (i >= 0) {
                moveis.splice(i, 1);
                motor.selecionar(null);
                motor.assentar();
            }
        } else if (ev.op === 'usar') {
            const i = localizarMovelLocal(moveis, ev);
            if (i >= 0 && ev.estado != null) {
                moveis[i].estado = ev.estado;
                moveis[i].desde = motor.tempo;
                motor.assentar();
            }
        } else if (ev.op === 'bola') {
            const i = localizarMovelLocal(moveis, ev);
            if (i >= 0 && ev.x != null && ev.y != null) {
                const m = moveis[i], de = [m.x, m.y, m.z];
                Object.assign(m, { x: ev.x, y: ev.y, ...(ev.z != null && { z: ev.z }) });
                motor.deslizar(m, de, 350, 0);
            }
        } else if (ev.op === 'recolher_tudo') {
            sala.dados.moveis = moveis.filter(m => m.temporario);
            motor.selecionar(null);
            motor.assentar();
        } else if (ev.op === 'decorar' && ev.decoracao) {
            if (ev.decoracao.piso) sala.dados.piso = ev.decoracao.piso;
            if (ev.decoracao.parede) sala.dados.parede = ev.decoracao.parede;
            if (typeof ev.decoracao.atravessar === 'boolean') sala.dados.atravessar = ev.decoracao.atravessar;
            motor.pintarSala();
        } else if (ev.op === 'planta' && ev.planta) {
            sala.dados.planta = ev.planta;
            if (Array.isArray(ev.moveis)) sala.dados.moveis = ev.moveis;
            motor.pintarSala();
            motor.assentar();
        } else if (ev.op === 'atualizada' && ev.sala) {
            if (ev.sala.nome) sala.dados.nome = ev.sala.nome;
            if (ev.sala.desc != null) sala.dados.desc = ev.sala.desc;
            if (ev.sala.piso) sala.dados.piso = ev.sala.piso;
            if (ev.sala.parede) sala.dados.parede = ev.sala.parede;
            if (ev.sala.chatCfg) sala.dados.chatCfg = ev.sala.chatCfg;
            motor.pintarSala();
        }
    }

    function enviarWiredSync(evento, salaDestino) {
        const chat = getChat?.();
        if (!chat?.chave) return;
        pedir('/presenca', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chave: chat.chave, tipo: 'wired', evento, salaDestino }),
        }).catch(() => {});
    }

    async function buscarSalasRede() {
        const r = await pedir('/salas').then(x => x.ok ? x.json() : null).catch(() => null);
        return r?.salas ?? [];
    }

    async function carregarSalaRede(id) {
        const r = await pedir(`/salas?id=${encodeURIComponent(id)}`).then(x => x.ok ? x.json() : null).catch(() => null);
        return r?.sala ?? null;
    }

    async function salvarSalaRede(sala) {
        if (!sala || !sala.id) return false;   // publica editada pelo dono tambem salva (v4.15)
        const r = await pedir('/salas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'salvar', chave: getChat?.()?.chave, sala }),
        }).catch(() => null);
        return !!r?.ok;
    }

    const excluirSalaRede = salaId => pedir('/salas', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'excluir', salaId }),
    }).catch(() => {});

    return { excluirSalaRede, enviarAvatar, receberAvatar, enviarSalaOp, receberSalaEvento, enviarWiredSync, buscarSalasRede, carregarSalaRede, salvarSalaRede };
}
