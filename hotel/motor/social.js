// Regras puras de chat, bloqueio, moderação, amizades, mensagens, grupos, denúncias e notificações.
export const CHAT_PADRAO = { alcance: 14, velocidade: 6, largura: 'normal', protecao: 'media' };

export const CORES_HC = {
    red: '#b52a40', blue: '#2264a8', green: '#2e8540', purple: '#6f3e9e',
    cyan: '#17828f', orange: '#c25e11', pink: '#b83b72', gold: '#9e7800',
};

export const normalizarNome = n => String(n ?? '').trim().toLowerCase();

export function alcanceFala(modo, deCasa, paraCasa, alcance = CHAT_PADRAO.alcance) {
    if (modo !== 'falar' || !deCasa || !paraCasa) return { visivel: true, distante: false, dist: 0 };
    const dist = Math.max(Math.abs(deCasa[0] - paraCasa[0]), Math.abs(deCasa[1] - paraCasa[1]));
    if (dist <= alcance) return { visivel: true, distante: false, dist };
    if (dist <= alcance + 4) return { visivel: true, distante: true, dist };
    return { visivel: false, distante: true, dist };
}

export function abafarFala(texto) {
    const t = String(texto ?? '');
    if (t.length <= 4) return '...';
    const corte = Math.max(2, Math.floor(t.length * .4));
    return `${t.slice(0, corte)}...`;
}

export function extrairCorHc(texto, temHc = false) {
    const m = String(texto ?? '').match(/^@([a-z]+)@\s*(.*)$/i);
    if (!m) return { texto: String(texto ?? ''), cor: null };
    const cor = temHc ? CORES_HC[m[1].toLowerCase()] ?? null : null;
    return { texto: cor ? m[2] : String(texto ?? ''), cor };
}

export function limiteFlood(protecao = 'media') {
    if (protecao === 'baixa') return { maxMensagens: 10, maxRepetidas: 4, janelaMs: 5000 };
    if (protecao === 'alta') return { maxMensagens: 3, maxRepetidas: 1, janelaMs: 7000 };
    return { maxMensagens: 5, maxRepetidas: 2, janelaMs: 5000 };
}

export const estaBloqueado = (bloqueados, nome) => {
    const k = normalizarNome(nome);
    return !!k && (bloqueados ?? []).some(n => normalizarNome(n) === k);
};

export function alternarBloqueio(bloqueados = [], nome) {
    const limpo = String(nome ?? '').trim();
    if (!limpo) return { lista: [...bloqueados], bloqueado: false };
    const k = normalizarNome(limpo);
    if (bloqueados.some(n => normalizarNome(n) === k)) {
        return { lista: bloqueados.filter(n => normalizarNome(n) !== k), bloqueado: false };
    }
    return { lista: [...bloqueados, limpo], bloqueado: true };
}

export function estaAtivo(mapa, nome, agora = Date.now()) {
    const k = normalizarNome(nome), e = mapa?.[k];
    return !!e && (e.expira === 0 || e.expira > agora);
}

export const estaSilenciado = (mod, nome, agora = Date.now()) => estaAtivo(mod?.silenciados, nome, agora);
export const estaBanido = (mod, nome, agora = Date.now()) => estaAtivo(mod?.banidos, nome, agora);

export function aplicarModeracao(mod, tipo, nome, minutos = 5, agora = Date.now()) {
    const chave = normalizarNome(nome);
    if (!chave || !['silenciados', 'banidos'].includes(tipo)) return mod;
    mod[tipo] ??= {};
    mod[tipo][chave] = { nome: String(nome).trim(), expira: minutos > 0 ? agora + minutos * 60000 : 0, criada: agora };
    return mod;
}

export function removerModeracao(mod, tipo, nome) {
    const chave = normalizarNome(nome);
    if (mod?.[tipo] && chave in mod[tipo]) delete mod[tipo][chave];
    return mod;
}

export function adicionarAmigo(estado, { nome, lema = '', figura = '' }) {
    const limpo = String(nome ?? '').trim();
    if (!limpo) return false;
    estado.amigos ??= [];
    const k = normalizarNome(limpo);
    if (estado.amigos.some(a => normalizarNome(a.nome) === k)) return false;
    estado.amigos.push({ nome: limpo, lema, figura, desde: Date.now() });
    return true;
}

export function removerAmigo(estado, nome) {
    const k = normalizarNome(nome);
    estado.amigos = (estado.amigos ?? []).filter(a => normalizarNome(a.nome) !== k);
}

export function registrarDm(estado, outroNome, msg) {
    const k = normalizarNome(outroNome);
    if (!k) return [];
    estado.mensagensPrivadas ??= {};
    const lista = estado.mensagensPrivadas[k] ??= [];
    lista.push({ de: msg.de, texto: String(msg.texto ?? '').slice(0, 200), hora: msg.hora ?? Date.now() });
    if (lista.length > 50) lista.splice(0, lista.length - 50);
    return lista;
}

function sincronizarGrupos(estado) {
    const gerenciados = new Set((estado.listaGrupos ?? []).map(g => normalizarNome(g.nome)));
    const nomes = (estado.listaGrupos ?? []).filter(g => g.membro).map(g => g.nome);
    const extras = (estado.grupos ?? []).filter(n => !gerenciados.has(normalizarNome(n)));
    estado.grupos = [...new Set([...nomes, ...extras])];
}

export function criarGrupo(estado, { nome, desc = '', cor1 = '#2f7f86', cor2 = '#f0b429', emblema = '★', salaId = '', criador = 'Visitante' }) {
    const limpo = String(nome ?? '').trim().slice(0, 40);
    if (!limpo) return null;
    estado.listaGrupos ??= [];
    const g = { id: `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`, nome: limpo, desc: String(desc).slice(0, 120), cor1, cor2, emblema: String(emblema || '★').slice(0, 2), salaId, criador, membros: [criador], membro: true };
    estado.listaGrupos.push(g);
    sincronizarGrupos(estado);
    return g;
}

export function entrarNoGrupo(estado, grupoId, membro = estado.nome) {
    const g = (estado.listaGrupos ?? []).find(x => x.id === grupoId || normalizarNome(x.nome) === normalizarNome(grupoId));
    if (!g) return false;
    g.membro = true;
    g.membros ??= [];
    if (membro && !g.membros.some(m => normalizarNome(m) === normalizarNome(membro))) g.membros.push(membro);
    sincronizarGrupos(estado);
    return true;
}

export function sairDoGrupo(estado, grupoId, membro = estado.nome) {
    const g = (estado.listaGrupos ?? []).find(x => x.id === grupoId || normalizarNome(x.nome) === normalizarNome(grupoId));
    if (!g) return false;
    g.membro = false;
    g.membros = (g.membros ?? []).filter(m => normalizarNome(m) !== normalizarNome(membro));
    sincronizarGrupos(estado);
    return true;
}

export function criarDenuncia({ alvo, categoria = 'Comportamento', motivo = '', sala = '', evidencias = [], autor = 'Visitante' }) {
    return {
        id: `den-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        alvo: String(alvo ?? '').trim(),
        categoria,
        motivo: String(motivo ?? '').trim().slice(0, 300),
        sala,
        evidencias: (evidencias ?? []).slice(-5),
        autor,
        status: 'recebida',
        criada: Date.now(),
    };
}

export function adicionarNotificacao(estado, { tipo = 'info', texto, acao = null }) {
    estado.notificacoes ??= [];
    const n = { id: `ntf-${Date.now()}-${Math.floor(Math.random() * 1000)}`, tipo, texto: String(texto ?? '').slice(0, 160), acao, lida: false, hora: Date.now() };
    estado.notificacoes.unshift(n);
    if (estado.notificacoes.length > 40) estado.notificacoes.length = 40;
    return n;
}
