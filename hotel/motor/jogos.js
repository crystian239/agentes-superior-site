// Regras puras de jogos (Battle Banzai, Freeze, Futebol), conquistas, níveis, missões e emblemas.
import { hojeStr } from './wired.js';

export const EMBLEMAS = [
    { codigo: 'AURORA', nome: 'Hóspede Aurora', desc: 'Boas-vindas ao Hotel Aurora.', icone: '☀', cor: '#f0b429' },
    { codigo: 'HC_AURORA', nome: 'Membro HC', desc: 'Assinante do Habbo Club.', icone: '♛', cor: '#d4a017' },
    { codigo: 'BC_AURORA', nome: 'Construtor BC', desc: 'Assinante do Builders Club.', icone: '⚒', cor: '#3c8dc5' },
    { codigo: 'EXP', nome: 'Explorador', desc: 'Visitou várias salas do hotel.', icone: '🧭', cor: '#2f7f86' },
    { codigo: 'ARQ', nome: 'Arquiteto', desc: 'Decorou salas com vários móveis.', icone: '🏗', cor: '#5c8f38' },
    { codigo: 'COM', nome: 'Comunicador', desc: 'Conversou bastante nas salas.', icone: '💬', cor: '#5a6bc9' },
    { codigo: 'FOTO', nome: 'Fotógrafo', desc: 'Registrou fotos com a câmera.', icone: '📷', cor: '#8e44ad' },
    { codigo: 'WIR', nome: 'Mestre Wired', desc: 'Configurou peças WIRED.', icone: '⚡', cor: '#e67e22' },
    { codigo: 'PET', nome: 'Treinador', desc: 'Cuidou e treinou mascotes.', icone: '🐾', cor: '#b87236' },
    { codigo: 'ANF', nome: 'Anfitrião', desc: 'Promoveu eventos no hotel.', icone: '🎉', cor: '#d94862' },
    { codigo: 'CAMP', nome: 'Campeão', desc: 'Venceu partidas nos jogos.', icone: '🏆', cor: '#d4a017' },
    { codigo: 'MERC', nome: 'Comerciante', desc: 'Negociou no mercado ou trocas.', icone: '💰', cor: '#2e8b57' },
    { codigo: 'COL', nome: 'Colecionador', desc: 'Adquiriu móveis no catálogo.', icone: '📦', cor: '#4674a6' },
    { codigo: 'SOC', nome: 'Sociável', desc: 'Fez amizades no hotel.', icone: '❤', cor: '#c9385f' },
    { codigo: 'EST', nome: 'Estiloso', desc: 'Salvou visuais no guarda-roupa.', icone: '✨', cor: '#9c52b5' },
    { codigo: 'MOD', nome: 'Guardião', desc: 'Manteve a comunidade segura.', icone: '🛡', cor: '#34495e' },
];

export const CONQUISTAS = [
    { chave: 'explorador', nome: 'Explorador', desc: 'Entrar em salas', metas: [2, 10, 25], emblema: 'EXP', xp: 40, dk: 30 },
    { chave: 'arquiteto', nome: 'Arquiteto', desc: 'Colocar móveis na sala', metas: [5, 25, 80], emblema: 'ARQ', xp: 50, dk: 40 },
    { chave: 'comunicador', nome: 'Comunicador', desc: 'Enviar mensagens no chat', metas: [5, 25, 100], emblema: 'COM', xp: 35, dk: 25 },
    { chave: 'fotografo', nome: 'Fotógrafo', desc: 'Tirar fotos com a câmera', metas: [1, 5, 12], emblema: 'FOTO', xp: 40, dk: 30 },
    { chave: 'wired', nome: 'Mestre Wired', desc: 'Configurar caixas WIRED', metas: [1, 5, 20], emblema: 'WIR', xp: 60, dk: 50 },
    { chave: 'treinador', nome: 'Treinador', desc: 'Acariciar ou treinar mascotes', metas: [2, 10, 30], emblema: 'PET', xp: 45, dk: 35 },
    { chave: 'anfitriao', nome: 'Anfitrião', desc: 'Promover eventos de sala', metas: [1, 3, 10], emblema: 'ANF', xp: 55, dk: 45 },
    { chave: 'campeao', nome: 'Campeão', desc: 'Concluir ou vencer partidas', metas: [1, 5, 15], emblema: 'CAMP', xp: 70, dk: 60 },
    { chave: 'comerciante', nome: 'Comerciante', desc: 'Realizar trocas ou vendas', metas: [1, 5, 15], emblema: 'MERC', xp: 60, dk: 50 },
    { chave: 'colecionador', nome: 'Colecionador', desc: 'Comprar itens no catálogo', metas: [2, 10, 30], emblema: 'COL', xp: 45, dk: 35 },
    { chave: 'sociavel', nome: 'Sociável', desc: 'Adicionar amigos ou respeitar', metas: [1, 5, 15], emblema: 'SOC', xp: 40, dk: 30 },
    { chave: 'estiloso', nome: 'Estiloso', desc: 'Salvar visuais no guarda-roupa', metas: [1, 4, 10], emblema: 'EST', xp: 35, dk: 25 },
];

export const MISSOES_BASE = [
    { id: 'd-falar', diaria: true, tipo: 'comunicador', titulo: 'Conversa do dia', desc: 'Envie 3 mensagens no chat.', meta: 3, xp: 30, dk: 25 },
    { id: 'd-foto', diaria: true, tipo: 'fotografo', titulo: 'Momento Aurora', desc: 'Tire 1 foto com a câmera.', meta: 1, xp: 35, dk: 30 },
    { id: 'd-pet', diaria: true, tipo: 'treinador', titulo: 'Carinho diário', desc: 'Cuide ou treine um mascote 2 vezes.', meta: 2, xp: 35, dk: 30 },
    { id: 'i-sala', diaria: false, tipo: 'explorador', titulo: 'Tour pelo hotel', desc: 'Visite 3 salas diferentes.', meta: 3, xp: 50, dk: 40 },
    { id: 'i-mobi', diaria: false, tipo: 'arquiteto', titulo: 'Primeira decoração', desc: 'Coloque 3 móveis em uma sala.', meta: 3, xp: 50, dk: 40 },
    { id: 'i-jogo', diaria: false, tipo: 'campeao', titulo: 'Espírito esportivo', desc: 'Termine 1 partida de jogo.', meta: 1, xp: 75, dk: 60 },
];

export function nivelJogador(xp = 0) {
    let resto = Math.max(0, Math.floor(xp)), nivel = 1, nec = 100;
    while (nivel < 100 && resto >= nec) {
        resto -= nec;
        nivel++;
        nec = 100 + (nivel - 1) * 35;
    }
    return { nivel, xpNoNivel: resto, xpNecessario: nec, progresso: Math.min(1, resto / nec) };
}

export function registrarProgresso(estado, chave, delta = 1) {
    estado.progresso ??= {};
    estado.conquistasGanhas ??= {};
    estado.emblemasDesbloqueados ??= ['AURORA'];
    const total = (estado.progresso[chave] ?? 0) + delta;
    estado.progresso[chave] = total;
    const def = CONQUISTAS.find(c => c.chave === chave);
    const ganhas = [];
    if (def) {
        const tierAnterior = estado.conquistasGanhas[chave] ?? 0;
        const novoTier = def.metas.filter(m => total >= m).length;
        if (novoTier > tierAnterior) {
            estado.conquistasGanhas[chave] = novoTier;
            estado.xp = (estado.xp ?? 0) + def.xp;
            estado.moedas ??= { creditos: 1000, duckets: 500, diamantes: 50 };
            estado.moedas.duckets += def.dk;
            if (!estado.emblemasDesbloqueados.includes(def.emblema)) estado.emblemasDesbloqueados.push(def.emblema);
            ganhas.push({ ...def, tier: novoTier });
        }
    }
    avancarMissao(estado, chave, delta);
    return ganhas;
}

export function obterMissoes(estado, agora = new Date()) {
    const hoje = hojeStr(agora);
    estado.missoes ??= {};
    return MISSOES_BASE.map(def => {
        let reg = estado.missoes[def.id];
        if (!reg || (def.diaria && reg.dia !== hoje)) {
            reg = { atual: 0, resgatada: false, ...(def.diaria && { dia: hoje }) };
            estado.missoes[def.id] = reg;
        }
        return { ...def, ...reg };
    });
}

export function avancarMissao(estado, tipo, delta = 1, agora = new Date()) {
    const lista = obterMissoes(estado, agora);
    for (const m of lista) {
        if (m.tipo !== tipo || m.resgatada) continue;
        estado.missoes[m.id].atual = Math.min(m.meta, (estado.missoes[m.id].atual ?? 0) + delta);
    }
}

export function resgatarMissao(estado, id, agora = new Date()) {
    const m = obterMissoes(estado, agora).find(x => x.id === id);
    if (!m || m.resgatada || m.atual < m.meta) return { ok: false };
    estado.missoes[id].resgatada = true;
    estado.xp = (estado.xp ?? 0) + m.xp;
    estado.moedas ??= { creditos: 1000, duckets: 500, diamantes: 50 };
    estado.moedas.duckets += m.dk;
    return { ok: true, xp: m.xp, dk: m.dk };
}

// ---------- Partidas completas: Battle Banzai, Freeze e Futebol

const COR_EQUIPE = { r: 1, g: 2, b: 3, y: 4 };
export function entrarEquipePortao(classe) {
    const m = String(classe ?? '').match(/^(bb|es)_gate_([rgby])$/);
    if (m) return COR_EQUIPE[m[2]];
    if (classe === 'fball_gate') return 1;
    return 0;
}

export function iniciarPartida(tipo = 'banzai', duracao = 90) {
    return { tipo, ativa: true, restante: duracao, duracao, placar: [0, 0, 0, 0, 0], iniciada: Date.now() };
}

// Battle Banzai: 0 livre, 1..4 nível 1..2 da equipe (aqui usamos estado 1..12 = (eq-1)*3 + nivel).
export function pisarBanzai(mobi, equipe, placar) {
    if (mobi?.classe !== 'bb_patch1' || !equipe) return { mudou: false, pontos: 0, travou: false };
    const est = mobi.estado ?? 0;
    const eqAtual = est > 0 ? Math.floor((est - 1) / 3) + 1 : 0;
    const nivelAtual = est > 0 ? ((est - 1) % 3) + 1 : 0;
    if (nivelAtual === 3) return { mudou: false, pontos: 0, travou: true };
    const novoNivel = eqAtual === equipe ? nivelAtual + 1 : 1;
    mobi.estado = (equipe - 1) * 3 + novoNivel;
    const pontos = novoNivel === 3 ? 2 : 1;
    if (placar) placar[equipe] = (placar[equipe] ?? 0) + pontos;
    return { mudou: true, pontos, travou: novoNivel === 3 };
}

// Freeze: explosão em cruz (alcance 2) que quebra es_box e atinge avatares.
export function explodirFreeze(origem, moveis = [], avatares = [], equipe = 0, placar = null) {
    const [ox, oy] = origem;
    const casas = [[ox, oy], [ox + 1, oy], [ox + 2, oy], [ox - 1, oy], [ox - 2, oy], [ox, oy + 1], [ox, oy + 2], [ox, oy - 1], [ox, oy - 2]];
    const set = new Set(casas.map(c => c.join()));
    const quebrados = [];
    for (const m of moveis) {
        if (m.classe === 'es_box' && !m.quebrado && set.has(`${m.x},${m.y}`)) {
            m.estado = 1; m.quebrado = true;
            quebrados.push(m);
            if (placar && equipe) placar[equipe] = (placar[equipe] ?? 0) + 1;
        }
    }
    const atingidos = avatares.filter(a => a.casa && set.has(a.casa.join()));
    if (placar && equipe) placar[equipe] = (placar[equipe] ?? 0) + atingidos.length * 2;
    return { casas, quebrados, atingidos };
}

export function encerrarPartida(partida, placar = partida?.placar ?? [0, 0, 0, 0, 0]) {
    if (partida) partida.ativa = false;
    const maior = Math.max(0, ...placar.slice(1));
    const vencedor = maior > 0 ? placar.findIndex((p, i) => i > 0 && p === maior) : 0;
    return { vencedor, pontos: maior, recompensaXp: maior > 0 ? 50 : 25, recompensaDk: maior > 0 ? 40 : 20 };
}
