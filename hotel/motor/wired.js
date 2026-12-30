// Regras do WIRED, sem tela. Cada peça é uma linha de tabela: o que a janela pede e o que ela decide.
// As peças clássicas seguem o emulador Arcturus; as novas (sinal, seletor, variável) seguem os textos do próprio Habbo.

// Direções do Habbo: 0 olha para -y e segue no sentido horário.
export const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
export const EQUIPES = ['', 'Vermelho', 'Verde', 'Azul', 'Amarelo'];

// ---------- Campos da janela

const regua = (nome, titulo, min, max, passo, padrao) => ({ t: 'regua', nome, titulo, min, max, passo, padrao });
const numero = (nome, titulo, min, max, padrao, passo = 1) => ({ t: 'numero', nome, titulo, min, max, passo, padrao });
const opcao = (nome, titulo, textos, padrao = 0) => ({ t: 'opcao', nome, titulo, itens: textos.map((x, i) => Array.isArray(x) ? x : [i, x]), padrao });
const varias = (nome, titulo, textos, padrao = []) => ({ t: 'varias', nome, titulo, itens: textos.map((x, i) => Array.isArray(x) ? x : [i, x]), padrao });
const caixa = (nome, texto) => ({ t: 'caixa', nome, texto, padrao: false });
const texto = (nome, titulo, max = 100) => ({ t: 'texto', nome, titulo, max, padrao: '' });
const faixa = (nome, titulo, min, max) => ({ t: 'faixa', nome, titulo, min, max });
const aviso = texto => ({ t: 'aviso', texto });
const lista = (nome, titulo, de) => ({ t: 'lista', nome, titulo, de, padrao: '' });

const COMPARA = ['Menor que', 'Igual', 'Maior que'];
const SETAS = [[0, '↗'], [1, '→'], [2, '↘'], [3, '↓'], [4, '↙'], [5, '←'], [6, '↖'], [7, '↑']];
const GIROS = ['Nenhuma rotação', 'Rotacionar no sentido horário', 'Rotacionar no sentido anti horário', 'Para direções aleatórias'];
const MOVER = [[0, 'Nenhum movimento'], [4, '↗'], [5, '↘'], [6, '↙'], [7, '↖'], [2, '↖ ↘'], [3, '↗ ↙'], [1, 'Mover aleatoriamente']];
const DIAS = ['Domingo', 'Segunda-Feira', 'Terça-Feira', 'Quarta-Feira', 'Quinta-Feira', 'Sexta-Feira', 'Sábado'];
const MESES = ['Jan.', 'Fev.', 'Mar.', 'Abr.', 'Mai.', 'Jun.', 'Jul.', 'Ago.', 'Set.', 'Out.', 'Nov.', 'Dez.'];
const OPERACOES = [[0, 'Atribuir'], [1, 'Somar'], [2, 'Subtrair'], [3, 'Multiplicar'], [4, 'Dividir'], [5, 'Potência'], [6, 'Módulo'], [40, 'Configurar mínimo'], [41, 'Configurar máximo'], [50, 'Aleatório com limite superior'], [60, 'Valor absoluto']];
const UNIDADES = [['1000', 'Segundos'], ['60000', 'Minutos'], ['3600000', 'Horas'], ['86400000', 'Dias']].map(([v, n]) => [+v, n]);

const TIME = opcao('equipe', 'Escolha um time', EQUIPES.map((n, i) => [i, n]).slice(1), 1);
const TIME_OU_QUALQUER = opcao('equipe', 'Escolha um time', [[0, 'Qualquer Equipe'], ...TIME.itens]);
const NOME = texto('texto', 'Digite o nome:', 18);
export const GESTOS = ['Acenar', 'Dançar', 'Sentar', 'Levantar', 'Dormir', 'Acordar', 'Beijo', 'Rir', 'Pular', 'Placa', 'Curtir'];
export const EFEITOS_AVATAR = [
    [0, 'Nenhum'], [1, 'Holofote'], [2, 'Hoverboard Azul'], [3, 'Disco Voador'], [4, 'Centelha'],
    [5, 'Tocha'], [6, 'Jetpack'], [7, 'Borboletas'], [8, 'Vagalumes'], [9, 'Corações'],
    [10, 'Moscas'], [11, 'Raio Verde'], [12, 'Gelo'], [13, 'Fantasma'], [14, 'Prancha Dourada'],
    [15, 'Escudo Azul'], [16, 'Fogo'], [17, 'Arco-íris'],
];
import { ITENS_MAO as ITENS_MAO_FULL } from './itens-mao.js';
export const ITENS_MAO = ITENS_MAO_FULL.map(([id, nome]) => [id, nome]);
const MOEDAS = [['creditos', 'Créditos'], ['duckets', 'Duckets'], ['diamantes', 'Diamantes']];
const ACAO = opcao('acao', 'Ação:', GESTOS);
const VARIAVEL = lista('variavel', 'Selecione uma variável:', 'variaveis');
const BOT_NOME = texto('bot', 'Nome do Bot:', 25);
const GRUPO_CAMPO = texto('grupo', 'Nome ou ID do grupo:', 40);
const ID_UI = texto('idUi', 'ID da interface:', 30);
const CANAL = texto('canal', 'Canal da rede:', 40);
const ALTURA = numero('altura', 'Selecionar altura:', 0, 40, 0, .01);
const RELOGIO = [numero('minutos', 'Minutos:', 0, 99, 0), numero('segundos', 'Segundos:', 0, 59.5, 0, .5)];
const AREA = { t: 'area', nome: 'area', titulo: 'Seleção de Área', padrao: null };
const VIZINHOS = { t: 'vizinhos', nome: 'casas', titulo: 'Selecionar Pisos Vizinhos', padrao: ['0,-1', '1,0', '0,1', '-1,0'] };
const CENTRO = opcao('centro', 'Perto de:', ['Use o item de ativação', 'Use o usuário acionador']);
const FOTO = varias('criterios', 'Selecione um critério de Mobi que precisa ser marcado:', [['estado', 'Atual estado do Mobi'], ['dir', 'Atual direção'], ['lugar', 'Atual posição no Quarto'], ['altura', 'Altura atual']], ['estado', 'dir', 'lugar']);
const SELETOR = [caixa('filtrar', 'Filtrar seleção existente'), caixa('inverter', 'Inverter')];
const PONTOS = [regua('pontos', 'Defina os pontos: {v} pontos', 1, 100, 1, 1), regua('vezes', 'Quantidade de tempo por jogo: {v}', 1, 10, 1, 1), opcao('tira', 'Tipo de efeito:', ['Adicionar pontos', 'Remover pontos'])];

// ---------- Contas

const igual = (a, b) => a.toLowerCase() === b.toLowerCase();
const compara = (a, modo, b) => modo === 0 ? a < b : modo === 1 ? a === b : a > b;
const dentro = (v, [de, ate] = []) => (de ?? -Infinity) <= v && v <= (ate ?? Infinity);
const naLista = (l, v) => !l.length || l.includes(v);
const um = l => l[Math.floor(Math.random() * l.length)];
const segundosDe = w => w.minutos * 60 + w.segundos;
const naCasa = ([x, y], m) => m.x === x && m.y === y;

export function operar(op, a, b) {
    const r = { 0: b, 1: a + b, 2: a - b, 3: a * b, 4: b ? a / b : a, 5: a ** b, 6: b ? a % b : a, 40: Math.max(a, b), 41: Math.min(a, b), 50: Math.floor(Math.random() * (Math.max(0, b) + 1)), 60: Math.abs(a) }[op];
    return Math.max(-(2 ** 31), Math.min(2 ** 31 - 1, Math.trunc(r))) || 0;
}

// ---------- Quem e o que a peça alcança

// Só as caixas: alavanca, botão, piso colorido e placar também começam com wf_, mas são mobis comuns.
export const ehWired = m => /^wf_(trg|cnd|act|xtra|slc|var)_/.test(m.classe);
const comuns = moveis => moveis.filter(m => !ehWired(m) && !m.lado);

export const alvosDe = (m, moveis, chave = 'ids') => moveis.filter(a => a.idWired && m.wired?.[chave]?.includes(a.idWired));

// O que está configurado, com o padrão de cada campo que a pessoa não mexeu.
export function cfg(m) {
    const w = {};
    for (const c of PECAS[m.classe]?.campos ?? []) if (c.nome) w[c.nome] = c.padrao;
    for (const [k, v] of Object.entries(m.wired ?? {})) if (v != null) w[k] = v;
    return w;
}

export function mobisDe(m, ctx, { moveis }) {
    switch (m.wired?.fonte) {
        case 'gatilho': return ctx.mobi ? [ctx.mobi] : [];
        case 'seletor': return ctx.mobis ?? [];
        case 'sinal': return ctx.sinal?.mobis ?? [];
        case 'todos': return comuns(moveis);
    }
    return alvosDe(m, moveis);
}

const todosUsuarios = mundo => mundo.usuarios?.length ? mundo.usuarios : (mundo.eu ? [mundo.eu] : []);
const nomeDe = (u, mundo) => u?.nome ?? mundo.nome ?? '';
const equipeDe = (u, mundo) => u?.equipe ?? (u === mundo.eu ? mundo.equipe ?? 0 : 0);
const gruposDe = (u, mundo) => u?.grupos ?? (u === mundo.eu ? mundo.grupos ?? [] : []);
const emblemasDe = (u, mundo) => u?.emblemas ?? (u === mundo.eu ? mundo.emblemas ?? [] : []);
const efeitosDe = (u, mundo) => u?.efeitosUsuario ?? (u === mundo.eu ? mundo.efeitosUsuario ?? [] : []);
const tipoUsuario = u => u?.tipo === 'pet' ? 2 : u?.tipo === 'bot' ? 4 : 1;
export const cofreUsuario = (u, mundo) => u === mundo.eu ? (mundo.sala.dados.varsHabbo ??= {}) : (u.vars ??= {});
const estaNoMobi = (u, a, sala) => !!u?.casa && sala.em(...u.casa).includes(a);

export function usuariosDe(m, ctx, mundo = {}) {
    switch (m.wired?.fonteHabbo) {
        case 'seletor': return ctx.usuarios ?? [];
        case 'sinal': return ctx.sinal?.usuarios ?? (ctx.sinal?.habbo && mundo.eu ? [mundo.eu] : []);
        case 'todos': return todosUsuarios(mundo);
    }
    return ctx.usuario ? [ctx.usuario] : (ctx.habbo && mundo.eu ? [mundo.eu] : []);
}

export function habboDe(m, ctx, mundo) {
    if (mundo) return usuariosDe(m, ctx, mundo).length > 0;
    switch (m.wired?.fonteHabbo) {
        case 'seletor': return (ctx.usuarios?.length ?? 0) > 0 || !!ctx.escolheuHabbo;
        case 'sinal': return (ctx.sinal?.usuarios?.length ?? 0) > 0 || !!ctx.sinal?.habbo;
        case 'todos': return true;
    }
    return !!ctx.usuario || !!ctx.habbo;
}

// ---------- Variáveis: a caixa dá o nome e cada dono guarda { v, criada, mudou } na chave dela

const VAR_RE = /^wf_var_(user|furni|room|context|echo|pointer|reference|quest|quest_chain|dailytask)$/;
export const variaveis = moveis => moveis.filter(m => VAR_RE.test(m.classe) && m.wired?.nome);
export const acharVariavel = (id, moveis) => id && variaveis(moveis).find(v => v.idWired === id);
export const hojeStr = (d = new Date()) => {
    const dt = d instanceof Date ? d : new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};
export const itensNoBau = m => m?.bau?.itens ?? [];
export const totalBau = m => itensNoBau(m).reduce((s, it) => s + (it.qtd ?? 1), 0);

function valorEcho(origem, m, ctx, mundo) {
    const u = usuariosDe(m, ctx, mundo)[0] ?? mundo.eu ?? {}, mobi = ctx.mobi ?? mobisDe(m, ctx, mundo)[0];
    const eq = equipeDe(u, mundo);
    switch (origem) {
        case 1: return u.casa?.[0] ?? 0;
        case 2: return u.casa?.[1] ?? 0;
        case 3: return Math.round((u.z ?? 0) * 100);
        case 4: return u.dir ?? 0;
        case 5: return mobi?.estado ?? 0;
        case 6: return mundo.placar?.[eq] ?? 0;
        case 7: return eq;
        case 8: return mundo.pessoas ?? todosUsuarios(mundo).length;
        case 9: return u.handitem ?? 0;
        case 10: return u.efeitoId ?? 0;
        case 11: return u.moedas?.creditos ?? mundo.moedas?.creditos ?? 0;
        default: return 0;
    }
}

export function resolverVariavel(id, m, ctx, mundo, escrita = false, vistos = new Set()) {
    const moveis = mundo.moveis ?? [];
    const v = acharVariavel(id, moveis);
    if (!v || vistos.has(v.idWired)) return { v: null, chave: id, cofres: [], virtual: false, somenteLeitura: false, diario: false };
    vistos.add(v.idWired);
    const w = cfg(v), dados = mundo.sala?.dados ?? {};
    switch (v.classe) {
        case 'wf_var_pointer': {
            let alvoId = w.alvo;
            if (w.indiceVar) {
                const idxRes = resolverVariavel(w.indiceVar, m, ctx, mundo, false, new Set(vistos));
                const idx = idxRes.virtual ? idxRes.ler() : idxRes.cofres[0]?.[idxRes.chave]?.v;
                const listaVars = variaveis(moveis);
                if (idx != null && listaVars[idx]) alvoId = listaVars[idx].idWired;
            }
            return resolverVariavel(alvoId, m, ctx, mundo, escrita, vistos);
        }
        case 'wf_var_echo': {
            if (!w.origem) return resolverVariavel(w.variavel, m, ctx, mundo, escrita, vistos);
            return { v, chave: v.idWired, cofres: [], virtual: true, somenteLeitura: true, diario: false, ler: () => valorEcho(w.origem, m, ctx, mundo) };
        }
        case 'wf_var_reference': {
            const outra = (mundo.salas ?? []).find(s => s.id && s.id === w.sala);
            if (!outra) return { v, chave: id, cofres: [], virtual: false, somenteLeitura: true, diario: false };
            const varAlvo = (outra.moveis ?? []).find(a => VAR_RE.test(a.classe) && (
                (w.varNome && a.wired?.nome && igual(a.wired.nome, w.varNome)) ||
                (outra.moveis ?? []).some(sh => sh.classe === 'wf_xtra_var_share' && naCasa([a.x, a.y], sh) && w.varNome && igual(cfg(sh).chave || '', w.varNome))
            ));
            if (!varAlvo) return { v, chave: id, cofres: [], virtual: false, somenteLeitura: true, diario: false };
            const share = (outra.moveis ?? []).find(sh => sh.classe === 'wf_xtra_var_share' && naCasa([varAlvo.x, varAlvo.y], sh));
            const somenteLeitura = !!share && cfg(share).modo === 0;
            const c = varAlvo.classe === 'wf_var_room' ? [outra.varsSala ??= {}]
                : varAlvo.classe === 'wf_var_furni' ? (outra.moveis ?? []).filter(a => !ehWired(a) && !a.lado).slice(0, 1).map(a => a.vars ??= {})
                : [outra.varsHabbo ??= {}];
            return { v: varAlvo, chave: varAlvo.idWired, cofres: escrita && somenteLeitura ? [] : c, virtual: false, somenteLeitura, diario: varAlvo.classe === 'wf_var_dailytask' };
        }
        case 'wf_var_user':
        case 'wf_var_quest':
        case 'wf_var_quest_chain':
        case 'wf_var_dailytask':
            return { v, chave: v.idWired, cofres: usuariosDe(m, ctx, mundo).map(u => cofreUsuario(u, mundo)), virtual: false, somenteLeitura: false, diario: v.classe === 'wf_var_dailytask' };
        case 'wf_var_room':
            return { v, chave: v.idWired, cofres: [dados.varsSala ??= {}], virtual: false, somenteLeitura: false, diario: false };
        case 'wf_var_context':
            return { v, chave: v.idWired, cofres: [ctx.vars ??= {}], virtual: false, somenteLeitura: false, diario: false };
        case 'wf_var_furni':
            return { v, chave: v.idWired, cofres: mobisDe(m, ctx, mundo).map(a => a.vars ??= {}), virtual: false, somenteLeitura: false, diario: false };
    }
    return { v: null, chave: id, cofres: [], virtual: false, somenteLeitura: false, diario: false };
}

export function cofres(v, m, ctx, mundo, escrita = false) {
    return v ? resolverVariavel(v.idWired, m, ctx, mundo, escrita).cofres : [];
}

function lerEntrada(c, chave, diario, agora) {
    const e = c?.[chave];
    if (!e) return undefined;
    if (diario && e.dia && e.dia !== hojeStr(agora)) return undefined;
    return e;
}

export function valorVariavel(id, m, ctx, mundo) {
    const r = resolverVariavel(id, m, ctx, mundo, false);
    if (r.virtual) { const agora = +(mundo.agora ?? Date.now()); return { v: r.ler(), criada: agora, mudou: agora }; }
    return lerEntrada(r.cofres[0], r.chave, r.diario, mundo.agora);
}

const valores = (m, ctx, mundo, id = cfg(m).variavel) => {
    const r = resolverVariavel(id, m, ctx, mundo, false);
    if (r.virtual) { const agora = +(mundo.agora ?? Date.now()); return [{ v: r.ler(), criada: agora, mudou: agora }]; }
    return r.cofres.map(c => lerEntrada(c, r.chave, r.diario, mundo.agora));
};

export function calcularNivel(xp, { base = 100, crescimento = 0, maxNivel = 100 } = {}) {
    const inicio = Math.max(1, base || 100), inc = Math.max(0, crescimento || 0), teto = Math.max(1, maxNivel || 100);
    let resto = Math.max(0, Math.floor(xp || 0)), nivel = 1, nec = inicio;
    while (nivel < teto && resto >= nec) {
        resto -= nec;
        nivel++;
        nec = Math.max(1, Math.round(inicio + inc * (nivel - 1)));
    }
    return { nivel, xpNoNivel: resto, xpNecessario: nec, progresso: Math.min(1, resto / nec) };
}

export function montarPlacar(v, w, mundo) {
    if (!v) return [];
    const dados = mundo.sala?.dados ?? {}, itens = [];
    if (v.classe === 'wf_var_furni') {
        for (const a of comuns(mundo.moveis ?? [])) {
            const e = a.vars?.[v.idWired];
            if (e) itens.push({ nome: mundo.sala?.info?.(a)?.nome ?? a.classe, valor: e.v });
        }
    } else if (v.classe === 'wf_var_room') {
        const e = dados.varsSala?.[v.idWired];
        if (e) itens.push({ nome: dados.nome ?? 'Quarto', valor: e.v });
    } else {
        for (const u of todosUsuarios(mundo)) {
            const c = u === mundo.eu ? dados.varsHabbo : u.vars;
            const e = lerEntrada(c, v.idWired, v.classe === 'wf_var_dailytask', mundo.agora);
            if (e) itens.push({ nome: nomeDe(u, mundo), valor: e.v });
        }
    }
    itens.sort((a, b) => w?.ordem ? a.valor - b.valor : b.valor - a.valor);
    return itens.slice(0, Math.max(1, w?.limite ?? 5));
}

// "0=zero" por linha, na caixa Conector de Texto empilhada com a variável.
export function textosDa(v, moveis) {
    const c = moveis.find(m => m.classe === 'wf_xtra_var_text_connector' && naCasa([v.x, v.y], m));
    return new Map((c ? cfg(c).linhas : '').split('\n').map(l => l.match(/^\s*(-?\d+)\s*=\s*(.+?)\s*$/)).filter(Boolean).map(([, n, t]) => [+n, t]));
}

// Troca $(nome) pelo que as peças "Campo" da mesma pilha dizem.
export function preencherTexto(frase, ctx, mundo) {
    const { moveis, sala } = mundo;
    for (const m of ctx.pilha) {
        const w = cfg(m);
        if (!m.classe.startsWith('wf_xtra_text_output_') || !w.nome) continue;
        const v = acharVariavel(w.variavel, moveis), textos = v && w.formato ? textosDa(v, moveis) : null;
        const partes = m.classe.endsWith('_username') ? usuariosDe(m, ctx, mundo).map(u => nomeDe(u, mundo))
            : m.classe.endsWith('_furni_name') ? mobisDe(m, ctx, mundo).map(a => sala.info(a).nome)
            : valores(m, ctx, mundo).map(c => c ? textos?.get(c.v) ?? c.v : '');
        frase = frase.replaceAll(`$(${w.nome})`, () => (w.tipo ? partes : partes.slice(0, 1)).join(w.separador || ', '));
    }
    return frase;
}

// ---------- Ativadores. "habbo" marca os que trazem alguém; e é o evento.

const inclui = (m, e, chave = 'mobi') => !!e[chave] && alvosDe(m, [e[chave]]).length > 0;
const doTipo = tipo => (w, e) => e.tipo === tipo;
const noMobi = tipo => (w, e, m) => e.tipo === tipo && inclui(m, e);
const venceu = (w, e, m) => e.tipo === 'tempo' && e.caixas.has(m);

function ouviu(w, e) {
    if (e.tipo !== 'fala' || !w.texto) return false;
    const nomes = [], molde = w.texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\$\\\(([^)]+?)\\\)/g, (_, n) => { nomes.push(n); return '(.+?)'; });
    const r = e.fala.match(new RegExp(w.exata || nomes.length ? `^${molde}$` : molde, 'i'));
    return r && { capturas: Object.fromEntries(nomes.map((n, i) => [n, r[i + 1]])), ocultar: w.ocultar };
}
const mudouVariavel = (w, e) => e.tipo === 'variavel' && e.id === w.variavel
    && w.quando.includes(e.modo !== 'mudou' ? { criada: 0, apagada: 4 }[e.modo] : e.depois > e.antes ? 1 : e.depois < e.antes ? 2 : 3);

const GATILHOS = {
    enter_room: { habbo: 1, campos: [{ t: 'quem', nome: 'quem', padrao: '' }], se: (w, e) => e.tipo === 'entrada' && (!w.quem || igual(w.quem, e.nome)) },
    leave_room: { habbo: 1, campos: [], se: doTipo('saida') },
    room_initializes: { campos: [], se: doTipo('inicio') },
    says_something: { habbo: 1, campos: [texto('texto', 'O que é dito:'), { t: 'opcao', nome: 'exata', titulo: 'Escolha o tipo:', itens: [[0, 'Contém palavra-chave'], [1, 'Combinação exata']], padrao: 0 }, caixa('ocultar', 'Ocultar a mensagem do gatilho')], se: ouviu },
    periodically: { relogio: 'repete', campos: [regua('segundos', 'Temporizador: {v} segundos', .5, 30, .5, 5)], se: venceu },
    period_short: { relogio: 'repete', campos: [regua('ms', 'Configurar intervalo: {v} millisegundos', 50, 500, 50, 500)], se: venceu },
    period_long: { relogio: 'repete', campos: [regua('segundos', 'Estabelecer o tempo: {v} segundos', 5, 600, 5, 60)], se: venceu },
    at_given_time: { relogio: 'uma', campos: [regua('segundos', 'Temporizador: {v} segundos', .5, 600, .5, 5)], se: venceu },
    at_time_long: { relogio: 'uma', campos: [regua('segundos', 'Estabelecer o tempo: {v} segundos', 5, 600, 5, 60)], se: venceu },
    state_changed: { habbo: 1, mobis: 1, campos: [], se: noMobi('usado') },
    stuff_state: { mobis: 1, campos: [], se: noMobi('estado') },
    walks_on_furni: { habbo: 1, mobis: 1, campos: [], se: noMobi('entrou') },
    walks_off_furni: { habbo: 1, mobis: 1, campos: [], se: noMobi('saiu') },
    click_furni: { habbo: 1, mobis: 1, campos: [], se: noMobi('clique') },
    click_tile: { habbo: 1, mobis: 1, campos: [aviso('Sem nenhum mobi escolhido, vale qualquer casa vazia do piso.')], se: (w, e, m) => e.tipo === 'clique' && (m.wired?.ids?.length ? inclui(m, e) : !!e.casa) },
    click_user: { habbo: 1, campos: [], se: (w, e) => e.tipo === 'clique' && !!e.avatar },
    user_performs_action: { habbo: 1, campos: [ACAO, regua('danca', 'Filtrar por Dança: {v} (0 vale qualquer uma)', 0, 4, 1, 0)], se: (w, e) => e.tipo === 'acao' && e.acao === w.acao && (w.acao !== 1 || !w.danca || w.danca === e.danca) },
    collision: { habbo: 1, campos: [], se: doTipo('batida') },
    score_achieved: { habbo: 1, campos: [regua('pontos', 'Time precisa marcar: {v} pontos', 1, 1000, 1, 10)], se: (w, e) => e.tipo === 'pontos' && e.antes < w.pontos && e.depois >= w.pontos },
    game_starts: { campos: [], se: doTipo('jogo') },
    game_ends: { campos: [], se: doTipo('fim') },
    clock_counter: { mobis: 1, campos: [aviso('Escolha um ou mais cronômetros.'), ...RELOGIO], se: (w, e, m) => e.tipo === 'relogio' && inclui(m, e) && (s => e.depois > e.antes ? e.antes < s && s <= e.depois : e.depois <= s && s < e.antes)(segundosDe(w)) },
    recv_signal: { mobis: 1, campos: [aviso('Escolha a antena que recebe o sinal.')], se: (w, e, m) => e.tipo === 'sinal' && alvosDe(m, e.antenas).length > 0 },
    var_changed: { campos: [VARIAVEL, varias('quando', 'Ativar quando a variável for:', ['Criada', 'Aumentou', 'Diminuiu', 'Inalterado', 'Apagada'], [0, 1, 2, 4])], se: mudouVariavel },
    bot_reached_avtr: { habbo: 1, campos: [BOT_NOME], se: (w, e) => e.tipo === 'bot_usuario' && (!w.bot || igual(w.bot, e.bot ?? '')) },
    bot_reached_stf: { mobis: 1, campos: [BOT_NOME, aviso('Sem nenhum mobi escolhido, vale qualquer mobi alcançado pelo Bot.')], se: (w, e, m) => e.tipo === 'bot_mobi' && (!w.bot || igual(w.bot, e.bot ?? '')) && (!m.wired?.ids?.length || inclui(m, e)) },
    cine_skip_camera: { habbo: 1, campos: [], se: doTipo('pular_camera') },
    click_context_menu: { habbo: 1, campos: [texto('idAcao', 'ID ou rótulo da ação:', 30)], se: (w, e) => e.tipo === 'menu_contexto' && (!w.idAcao || igual(w.idAcao, e.idAcao ?? '') || igual(w.idAcao, e.rotulo ?? '')) },
    group_membership: { habbo: 1, campos: [GRUPO_CAMPO, opcao('modo', 'Quando:', ['Entrou ou saiu', 'Entrou no grupo', 'Saiu do grupo'])], se: (w, e) => e.tipo === 'grupo' && (!w.grupo || igual(w.grupo, e.grupo ?? '')) && (!w.modo || (w.modo === 1 ? e.acao === 'entrou' : e.acao === 'saiu')) },
    receive_dataframe: { campos: [CANAL, texto('chave', 'Chave (opcional):', 30), VARIAVEL], se: (w, e) => {
        if (e.tipo !== 'rede_df' || (w.canal && !igual(w.canal, e.canal ?? ''))) return false;
        const dados = e.dados ?? {}, v = w.chave ? dados[w.chave] : undefined;
        return { capturas: { ...Object.fromEntries(Object.entries(dados).map(([k, val]) => [k, String(val)])), ...(v != null && { valor: String(v) }), canal: e.canal ?? '' }, dfValor: v };
    } },
    receive_message: { campos: [CANAL, texto('mensagem', 'Filtro de mensagem (opcional):', 120)], se: (w, e) => e.tipo === 'rede_msg' && (!w.canal || igual(w.canal, e.canal ?? '')) && (!w.mensagem || (e.mensagem ?? '').toLowerCase().includes(w.mensagem.toLowerCase())) && { capturas: { mensagem: e.mensagem ?? '', canal: e.canal ?? '' } } },
    transaction_complete: { habbo: 1, campos: [texto('idTransacao', 'ID da transação (opcional):', 30)], se: (w, e) => e.tipo === 'transacao_ok' && (!w.idTransacao || igual(w.idTransacao, e.idTransacao ?? '')) },
    transaction_fail: { habbo: 1, campos: [texto('idTransacao', 'ID da transação (opcional):', 30)], se: (w, e) => e.tipo === 'transacao_falha' && (!w.idTransacao || igual(w.idTransacao, e.idTransacao ?? '')) },
    ui_closed: { habbo: 1, campos: [ID_UI], se: (w, e) => e.tipo === 'ui_fechada' && (!w.idUi || igual(w.idUi, e.idUi ?? '')) },
    ui_input: { habbo: 1, campos: [ID_UI, texto('esperado', 'Resposta esperada (opcional):', 100), VARIAVEL], se: (w, e) => e.tipo === 'ui_entrada' && (!w.idUi || igual(w.idUi, e.idUi ?? '')) && (!w.esperado || igual(w.esperado, String(e.resposta ?? ''))) && { capturas: { resposta: String(e.resposta ?? ''), indice: String(e.indice ?? 0) }, uiValor: e.resposta } },
};

// ---------- Condições. "habbo" marca as que falam de alguém: sem ninguém, elas falham, inclusive as negativas.

const nao = p => ({ ...p, se: (...a) => !p.se(...a) });
const bateFoto = (w, { alvos }) => alvos.every(a => {
    const f = w.fotos?.[a.idWired], c = w.criterios;
    return !f || (!c.includes('estado') || f.estado === (a.estado ?? 0)) && (!c.includes('dir') || f.dir === a.dir) && (!c.includes('lugar') || f.x === a.x && f.y === a.y) && (!c.includes('altura') || f.z === a.z);
});
function fazendo(w, u) {
    const acao = GESTOS[w.acao];
    switch (acao) {
        case 'Acenar': return u.aceno > 0;
        case 'Dançar': return u.danca > 0 && (!w.danca || w.danca === u.danca);
        case 'Sentar': return u.noChao || u.base === 'sit';
        case 'Levantar': return !u.noChao && u.base === 'std';
        case 'Dormir': return u.dormindo;
        case 'Acordar': return !u.dormindo;
        default: return !!acao && u.gesto === acao;
    }
}
const comHabbo = (a, mundo) => todosUsuarios(mundo).some(u => estaNoMobi(u, a, mundo.sala));
const algumOuTodos = (todos, l, f) => todos ? l.every(f) : l.some(f);
const rankDe = (placar, e) => 1 + placar.filter((p, i) => i && p > placar[e]).length;

const CONDICOES = {
    time_more_than: { campos: [regua('segundos', 'Ativador será ligado em {v} segundos', .5, 600, .5, 5)], se: (w, { mundo }) => mundo.desde > w.segundos },
    time_less_than: { campos: [regua('segundos', 'O Ativador está ligado por {v} segundos', .5, 600, .5, 5)], se: (w, { mundo }) => mundo.desde < w.segundos },
    trggrer_on_frn: { habbo: 1, mobis: 1, campos: [], se: (w, { alvos, usuarios, mundo }) => usuarios.some(u => alvos.some(a => estaNoMobi(u, a, mundo.sala))) },
    furnis_hv_avtrs: { mobis: 1, campos: [opcao('todos', 'Permite ativação se:', ['Se um dos mobis selecionados possui um avatar nele', 'Se todos os mobis selecionados possuem avatares neles'], 1)], se: (w, { alvos, mundo }) => algumOuTodos(w.todos, alvos, a => comHabbo(a, mundo)) },
    not_hv_avtrs: { mobis: 1, campos: [opcao('todos', 'Defina a condição:', ['Se um dos mobis selecionados não possui nenhum avatar nele', 'Se todos os mobis selecionados não possuem avatares neles'], 1)], se: (w, { alvos, mundo }) => algumOuTodos(w.todos, alvos, a => !comHabbo(a, mundo)) },
    has_furni_on: { mobis: 1, campos: [opcao('todos', 'Permite ativação se:', ['Se um dos Mobis selecionados tem Mobi em cima', 'Todos os Mobis selecionados têm Mobi em cima'])], se: (w, { alvos, mundo }) => !alvos.length || algumOuTodos(w.todos, alvos, a => mundo.sala.emCima(a)) },
    not_furni_on: { mobis: 1, campos: [opcao('todos', 'Defina a condição:', ['Se um ou mais mobis selecionados NÃO têm mobis em cima.', 'Todos os mobis selecionados NÃO têm outros mobis em cima'])], se: (w, { alvos, mundo }) => !alvos.length || algumOuTodos(w.todos, alvos, a => !mundo.sala.emCima(a)) },
    match_snapshot: { mobis: 1, foto: 1, campos: [FOTO], se: bateFoto },
    stuff_is: { mobis: 1, campos: [], se: (w, { alvos, ctx }) => !!ctx.mobi && alvos.some(a => a === ctx.mobi || a.classe === ctx.mobi.classe) },
    actor_in_team: { habbo: 1, campos: [TIME], se: (w, { usuarios, mundo }) => usuarios.length > 0 && usuarios.every(u => equipeDe(u, mundo) === w.equipe) },
    user_count_in: { campos: [regua('min', 'Ao menos {v} pessoas', 1, 125, 1, 1), regua('max', 'Não mais de {v} pessoas', 1, 125, 1, 125)], se: (w, { mundo }) => { const n = mundo.pessoas ?? todosUsuarios(mundo).length; return n >= w.min && n <= w.max; } },
    date_rng_active: { campos: [{ t: 'data', nome: 'de', titulo: 'Data de início:', padrao: '' }, { t: 'data', nome: 'ate', titulo: 'Data do final:', padrao: '' }], se: (w, { mundo }) => (!w.de || mundo.agora >= new Date(w.de)) && (!w.ate || mundo.agora <= new Date(w.ate)) },
    match_date: { campos: [varias('semana', 'Dia da semana:', DIAS), varias('meses', 'Mês:', MESES), faixa('dias', 'Dia:', 1, 31), faixa('anos', 'Ano:', 2000, 2100)], se: (w, { mundo: { agora: d } }) => naLista(w.semana, d.getDay()) && naLista(w.meses, d.getMonth()) && dentro(d.getDate(), w.dias) && dentro(d.getFullYear(), w.anos) },
    match_time: { campos: [faixa('horas', 'Horas:', 0, 23), faixa('minutos', 'Minutos:', 0, 59), faixa('segundos', 'Segundos:', 0, 59)], se: (w, { mundo: { agora: d } }) => dentro(d.getHours(), w.horas) && dentro(d.getMinutes(), w.minutos) && dentro(d.getSeconds(), w.segundos) },
    user_performs_action: { habbo: 1, campos: GATILHOS.user_performs_action.campos, se: (w, { usuarios }) => usuarios.length > 0 && usuarios.every(u => fazendo(w, u)) },
    triggerer_match: { habbo: 1, campos: [NOME], se: (w, { usuarios, mundo }) => usuarios.length > 0 && usuarios.every(u => igual(w.texto, nomeDe(u, mundo))) },
    actor_dir: { habbo: 1, campos: [varias('dirs', 'Selecionar direção:', SETAS)], se: (w, { usuarios }) => usuarios.length > 0 && usuarios.every(u => w.dirs.includes(u.dir)) },
    counter_time_matches: { mobis: 1, campos: [opcao('compara', 'Escolha o tipo:', COMPARA, 1), ...RELOGIO], se: (w, { alvos }) => alvos.length > 0 && alvos.every(a => compara(Math.floor((a.tempo ?? 0) * 2) / 2, w.compara, segundosDe(w))) },
    team_has_rank: { campos: [TIME, opcao('lugar', 'Posicionamento:', [[1, '1º'], [2, '2º'], [3, '3º'], [4, '4º']], 1)], se: (w, { mundo }) => rankDe(mundo.placar, w.equipe) === w.lugar },
    team_has_score: { campos: [TIME, opcao('compara', 'Escolha o tipo:', COMPARA, 1), numero('pontos', 'Comparar com:', 0, 9999, 1)], se: (w, { mundo }) => compara(mundo.placar[w.equipe], w.compara, w.pontos) },
    has_altitude: { mobis: 1, campos: [opcao('compara', 'Escolha o tipo:', COMPARA, 1), ALTURA], se: (w, { alvos }) => alvos.length > 0 && alvos.every(a => compara(Math.round(a.z * 100), w.compara, Math.round(w.altura * 100))) },
    slc_quantity: { campos: [opcao('de', 'Selecione a fonte:', ['Usar mobis do seletor', 'Usar usuários do seletor']), opcao('compara', 'Escolha o tipo:', COMPARA, 1), numero('n', 'Comparar com:', 0, 999, 1)], se: (w, { ctx }) => compara(w.de ? (ctx.usuarios ?? []).length : (ctx.mobis ?? []).length, w.compara, w.n) },
    valid_moves: { campos: [], se: (w, { ctx, mundo }) => ctx.pilha.every(m => !PECAS[m.classe]?.planeja || (p => p.length > 0 && p.every(q => q.z != null))([...planejar(m, ctx, mundo)])) },
    has_var: { dono: 1, campos: [VARIAVEL], se: (w, { m, ctx, mundo }) => (l => l.length > 0 && l.every(Boolean))(valores(m, ctx, mundo)) },
    var_val_match: { dono: 1, campos: [VARIAVEL, opcao('compara', 'Comparar valor:', COMPARA, 1), numero('valor', 'Definir valor:', -1e9, 1e9, 0), lista('outra', 'Ou a partir da variável:', 'variaveis')], se: (w, { m, ctx, mundo }) => {
        const l = valores(m, ctx, mundo), b = w.outra ? valores(m, ctx, mundo, w.outra)[0]?.v : w.valor;
        return b != null && l.length > 0 && l.every(c => c && compara(c.v, w.compara, b));
    } },
    var_age_match: { dono: 1, campos: [VARIAVEL, opcao('qual', 'Comparar valor:', ['Data de criação', 'Data da última modificação']), opcao('compara', 'Escolha o tipo:', COMPARA, 2), numero('n', 'Duração:', 0, 9999, 5), opcao('unidade', 'Selecionar tempo', UNIDADES, 1000)], se: (w, { m, ctx, mundo }) => {
        const l = valores(m, ctx, mundo), idade = c => Math.floor((mundo.agora - (w.qual ? c.mudou : c.criada)) / w.unidade);
        return l.length > 0 && l.every(c => c && compara(idade(c), w.compara, w.n));
    } },
    actor_in_group: { habbo: 1, campos: [GRUPO_CAMPO], se: (w, { usuarios, mundo }) => {
        const alvo = w.grupo || mundo.grupoSala;
        return !!alvo && usuarios.length > 0 && usuarios.every(u => gruposDe(u, mundo).some(g => igual(g, alvo)));
    } },
    chest_has_items: { mobis: 1, campos: [opcao('compara', 'Escolha o tipo:', COMPARA, 2), numero('n', 'Quantidade de itens:', 0, 9999, 0)], se: (w, { alvos }) => alvos.length > 0 && alvos.every(a => compara(totalBau(a), w.compara, w.n)) },
    chest_has_item_type: { mobis: 1, campos: [texto('classe', 'Classe ou nome do mobi:', 60), numero('min', 'Quantidade mínima:', 1, 999, 1)], se: (w, { alvos }) => !!w.classe && alvos.length > 0 && alvos.some(a => itensNoBau(a).filter(it => (it.classe ?? '').toLowerCase().includes(w.classe.toLowerCase())).reduce((s, it) => s + (it.qtd ?? 1), 0) >= w.min) },
    cine_camera_controlled: { habbo: 1, campos: [], se: (w, { mundo }) => !!mundo.cameraControlada },
    has_handitem: { habbo: 1, campos: [{ ...opcao('item', 'Item de mão:', [[0, 'Qualquer item de mão'], ...ITENS_MAO.slice(1)], 0), t: 'escolha' }], se: (w, { usuarios }) => usuarios.length > 0 && usuarios.every(u => {
        const h = u.handitem ?? 0;
        return w.item ? h === w.item : h > 0;
    }) },
    wearing_effect: { habbo: 1, campos: [{ ...opcao('efeito', 'Efeito do avatar:', EFEITOS_AVATAR, 1), t: 'escolha' }], se: (w, { usuarios }) => usuarios.length > 0 && usuarios.every(u => {
        const ef = u.efeitoId ?? 0;
        return w.efeito ? ef === w.efeito : ef > 0;
    }) },
    user_has_effect: { habbo: 1, campos: [{ ...opcao('efeito', 'Efeito possuído:', EFEITOS_AVATAR, 1), t: 'escolha' }], se: (w, { usuarios, mundo }) => usuarios.length > 0 && usuarios.every(u => {
        const lista = efeitosDe(u, mundo);
        return w.efeito ? lista.includes(w.efeito) || (u.efeitoId ?? 0) === w.efeito : lista.length > 0 || (u.efeitoId ?? 0) > 0;
    }) },
    wearing_badge: { habbo: 1, campos: [texto('emblema', 'Código do emblema:', 30)], se: (w, { usuarios, mundo }) => !!w.emblema && usuarios.length > 0 && usuarios.every(u => emblemasDe(u, mundo).some(b => igual(b, w.emblema))) },
    ui_is_open: { habbo: 1, campos: [ID_UI], se: (w, { mundo }) => !!mundo.uiAberta && (!w.idUi || igual(w.idUi, mundo.uiAberta)) },
};
Object.assign(CONDICOES, {
    not_trggrer_on: nao(CONDICOES.trggrer_on_frn), not_match_snap: nao(CONDICOES.match_snapshot), not_in_team: nao(CONDICOES.actor_in_team),
    not_user_count: nao(CONDICOES.user_count_in), not_stuff_is: nao(CONDICOES.stuff_is), not_user_performs_action: nao(CONDICOES.user_performs_action),
    not_triggerer_match: nao(CONDICOES.triggerer_match), neg_has_var: nao(CONDICOES.has_var),
    not_in_group: nao(CONDICOES.actor_in_group), cine_no_camera_control: nao(CONDICOES.cine_camera_controlled),
    not_has_handitem: nao(CONDICOES.has_handitem), not_wearing_fx: nao(CONDICOES.wearing_effect),
    not_user_has_effect: nao(CONDICOES.user_has_effect), not_wearing_b: nao(CONDICOES.wearing_badge),
    ui_not_open: nao(CONDICOES.ui_is_open),
});

// ---------- Seletores: devolvem listas de mobis e/ou listas de usuários

const naArea = (a, x, y) => !!a && x >= Math.min(a[0], a[2]) && x <= Math.max(a[0], a[2]) && y >= Math.min(a[1], a[3]) && y <= Math.max(a[1], a[3]);
function vizinhasDe(w, { ctx, mundo }) {
    const u = ctx.usuario ?? (ctx.habbo ? mundo.eu : null);
    const c = w.centro ? u?.casa : ctx.mobi && [ctx.mobi.x, ctx.mobi.y];
    return c ? w.casas.map(d => d.split(',').map(Number)).map(([x, y]) => [c[0] + x, c[1] + y]) : [];
}
function noMesmoLugar(w, { alvos, mundo: { sala, moveis } }) {
    const l = new Set();
    for (const a of alvos) for (const c of sala.casas(sala.info(a), a.x, a.y, a.dir)) for (const b of sala.em(...c, a))
        if (w.modo === 3 || (w.modo === 0 ? b.z > a.z : w.modo === 1 ? b.z < a.z : b.z === a.z)) l.add(b);
    return comuns(moveis).filter(b => l.has(b));
}
function deLonge(w, { m, ctx, mundo }, tipo) {
    const casas = new Set(alvosDe(m, mundo.moveis).map(a => `${a.x},${a.y}`));
    const saidas = [...casas].map(c => selecionar(mundo.moveis.filter(b => ehWired(b) && `${b.x},${b.y}` === c && b.classe !== m.classe), { ...ctx, mobis: null, usuarios: null, escolheuHabbo: null }, mundo));
    if (tipo === 'habbo') {
        const l = saidas.filter(s => s.usuarios).map(s => s.usuarios);
        return l.length ? todosUsuarios(mundo).filter(u => l[w.juncao ? 'every' : 'some'](s => s.includes(u))) : null;
    }
    const l = saidas.filter(s => s.mobis).map(s => s.mobis);
    return l.length ? comuns(mundo.moveis).filter(a => l[w.juncao ? 'every' : 'some'](s => s.includes(a))) : null;
}

const SELETORES = {
    furni_picks: { mobis: 1, campos: [], mobi: (w, { alvos }) => alvos },
    furni_area: { campos: [AREA], mobi: (w, { mundo }) => comuns(mundo.moveis).filter(a => naArea(w.area, a.x, a.y)) },
    furni_bytype: { mobis: 1, campos: [caixa('mesmoEstado', 'Selecione mobis apenas se o estado corresponder')], mobi: (w, { alvos, mundo }) => comuns(mundo.moveis).filter(a => alvos.some(b => a.classe === b.classe && (!w.mesmoEstado || a.estado === b.estado))) },
    furni_onfurni: { mobis: 1, campos: [opcao('modo', 'Selecione mobis:', ['Mobis acima de Mobis', 'Mobis sob Mobis', 'Mobis na mesma altura', 'Todos os mobis no piso'])], mobi: noMesmoLugar },
    furni_altitude: { campos: [opcao('compara', 'Escolha o tipo:', COMPARA, 1), ALTURA], mobi: (w, { mundo }) => comuns(mundo.moveis).filter(a => compara(Math.round(a.z * 100), w.compara, Math.round(w.altura * 100))) },
    furni_neighborhood: { campos: [CENTRO, VIZINHOS], mobi: (w, o) => comuns(o.mundo.moveis).filter(a => vizinhasDe(w, o).some(c => naCasa(c, a))) },
    furni_signal: { campos: [], mobi: (w, { ctx }) => ctx.sinal?.mobis ?? [] },
    furni_with_var: { campos: [VARIAVEL, caixa('porValor', 'Selecionar por valor'), opcao('compara', 'Comparar valor:', COMPARA, 1), numero('valor', 'Definir valor:', -1e9, 1e9, 0)], mobi: (w, { mundo }) => comuns(mundo.moveis).filter(a => (c => c && (!w.porValor || compara(c.v, w.compara, w.valor)))(a.vars?.[w.variavel])) },
    users_area: { campos: [AREA], pessoa: (w, { mundo }) => todosUsuarios(mundo).filter(u => u.casa && naArea(w.area, ...u.casa)) },
    users_byname: { campos: [{ t: 'linhas', nome: 'texto', titulo: 'Digite os nomes:', dica: 'Um nome por linha', padrao: '' }], pessoa: (w, { mundo }) => {
        const nomes = w.texto.split('\n').map(n => n.trim()).filter(Boolean);
        return todosUsuarios(mundo).filter(u => nomes.some(n => igual(n, nomeDe(u, mundo))));
    } },
    users_bytype: { campos: [opcao('tipo', 'Tipo de Usuário:', [[1, 'Habbo'], [2, 'Mascote'], [4, 'Bot']], 1)], pessoa: (w, { mundo }) => todosUsuarios(mundo).filter(u => tipoUsuario(u) === w.tipo) },
    users_byaction: { campos: GATILHOS.user_performs_action.campos, pessoa: (w, { mundo }) => todosUsuarios(mundo).filter(u => fazendo(w, u)) },
    users_onfurni: { mobis: 1, campos: [], pessoa: (w, { alvos, mundo }) => todosUsuarios(mundo).filter(u => alvos.some(a => estaNoMobi(u, a, mundo.sala))) },
    users_team: { campos: [TIME_OU_QUALQUER], pessoa: (w, { mundo }) => todosUsuarios(mundo).filter(u => { const eq = equipeDe(u, mundo); return w.equipe ? eq === w.equipe : eq > 0; }) },
    users_neighborhood: { campos: [CENTRO, VIZINHOS], pessoa: (w, o) => {
        const v = vizinhasDe(w, o);
        return todosUsuarios(o.mundo).filter(u => u.casa && v.some(([x, y]) => x === u.casa[0] && y === u.casa[1]));
    } },
    users_signal: { campos: [], pessoa: (w, { ctx, mundo }) => ctx.sinal?.usuarios ?? (ctx.sinal?.habbo && mundo.eu ? [mundo.eu] : []) },
    users_with_var: { campos: [VARIAVEL], pessoa: (w, { mundo }) => todosUsuarios(mundo).filter(u => !!lerEntrada(cofreUsuario(u, mundo), w.variavel, false, mundo.agora)) },
    users_group: { campos: [GRUPO_CAMPO], pessoa: (w, { mundo }) => {
        const alvo = w.grupo || mundo.grupoSala;
        return alvo ? todosUsuarios(mundo).filter(u => gruposDe(u, mundo).some(g => igual(g, alvo))) : [];
    } },
    users_handitem: { campos: [{ ...opcao('item', 'Item de mão:', [[0, 'Qualquer item de mão'], ...ITENS_MAO.slice(1)], 0), t: 'escolha' }], pessoa: (w, { mundo }) => todosUsuarios(mundo).filter(u => {
        const h = u.handitem ?? 0;
        return w.item ? h === w.item : h > 0;
    }) },
    remote: { mobis: 1, caixas: 1, campos: [opcao('juncao', 'Tipo de seleção:', ['União', 'Intersecção'])], mobi: (w, o) => deLonge(w, o, 'mobi'), pessoa: (w, o) => deLonge(w, o, 'habbo') },
};
for (const p of Object.values(SELETORES)) p.campos = [...p.campos, ...SELETOR];

function selecionar(pilha, ctx, mundo) {
    const todos = comuns(mundo.moveis), gente = todosUsuarios(mundo);
    for (const m of pilha) {
        const p = PECAS[m.classe], w = cfg(m), o = { m, ctx, mundo, alvos: alvosDe(m, mundo.moveis) };
        const l = p?.mobi?.(w, o), h = p?.pessoa?.(w, o);
        if (l) {
            const s = w.inverter ? todos.filter(a => !l.includes(a)) : l;
            ctx.mobis = !ctx.mobis ? s : todos.filter(a => w.filtrar ? ctx.mobis.includes(a) && s.includes(a) : ctx.mobis.includes(a) || s.includes(a));
        }
        if (h) {
            const s = w.inverter ? gente.filter(u => !h.includes(u)) : h;
            ctx.usuarios = !ctx.usuarios ? s : gente.filter(u => w.filtrar ? ctx.usuarios.includes(u) && s.includes(u) : ctx.usuarios.includes(u) || s.includes(u));
            ctx.escolheuHabbo = ctx.usuarios.length > 0;
        }
    }
    for (const m of pilha) {
        const w = cfg(m), qual = m.classe.slice(8);
        if (/^filter_furni/.test(qual) && ctx.mobis) {
            const valor = a => { const c = a.vars?.[w.variavel]; return c && [c.v, -c.v, -c.criada, c.criada, -c.mudou, c.mudou][w.ordem]; };
            const l = qual === 'filter_furni' ? ctx.mobis : ctx.mobis.filter(a => valor(a) != null).sort((a, b) => valor(b) - valor(a));
            ctx.mobis = l.slice(0, w.n);
        }
        if (/^filter_users/.test(qual) && ctx.usuarios) {
            const valor = u => { const c = cofreUsuario(u, mundo)[w.variavel]; return c && [c.v, -c.v, -c.criada, c.criada, -c.mudou, c.mudou][w.ordem]; };
            const l = qual === 'filter_users' ? ctx.usuarios : ctx.usuarios.filter(u => valor(u) != null).sort((a, b) => valor(b) - valor(a));
            ctx.usuarios = l.slice(0, w.n);
            ctx.escolheuHabbo = ctx.usuarios.length > 0;
        }
    }
    return ctx;
}

// ---------- Efeitos que movem mobis. Cada um diz aonde o mobi iria; z null é "não cabe" e bate é "há um Habbo no caminho".

const ultimas = new WeakMap(), rumos = new WeakMap();
const adiante = (a, d, n = 1) => [a.x + DIRS[d][0] * n, a.y + DIRS[d][1] * n];

function* perseguir(w, { alvos, mundo, vai }) {
    const gente = todosUsuarios(mundo).filter(u => u.casa);
    for (const a of alvos) {
        const achou = [1, 2, 3].flatMap(n => [0, 2, 4, 6].map(d => [n, d])).map(([n, d]) => ({ n, d, u: gente.find(u => adiante(a, d, n).join() === u.casa.join()) })).find(x => x.u);
        if (achou?.n === 1) { yield { a, bate: true, usuario: achou.u }; continue; }
        const livres = [0, 2, 4, 6].filter(d => vai(a, ...adiante(a, d)).z != null), volta = (ultimas.get(a) + 4) % 8;
        // Sem ninguém por perto passeia, mas só volta por onde veio se não houver outra saída.
        const d = achou && livres.includes(achou.d) ? achou.d : um(livres.length > 1 ? livres.filter(l => l !== volta) : livres);
        if (d == null) continue;
        ultimas.set(a, d);
        yield vai(a, ...adiante(a, d));
    }
}
function* fugir(w, { alvos, mundo, vai }) {
    const gente = todosUsuarios(mundo).filter(u => u.casa);
    for (const a of alvos) {
        const perto = gente.map(u => ({ u, dx: a.x - u.casa[0], dy: a.y - u.casa[1], dist: Math.hypot(a.x - u.casa[0], a.y - u.casa[1]) })).sort((x, y) => x.dist - y.dist)[0];
        if (!perto) continue;
        if (perto.dist <= 1) yield { a, bate: true, usuario: perto.u };
        else yield Math.abs(perto.dx) > Math.abs(perto.dy) ? vai(a, a.x + Math.sign(perto.dx), a.y) : vai(a, a.x, a.y + Math.sign(perto.dy));
    }
}
function girado(a, giro, direcoes) {
    const l = direcoes(a.classe), i = l.indexOf(a.dir);
    if (!giro || l.length < 2) return a.dir;
    return giro === 3 ? um(l.filter(d => d !== a.dir)) : l[(i + (giro === 1 ? 1 : -1) + l.length) % l.length];
}
const rumoDe = v => v >= 4 ? (v - 4) * 2 : um(v === 1 ? [0, 2, 4, 6] : v === 2 ? [2, 6] : [0, 4]);
function* moverGirar(w, { alvos, mundo, vai }) {
    for (const a of alvos) yield vai(a, ...(w.mover ? adiante(a, rumoDe(w.mover)) : [a.x, a.y]), girado(a, w.girar, mundo.direcoes));
}
function* seguirRumo(w, { m, alvos, mundo, vai }) {
    const gente = todosUsuarios(mundo).filter(u => u.casa);
    if (!rumos.has(m)) rumos.set(m, new WeakMap());
    const meus = rumos.get(m);
    for (const a of alvos) {
        let d = meus.get(a) ?? w.inicio, p;
        for (let i = 0; i < 8; i++) {
            p = vai(a, ...adiante(a, d));
            const uBateu = gente.find(u => adiante(a, d).join() === u.casa.join());
            p.bate = !!uBateu;
            if (uBateu) p.usuario = uBateu;
            if (p.z != null || p.bate || !w.vira) break;
            d = w.vira === 6 ? Math.floor(Math.random() * 8) : (d + [0, 1, 2, 7, 6, 4][w.vira]) % 8;
        }
        meus.set(a, d);
        yield p;
    }
}
const filas = new WeakMap();
function* levarAoAlvo(w, { m, alvos, ctx, vai }) {
    const b = um(alvos), a = ctx.mobi;
    if (!a || !b) return;
    const n = filas.has(m) ? filas.get(m) + w.espaco : 0, longe = vai(a, ...adiante(b, w.inicio, n + 1));
    filas.set(m, longe.z != null ? n : 0);
    yield longe.z != null ? longe : vai(a, ...adiante(b, w.inicio));
}
function* aproximar(w, { m, ctx, alvos, alvos2, mundo, vai }) {
    const uAlvo = usuariosDe(m, ctx, mundo)[0];
    const alvo = w.rumo ? uAlvo?.casa && { x: uAlvo.casa[0], y: uAlvo.casa[1] } : alvos2[0];
    if (!alvo) return;
    for (const a of alvos) {
        let p = null, de = { ...a };
        for (let i = 0; i < w.n; i++) {
            const dx = alvo.x - de.x, dy = alvo.y - de.y;
            const passos = [[Math.sign(dx), 0], [0, Math.sign(dy)]].filter(([x, y]) => x || y);
            if (Math.abs(dy) > Math.abs(dx)) passos.reverse();
            const q = passos.map(([x, y]) => vai(a, de.x + x, de.y + y)).find(q => q.z != null);
            if (!q) break;
            p = q; de = { x: q.x, y: q.y };
        }
        if (p) yield p; else yield { a, z: null, bate: !!w.rumo && Math.abs(alvo.x - a.x) + Math.abs(alvo.y - a.y) === 1, usuario: uAlvo };
    }
}
function* emGrupo(w, { alvos, alvos2, vai }) {
    if (!alvos.length || !alvos2.length) return;
    const dx = alvos2[0].x - alvos[0].x, dy = alvos2[0].y - alvos[0].y, l = alvos.map(a => vai(a, a.x + dx, a.y + dy, a.dir, alvos));
    if (l.every(p => p.z != null)) yield* l;
}
function* voltarFoto(w, { alvos, vai }) {
    for (const a of alvos) {
        const f = w.fotos?.[a.idWired], c = w.criterios;
        if (!f) continue;
        const p = vai(a, ...(c.includes('lugar') ? [f.x, f.y] : [a.x, a.y]), c.includes('dir') ? f.dir : a.dir);
        if (c.includes('altura') && p.z != null) p.z = f.z;
        if (c.includes('estado')) p.estado = f.estado;
        yield p;
    }
}
function* mudarAltura(w, { alvos, vai }) {
    for (const a of alvos) yield { ...vai(a, a.x, a.y), z: Math.max(0, Math.min(40, w.op === 2 ? w.altura : a.z + (w.op ? -w.altura : w.altura))) };
}

const ALVO = 'Os mobis alvo:', MOVIDOS = 'Os móveis em movimento:';
const EFEITOS = {
    toggle_state: { mobis: 1, campos: [opcao('tipo', 'Escolha o tipo de alternância:', ['Alternar para o próximo estado', 'Alternar para o estado anterior'])] },
    toggle_to_rnd: { mobis: 1, campos: [] },
    match_to_sshot: { mobis: 1, foto: 1, campos: [FOTO], planeja: voltarFoto },
    chase: { mobis: 1, campos: [], planeja: perseguir },
    flee: { mobis: 1, campos: [], planeja: fugir },
    move_rotate: { mobis: 1, campos: [opcao('mover', 'Mover Mobi:', MOVER), opcao('girar', 'Girar Mobi:', GIROS)], planeja: moverGirar },
    move_to_dir: { mobis: 1, campos: [opcao('inicio', 'Direção de Início', SETAS), opcao('vira', 'Quando o movimento é bloqueado', ['Esperar', 'Girar à direita 45 graus', 'Girar à direita 90 graus', 'Girar à esquerda 45 graus', 'Girar à esquerda 90 graus', 'Voltar para trás', 'Girar em direção aleatória'])], planeja: seguirRumo },
    move_furni_to: { mobis: 1, campos: [aviso('Move o mobi que ativou o Wired para perto de um dos escolhidos.'), opcao('inicio', 'Selecionar direção:', SETAS), regua('espaco', 'Distância entre os mobis: {v}', 1, 5, 1, 1)], planeja: levarAoAlvo },
    rel_mov: { mobis: 1, campos: [regua('dx', 'Mover {v} quadrados no eixo X', -20, 20, 1, 1), regua('dy', 'Mover {v} quadrados no eixo Y', -20, 20, 1, 0)], *planeja(w, { alvos, vai }) { for (const a of alvos) yield vai(a, a.x + w.dx, a.y + w.dy); } },
    furni_to_furni: { mobis: MOVIDOS, mobis2: ALVO, campos: [], *planeja(w, { alvos, alvos2, vai }) { for (const [i, a] of alvos.entries()) if (alvos2.length) { const b = alvos2[i % alvos2.length]; yield vai(a, b.x, b.y); } } },
    furni_to_user: { habbo: 1, mobis: MOVIDOS, campos: [], *planeja(w, { m, ctx, alvos, mundo, vai }) { const u = usuariosDe(m, ctx, mundo)[0] ?? mundo.eu; if (u?.casa) for (const a of alvos) yield vai(a, ...u.casa); } },
    move_furni_towards: { mobis: MOVIDOS, mobis2: ALVO, campos: [opcao('rumo', 'Selecionar alvo:', ['Mobis escolhidos', 'O usuário alvo']), regua('n', 'Quadrados a percorrer: {v}', 1, 10, 1, 1)], planeja: aproximar },
    move_furni_as_group: { mobis: MOVIDOS, mobis2: ALVO, campos: [], planeja: emGrupo },
    set_altitude: { mobis: 1, campos: [opcao('op', 'Tipo de efeito:', ['Aumentar', 'Diminuir', 'Configurar valor'], 2), ALTURA], planeja: mudarAltura },
    place_furni: { mobis: 1, campos: [aviso('Coloca uma cópia temporária do mobi escolhido, que some quando você sai do quarto.'), numero('dx', 'Deslocamento X =', -20, 20, 1), numero('dy', 'Deslocamento Y =', -20, 20, 0)] },
    remove_furni: { mobis: 1, campos: [aviso('Só remove mobis temporários. Use "Todos os mobis do quarto" para limpar tudo.')] },
    set_visibility: { mobis: 1, campos: [regua('nivel', 'Visibilidade: {v}%', 0, 100, 5, 0), caixa('atravessa', 'Permitir que os cliques atravessem o alvo')] },
    set_highlight: { mobis: 1, campos: [opcao('ligado', 'Realce:', ['Desativado', 'Ativado'], 1), { t: 'cor', nome: 'cor', titulo: 'Cor do realce:', padrao: '#ffd24a' }, regua('forca', 'Intensidade: {v}%', 10, 100, 10, 50)] },
    teleport_to: { habbo: 1, mobis: 1, campos: [caixa('rapido', 'Teletransporte rápido')] },
    user_to_furni: { habbo: 1, mobis: 1, campos: [] },
    user_walk_to_furni: { habbo: 1, mobis: 1, campos: [] },
    move_rotate_user: { habbo: 1, campos: [opcao('mover', 'Mover usuário:', [[-1, 'Nenhum movimento'], ...SETAS], -1), opcao('girar', 'Girar usuário:', [[-1, 'Nenhuma rotação'], ...SETAS], -1)] },
    teleport_to_room: { habbo: 1, campos: [lista('sala', 'Escolha o quarto:', 'salas')] },
    freeze: { habbo: 1, campos: [caixa('solta', 'Descongelar ao teletransportar')] },
    unfreeze: { habbo: 1, campos: [] },
    show_message: { habbo: 1, campos: [texto('texto', 'Mensagem:')] },
    kick_user: { habbo: 1, campos: [aviso('Como no Habbo, o dono do quarto não é expulso: ele só recebe a mensagem.'), texto('texto', 'Mensagem:')] },
    mute_triggerer: { habbo: 1, campos: [aviso('Como no Habbo, o dono do quarto não é silenciado: ele só recebe a mensagem.'), regua('minutos', 'Duração: {v} minutos', 1, 10, 1, 1), texto('texto', 'Mensagem:')] },
    give_reward: { habbo: 1, mobis: 1, campos: [aviso('O prêmio é uma cópia de um dos mobis escolhidos, sorteado, e vai para o inventário.'), opcao('limite', 'Quantas vezes:', [[0, 'Uma vez'], [86400000, 'Uma vez por dia'], [3600000, 'Uma vez por hora'], [60000, 'Uma vez por minuto']])] },
    reset_timers: { campos: [] },
    join_team: { habbo: 1, campos: [TIME] },
    leave_team: { habbo: 1, campos: [] },
    give_score: { habbo: 1, campos: [aviso('Só marca pontos quem está em uma equipe.'), ...PONTOS] },
    give_score_tm: { campos: [TIME, ...PONTOS] },
    control_clock: { mobis: 1, campos: [aviso('Escolha um ou mais cronômetros.'), opcao('acao', 'Selecione a Opção', ['Começar', 'Parar', 'Reset', 'Pausa', 'Reiniciar'])] },
    adjust_clock: { mobis: 1, campos: [aviso('Escolha um ou mais cronômetros.'), opcao('op', 'Tipo de efeito:', ['Aumentar', 'Diminuir', 'Configurar valor'], 2), ...RELOGIO] },
    call_stacks: { mobis: 1, caixas: 1, campos: [aviso('Escolha uma caixa de cada pilha.')] },
    send_signal: { mobis: 1, campos: [aviso('Escolha a antena que manda o sinal.'), opcao('enviar', 'Mobis para enviar:', [['gatilho', 'Use o item de ativação'], ['seletor', 'Usar mobis do seletor'], ['sinal', 'Usar mobis do sinal']], 'gatilho'), caixa('separar', 'Enviar sinal para cada mobi')] },
    log: { campos: [texto('texto', 'Mensagem de registro:'), { t: 'registros' }] },
    give_var: { dono: 1, campos: [VARIAVEL, numero('valor', 'Valor inicial:', -1e9, 1e9, 0), caixa('trocar', 'Substituir variável existente')] },
    remove_var: { dono: 1, campos: [VARIAVEL] },
    change_var_val: { dono: 1, campos: [VARIAVEL, { ...opcao('op', 'Operação:', OPERACOES, 1), t: 'escolha' }, numero('valor', 'Definir valor:', -1e9, 1e9, 1), lista('outra', 'Ou a partir da variável:', 'variaveis')] },
    set_speech_visibility: { campos: [aviso('Esconde a fala. Só funciona empilhado com "ATIVADOR Wired: Habbo diz algo".')] },
    // Bots e mascotes
    bot_clothes: { campos: [BOT_NOME, texto('figura', 'Visual (ou deixe vazio para copiar o seu):', 180)] },
    bot_follow_avatar: { habbo: 1, campos: [BOT_NOME, caixa('parar', 'Parar de seguir')] },
    bot_give_handitem: { habbo: 1, campos: [BOT_NOME, { ...opcao('item', 'Item de mão:', ITENS_MAO, 8), t: 'escolha' }] },
    bot_move: { mobis: 1, campos: [BOT_NOME] },
    bot_talk: { campos: [BOT_NOME, texto('texto', 'Fala do Bot:', 120), caixa('gritar', 'Gritar')] },
    bot_talk_to_avatar: { habbo: 1, campos: [BOT_NOME, texto('texto', 'Mensagem ao usuário:', 120), caixa('sussurrar', 'Sussurrar')] },
    bot_teleport: { mobis: 1, campos: [BOT_NOME] },
    pet_move: { mobis: 1, campos: [texto('pet', 'Nome do mascote:', 25)] },
    // Cinema
    cine_control_camera: { habbo: 1, campos: [caixa('travar', 'Travar câmera do usuário'), caixa('podePular', 'Permitir pular cena')] },
    cine_stop_camera: { habbo: 1, campos: [caixa('centralizar', 'Voltar câmera ao centro')] },
    cine_move_camera: { habbo: 1, mobis: 1, campos: [aviso('Move a câmera para o mobi selecionado ou para as coordenadas abaixo.'), numero('x', 'Posição X (casa):', 0, 64, 5), numero('y', 'Posição Y (casa):', 0, 64, 5), regua('ms', 'Duração: {v} ms', 0, 5000, 100, 600)] },
    cine_zoom_camera: { habbo: 1, campos: [regua('zoom', 'Zoom: {v}x', .5, 4, .1, 1.5), regua('ms', 'Duração: {v} ms', 0, 5000, 100, 500)] },
    cine_follow_object: { habbo: 1, mobis: 1, campos: [opcao('alvo', 'Seguir:', ['Usuário acionador', 'Mobi selecionado', 'Parar de seguir'])] },
    cine_camera_shake: { habbo: 1, campos: [regua('forca', 'Intensidade: {v} px', 1, 24, 1, 6), regua('ms', 'Duração: {v} ms', 100, 5000, 100, 500)] },
    cine_camera_fx: { habbo: 1, campos: [{ ...opcao('efeito', 'Filtro:', ['Nenhum', 'Preto e branco', 'Sépia', 'Invertido', 'Desfoque', 'Vinheta', 'Cor personalizada']), t: 'escolha' }, { t: 'cor', nome: 'cor', titulo: 'Cor da tonalidade:', padrao: '#102040' }, regua('forca', 'Intensidade: {v}%', 0, 100, 5, 50)] },
    cine_darkness: { habbo: 1, mobis: 1, campos: [regua('nivel', 'Escuridão: {v}%', 0, 95, 5, 70), regua('raio', 'Raio do holofote: {v} px', 40, 400, 10, 140), opcao('foco', 'Foco do holofote:', ['Usuário acionador', 'Mobi selecionado', 'Sem holofote'])] },
    cine_speech: { habbo: 1, campos: [texto('autor', 'Autor:', 30), texto('texto', 'Fala cinematográfica:', 200), regua('segundos', 'Duração: {v} s (0 = manual)', 0, 30, 1, 5), opcao('posicao', 'Posição:', ['Embaixo', 'Em cima'])] },
    cine_close_speech: { habbo: 1, campos: [] },
    // UI e clique
    open_ui: { habbo: 1, mobis: 1, campos: [aviso('Selecione um mobi wf_ui_* ou preencha os campos abaixo.'), ID_UI, { ...opcao('tipo', 'Tipo:', ['Notificação', 'Aviso', 'Confirmação', 'Teclado', 'Opções de cena']), t: 'escolha' }, texto('titulo', 'Título:', 60), texto('texto', 'Mensagem:', 200), { t: 'linhas', nome: 'opcoes', titulo: 'Opções (uma por linha):', dica: 'Sim\nNão', padrao: '' }] },
    close_ui: { habbo: 1, campos: [ID_UI] },
    click_conf: { mobis: 1, campos: [opcao('modo', 'Cliques no mobi:', ['Normal', 'Atravesse cliques']), caixa('semSelecao', 'Não abrir painel ao clicar'), caixa('semUso', 'Desativar duplo clique')] },
    // Efeitos no avatar
    give_user_effect: { habbo: 1, campos: [{ ...opcao('efeito', 'Efeito:', EFEITOS_AVATAR, 1), t: 'escolha' }, regua('duracao', 'Duração: {v} s (0 = permanente)', 0, 600, 5, 0)] },
    give_user_effect_sandbox: { habbo: 1, campos: [{ ...opcao('efeito', 'Efeito (sandbox):', EFEITOS_AVATAR, 4), t: 'escolha' }, regua('duracao', 'Duração: {v} s (0 = permanente)', 0, 600, 5, 0)] },
    // Grupos
    invite_group: { habbo: 1, campos: [GRUPO_CAMPO, caixa('direto', 'Entrar direto sem pedir confirmação')] },
    remove_group: { habbo: 1, campos: [GRUPO_CAMPO] },
    // Transações e baús
    init_transaction: { habbo: 1, mobis: 1, campos: [texto('idTransacao', 'ID da transação:', 30), { ...opcao('moeda', 'Moeda:', MOEDAS, 'creditos'), t: 'escolha' }, numero('valor', 'Preço:', 0, 1e7, 10), texto('premio', 'Classe de mobi prêmio (opcional):', 60), caixa('direto', 'Executar sem confirmação')] },
    cancel_transaction: { habbo: 1, campos: [texto('idTransacao', 'ID da transação:', 30)] },
    give_currency: { habbo: 1, mobis: 1, campos: [{ ...opcao('moeda', 'Moeda:', MOEDAS, 'creditos'), t: 'escolha' }, numero('valor', 'Quantidade:', 1, 1e7, 10), caixa('doBau', 'Descontar do baú selecionado')] },
    give_furni: { habbo: 1, mobis: 1, campos: [texto('classe', 'Classe do mobi (ou vazio para sortear do baú):', 60), numero('qtd', 'Quantidade:', 1, 50, 1)] },
    // Rede entre quartos
    send_message: { mobis: 1, campos: [CANAL, texto('mensagem', 'Mensagem:', 120), lista('sala', 'Sala destino (vazio = todas):', 'salas')] },
    send_dataframe: { mobis: 1, campos: [CANAL, texto('chave', 'Chave:', 30), VARIAVEL, numero('valor', 'Ou valor fixo:', -1e9, 1e9, 1), lista('sala', 'Sala destino (vazio = todas):', 'salas')] },
    // Conquistas e som Trax
    progress_ach: { habbo: 1, campos: [texto('codigo', 'Código da conquista:', 30), numero('pontos', 'Avançar:', 1, 100, 1), numero('meta', 'Meta para emblema:', 1, 1000, 5), texto('emblema', 'Código do emblema ao concluir:', 30)] },
    play_trax_sound: { campos: [{ ...opcao('som', 'Preset Trax:', ['Fanfarra', 'Moeda', 'Sino', 'Laser', 'Level Up', 'Buzzer', 'Salto', 'Batida', 'Melodia retrô', 'Nota customizada']), t: 'escolha' }, regua('volume', 'Volume: {v}%', 5, 100, 5, 40), regua('tom', 'Tom (Hz): {v}', 120, 1200, 20, 440)] },
};
// As "negativas" fazem o mesmo, mas quando as condições falham.
for (const n of ['call_stacks', 'send_signal', 'log']) EFEITOS[`neg_${n}`] = EFEITOS[n];

const CAMPO_DE_TEXTO = [texto('nome', 'Nome do Espaço:', 30), aviso('No texto do Wired, use $(nome).'), opcao('tipo', 'Tipo de Espaço:', ['Único', 'Múltiplo']), texto('separador', 'Selecionar delimitador:', 10)];
const ORDEM = { ...opcao('ordem', 'Ordenar por:', ['Maior valor', 'Menor valor', 'Data de criação mais antiga', 'Data de criação mais recente', 'Data de modificação mais antiga', 'Data de modificação mais recente']), t: 'escolha' };
const EXTRAS = {
    random: { campos: [regua('n', 'Selecione {v} efeitos', 1, 20, 1, 1), regua('evita', 'Evitar os efeitos das últimas {v} execuções.', 0, 10, 1, 0)] },
    unseen: { campos: [] },
    or_eval: { campos: [opcao('modo', 'Condições que precisam coincidir:', ['Todas', 'Pelo menos uma', 'Não todas', 'Nenhuma', 'Menos de:', 'Exatamente:', 'Mais de:'], 1), numero('n', 'Quantidade:', 0, 20, 1)] },
    exec_in_order: { campos: [aviso('Os efeitos rodam de baixo para cima, na ordem da pilha.')] },
    execution_limit: { campos: [regua('n', 'Quantidade de execuções: {v}', 1, 100, 1, 1), regua('janela', 'Janela de tempo: {v} segundos', .5, 60, .5, 1)] },
    mov_physics: { campos: [caixa('mantem', 'Manter a altura do mobi'), caixa('atravessa', 'Mover através dos mobis'), caixa('atravessaHabbo', 'Mover através dos Habbos'), caixa('bloqueia', 'Está bloqueado por mobis')] },
    mov_no_animation: { campos: [] },
    mov_carry_users: { campos: [opcao('carona', 'Usuários são carregados quando:', ['estão de pé diretamente sobre o mobi em movimento', 'estão de pé no mesmo piso que o mobi em movimento'])] },
    mov_curve: { campos: [regua('curva', 'Movimento curvado: {v}', 1, 10, 1, 3)] },
    anim_time: { campos: [regua('ms', 'Tempo de animação: {v} millisegundos', 50, 2000, 50, 500)] },
    filter_furni: { campos: [regua('n', 'Filtrar para {v} mobis', 1, 100, 1, 1)] },
    filter_users: { campos: [regua('n', 'Filtrar para {v} Habbos', 1, 100, 1, 1)] },
    filter_furni_by_var: { campos: [VARIAVEL, ORDEM, regua('n', 'Filtrar para {v} mobis', 1, 100, 1, 1)] },
    filter_users_by_var: { campos: [VARIAVEL, ORDEM, regua('n', 'Filtrar para {v} Habbos', 1, 100, 1, 1)] },
    text_output_username: { campos: CAMPO_DE_TEXTO },
    text_output_furni_name: { mobis: 1, campos: CAMPO_DE_TEXTO },
    text_output_variable: { dono: 1, campos: [VARIAVEL, ...CAMPO_DE_TEXTO, opcao('formato', 'Tipo de exibição variável:', ['Numérica', 'Textual'])] },
    text_input_variable: { campos: [aviso('Empilhe com "Habbo diz algo" e escreva $(nome) na frase: o que for dito ali vira o valor da variável.'), texto('nome', 'Nome gravado:', 30), VARIAVEL] },
    var_text_connector: { campos: [aviso('Empilhe com a caixa da variável.'), { t: 'linhas', nome: 'linhas', titulo: 'Conectar texto a variável:', dica: '0=zero\n1=um', padrao: '' }] },
    achievement_enabler: { campos: [texto('codigo', 'Código da conquista:', 30), caixa('ativo', 'Conquista habilitada')] },
    context_menu_item: { campos: [texto('idAcao', 'ID da ação:', 30), texto('rotulo', 'Texto do botão:', 30), opcao('onde', 'Onde mostrar:', ['Menu do avatar', 'Menu do mobi', 'Ambos'], 2)] },
    custom_contract: { campos: [texto('titulo', 'Título do contrato:', 40), { ...opcao('moeda', 'Moeda:', MOEDAS, 'creditos'), t: 'escolha' }, numero('valor', 'Preço:', 0, 1e7, 10), texto('premio', 'Classe do mobi prêmio:', 60)] },
    link_speaker: { campos: [CANAL, caixa('anunciar', 'Anunciar mensagens do canal no quarto')] },
    rotate_to_dir: { campos: [aviso('Faz o mobi girar para a direção em que anda (como projétil).'), { ...opcao('deslocamento', 'Deslocamento de direção:', [[0, 'Sem desvio'], [1, '+45°'], [2, '+90°'], [4, '180°'], [6, '-90°'], [7, '-45°']], 0), t: 'escolha' }] },
    scan_chest_furni_by_type: { mobis: 1, campos: [texto('classe', 'Classe do mobi a contar:', 60), VARIAVEL] },
    var_import: { campos: [VARIAVEL, { t: 'linhas', nome: 'dados', titulo: 'Valores iniciais (chave=numero):', dica: 'pontos=10\nvida=100', padrao: '' }] },
    var_leaderboard: { campos: [VARIAVEL, texto('titulo', 'Título do placar:', 40), opcao('ordem', 'Ordem:', ['Maior primeiro', 'Menor primeiro']), regua('limite', 'Mostrar top {v}', 1, 10, 1, 5), caixa('mostrar', 'Exibir placar na tela')] },
    var_lvlup_system: { campos: [VARIAVEL, lista('nivelVar', 'Variável que guarda o nível:', 'variaveis'), numero('base', 'XP base por nível:', 10, 100000, 100), numero('crescimento', 'Acréscimo por nível:', 0, 10000, 25), numero('maxNivel', 'Nível máximo:', 1, 999, 100)] },
    var_share: { campos: [aviso('Empilhe com a caixa de variável para compartilhá-la com outros quartos.'), texto('chave', 'Chave compartilhada:', 40), opcao('modo', 'Permissão:', ['Somente leitura', 'Leitura e escrita'], 1)] },
    var_time_util: { campos: [VARIAVEL, { ...opcao('parte', 'Extrair:', ['Segundos', 'Minutos', 'Horas', 'Dia do mês', 'Dia da semana (0=Dom)', 'Mês (1-12)', 'Ano', 'Timestamp (s)', 'Segundos na sala']), t: 'escolha' }] },
    var_web_api: { campos: [VARIAVEL, texto('url', 'URL (vazio = servidor local /wired-var):', 200), texto('chave', 'Chave:', 40), opcao('metodo', 'Método:', ['GET (ler)', 'POST (enviar)'])] },
    varfx_boss: { campos: [VARIAVEL, texto('titulo', 'Nome do chefe:', 40), numero('max', 'Vida máxima:', 1, 1e9, 100), { t: 'cor', nome: 'cor', titulo: 'Cor:', padrao: '#c9342c' }] },
    varfx_hp: { dono: 1, campos: [VARIAVEL, numero('max', 'Vida máxima:', 1, 1e9, 100), { t: 'cor', nome: 'cor', titulo: 'Cor:', padrao: '#d43a3a' }] },
    varfx_levelling: { dono: 1, campos: [VARIAVEL, numero('base', 'XP base:', 10, 100000, 100), numero('crescimento', 'Acréscimo:', 0, 10000, 25), { t: 'cor', nome: 'cor', titulo: 'Cor:', padrao: '#5a8fe0' }] },
    varfx_number: { dono: 1, campos: [VARIAVEL, texto('prefixo', 'Prefixo:', 12), texto('sufixo', 'Sufixo:', 12), { t: 'cor', nome: 'cor', titulo: 'Cor:', padrao: '#ffd24a' }] },
    varfx_prog: { dono: 1, campos: [VARIAVEL, numero('max', 'Valor máximo:', 1, 1e9, 100), { t: 'cor', nome: 'cor', titulo: 'Cor:', padrao: '#48a84d' }] },
    varfx_status: { dono: 1, campos: [VARIAVEL, numero('max', 'Valor máximo:', 1, 1e9, 100), { t: 'cor', nome: 'cor', titulo: 'Cor:', padrao: '#f0b429' }, texto('rotulo', 'Rótulo:', 20)] },
};

const VAR = [texto('nome', 'Nome da variável:', 40)];
const DURA = opcao('dura', 'Opções de disponibilidade:', ['Enquanto o usuário está no quarto', 'Permanente']);
const VARIAVEIS = {
    user: { campos: [...VAR, DURA] },
    furni: { campos: [...VAR, DURA] },
    room: { campos: [...VAR, DURA] },
    context: { campos: [...VAR, aviso('Vale só durante uma execução da pilha.')] },
    dailytask: { campos: [...VAR, numero('meta', 'Meta diária:', 1, 1e6, 1), aviso('Zera automaticamente na virada do dia.')] },
    echo: { campos: [...VAR, { ...opcao('origem', 'Origem:', ['Espelhar outra variável', 'Posição X do usuário', 'Posição Y do usuário', 'Altura Z do usuário (×100)', 'Direção do usuário', 'Estado do mobi gatilho', 'Pontos da equipe', 'ID da equipe', 'Pessoas na sala', 'Item de mão', 'Efeito do avatar', 'Créditos']), t: 'escolha' }, VARIAVEL] },
    pointer: { campos: [...VAR, lista('alvo', 'Variável apontada:', 'variaveis'), lista('indiceVar', 'Ou índice dinâmico (variável):', 'variaveis')] },
    quest: { campos: [...VAR, numero('meta', 'Meta da tarefa:', 1, 1e6, 1), texto('descricao', 'Descrição:', 80)] },
    quest_chain: { campos: [...VAR, numero('etapas', 'Número de etapas:', 1, 100, 3), texto('descricao', 'Descrição:', 80)] },
    reference: { campos: [...VAR, lista('sala', 'Quarto de origem:', 'salas'), texto('varNome', 'Nome ou chave compartilhada:', 40)] },
};

const PECAS = {};
for (const [grupo, pecas] of Object.entries({ trg: GATILHOS, cnd: CONDICOES, slc: SELETORES, act: EFEITOS, xtra: EXTRAS, var: VARIAVEIS }))
    for (const [nome, p] of Object.entries(pecas)) PECAS[`wf_${grupo}_${nome}`] = { grupo, ...p };
export const pecaDe = classe => PECAS[classe];
export const CLASSES = Object.keys(PECAS);

// Todas as 231 peças Wired do catálogo local possuem regra registrada.
export const faltaPara = () => undefined;

// Efeitos que agem sobre alguém e gatilho que dispara sem ninguém: juntos não fazem nada, como no Habbo.
export const pedeHabbo = m => !!PECAS[m.classe]?.habbo && PECAS[m.classe].grupo === 'act' && (m.wired?.fonteHabbo ?? 'gatilho') === 'gatilho';
export const semHabbo = m => PECAS[m.classe]?.grupo === 'trg' && !PECAS[m.classe].habbo && m.classe !== 'wf_trg_recv_signal';

// Como os mobis desta pilha se movem.
export function fisica(pilha) {
    const f = { ms: 500 };
    for (const m of pilha) {
        const w = cfg(m);
        switch (m.classe) {
            case 'wf_xtra_mov_physics': Object.assign(f, w); break;
            case 'wf_xtra_mov_no_animation': f.seco = true; break;
            case 'wf_xtra_mov_carry_users': f.carona = w.carona + 1; break;
            case 'wf_xtra_mov_curve': f.curva = w.curva; break;
            case 'wf_xtra_anim_time': f.ms = w.ms; break;
            case 'wf_xtra_rotate_to_dir': f.projetil = w.deslocamento; break;
        }
    }
    return f;
}

const dirEntre = (dx, dy) => [[7, 0, 1], [6, 0, 2], [5, 4, 3]][Math.sign(dy) + 1][Math.sign(dx) + 1];
function dirMaisProxima(alvo, direcoes) {
    if (!direcoes?.length) return alvo;
    return direcoes.reduce((melhor, d) => {
        const dist = x => Math.min(Math.abs(x - alvo), 8 - Math.abs(x - alvo));
        return dist(d) < dist(melhor) ? d : melhor;
    }, direcoes[0]);
}

// Altura em que o mobi ficaria, ou null se não pode ir. Quem tem algo em cima não sai do lugar.
function cabe(sala, a, x, y, dir, f, ocupada, grupo) {
    const mudaDeCasa = x !== a.x || y !== a.y || dir !== a.dir, casas = sala.casas(sala.info(a), x, y, dir);
    if (!mudaDeCasa) return a.z;
    if (!grupo && sala.emCima(a) || f.bloqueia && casas.some(c => sala.em(...c, grupo ?? a).length)) return null;
    const livre = f.atravessaHabbo ? () => false : ocupada;
    if (!f.mantem && !f.atravessa) return sala.encaixe(sala.info(a), x, y, dir, grupo ?? a, livre);
    if (casas.some(c => sala.base(...c) === null || c.join() === sala.porta.join() || !f.atravessa && sala.encaixe(sala.info(a), x, y, dir, a, livre) === null || !sala.info(a).pisa && livre(...c))) return null;
    return f.mantem ? a.z : Math.max(...casas.map(c => sala.base(...c)));
}

export function planejar(m, ctx, mundo) {
    const f = fisica(ctx.pilha), { sala } = mundo;
    if (m.classe === 'wf_act_furni_to_user') f.atravessaHabbo = true;   // o destino é justamente a casa dele
    const vai = (a, x, y, dir = a.dir, grupo) => {
        if (f.projetil != null && (x !== a.x || y !== a.y)) {
            const desejada = (dirEntre(x - a.x, y - a.y) + f.projetil) % 8;
            dir = dirMaisProxima(desejada, mundo.direcoes?.(a.classe) ?? [0, 2, 4, 6]);
        }
        return { a, x, y, dir, z: cabe(sala, a, x, y, dir, f, mundo.ocupada, grupo) };
    };
    return PECAS[m.classe].planeja(cfg(m), { m, ctx, mundo, vai, habbo: habboDe(m, ctx, mundo), alvos: mobisDe(m, ctx, mundo), alvos2: alvosDe(m, mundo.moveis, 'ids2') });
}

// ---------- A pilha

const memoria = new WeakMap();
const lembrar = (m, inicio) => { if (!memoria.has(m)) memoria.set(m, inicio); return memoria.get(m); };

function escolherEfeitos(pilha, efeitos) {
    const sorteia = pilha.find(m => m.classe === 'wf_xtra_random'), inedito = pilha.find(m => m.classe === 'wf_xtra_unseen');
    if (sorteia) {
        const w = cfg(sorteia), antes = lembrar(sorteia, []), evita = w.evita ? antes.slice(-w.evita).flat() : [];
        const novos = efeitos.filter(m => !evita.includes(m)), de = novos.length ? novos : [...efeitos];
        for (let i = de.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [de[i], de[j]] = [de[j], de[i]]; }
        const l = efeitos.filter(m => de.slice(0, w.n).includes(m));
        antes.push(l); antes.splice(0, antes.length - 10);
        return l;
    }
    if (inedito) {
        const vistos = lembrar(inedito, new Set());
        if (efeitos.every(m => vistos.has(m))) vistos.clear();
        const m = efeitos.find(m => !vistos.has(m));
        if (m) vistos.add(m);
        return m ? [m] : [];
    }
    return efeitos;
}

function noLimite(pilha, agora) {
    const m = pilha.find(m => m.classe === 'wf_xtra_execution_limit');
    if (!m) return true;
    const w = cfg(m), l = lembrar(m, []);
    while (l.length && agora - l[0] >= w.janela * 1000) l.shift();
    return l.length < w.n && !!l.push(+agora);
}

function condicoesPassam(pilha, ctx, mundo) {
    const r = pilha.filter(m => m.classe.startsWith('wf_cnd_')).map(m => {
        const p = PECAS[m.classe], usuarios = usuariosDe(m, ctx, mundo);
        // Condição que ainda não existe não deixa passar, para não ligar o que deveria ficar parado.
        return !!p && (!p.habbo || usuarios.length > 0) && !!p.se(cfg(m), { m, ctx, mundo, usuarios, alvos: mobisDe(m, ctx, mundo) });
    });
    const ou = pilha.find(m => m.classe === 'wf_xtra_or_eval'), certas = r.filter(Boolean).length;
    if (!ou || !r.length) return certas === r.length;
    const { modo, n } = cfg(ou);
    return [certas === r.length, certas > 0, certas < r.length, certas === 0, certas < n, certas === n, certas > n][modo];
}

// Gatilhos e efeitos que um evento aciona. Cada efeito sai com o contexto da pilha: quem ativou, com qual mobi e o que foi selecionado.
export function acionar(evento, mundo) {
    const { moveis } = mundo, saida = { gatilhos: [], efeitos: [], ocultar: false };
    for (const [casa, caixas] of Map.groupBy(moveis.filter(ehWired), m => `${m.x},${m.y}`)) {
        const pilha = caixas.sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
        const usuarioEvento = evento.usuario ?? (evento.habbo ? (evento.avatar ?? mundo.eu ?? null) : null);
        const ctx = { pilha, habbo: !!(evento.habbo || usuarioEvento), usuario: usuarioEvento, mobi: evento.mobi, sinal: evento.sinal, vars: {} }, capturas = {};
        const gravarVar = (id, m, n) => {
            const r = resolverVariavel(id, m, ctx, mundo, true);
            if (!r.v || r.somenteLeitura || r.virtual || Number.isNaN(n)) return;
            const agora = +(mundo.agora ?? Date.now()), dia = r.diario ? hojeStr(mundo.agora) : undefined;
            for (const c of r.cofres) c[r.chave] = { criada: agora, ...c[r.chave], v: n, mudou: agora, ...(dia && { dia }) };
        };
        if (evento.pilhas) { if (!evento.pilhas.has(casa)) continue; }
        else {
            let ocultar = false;
            const gatilhos = pilha.filter(m => {
                const p = PECAS[m.classe], r = p?.grupo === 'trg' && p.se(cfg(m), evento, m);
                if (!r) return false;
                if (p.habbo) {
                    ctx.habbo = true;
                    ctx.usuario ??= evento.usuario ?? evento.avatar ?? mundo.eu ?? null;
                }
                Object.assign(capturas, r.capturas); ocultar ||= !!r.ocultar;
                const w = cfg(m);
                if (m.classe === 'wf_trg_ui_input' && w.variavel && r.uiValor != null) {
                    const n = parseInt(String(r.uiValor), 10);
                    if (!Number.isNaN(n)) gravarVar(w.variavel, m, n);
                }
                if (m.classe === 'wf_trg_receive_dataframe' && w.variavel && r.dfValor != null) {
                    const n = Number(r.dfValor);
                    if (!Number.isNaN(n)) gravarVar(w.variavel, m, n);
                }
                return true;
            });
            if (!gatilhos.length) continue;
            saida.gatilhos.push(...gatilhos);
            if (evento.tipo === 'fala' && (ocultar || pilha.some(m => m.classe === 'wf_act_set_speech_visibility'))) saida.ocultar = true;
        }
        for (const m of pilha) {
            const w = cfg(m);
            if (m.classe === 'wf_xtra_text_input_variable') {
                const v = acharVariavel(w.variavel, moveis), dito = capturas[w.nome];
                if (!v || dito == null) continue;
                const n = [...textosDa(v, moveis)].find(([, t]) => igual(t, dito))?.[0] ?? parseInt(dito, 10);
                if (!Number.isNaN(n)) gravarVar(w.variavel, m, n);
            } else if (m.classe === 'wf_xtra_var_time_util' && w.variavel) {
                const d = mundo.agora instanceof Date ? mundo.agora : new Date(mundo.agora ?? Date.now());
                const partes = [d.getSeconds(), d.getMinutes(), d.getHours(), d.getDate(), d.getDay(), d.getMonth() + 1, d.getFullYear(), Math.floor(+d / 1000), Math.floor(mundo.desde ?? 0)];
                gravarVar(w.variavel, m, partes[w.parte] ?? 0);
            } else if (m.classe === 'wf_xtra_scan_chest_furni_by_type') {
                const total = alvosDe(m, moveis).reduce((s, a) => s + itensNoBau(a).filter(it => !w.classe || (it.classe ?? '').toLowerCase().includes(w.classe.toLowerCase())).reduce((q, it) => q + (it.qtd ?? 1), 0), 0);
                ctx.vars.scan = total;
                if (w.variavel) gravarVar(w.variavel, m, total);
            } else if (m.classe === 'wf_xtra_var_import' && w.variavel) {
                for (const linha of (w.dados || '').split('\n')) {
                    const par = linha.match(/^\s*([^=]+?)\s*=\s*(-?\d+)\s*$/);
                    if (par) gravarVar(w.variavel, m, +par[2]);
                }
            }
        }
        selecionar(pilha, ctx, mundo);
        const passou = condicoesPassam(pilha, ctx, mundo);
        const efeitos = pilha.filter(m => PECAS[m.classe]?.grupo === 'act' && m.classe.startsWith('wf_act_neg_') !== passou && (!PECAS[m.classe].habbo || usuariosDe(m, ctx, mundo).length > 0));
        if (efeitos.length && noLimite(pilha, mundo.agora)) saida.efeitos.push(...escolherEfeitos(pilha, efeitos).map(m => ({ m, ctx })));
    }
    return saida;
}
