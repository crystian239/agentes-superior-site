// Regras puras de bots (falas, rotinas, garçom) e mascotes (necessidades, carinhos e treinamento).
import { hojeStr } from './wired.js';

export const ESPECIES = [
    { id: 'cachorro', nome: 'Cachorro', cor: '#c58b4e', som: 'Au au!' },
    { id: 'gato', nome: 'Gato', cor: '#8b8f99', som: 'Miau!' },
    { id: 'dragao', nome: 'Dragão', cor: '#3c9a5f', som: 'Rawr!' },
    { id: 'pinguim', nome: 'Pinguim', cor: '#2b3e52', som: 'Quá!' },
    { id: 'coelho', nome: 'Coelho', cor: '#e8d9cf', som: 'Sniff!' },
];

export const COMANDOS_PET = [
    { cmd: 'sentar', rotulo: 'Sentar', nivel: 1, xp: 12, energia: 5 },
    { cmd: 'deitar', rotulo: 'Deitar', nivel: 1, xp: 12, energia: 3 },
    { cmd: 'vir', rotulo: 'Vir aqui', nivel: 1, xp: 15, energia: 8 },
    { cmd: 'pular', rotulo: 'Pular', nivel: 2, xp: 20, energia: 12 },
    { cmd: 'falar', rotulo: 'Falar', nivel: 2, xp: 18, energia: 8 },
    { cmd: 'dormir', rotulo: 'Dormir', nivel: 3, xp: 10, energia: -25 },
    { cmd: 'acordar', rotulo: 'Acordar', nivel: 3, xp: 10, energia: 0 },
    { cmd: 'dancar', rotulo: 'Dançar', nivel: 4, xp: 25, energia: 16 },
    { cmd: 'girar', rotulo: 'Girar', nivel: 4, xp: 22, energia: 10 },
    { cmd: 'fingir', rotulo: 'Fingir de morto', nivel: 5, xp: 30, energia: 10 },
];

export const MAX_CARINHOS_DIA = 3;

const CARDAPIO_GARCOM = [
    { re: /\b(cafe|espresso)\b/i, itemId: 8, nome: 'café' },
    { re: /\b(cha)\b/i, itemId: 1, nome: 'chá' },
    { re: /\b(agua)\b/i, itemId: 7, nome: 'água' },
    { re: /\b(suco|laranja)\b/i, itemId: 40, nome: 'suco de laranja' },
    { re: /\b(cola|refri|refrigerante)\b/i, itemId: 33, nome: 'Habbo Cola' },
    { re: /\b(leite)\b/i, itemId: 5, nome: 'leite' },
    { re: /\b(chocolate)\b/i, itemId: 15, nome: 'chocolate quente' },
    { re: /\b(sorvete|picole)\b/i, itemId: 4, nome: 'sorvete' },
    { re: /\b(bolo|doce)\b/i, itemId: 29, nome: 'fatia de bolo' },
    { re: /\b(pizza)\b/i, itemId: 31, nome: 'pizza' },
    { re: /\b(sushi)\b/i, itemId: 30, nome: 'sushi' },
    { re: /\b(hamburguer|lanche)\b/i, itemId: 21, nome: 'hambúrguer' },
];

export function criarBot({ nome = 'Bot', figura = '', funcao = 'normal', falas = [], intervalo = 12, aleatorio = false, passear = true, x = 2, y = 2, dir = 2 } = {}) {
    return {
        nome: String(nome).trim().slice(0, 18) || 'Bot',
        figura,
        funcao: ['normal', 'garcom', 'guia'].includes(funcao) ? funcao : 'normal',
        falas: (Array.isArray(falas) ? falas : String(falas).split('\n')).map(f => f.trim()).filter(Boolean).slice(0, 20),
        falaIdx: 0,
        intervalo: Math.max(4, Math.min(120, +intervalo || 12)),
        aleatorio: !!aleatorio,
        passear: passear !== false,
        x, y, dir,
    };
}

export function proximaFalaBot(bot, rng = Math.random) {
    if (!bot?.falas?.length) return null;
    if (bot.aleatorio) return bot.falas[Math.floor(rng() * bot.falas.length)];
    const i = (bot.falaIdx ?? 0) % bot.falas.length;
    bot.falaIdx = (i + 1) % bot.falas.length;
    return bot.falas[i];
}

export function respostaGarcom(texto) {
    const t = String(texto ?? '').trim().normalize('NFD').replace(/\p{M}/gu, '');
    const pedido = CARDAPIO_GARCOM.find(c => c.re.test(t));
    if (!pedido) return null;
    return { itemId: pedido.itemId, resposta: `Aqui está seu ${pedido.nome}! Aproveite.` };
}

export function criarMascote({ nome = 'Rex', especie = 'cachorro', cor = '', x = 2, y = 2, dir = 2 } = {}) {
    const esp = ESPECIES.find(e => e.id === especie) ?? ESPECIES[0];
    return {
        nome: String(nome).trim().slice(0, 18) || 'Rex',
        especie: esp.id,
        cor: cor || esp.cor,
        energia: 90,
        fome: 85,
        felicidade: 80,
        xp: 0,
        nivel: 1,
        carinhosDia: 0,
        carinhoData: hojeStr(),
        x, y, dir,
    };
}

export const xpParaNivelPet = nivel => nivel * 50;

function somarXpPet(pet, xp) {
    pet.xp = (pet.xp ?? 0) + xp;
    let subiu = false;
    while (pet.nivel < 20 && pet.xp >= xpParaNivelPet(pet.nivel)) {
        pet.xp -= xpParaNivelPet(pet.nivel);
        pet.nivel++;
        subiu = true;
    }
    return subiu;
}

export function decaimentoPet(pet, minutos = 1) {
    const m = Math.max(0, minutos);
    pet.fome = Math.max(0, Math.round((pet.fome ?? 80) - m * 1.5));
    pet.energia = Math.max(0, Math.round((pet.energia ?? 80) - m * 1));
    pet.felicidade = Math.max(0, Math.round((pet.felicidade ?? 80) - m * .8));
    return pet;
}

export function acariciarPet(pet, agora = new Date()) {
    const hoje = hojeStr(agora);
    if (pet.carinhoData !== hoje) { pet.carinhoData = hoje; pet.carinhosDia = 0; }
    if ((pet.carinhosDia ?? 0) >= MAX_CARINHOS_DIA) return { ok: false, restantes: 0, subiuNivel: false };
    pet.carinhosDia = (pet.carinhosDia ?? 0) + 1;
    pet.felicidade = Math.min(100, (pet.felicidade ?? 0) + 18);
    const subiuNivel = somarXpPet(pet, 15);
    return { ok: true, restantes: MAX_CARINHOS_DIA - pet.carinhosDia, subiuNivel };
}

export function alimentarPet(pet, valor = 35) {
    pet.fome = Math.min(100, (pet.fome ?? 0) + valor);
    pet.energia = Math.min(100, (pet.energia ?? 0) + Math.round(valor * .4));
    pet.felicidade = Math.min(100, (pet.felicidade ?? 0) + 8);
    return { ok: true, subiuNivel: somarXpPet(pet, 10) };
}

export function treinarPet(pet, texto) {
    const limpo = String(texto ?? '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    const nomePet = String(pet.nome ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    const resto = limpo.startsWith(nomePet + ' ') ? limpo.slice(nomePet.length).trim() : limpo;
    const def = COMANDOS_PET.find(c => resto === c.cmd || resto.includes(c.rotulo.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')));
    if (!def) return null;
    if ((pet.nivel ?? 1) < def.nivel) return { ok: false, motivo: 'nivel', exige: def.nivel, cmd: def.cmd };
    if (def.energia > 0 && (pet.energia ?? 0) < def.energia) return { ok: false, motivo: 'energia', cmd: def.cmd };
    pet.energia = Math.max(0, Math.min(100, (pet.energia ?? 0) - def.energia));
    pet.felicidade = Math.min(100, (pet.felicidade ?? 0) + 4);
    const esp = ESPECIES.find(e => e.id === pet.especie) ?? ESPECIES[0];
    return { ok: true, acao: def.cmd, som: esp.som, subiuNivel: somarXpPet(pet, def.xp), nivel: pet.nivel };
}
