import { Motor, Avatar, noMundo, PLACAS } from './motor/motor.js';
import { Fisica } from './motor/fisica.js';
import { Figurino, TELA } from './motor/avatar.js';
import { Sala, PLANTAS, SEPARADAS, casasDa } from './motor/sala.js';
import { Mobi } from './motor/mobi.js';
import { ehWired, pecaDe, GESTOS } from './motor/wired.js';
import { QUARTO_INICIAL, SALAS_PUBLICAS } from './publicas.js';
import { ligarEditorPlanta } from './planta-ui.js';
import { passoEsteiras } from './motor/esteira.js';
import { ehDado, ehMaquinaOuComida, infoItemMao, itemDeMobi } from './motor/itens-mao.js';
import { validarPlanta } from './motor/planta.js';
import { CHAT_PADRAO } from './motor/social.js';
import { valorMobiCredito } from './motor/economia.js';
import { ligarCamera } from './camera.js';
import { ligarSocial } from './social-ui.js';
import { ligarEconomia } from './economia-ui.js';
import { ligarCompanheiros } from './companheiros-ui.js';
import { ligarJogos } from './jogos-ui.js';
import { ligarConta, pedir } from './conta-ui.js';
import { cabeca, logo, porIcones, simples as iconePixel } from './icones.js';
import { ligarRede } from './rede.js';
import { ligarChat } from './chat.js';
import { ligarRadio, tocar } from './som.js';
import { ligarWired, ehRelogio } from './wired.js';
import { guardar, tirar } from './motor/inventario.js';
import { arrumarCatalogo, ehVendido, montarIndice } from './motor/loja.js';
import { simples, acharSalas } from './motor/navegador.js';
import { entradaDe, acharPar, formarPares } from './motor/teleporte.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const novo = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };

let relogioAviso;
const [moveis, figura, dancas] = await Promise.all(['moveis', 'figura', 'dancas'].map(n => json(`/dados/${n}.json`)))
    .catch(e => { avisar('Não consegui carregar os dados. O servidor está rodando?', 1e6); throw e; });
const catalogo = arrumarCatalogo(moveis);
const figurino = new Figurino(figura);

function avisar(texto, ms = 3000) {
    $('#aviso').textContent = texto; $('#aviso').classList.add('visivel');
    clearTimeout(relogioAviso); relogioAviso = setTimeout(() => $('#aviso').classList.remove('visivel'), ms);
}

// ---------- Estado salvo neste navegador

function montar(nome, planta, piso, parede, itens) {
    const s = { nome, planta, piso: { cor: piso, xadrez: false }, parede: { cor: parede }, moveis: [] }, regras = new Sala(s, catalogo);
    for (const [classe, x, y, dir = 0, extras] of itens) {
        const info = catalogo.get(classe);
        // Peça de parede (cartaz, luz) entra pelo lado/linha/pos/alt,
        // como o motor guarda item de parede; o resto encaixa no chão.
        if (info?.parede && extras?.lado) {
            s.moveis.push({ classe, dir: extras.lado === 'e' ? 2 : 4, estado: 0, ...extras });
            continue;
        }
        const z = info ? regras.encaixe(info, x, y, dir) : null;
        if (z !== null) s.moveis.push({ classe, x, y, z, dir, estado: 0, ...extras });
    }
    return s;
}

const meuQuartoInicial = () => Object.assign(montar(QUARTO_INICIAL.nome, QUARTO_INICIAL.planta, QUARTO_INICIAL.piso, QUARTO_INICIAL.parede, QUARTO_INICIAL.itens), {
    id: crypto.randomUUID(),
    desc: QUARTO_INICIAL.desc,
    categoria: QUARTO_INICIAL.categoria,
    etiquetas: [...QUARTO_INICIAL.etiquetas],
    acesso: 'aberta',
    maxPessoas: QUARTO_INICIAL.maxPessoas,
});

const inicial = () => ({
    donoId: crypto.randomUUID(), criadoEm: Date.now(),
    nome: 'Visitante', lema: '', figura: 'hd-180-10.hr-100-45.ch-255-92.lg-280-82.sh-305-62', atual: 0, inventario: {},
    guardaRoupa: Array(10).fill(null), respeitos: 0, relacoes: {},
    amigos: [], pedidosAmizade: [], mensagensPrivadas: {}, listaGrupos: [], bloqueados: [], denuncias: [], notificacoes: [], fotos: [],
    xp: 0, progresso: {}, conquistasGanhas: {}, missoes: {}, emblemasDesbloqueados: ['AURORA'],
    hcAte: 0, bcAte: 0, bcUsados: 0, bcLimite: 250, vendasMercado: 0, historicoEconomia: [],
    moedas: { creditos: 2500, duckets: 1500, diamantes: 200 }, grupos: [], emblemas: ['AURORA'], efeitos: [], conquistas: {},
    salas: [meuQuartoInicial()],
});

// Um asset pode sair do catálogo e uma planta pode mudar de nome entre versões.
const salaValida = s => !s.publica && !!(typeof s.planta === 'string' ? PLANTAS[s.planta] : validarPlanta(s.planta).ok);
function arrumarSala(s) {
    s.moveis = s.moveis.filter(m => catalogo.has(m.classe) && !m.temporario);
    for (const m of s.moveis) {
        delete m.desde; delete m.rodando; delete m.jogando;
        m.idMobi ??= crypto.randomUUID();
        // Quem fechou a página no meio de uma viagem deixou a porta aberta.
        if (ehWired(m) || catalogo.get(m.classe).cat === 'teleport') m.estado = 0;
    }
    return s;
}

let estado;
// O que está neste navegador é de antes das contas: serve só para levar o progresso ao criar a conta.
try {
    estado = JSON.parse(localStorage.getItem('hotel')) ?? inicial();
    estado.salas = estado.salas.filter(salaValida);
    estado.salas.forEach(arrumarSala);
    if (!estado.salas.length) estado = { ...inicial(), inventario: estado.inventario };
    estado.inventario = Object.fromEntries(Object.entries(estado.inventario ?? {}).filter(([classe]) => catalogo.has(classe)));
    estado.donoId ??= crypto.randomUUID();
    estado.criadoEm ??= Date.now();
    estado.lema ??= '';
    estado.guardaRoupa = Array.from({ length: 10 }, (_, i) => estado.guardaRoupa?.[i] ?? null);
    estado.respeitos ??= 0;
    estado.relacoes ??= {};
    estado.amigos ??= [];
    estado.pedidosAmizade ??= [];
    estado.mensagensPrivadas ??= {};
    estado.listaGrupos ??= [];
    estado.bloqueados ??= [];
    estado.denuncias ??= [];
    estado.notificacoes ??= [];
    estado.fotos ??= [];
    estado.xp ??= 0;
    estado.progresso ??= {};
    estado.conquistasGanhas ??= {};
    estado.missoes ??= {};
    estado.emblemasDesbloqueados ??= ['AURORA'];
    estado.hcAte ??= 0; estado.bcAte ??= 0; estado.bcUsados ??= 0; estado.bcLimite ??= 250;
    estado.vendasMercado ??= 0; estado.historicoEconomia ??= [];
    estado.moedas ??= { creditos: 2500, duckets: 1500, diamantes: 200 };
    estado.grupos ??= [];
    estado.emblemas ??= ['AURORA'];
    estado.efeitos ??= [];
    estado.conquistas ??= {};
    estado.atual = Math.min(estado.atual, estado.salas.length - 1);
    formarPares(estado.salas, estado.inventario, catalogo, novoPar);
} catch { estado = inicial(); }

const maiorPar = () => Math.max(0, ...estado.salas.flatMap(s => s.moveis.map(m => m.par ?? 0)), ...Object.values(estado.inventario).flatMap(i => i.pares ?? []));
function novoPar() { return estado.pares = (estado.pares ?? 0) + 1; }
const devolver = m => guardar(estado.inventario, m.classe, 1, m.par == null ? [] : [m.par]);

const salasPublicas = SALAS_PUBLICAS.map(p => Object.assign(montar(p.nome, p.planta, p.piso, p.parede, p.itens), { id: p.id, desc: p.desc, categoria: p.categoria, etiquetas: p.etiquetas ?? [], maxPessoas: p.maxPessoas, publica: true, acesso: 'aberta', bots: (p.bots ?? []).map(b => ({ ...b, falas: [...(b.falas ?? [])] })) }));
let salasRedeCache = [];
const todasSalas = () => {
    const idsLocais = new Set(estado.salas.map(s => s.id));
    const idsPublicas = new Set(salasPublicas.map(s => s.id));
    const remotas = salasRedeCache.filter(s => s.id && !idsLocais.has(s.id) && !idsPublicas.has(s.id)).map(s => ({ ...s, remota: true }));
    return [...estado.salas, ...remotas, ...salasPublicas];
};
let salaAtualObj = null;
// v4.15: quem pode mexer nos moveis. Quarto proprio (da conta, mesmo
// com donoId velho de outro aparelho) sempre pode; quarto de outra
// pessoa (remoto, donoId diferente) continua bloqueado. Sala publica
// (Cinema, Bilheteria, Recepcao...) era o bloqueio que o dono via:
// ehDonoSala excluia publica, entao girar/mover/guardar nasciam
// desativados. Agora o aplicativo pai diz o papel na mensagem do
// cadastro (dono, ou convidado com a permissao "editar a cidade");
// sem esse papel (hotel aberto sozinho, convidado sem permissao)
// a sala publica continua trancada para nao liberar movel alheio.
const papelHotel = () => window.__hotelPapel || null;
function podeEditarPublicas() {
    const papel = papelHotel();
    if (papel) return !!papel.podeEditarPublicas;
    // Mesma origem (site): o pai expoe guestSession; outra origem
    // (APK hotel.local) lanca e vale so a mensagem do cadastro.
    try {
        if (parent === window || !parent.contatosHotel) return false;
        if (!parent.guestSession) return true;
        const g = parent.guestSession;
        return !g.revogado && g.ligado !== false &&
            (!g.expiraEm || +g.expiraEm > Date.now()) &&
            !!(g.permissoes && g.permissoes.editar_cidade);
    } catch { return false; }
}
const ehDonoSala = () => {
    const sala = salaAtualObj;
    if (!sala || sala.publica) return false;
    if (!sala.remota && estado.salas.some(x => x === sala || (x.id && x.id === sala.id))) return true;
    return !sala.donoId || sala.donoId === estado.donoId;
};
const podeEditarMoveis = () => ehDonoSala() ||
    (!!salaAtualObj?.publica && podeEditarPublicas());
// Edicao do dono numa sala publica fica guardada (conta + sala na
// rede) e volta ao reabrir, em vez de remontar do arquivo oficial.
function aplicarPublicasEditadas() {
    const editadas = estado.publicasEditadas || {};
    for (const sala of salasPublicas) {
        const salva = editadas[sala.id];
        if (salva && Array.isArray(salva.moveis))
            sala.moveis = arrumarSala({ moveis: JSON.parse(JSON.stringify(salva.moveis)) }).moveis;
    }
}
aplicarPublicasEditadas();
let conta, rede;

function salvar() {
    if (salaAtualObj?.publica && podeEditarMoveis()) {
        estado.publicasEditadas ??= {};
        estado.publicasEditadas[salaAtualObj.id] = {
            moveis: JSON.parse(JSON.stringify(salaAtualObj.moveis)), atualizadoEm: Date.now(),
        };
        rede?.salvarSalaRede?.(salaAtualObj);
    }
    conta?.salvarNaConta?.();
    if (salaAtualObj && ehDonoSala() && !salaAtualObj.remota && conta?.contaAtual) {
        salaAtualObj.donoId = estado.donoId;
        salaAtualObj.donoNome = estado.nome;
        rede?.salvarSalaRede?.(salaAtualObj);
    }
}
// Papel chegou/mudou (cadastro do pai): destranca ou tranca na hora
// o cartao aberto, sem precisar sair e voltar ao quarto.
addEventListener('hotel-papel', () => {
    mostrarTitulo();
    if (motor.selecionado) mostrarMovel(motor.selecionado);
});

// ---------- Motor

const eu = new Avatar(estado.nome, estado.figura, 0, 0);
eu.lema = estado.lema;
let viajando = false;   // o boneco está em um teleporte e não obedece a cliques no chão
const motor = new Motor($('#cena'), figurino, dancas, {
    andar: (x, y) => {
        if (viajando || wired.congelado) return false;
        const ok = motor.andar(eu, x, y);
        if (ok) rede?.enviarAvatar({ destino: [x, y] }, true);
        return ok;
    },
    selecao: mostrarMovel,
    passo: (de, para, avatar) => {
        // v4.38: cada casa andada vai para o amigo na hora; antes
        // so o destino final ia e o remoto andava atrasado/teleportava.
        if (avatar === eu) rede?.enviarAvatar({ x: para[0], y: para[1], dir: eu.dir }, true); // v4.40 passo na hora
        wired.passoAvatar(de, para, avatar);
        if (!avatar || avatar === eu) jogos.aoPisarJogo(motor.sala.apoio(...para)?.movel);
    },
    posDesenho: (ctx, m) => wired.posDesenho(ctx, m),
    cancelouArrasto: () => abrirPainel('inventario'),
    clicou: alvo => {
        wired.disparar({ tipo: 'clique', ...alvo });
        if (alvo.avatar === eu && !motor.marcados) alternarGestos();
        else if (alvo.avatar && alvo.avatar !== eu && !motor.marcados) abrirOutroAvatar(alvo.avatar);
        else if (!$('#gestos').hidden || !$('#outro-avatar').hidden) abrirPainel(null);
    },
    usar,
    atalho: (acao, mobi) => acoes[acao](mobi),
    falha: classe => avisar(`${catalogo.get(classe)?.nome ?? classe} não tem desenho disponível.`),
    colocado: (g, lugar) => {
        if (!podeEditarMoveis()) { motor.cancelar(); return avisar('Apenas o dono pode editar os móveis desta sala.'); }
        const { moveis } = motor.sala.dados, tirado = !g.movel && tirar(estado.inventario, g.item.classe);
        if (g.movel) {
            Object.assign(g.movel, lugar);
            motor.cancelar();
            rede?.enviarSalaOp('mover', { movelId: g.movel.idMobi, movel: g.movel, lugar });
        } else if (tirado) {
            const ordem = Math.max(0, ...moveis.map(m => m.ordem ?? 0)) + 1;
            const novoMobi = { idMobi: crypto.randomUUID(), classe: g.item.classe, estado: 0, ...lugar, ...(lugar.lado && { ordem }), ...(tirado.par != null && { par: tirado.par }) };
            moveis.push(novoMobi);
            rede?.enviarSalaOp('colocar', { movel: novoMobi });
            jogos.avancar('arquiteto', 1);
            // Como no Habbo: segue com o próximo igual e, quando acaba, volta ao inventário.
            if (!estado.inventario[g.item.classe]) { motor.cancelar(); abrirPainel('inventario'); }
        }
        motor.assentar(); salvar();
    },
});
// Bolas e discos rolam sozinhos; quando param, o lugar novo fica salvo.
motor.fisica = new Fisica(motor, {
    parou: m => { salvar(); if (m) rede?.enviarSalaOp('bola', { movelId: m.idMobi, movel: m, x: m.x, y: m.y, z: m.z }); },
    gol: (cor, bola) => {
        jogos.aoGol(cor, bola);
        // Ninguém entra na trave: a bola volta sozinha para o meio da sala.
        const sala = motor.sala;
        setTimeout(() => {
            if (motor.sala !== sala || !sala.dados.moveis.includes(bola) || !sala.em(bola.x, bola.y).some(o => /^fball_goal_/.test(o.classe))) return;
            const cx = Math.floor(sala.largura / 2), cy = Math.floor(sala.fundo / 2), z = motor.fisica.chao(cx, cy);
            if (z === null) return;
            const de = [bola.x, bola.y, bola.z];
            Object.assign(bola, { x: cx, y: cy, z }); motor.deslizar(bola, de, 700, 3); salvar();
        }, 1800);
    },
});
// Sem a cópia dos efeitos o hotel funciona igual, só que sem o brilho.
json('/dados/efeitos.json').then(e => motor.guardarEfeitos(e)).catch(e => console.warn(e.message));
window.motor = motor;   // para inspecionar pelo console

// "chegada" é o teleporte de onde o boneco sai; sem ela, ele entra pela porta.
function entrar(i, chegada) {
    const alvo = typeof i === 'object' ? i : estado.salas[i];
    if (!alvo) return;
    wired.fechar(); wired.saindo();
    salaAtualObj = alvo;
    if (!alvo.publica) estado.atual = estado.salas.indexOf(alvo);
    const dados = alvo, s = new Sala(dados, catalogo);
    dados.visitas = (dados.visitas ?? 0) + 1; dados.ultima = Date.now();
    eu.casa = chegada ? entradaDe(chegada, catalogo.get(chegada.classe)).dentro : [...s.porta]; eu.caminho = []; eu.dir = chegada?.dir ?? dados.planta?.dirEntrada ?? 2; eu.danca = 0;
    motor.entrar(s, [eu]); enquadrar();
    $('#cartao').hidden = true;
    // Entra andando pela porta.
    if (!chegada && s.apoio(s.porta[0] + 1, s.porta[1])) motor.andar(eu, s.porta[0] + 1, s.porta[1]);
    if (!$('#gestos').hidden || !$('#outro-avatar').hidden) abrirPainel(null);
    // As salas iniciais compartilham o chat inclusive em navegadores com salvamentos antigos.
    dados.id ??= { ampla: 'Lobby Aurora', palco: 'Palco do Sol', pequena: 'Quarto Tranquilo' }[dados.planta] === dados.nome ? dados.planta : crypto.randomUUID();
    chat.entrar(dados);
    if (integrado) { atualizarEquipe(); atualizarOnline(); parent.despachar(); }
    mostrarTitulo(); if (!dados.publica) salvar();
    wired.entrou();
    jogos.avancar('explorador', 1);
}

// Um agente mudou a sala inteira de uma vez. Os móveis que já estavam aqui continuam os mesmos objetos: o WIRED guarda o tempo de cada um.
function reformar(nova) {
    const dados = salaAtualObj;
    if (!dados || dados.id !== nova.id) return;
    const velhos = new Map(dados.moveis.map(m => [m.idMobi, m])), outraPlanta = JSON.stringify(dados.planta) !== JSON.stringify(nova.planta);
    const moveis = nova.moveis.filter(m => catalogo.has(m.classe)).map(m => Object.assign(velhos.get(m.idMobi) ?? {}, m));
    const { nome, desc, planta, piso, parede } = nova;
    Object.assign(dados, { nome, desc, planta, piso, parede, moveis });
    motor.sala = new Sala(dados, catalogo);
    for (const a of motor.avatares) if (motor.sala.base(...a.casa) === null) { a.casa = [...motor.sala.porta]; a.de = null; a.caminho = []; }
    motor.cancelar(); motor.selecionar(null);
    for (const m of moveis) motor.visual(m.classe);
    motor.pintarSala(); motor.assentar(); mostrarTitulo();
    if (outraPlanta) enquadrar();
}

async function solicitarEntrada(s) {
    if (s === salaAtualObj) return abrirPainel(null);
    const salaId = s.id ??= crypto.randomUUID();
    const tentar = async senha => pedir('/salas-acesso', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acao: 'entrar', sala: salaId, senha }),
    }).catch(() => null);
    let r = await tentar('');
    if (!r) { abrirPainel(null); return entrar(s); }   // servidor offline: modo local
    if (r.status === 409) return avisar('Esta sala está lotada no momento.');
    if (r.status === 403) {
        const info = await r.json().catch(() => ({}));
        if (info.erro === 'invisivel') return avisar('Esta sala está invisível para visitantes.');
        if (info.erro === 'banido') return avisar('Você está banido desta sala.');
        if (info.erro === 'ausente') return avisar('O dono não está na sala para atender a campainha.');
        if (info.erro === 'senha') {
            const senha = prompt(`Digite a senha de "${s.nome}":`);
            if (senha == null) return;
            r = await tentar(senha);
            if (!r?.ok) return avisar('Senha incorreta.');
        }
    }
    const abrir = async () => {
        if (!s.remota) return entrar(s);
        const carregada = await rede.carregarSalaRede(s.id);
        if (!carregada) return avisar('Não foi possível carregar esta sala do servidor.');
        entrar(Object.assign(arrumarSala(carregada), { remota: true }));
    };
    if (r.status === 202) {
        const { campainha } = await r.json().catch(() => ({}));
        if (!campainha) return avisar('Não foi possível tocar a campainha.');
        avisar('Tocando a campainha… aguarde o dono aceitar.', 8000);
        for (let i = 0; i < 30; i++) {
            await espera(1000);
            const st = await pedir(`/salas-acesso?campainha=${encodeURIComponent(campainha)}`).then(x => x.ok ? x.json() : null).catch(() => null);
            if (st?.status === 'aceito') { abrirPainel(null); return abrir(); }
            if (st?.status === 'recusado') return avisar('Sua entrada foi recusada.');
        }
        return avisar('Ninguém respondeu à campainha.');
    }
    if (r.ok) {
        abrirPainel(null);
        return abrir();
    }
}

// Mostra a sala inteira ou, se ela não cabe e o boneco ficaria fora da tela, o boneco no centro.
function enquadrar() {
    motor.centralizar();
    const [wx, wy] = noMundo(eu.x, eu.y, eu.z), [x, y] = motor.paraTela(wx, wy);
    if (x < 40 || y < 100 || x > motor.largura - 40 || y > motor.altura - 20) Object.assign(motor.camera, { x: wx, y: wy });
}

function mostrarTitulo() {
    const dados = salaAtualObj ?? estado.salas[estado.atual];
    $('#titulo strong').textContent = dados.nome;
    const meu = ehDonoSala();
    $('#configurar').hidden = !meu;
    $('#dono').textContent = meu ? '' : dados.publica ? (podeEditarPublicas() ? 'Espaço público · você pode editar os móveis' : 'Espaço público') : `de ${dados.donoNome || 'jogador'}`;
}

// ---------- Móvel selecionado

// Par de teleporte nas minhas salas ou nas públicas (passagem
// Bilheteria <-> Cinema Aurora): { salaObj, movel } ou null.
function destinoTeleporte(m) {
    if (m.par == null) return null;
    for (const salaObj of [...estado.salas, ...salasPublicas]) {
        const outro = salaObj.moveis.find(x => x !== m && x.par === m.par);
        if (outro) return { salaObj, movel: outro };
    }
    return null;
}

function mostrarMovel(m) {
    $('#movel').hidden = !m;
    if (!m) return;
    abrirPainel(null);
    $('#movel h2').after($('#vitrine')); $('#cartao').hidden = true; $('#vitrine').hidden = false; expor(m.classe, {});
    const i = catalogo.get(m.classe), v = motor.visual(m.classe);
    const tele = i.cat === 'teleport' || m.classe === 'cine_teleport1', par = destinoTeleporte(m), especial = wired.ehEspecial(m);
    // Bilheteria do Cinema Aurora: cabine e balcão entregam o bilhete,
    // cartaz escolhe o filme. Só nesta sala pública.
    const noCinema = salaAtualObj?.id === 'pub-bilheteria';
    const bilheteria = noCinema && ['cine_ticket_booth', 'exe_bardesk'].includes(m.classe);
    const cartaz = noCinema && m.classe.startsWith('cine_pstr_');
    // Catracas da bilheteria (estilo antigo): o Marcos confere o
    // bilhete antes da passagem; o portão da área VIP não é catraca.
    const catraca = noCinema && ((m.classe === 'vip_gate' && m.x < 17) || tele);
    $('#movel h2').textContent = bilheteria ? 'Bilheteria' : catraca ? 'Catraca do Cinema' : i.nome;
    $('#movel .cartao > p').textContent = bilheteria
        ? 'Pegue aqui o bilhete simulado da próxima sessão, sem cobrança. Escolha o filme clicando num cartaz.'
        : cartaz ? `Cartaz do filme ${i.nome}. Use para escolher este filme no bilhete.`
        : catraca ? 'O Marcos confere seu bilhete aqui. Sem bilhete não passa; na mesma sessão pode sair e voltar sem pegar outro.'
        : !tele ? i.desc : par ? `Passagem livre para: ${par.salaObj === salaAtualObj ? 'esta sala' : par.salaObj.nome}` : 'O par deste teleporte está no inventário.';
    $('[data-acao=usar]').textContent = bilheteria ? 'Pegar bilhete' : cartaz ? 'Escolher filme' : catraca ? 'Passar na catraca' : tele && par ? `Passar para ${par.salaObj.nome}`
        : ehWired(m) || especial ? 'Configurar' : wired.ehHighscore(m) ? 'Ver recordes' : wired.ehRoda(m) ? 'Girar roda' : 'Usar';
    $('[data-acao=usar]').disabled = !bilheteria && !cartaz && !catraca && !(tele && par) && !ehWired(m) && !especial && !wired.ehHighscore(m) && !wired.ehRoda(m) && !ehRelogio(m) && (!v || wired.ehPlacar(m) || !tele && v.estados.length < 2);
    const podeEditar = podeEditarMoveis();
    // Sem o desenho carregado (site, CDN sem CORS) girar nao pode
    // nascer bloqueado: a acao gira pela planta da peca. So bloqueia
    // de verdade item de parede ou peca de uma direcao so.
    $('[data-acao=girar]').disabled = !podeEditar || !!m.lado || (!!v && v.direcoes.length < 2);
    $('[data-acao=mover]').disabled = !podeEditar;
    $('[data-acao=guardar]').disabled = !podeEditar;
    // Motivo do bloqueio no proprio cartao (pergunta do dono v4.15):
    // sem isso o botao cinza nao dizia se era permissao ou a peca.
    const motivo = !podeEditar
        ? (salaAtualObj?.publica
            ? ' Girar, mover e guardar estão bloqueados aqui: espaço público só o dono do hotel (ou convidado com a permissão “editar a cidade”) pode editar.'
            : ' Girar, mover e guardar estão bloqueados: este quarto é de outra pessoa.')
        : m.lado ? ' Item de parede não gira; dá para mover pela parede e guardar.'
        : (v && v.direcoes.length < 2) ? ' Esta peça só tem uma direção, por isso girar fica bloqueado; mover e guardar funcionam.'
        : '';
    if (motivo) $('#movel .cartao > p').textContent += motivo;
    $('#movel .acoes').querySelectorAll('.wired-ctx').forEach(b => b.remove());
    for (const item of wired.itensMenuContexto('mobi')) {
        $('#movel .acoes').append(novo('button', { type: 'button', className: 'wired-ctx', textContent: item.rotulo, onclick: () => wired.clicarMenuContexto(item, m) }));
    }
}

async function usar(m, tag) {
    if (motor.marcados) return;
    // Bilheteria do Cinema Aurora: cartaz escolhe o filme; cabine e
    // balcão entregam o bilhete simulado da próxima sessão (sem
    // cobrança fingida), andando até a ponta do balcão.
    if (salaAtualObj?.id === 'pub-bilheteria' && m.classe.startsWith('cine_pstr_')) {
        estado.filmeCinema = catalogo.get(m.classe).nome;
        salvar();
        return avisar(`Filme escolhido: ${estado.filmeCinema}. Pegue o bilhete no balcão, seguindo a fila de cordas.`, 6000);
    }
    if (salaAtualObj?.id === 'pub-bilheteria' && ['cine_ticket_booth', 'exe_bardesk'].includes(m.classe)) {
        // Cliente fica na frente do balcão (meio da fila), não atrás
        // das cabines: alvo é o balcão central.
        const balcoes = salaAtualObj.moveis.filter(x => x.classe === 'exe_bardesk');
        const alvo = balcoes.sort((a, b) => Math.abs(a.x - 11) - Math.abs(b.x - 11))[0] ?? m;
        if (!await chegarPerto(alvo)) return avisar('Não consegui chegar à bilheteria. Siga a fila de cordas até o balcão.', 6000);
        const filme = estado.filmeCinema || 'Kill Bobba';
        const sessao = new Date(Date.now() + 3600e3);
        sessao.setMinutes(0, 0, 0);
        const hora = sessao.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        // Atendente NPC vende de verdade: anda atrás do balcão até a
        // frente do cliente, fala no balão e entrega o bilhete
        // simulado, sem cobrança nenhuma.
        const atendente = motor.avatares
            .filter(a => a.tipo === 'bot' && a.funcao === 'bilheteria')
            .sort((a, b) => Math.abs(a.casa[0] - alvo.x) - Math.abs(b.casa[0] - alvo.x))[0];
        if (atendente) {
            atendente.atendendoAte = Date.now() + 12000;
            // Casa par: entre duas cabines, o corpo aparece no balcão.
            const destinoX = alvo.x % 2 ? alvo.x - 1 : alvo.x;
            if (motor.sala.apoio(destinoX, 3) && !motor.ocupada(destinoX, 3, atendente)) motor.andar(atendente, destinoX, 3);
            atendente.dir = 4;
            chat.balao({ nome: atendente.nome, de: atendente.idSessao,
                texto: `Olá! Aqui está seu bilhete simulado de ${filme}, sessão das ${hora}. Sem cobrança — bom filme! Passe pela catraca que o Marcos confere e libera.` });
        }
        estado.bilheteCinema = { filme, sessao: sessao.toISOString(), compradoEm: new Date().toISOString(), simulado: true };
        salvar();
        return avisar(`Bilhete simulado: ${filme}, sessão das ${hora}, Cinema Aurora. Sem cobrança; passe pela catraca, o Marcos confere e você senta numa fileira.`, 9000);
    }
    // Catraca estilo bilheteria antiga: sem bilhete (ou sessão
    // vencida) o Marcos barra; com bilhete válido confere, libera
    // a passagem e na mesma sessão dá para sair e voltar.
    if (salaAtualObj?.id === 'pub-bilheteria' &&
        ((m.classe === 'vip_gate' && m.x < 17) || m.classe === 'cine_teleport1')) {
        const teleporte = salaAtualObj.moveis.find(x => x.classe === 'cine_teleport1');
        const conferente = motor.avatares.find(a => a.tipo === 'bot' && a.funcao === 'catraca');
        const falar = texto => { if (conferente) {
            conferente.atendendoAte = Date.now() + 12000; conferente.dir = 6;
            chat.balao({ nome: conferente.nome, de: conferente.idSessao, texto });
        } };
        const bilhete = estado.bilheteCinema;
        const sessaoMs = bilhete ? Date.parse(bilhete.sessao) : NaN;
        if (!bilhete || Number.isNaN(sessaoMs)) {
            falar('Pare aí! Sem bilhete não passa na catraca. Pegue o bilhete simulado no balcão, sem cobrança, e volte aqui.');
            return avisar('Catraca: sem bilhete não passa. Pegue o bilhete simulado no balcão com a Marina, o Rafael ou a Lúcia.', 7000);
        }
        if (Date.now() > sessaoMs + 2 * 3600e3) {
            falar(`Esse bilhete de ${bilhete.filme} já venceu. Pegue um novo no balcão para a próxima sessão.`);
            return avisar('Catraca: bilhete vencido. Pegue um novo bilhete simulado no balcão.', 7000);
        }
        const hora = new Date(sessaoMs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        falar(`Bilhete conferido: ${bilhete.filme}, sessão das ${hora}. Pode passar, bom filme!`);
        estado.bilheteCinema = { ...bilhete, conferidoEm: new Date().toISOString() };
        salvar();
        return teleportar(teleporte ?? m);
    }
    if (ehWired(m)) return wired.configurar(m);
    if (wired.ehEspecial(m)) return wired.configurarEspecial(m);
    if (!wired.podeUsar(m)) return wired.disparar({ tipo: 'usado', mobi: m });
    if (wired.ehPlacar(m)) return;
    if (wired.ehHighscore(m)) { motor.usar(m); wired.abrirHighscore(m); return wired.disparar({ tipo: 'usado', mobi: m }); }
    if (wired.ehRoda(m)) { wired.girarRoda(m); return wired.disparar({ tipo: 'usado', mobi: m }); }
    if (ehRelogio(m)) { wired.usarRelogio(m, tag); return wired.disparar({ tipo: 'usado', mobi: m }); }
    if (catalogo.get(m.classe).cat === 'teleport' || m.classe === 'cine_teleport1') return teleportar(m);
    if (m.classe === 'wf_box') {
        const dx = Math.sign(m.x - eu.casa[0]), dy = Math.sign(m.y - eu.casa[1]);
        if (Math.abs(m.x - eu.casa[0]) + Math.abs(m.y - eu.casa[1]) === 1) {
            const nx = m.x + dx, ny = m.y + dy, z = motor.sala.encaixe(catalogo.get(m.classe), nx, ny, m.dir, m, (x, y) => motor.ocupada(x, y));
            if (z !== null) { const de = [m.x, m.y, m.z]; Object.assign(m, { x: nx, y: ny, z }); motor.deslizar(m, de, 250, 0); motor.assentar(); salvar(); }
        }
        return wired.disparar({ tipo: 'usado', mobi: m });
    }
    const infoMobi = catalogo.get(m.classe);
    if (valorMobiCredito(m.classe) > 0) {
        const valor = await economia.resgatarMobiCredito(m.classe);
        if (valor > 0) {
            const l = motor.sala.dados.moveis, idx = l.indexOf(m);
            if (idx >= 0) l.splice(idx, 1);
            motor.selecionar(null); motor.assentar(); salvar();
            return avisar(`Você resgatou +${valor} créditos!`);
        }
    }
    if (m.presente?.item) {
        guardar(estado.inventario, m.presente.item, 1); contarNovos();
        const l = motor.sala.dados.moveis, idx = l.indexOf(m);
        if (idx >= 0) l.splice(idx, 1);
        motor.selecionar(null); motor.assentar(); salvar();
        return avisar(`Presente de ${m.presente.de}: ${catalogo.get(m.presente.item)?.nome ?? m.presente.item}!`);
    }
    if (jogos.aoUsarJogo(m)) return wired.disparar({ tipo: 'usado', mobi: m });
    if (ehDado(infoMobi) && await chegarPerto(m)) {
        const valor = 1 + Math.floor(Math.random() * 6);
        m.estado = valor; m.desde = motor.tempo;
        avisar(`${infoMobi.nome} rolou: ${valor}!`);
        salvar(); wired.estadoMudou(m);
        return wired.disparar({ tipo: 'usado', mobi: m });
    }
    if (ehMaquinaOuComida(infoMobi) && await chegarPerto(m)) {
        const itemId = itemDeMobi(infoMobi);
        eu.handitem = itemId; eu.bebendo = 1.6;
        avisar(`Você pegou: ${infoItemMao(itemId)?.nome ?? 'item'} em ${infoMobi.nome}.`);
        return wired.disparar({ tipo: 'usado', mobi: m });
    }
    if (m.classe.startsWith('wf_floor_switch') && !await chegarPerto(m)) return;
    if (motor.usar(m)) { motor.assentar(); salvar(); wired.estadoMudou(m); rede?.enviarSalaOp('usar', { movelId: m.idMobi, movel: m, estado: m.estado }); }
    wired.disparar({ tipo: 'usado', mobi: m });
}

const vizinhas = m => [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => [m.x + x, m.y + y]);

// A alavanca só funciona de perto: quem está longe anda até ela antes.
async function chegarPerto(m) {
    const { sala } = motor, longe = ([x, y]) => Math.max(Math.abs(eu.casa[0] - x), Math.abs(eu.casa[1] - y));
    if (viajando) return false;
    if (longe([m.x, m.y]) <= 1) return true;
    const pedido = ++pedidoDeViagem;
    if (!vizinhas(m).sort((a, b) => longe(a) - longe(b)).some(c => motor.andar(eu, ...c))) { avisar('Não dá para chegar perto da alavanca.'); return false; }
    await parado();
    return !viajando && pedido === pedidoDeViagem && motor.sala === sala && sala.dados.moveis.includes(m) && longe([m.x, m.y]) <= 1;
}

// ---------- WIRED

const wired = ligarWired({
    motor, eu, estado, novo, icone, salvar, avisar, balao: texto => chat.balao({ texto, modo: 'wired' }), abrirPainel, teleportar: teleportarWired, viajando: () => viajando,
    entrar: i => { pedidoDeViagem++; entrar(i); },
    premiar: classe => { guardar(estado.inventario, classe, 1); contarNovos(); salvar(); avisar(`Você ganhou: ${catalogo.get(classe).nome}. Está no inventário.`); },
    onSyncRede: (evento, salaDestino) => rede?.enviarWiredSync(evento, salaDestino),
});

async function teleportarWired(sala, alvos, rapido) {
    if (viajando || !alvos.length) return;
    const alvo = alvos[Math.floor(Math.random() * alvos.length)], agora = motor.tempo;
    viajando = true; pedidoDeViagem++; eu.parar();
    // O brilho começa antes de o boneco mudar de lugar e termina um segundo depois.
    const antes = rapido ? .1 : .5;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) eu.efeito = { nome: rapido ? 'BlueTwinkle' : 'Twinkle', desde: agora, ate: agora + antes + 1 };
    let saiu, entrou;
    try {
        await espera(antes * 1000);
        if (motor.sala !== sala || !sala.dados.moveis.includes(alvo)) return;
        // Se não dá para ficar no mobi, vale uma casa ao lado dele.
        const casa = sala.lugares(alvo)[0]?.[0] ?? vizinhas(alvo).find(c => sala.apoio(...c));
        if (!casa) return;
        saiu = sala.apoio(...eu.casa)?.movel;
        eu.casa = casa;
        motor.assentar();
        entrou = sala.apoio(...casa)?.movel;
        const [x, y] = motor.paraTela(...noMundo(eu.x, eu.y, eu.z));
        if (x < 40 || y < 100 || x > motor.largura - 40 || y > motor.altura - 20) enquadrar();
    } finally { viajando = false; }
    wired.pisou(saiu, entrou);
}

// ---------- Teleportes: 0 é fechado, 1 aberto e 2 em viagem

const espera = ms => new Promise(ok => setTimeout(ok, ms));
const parado = async () => { do await espera(50); while (eu.de || eu.caminho.length); };
const na = ([x, y]) => eu.casa[0] === x && eu.casa[1] === y;
const mudar = (m, novo) => { m.estado = novo; m.desde = motor.tempo; };
let pedidoDeViagem = 0;

async function teleportar(m) {
    if (viajando || wired.congelado) return;
    let par = destinoTeleporte(m);
    if (!par) return avisar('O par deste teleporte está no inventário. Coloque-o em uma sala.');
    const { sala } = motor, pedido = ++pedidoDeViagem, info = catalogo.get(m.classe), { dentro, frente } = entradaDe(m, info);
    // A pessoa pode trocar de sala ou mexer no móvel enquanto o boneco anda.
    const noLugar = () => motor.sala === sala && sala.dados.moveis.includes(m) && entradaDe(m, info).frente.join() === frente.join();
    // Quem já está dentro viaja direto; nos que dá para pisar, vale entrar por qualquer lado.
    if (!na(dentro) && !motor.andar(eu, ...frente) && !(info.pisa && motor.andar(eu, ...dentro))) return avisar('Não dá para chegar na frente do teleporte.');
    await parado();
    if (viajando || pedido !== pedidoDeViagem || !noLugar() || !na(frente) && !na(dentro)) return;
    viajando = true; motor.selecionar(null);
    try {
        if (!na(dentro)) { mudar(m, 1); await espera(200); motor.andar(eu, ...dentro); await parado(); }
        if (!noLugar() || !na(dentro)) return;
        mudar(m, 2); await espera(700);
        par = destinoTeleporte(m);
        if (!noLugar() || !par) return;
        mudar(m, 0); mudar(par.movel, 2);
        if (par.salaObj !== salaAtualObj) entrar(par.salaObj, par.movel);
        else { eu.casa = entradaDe(par.movel, info).dentro; eu.dir = par.movel.dir; motor.assentar(); enquadrar(); }
        const chegou = motor.sala;
        await espera(700);
        if (motor.sala !== chegou) return;
        mudar(par.movel, 1); await espera(200);
        if (motor.sala === chegou && motor.andar(eu, ...entradaDe(par.movel, info).frente)) await parado();
    } finally {
        m.estado = 0; if (par) par.movel.estado = 0;
        viajando = false; salvar();
    }
}

// O móvel recolhido vira o ícone dele, que voa até o botão do inventário; o botão pulsa ao receber.
function voarAoInventario(m, atraso = 0) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let [mx, my] = !m.lado ? noMundo(m.x, m.y, m.z) : m.lado === 'e' ? noMundo(m.linha - .5, m.pos) : noMundo(m.pos, m.linha - .5);
    if (m.lado) my -= m.alt;
    const botao = $('[data-painel=inventario]'), r = botao.getBoundingClientRect(), img = icone(m.classe);
    const em = (x, y, escala) => ({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${escala})` });
    const [x, y] = motor.paraTela(mx, my);
    img.className = 'voando'; document.body.append(img);
    img.animate([em(x, y, .3), { ...em(x, y - 25, 1.4), offset: .15 }, em(r.x + r.width / 2, r.y + r.height / 2, .5)], { duration: 400, delay: atraso, easing: 'ease-in', fill: 'both' }).onfinish = () => {
        img.remove();
        botao.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', boxShadow: '0 0 0 6px #f3cd62', background: '#fff3b0' }, { transform: 'scale(.95)' }, { transform: 'scale(1)' }], 250);
    };
}

const acoes = {
    usar,
    girar: m => {
        if (!podeEditarMoveis()) return avisar('Apenas o dono pode editar os móveis desta sala.');
        if (motor.girar(m)) { salvar(); rede?.enviarSalaOp('girar', { movelId: m.idMobi, movel: m, dir: m.dir, z: m.z }); return; }
        // Desenho nao carregou (site): gira pela planta da peca,
        // conferindo encaixe/parede/movel em cima igual ao motor.
        if (!m.lado && !motor.temAlgoEmCima(m)) {
            const info = catalogo.get(m.classe);
            for (const dir of [0, 2, 4, 6].map(d => (m.dir + 2 + d) % 8)) {
                const z = motor.sala.encaixe(info, m.x, m.y, dir, m, (x, y) => motor.ocupada(x, y));
                if (z !== null) {
                    Object.assign(m, { dir, z }); motor.assentar(); salvar();
                    rede?.enviarSalaOp('girar', { movelId: m.idMobi, movel: m, dir: m.dir, z: m.z });
                    return;
                }
            }
        }
        avisar('Não dá para girar aqui.');
    },
    mover: m => {
        if (!podeEditarMoveis()) return avisar('Apenas o dono pode editar os móveis desta sala.');
        return motor.temAlgoEmCima(m) ? avisar('Tire primeiro o que está em cima.') : motor.colocar(m, catalogo.get(m.classe), m);
    },
    guardar: m => {
        if (!podeEditarMoveis()) return avisar('Apenas o dono pode editar os móveis desta sala.');
        if (motor.temAlgoEmCima(m)) return avisar('Tire primeiro o que está em cima.');
        const l = motor.sala.dados.moveis;
        rede?.enviarSalaOp('guardar', { movelId: m.idMobi, movel: m });
        l.splice(l.indexOf(m), 1); if (!m.temporario) { devolver(m); voarAoInventario(m); }
        motor.selecionar(null); motor.assentar(); contarNovos(); salvar();
    },
};

function recolherTudo() {
    if (salaAtualObj?.publica)
        return avisar('Espaço público não recolhe tudo de uma vez; guarde um móvel por vez no cartão dele.');
    if (!ehDonoSala()) return avisar('Apenas o dono pode recolher os móveis desta sala.');
    const l = motor.sala.dados.moveis;
    if (!l.length) return avisar('Não há móveis nesta sala.');
    let n = 0;
    for (const m of l) if (!m.temporario) {
        devolver(m);
        if (n < 30) voarAoInventario(m, n * 15);
        n++;
    }
    l.length = 0;
    rede?.enviarSalaOp('recolher_tudo', {});
    wired.fechar(); motor.cancelar(); motor.selecionar(null); motor.assentar();
    contarNovos(); if (!$('#inventario').hidden) abrirInventario(); salvar();
    avisar(n ? `${n} ${n === 1 ? 'móvel recolhido' : 'móveis recolhidos'} para o inventário.` : 'Sala limpa.');
}
$$('[data-acao]').forEach(b => { b.onclick = () => motor.selecionado && acoes[b.dataset.acao](motor.selecionado); });

addEventListener('keydown', e => {
    if (e.target === $('#cena') && ['Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) alternarGestos(); return; }
    if (e.target.matches('input, select, textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
    const m = motor.selecionado;
    if (e.key === 'Escape') { motor.cancelar(); motor.selecionar(null); abrirPainel(null); }
    else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) { if (motor.colocando) motor.girar(); else if (m) acoes.girar(m); }
    else if (e.key === 'Delete' && m) acoes.guardar(m);
    else if (e.key === 'Enter' && e.target === document.body) $('#fala input').focus();
});

// ---------- Painéis

const BALOES = ['gestos', 'outro-avatar'];
const semConta = () => document.body.classList.contains('sem-conta');
function abrirPainel(id) {
    if (semConta()) id = 'conta';   // antes de entrar só existe a porta do hotel
    wired.fechar();
    if ($('#gestos').contains(document.activeElement)) $('#cena').focus();
    if (id && !BALOES.includes(id)) $('#cartao').hidden = true;   // os painéis ocupam o mesmo canto
    $('#cena').setAttribute('aria-expanded', id === 'gestos');
    $$('.painel').forEach(p => { p.hidden = p.id !== id; });
    $$('[data-painel]').forEach(b => b.setAttribute('aria-expanded', b.dataset.painel === id));
    vitrine.sala = null; exposto = null;
    if (id) {
        motor.cancelar(); $('#movel').hidden = true;
        ({
            catalogo: abrirCatalogo, inventario: abrirInventario, roupas: abrirVisual,
            salas: listarSalas, ficha: mostrarFicha, gestos: mostrarGestos, historico: chat.mostrar,
            'menu-eu': mostrarAcoes,
            camera: () => camera.abrir(),
            conta: () => conta.abrir(),
            notificacoes: () => social.abrirNotificacoes(),
            comunidade: () => social.abrirComunidade('amigos'),
            economia: () => economia.abrir(),
            companheiros: () => companheiros.abrir(),
            jogos: () => jogos.abrir(),
        })[id]?.();
    }
}
$$('[data-painel]').forEach(b => { b.onclick = () => abrirPainel($(`#${b.dataset.painel}`).hidden ? b.dataset.painel : null); });
$$('.fechar').forEach(b => { b.onclick = () => abrirPainel(null); });

// Preenche a grade aos poucos: há listas com milhares de itens.
function preencher(grade, lista, criar, de = 0) {
    if (!de) { grade.replaceChildren(); grade.scrollTop = 0; }
    grade.append(...lista.slice(de, de + 150).map(criar));
    if (de + 150 < lista.length) grade.append(novo('button', { className: 'mais', textContent: 'Mostrar mais', onclick: e => { e.target.remove(); preencher(grade, lista, criar, de + 150); } }));
}
function figurinha(src, titulo, onclick) {
    const img = src.nodeType ? src : novo('img', { src, alt: '', loading: 'lazy', decoding: 'async', onerror: () => img.replaceWith(titulo) });
    const b = novo('button', { title: titulo, onclick }, img);
    b.setAttribute('aria-label', titulo);
    return b;
}

async function previaDaPeca(tipo, c, botao) {
    const cor = paletaDe(tipo)[0].id, texto = [tipo, c.id, ...Array(canais(c)).fill(cor)].join('-');
    await figurino.carregar(texto);
    const imagem = figurino.compor(texto, 2, { base: 'std', somenteCabeca: tipo === 'hd' });
    if (!imagem || !botao.isConnected) return;
    const { width: w, height: h } = imagem, { data } = imagem.getContext('2d').getImageData(0, 0, w, h);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!data[(y * w + x) * 4 + 3]) continue;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y);
        x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    if (x1 < x0) return;
    const canvas = novo('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 });
    canvas.getContext('2d').drawImage(imagem, -x0, -y0);
    botao.replaceChildren(novo('img', { src: canvas.toDataURL(), alt: '' }));
}

// ---------- Vitrine: o móvel em uma salinha com o piso e a parede da sala atual

const vitrine = new Motor($('#vitrine canvas'), figurino, dancas, {});
let exposto = null;

// "botao" só fica ativo se o móvel tiver desenho.
async function expor(classe, botao) {
    const info = catalogo.get(classe), tela = $('#vitrine canvas');
    exposto = classe; vitrine.sala = null; botao.disabled = true;
    vitrine.ctx.clearRect(0, 0, tela.width, tela.height);
    $('#vitrine h3').textContent = info?.nome ?? ''; $('#vitrine p').textContent = info?.desc ?? '';
    const p = info ? economia.precoDe(info) : null;
    $('#compra strong').textContent = !p ? 'grátis' : `${p.valor} ${p.moeda === 'duckets' ? 'duckets' : 'créditos'}${p.diamantes ? ` + ${p.diamantes} diamantes` : ''}${info.cat === 'teleport' ? ' o par' : ''}`;
    if (!info) return;
    const v = await Mobi.abrir(classe).catch(() => null);
    if (exposto !== classe) return;   // já escolheu outro enquanto baixava
    if (!v) { $('#vitrine p').textContent = 'Este móvel não tem desenho disponível.'; return; }
    motor.visual(classe);   // deixa pronto na sala: sem isso, o primeiro toque para colocar não vale
    botao.disabled = false;
    const n = Math.max(info.x, info.y) + 10, { piso, parede } = salaAtualObj, dir = v.direcao(2);
    const m = { classe, estado: 0, dir, ...(info.parede ? { lado: 'e', linha: 0, pos: 3, alt: 66 } : { x: 2, y: 2, z: 0 }) };
    vitrine.entrar(new Sala({ planta: { porta: [-1, -1], mapa: Array(n).fill('0'.repeat(n)) }, piso, parede, moveis: [m] }, catalogo), []);
    const l = v.limites(dir), [x, y] = info.parede ? noMundo(-.5, 3) : noMundo(2, 2);
    vitrine.camera = {
        x: Math.round(info.parede ? x : x + l.x + l.w / 2), y: Math.round(info.parede ? y - 66 : y + l.y + l.h / 2),
        zoom: Math.min(1, tela.clientWidth / (l.w + 24), tela.clientHeight / (l.h + 24)),
    };
}

// O HabboAssets não tem o ícone avulso de todo móvel: na falta dele, vale o que vem no arquivo do desenho.
function icone(classe, titulo = '') {
    const img = novo('img', { src: `/assets/icones/${encodeURIComponent(classe.replace('*', '_'))}_icon.png`, alt: '', onerror: async () => {
        img.onerror = null;
        const c = await Mobi.abrir(classe).then(v => v.icone(+(classe.split('*')[1] ?? 0))).catch(() => null);
        if (c) img.src = c.toDataURL(); else img.replaceWith(titulo);
    } });
    return img;
}
const marcar = (grade, b) => [...grade.children].forEach(o => o.setAttribute('aria-pressed', o === b));

// ---------- Catálogo

moveis.forEach(m => { m.chave = simples(`${m.nome} ${m.classe}`); });

const aVenda = moveis.filter(ehVendido), indice = montarIndice(aVenda);

let paginaAtual = null, escolhido = null;
$('#grupos').append(...indice.map(([grupo, paginas]) => {
    const b = novo('button', { type: 'button', textContent: grupo, onclick: () => { $('#busca').value = ''; abrirPagina(paginas[0]); } });
    paginas.forEach(p => { p.grupo = b; p.botao = novo('button', { type: 'button', textContent: p.nome, onclick: () => { $('#busca').value = ''; abrirPagina(p); } }); p.irmas = paginas; });
    return b;
}));

function abrirPagina(p) {
    paginaAtual = p; mostrarItens(p.nome, p.itens);
    if (p.botao.parentNode !== $('#paginas')) $('#paginas').replaceChildren(...p.irmas.map(i => i.botao));
    marcar($('#grupos'), p.grupo); marcar($('#paginas'), p.botao);
}
function mostrarItens(titulo, itens) {
    $('#pagina').textContent = titulo;
    const escolher = (m, b) => { escolhido = m; marcar($('#itens'), b); expor(m?.classe, $('#compra button')); };
    preencher($('#itens'), itens, m => { const b = figurinha(icone(m.classe, m.nome), m.nome, () => escolher(m, b)); return b; });
    escolher(itens[0], $('#itens').firstChild);
}
function buscar() {
    const termos = simples($('#busca').value).split(/\s+/).filter(Boolean);
    if (!termos.length) return abrirPagina(paginaAtual);
    const achados = aVenda.filter(m => termos.every(t => m.chave.includes(t)));
    mostrarItens(achados.length ? `${achados.length} ${achados.length === 1 ? 'móvel' : 'móveis'}` : 'Nenhum móvel com esse nome', achados);
}
const mostrarSaldo = () => { const m = estado.moedas; $$('.saldo').forEach(e => { e.textContent = `${m.creditos} créditos, ${m.duckets} duckets, ${m.diamantes} diamantes`; }); };
function abrirCatalogo() {
    mostrarSaldo();
    $('#itens').after($('#vitrine')); $('#vitrine').hidden = false;
    paginaAtual ??= indice[0][1][0]; buscar();
}
let relogioBusca;
$('#busca').oninput = () => { clearTimeout(relogioBusca); relogioBusca = setTimeout(buscar, 200); };
const compraForm = $('#compra');
if (compraForm.ehPresente) compraForm.ehPresente.onchange = () => { compraForm.paraPresente.hidden = !compraForm.ehPresente.checked; };
compraForm.onsubmit = async e => {
    e.preventDefault();
    if (!escolhido) return;
    const n = e.target.n.valueAsNumber;
    const usarBc = !!e.target.usarBc?.checked;
    const ehPres = !!e.target.ehPresente?.checked, paraPres = e.target.paraPresente?.value.trim() ?? '';
    const { classe, cat } = escolhido, tele = cat === 'teleport';
    const compra = await economia.comprarDoCatalogo(escolhido, n, { usarBc, presente: ehPres && paraPres ? { para: paraPres, msg: '' } : null });
    if (!compra) return;
    tocar('moeda');
    const ficam = n - compra.enviados;   // o presente que não chegou volta para quem pagou
    if (tele) for (let i = 0; i < ficam; i++) { const par = novoPar(); guardar(estado.inventario, classe, 2, [par, par]); }
    else if (ficam) guardar(estado.inventario, classe, ficam);
    contarNovos();
    salvar();
};

// ---------- Inventário

let naMao = null;
function contarNovos() {
    const n = Object.values(estado.inventario).reduce((s, i) => s + i.novos, 0);
    $('#novos').textContent = n || ''; $('#novos').title = n ? `${n} ainda não vistos` : '';
}
function listarInventario() {
    const termos = simples($('#busca-inventario').value).split(/\s+/).filter(Boolean), total = Object.keys(estado.inventario).length;
    const lista = Object.entries(estado.inventario).reverse().map(([classe, i]) => ({ ...i, info: catalogo.get(classe) })).filter(i => termos.every(t => i.info.chave.includes(t)));
    const escolher = (classe, b) => { naMao = classe; marcar($('#guardados'), b); expor(classe, $('#colocar')); };
    preencher($('#guardados'), lista, ({ info, n, novos }) => {
        const b = figurinha(icone(info.classe, info.nome), `${info.nome}, ${n} no inventário${novos ? `, ${novos} ainda não vistos` : ''}`, () => escolher(info.classe, b));
        b.ondblclick = () => { if (!$('#colocar').disabled) $('#colocar').click(); };
        b.onpointerdown = e => {
            if (e.button !== 0) return;
            const sx = e.clientX, sy = e.clientY;
            const mover = ev => {
                if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 10) return;
                removeEventListener('pointermove', mover);
                removeEventListener('pointerup', limpar);
                escolher(info.classe, b);
                abrirPainel(null);
                motor.colocar(info, info);
                motor.colocando.arrasto = true;
            };
            const limpar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', limpar); };
            addEventListener('pointermove', mover);
            addEventListener('pointerup', limpar, { once: true });
        };
        b.append(novo('b', { textContent: n })); b.classList.toggle('novo', novos > 0);
        return b;
    });
    $('#vazio').hidden = lista.length > 0; $('#vazio p').textContent = total ? 'Nenhum móvel com esse nome no inventário.' : 'Seu inventário está vazio. Compre móveis no catálogo.';
    $('#vitrine').hidden = $('#colocar').hidden = !lista.length;
    // Mantém o escolhido enquanto ele ainda estiver na lista.
    const i = Math.max(0, lista.findIndex(l => l.info.classe === naMao));
    escolher(lista[i]?.info.classe, $('#guardados').children[i]);
}
function abrirInventario() {
    mostrarSaldo();
    $('#guardados').after($('#vitrine'));
    listarInventario();
    Object.values(estado.inventario).forEach(i => { i.novos = 0; });
    contarNovos(); salvar();
}
$('#busca-inventario').oninput = listarInventario;
$('#colocar').onclick = () => {
    const info = catalogo.get(naMao);
    abrirPainel(null); motor.colocar(info, info);
    avisar('Clique na sala para colocar. R gira, Esc cancela.');
};

// ---------- Visual

const TIPOS = { hd: 'Rosto', hr: 'Cabelo', ha: 'Chapéu', he: 'Cabeça', ea: 'Óculos', fa: 'Máscara', ch: 'Camisa', cc: 'Casaco', cp: 'Estampa', ca: 'Colar', wa: 'Cinto', lg: 'Calça', sh: 'Sapato' };
// Abas e ordem do editor do Habbo.
const GRUPOS_VISUAL = [['Corpo', ['hd']], ['Cabeça', ['hr', 'ha', 'he', 'ea', 'fa']], ['Tronco', ['ch', 'cp', 'cc', 'ca']], ['Pernas', ['lg', 'sh', 'wa']], ['Guarda-roupa', []]];
// Uma peça de cada tipo serve de ícone na lateral.
const PECA_ICONE = { hr: 3012, ha: 3171, he: 3324, ea: 3168, fa: 3471, ch: 3030, cp: 3310, cc: 3280, ca: 3176, lg: 3116, sh: 3035, wa: 3080 };
const GENEROS = { M: ['Peças masculinas', 'hd-180-2.hr-100-61.ch-255-73'], F: ['Peças femininas', 'hd-600-10.hr-515-45.ch-630-66'] };

function atualizarCarregamentoVisual() {
    const grade = $('#pecas'), pendentes = grade.querySelectorAll('[aria-busy=true]').length;
    const aviso = $('#carregamento-visual'), total = grade.querySelectorAll('button[data-peca]').length;
    aviso.hidden = !pendentes;
    aviso.textContent = `Carregando peças… ${total - pendentes}/${total}`;
}
const OBRIGATORIAS = ['hd', 'ch', 'lg'];
// O rascunho só vira o visual da pessoa no botão Salvar, como no Habbo.
let grupoVisual = 0, aba = 'hd', genero = 'M', viradaPrevia = 2, rascunho = '';
const pecasDe = fig => new Map(figurino.analisar(fig).map(p => [p.tipo, p]));
const lerPecas = () => pecasDe(rascunho);

async function vestir(pecas) {
    const texto = [...pecas.values()].map(p => [p.tipo, p.id, ...p.cores].join('-')).join('.');
    rascunho = texto; $('#salvar-visual').disabled = texto === estado.figura;
    await figurino.carregar(texto);
    if (rascunho === texto) desenharPrevia();   // senão já trocou de novo enquanto baixava
}
function desenharCorpo(canvas, fig, dir) {
    const img = figurino.compor(fig, dir, { base: 'std' }), ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 80, 120);
    if (img) ctx.drawImage(img, -(TELA.x + 32 - 40), -(TELA.y - 108));
}
const desenharPrevia = () => desenharCorpo($('#previa'), rascunho, viradaPrevia);
const doTipo = t => figura.tipos[t].conjuntos.filter(c => c.livre && (c.genero === genero || c.genero === 'U'));
const paletaDe = t => figura.cores[figura.tipos[t].paleta].filter(c => c.livre);
const canais = c => Math.max(0, ...(c?.partes ?? []).map(p => p.cor));

function abrirVisual() {
    $('#nome').value = estado.nome; $('#lema').value = estado.lema;
    vestir(pecasDe(estado.figura));
    const g = figurino.conjunto('hd', lerPecas().get('hd')?.id)?.genero;
    if (GENEROS[g]) genero = g;
    listarRoupas();
}
function listarRoupas() {
    const botao = (titulo, ativo, onclick, ...dentro) => {
        const b = novo('button', { type: 'button', title: titulo, ariaLabel: titulo, onclick }, ...dentro);
        b.setAttribute('aria-pressed', ativo); return b;
    };
    const tipos = GRUPOS_VISUAL[grupoVisual][1], guardaRoupa = !tipos.length;
    $('#tipos').replaceChildren(...GRUPOS_VISUAL.map(([nome, t], i) => botao(nome, i === grupoVisual, () => { grupoVisual = i; aba = t[0] ?? aba; listarRoupas(); }, nome)));
    $('#subtipos').hidden = $('.visual-pecas').hidden = $('#cores').hidden = guardaRoupa; $('#guarda-roupa').hidden = !guardaRoupa;
    if (guardaRoupa) return renderizarGuardaRoupa();
    $('#subtipos').replaceChildren(...aba === 'hd'
        ? Object.entries(GENEROS).map(([g, [nome, fig]]) => {
            const b = botao(nome, g === genero, () => { genero = g; listarRoupas(); });
            figurino.carregar(fig).then(() => b.append(cabeca(figurino, fig)));
            return b;
        })
        : tipos.map(t => botao(TIPOS[t], t === aba, () => { aba = t; listarRoupas(); }, novo('img', { src: `/assets/previas/${PECA_ICONE[t]}.png`, alt: '' }))));
    preencher($('#pecas'), [...(OBRIGATORIAS.includes(aba) ? [] : [null]), ...doTipo(aba)], c => {
        const tipo = aba, titulo = c && `${TIPOS[tipo]} ${c.id}`;
        const b = !c ? novo('button', { title: `Sem ${TIPOS[tipo].toLowerCase()}`, ariaLabel: `Sem ${TIPOS[tipo].toLowerCase()}` }, iconePixel('nenhum')()) : tipo === 'hd'
            ? novo('button', { textContent: titulo, title: titulo, ariaLabel: titulo })
            : figurinha(`/assets/previas/${c.id}.png`, titulo);
        if (c) {
            b.dataset.peca = c.id;
            b.setAttribute('aria-busy', 'true');
            const concluir = () => { b.removeAttribute('aria-busy'); atualizarCarregamentoVisual(); };
            // v4.40: miniatura so quando a peca aparece na tela (antes
            // baixava/gerava centenas de uma vez e travava o editor).
            const gerar = () => {
                if (!window.IntersectionObserver) return previaDaPeca(tipo, c, b).finally(concluir);
                const obs = new IntersectionObserver(es => {
                    if (es.some(e => e.isIntersecting)) { obs.disconnect(); previaDaPeca(tipo, c, b).finally(concluir); }
                }, { rootMargin: '120px' });
                obs.observe(b);
            };
            if (tipo === 'hd') gerar();
            else {
                b.firstChild.onload = concluir;
                b.firstChild.onerror = () => { b.textContent = titulo; gerar(); };
                if (b.firstChild.complete && b.firstChild.naturalWidth) concluir();
            }
        }
        b.setAttribute('aria-pressed', (lerPecas().get(aba)?.id ?? null) === (c?.id ?? null));
        b.onclick = () => {
            const p = lerPecas(), antes = p.get(aba)?.cores ?? [], padrao = paletaDe(aba)[0].id;
            if (c) p.set(aba, { tipo: aba, id: c.id, cores: Array.from({ length: canais(c) }, (_, i) => antes[i] ?? padrao) }); else p.delete(aba);
            vestir(p); listarCores();
            $$('#pecas button').forEach(o => o.setAttribute('aria-pressed', o === b));
        };
        return b;
    });
    atualizarCarregamentoVisual(); listarCores();
}
function listarCores() {
    const p = lerPecas().get(aba), n = p ? canais(figurino.conjunto(aba, p.id)) : 0;
    $('#cores').replaceChildren(...Array.from({ length: n }, (_, i) => novo('div', {}, ...paletaDe(aba).map(c => {
        const b = novo('button', { title: `Cor #${c.hex}`, onclick: () => {
            const l = lerPecas(), q = l.get(aba);
            q.cores[i] = c.id; vestir(l);
            [...b.parentNode.children].forEach(o => o.setAttribute('aria-pressed', o === b));
        } });
        b.style.background = `#${c.hex}`; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', p.cores[i] === c.id);
        return b;
    }))));
}
$$('[data-virar]').forEach(b => { b.onclick = () => { viradaPrevia = (viradaPrevia + 8 + +b.dataset.virar) % 8; desenharPrevia(); }; });
$('#desfazer-visual').onclick = () => { vestir(pecasDe(estado.figura)); listarRoupas(); };
$('#limpar-visual').onclick = () => { vestir(new Map([...lerPecas()].filter(([t]) => OBRIGATORIAS.includes(t)))); listarRoupas(); };
$('#salvar-visual').onclick = async () => {
    const texto = rascunho;
    await figurino.carregar(texto);
    estado.figura = eu.figura = texto; salvar(); mostrarRosto();
    rede?.enviarAvatar({ figura: texto }, true);
    abrirPainel(null); avisar('Visual salvo.');
};
$('#sortear').onclick = () => {
    const um = l => l[Math.floor(Math.random() * l.length)];
    vestir(new Map(['hd', 'hr', 'ch', 'lg', 'sh', ...(Math.random() < .3 ? ['ha'] : []), ...(Math.random() < .3 ? ['cc'] : [])].map(t => {
        const c = um(doTipo(t));
        return [t, { tipo: t, id: c.id, cores: Array.from({ length: canais(c) }, () => um(paletaDe(t)).id) }];
    }))).then(listarRoupas);
};
$('#nome').onchange = e => {
    estado.nome = eu.nome = e.target.value = e.target.value.trim() || 'Visitante';
    salvar();
};
$('#lema').onchange = e => {
    estado.lema = eu.lema = e.target.value = e.target.value.trim();
    salvar();
    rede?.enviarAvatar({ lema: eu.lema }, true);
};
function renderizarGuardaRoupa() {
    $('#guarda-roupa').replaceChildren(...estado.guardaRoupa.map((fig, i) => {
        const boneco = novo('canvas', { width: 80, height: 120, ariaHidden: 'true' }), n = i + 1;
        if (fig) figurino.carregar(fig).then(() => desenharCorpo(boneco, fig, 2));
        return novo('div', { className: 'cabide' }, boneco,
            novo('button', { type: 'button', textContent: fig ? 'Trocar' : 'Guardar', title: fig ? `Trocar o visual ${n} por este` : `Guardar este visual no espaço ${n}`, onclick: () => {
                estado.guardaRoupa[i] = rascunho;
                jogos.avancar('estiloso', 1);
                salvar(); renderizarGuardaRoupa(); avisar(`Visual guardado no espaço ${n}.`);
            } }),
            novo('button', { type: 'button', textContent: 'Usar', title: `Vestir o visual ${n}`, disabled: !fig, onclick: () => vestir(pecasDe(fig)) }));
    }));
}

// ---------- Navegador de salas

const CATEGORIAS = ['Cinema', 'Bate-papo', 'Festas', 'Jogos', 'Casas', 'Construção e decoração', 'Outras'];
const categoriaDe = s => CATEGORIAS.includes(s.categoria) ? s.categoria : 'Outras';
let abaSalas = 'todos';
let estadoRedeSalas = { lotacao: {} };

async function atualizarEstadoSalas() {
    const [r, listaRede] = await Promise.all([
        pedir('/salas-estado').then(x => x.ok ? x.json() : null).catch(() => null),
        rede?.buscarSalasRede?.().catch(() => []) ?? [],
    ]);
    if (r) estadoRedeSalas = r;
    if (Array.isArray(listaRede)) {
        salasRedeCache = listaRede;
        // Sala publica editada pelo dono em outro aparelho: aplica
        // os moveis salvos na copia oficial, sem duplicar na lista.
        for (const remota of listaRede) {
            const publica = salasPublicas.find(x => x.id === remota.id);
            if (!publica || !Array.isArray(remota.moveis)) continue;
            const local = estado.publicasEditadas?.[publica.id]?.atualizadoEm || 0;
            if ((remota._atualizadoEm || 0) < local) continue;
            if (publica === salaAtualObj) continue;   // nao troca debaixo de quem esta dentro
            publica.moveis = arrumarSala({ moveis: JSON.parse(JSON.stringify(remota.moveis)) }).moveis;
        }
    }
}

// Desenho pequeno da planta, na cor do piso.
function miniatura(planta, cor) {
    const { piso } = new Sala({ planta, moveis: [] }, catalogo), L = 4;
    const casas = piso.flatMap((l, y) => l.map((h, x) => [x, y, h])).filter(c => c[2] !== null).sort((a, b) => a[0] + a[1] - b[0] - b[1])
        .map(([x, y, h]) => [(x - y) * L, (x + y) * L / 2 - h * L]);
    const xs = casas.map(c => c[0]), ys = casas.map(c => c[1]), x0 = Math.min(...xs) - L, y0 = Math.min(...ys) - L / 2;
    const c = novo('canvas', { width: Math.max(...xs) + L - x0, height: Math.max(...ys) + L / 2 + 3 - y0 }), ctx = c.getContext('2d');
    ctx.translate(-x0, -y0);
    const losango = (x, y) => { ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x, y - L / 2); ctx.lineTo(x + L, y); ctx.lineTo(x, y + L / 2); ctx.closePath(); };
    for (const [x, y] of casas) {
        ctx.fillStyle = cor; losango(x, y + 3); ctx.fill(); ctx.fillStyle = '#0006'; ctx.fill();
        ctx.fillStyle = cor; losango(x, y); ctx.fill(); ctx.strokeStyle = '#0002'; ctx.lineWidth = .5; ctx.stroke();
    }
    c.setAttribute('aria-hidden', true);
    return c;
}

const traco = (d, titulo = '') => { const i = novo('i', { className: 'traco', title: titulo, innerHTML: `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="${d}"/></svg>` }); return i; };
const TRACOS = {   // os mesmos desenhos de app-nativo/Tema.xaml
    pessoa: 'M5.5,5 A2.5,2.5 0 1 1 10.5,5 A2.5,2.5 0 1 1 5.5,5 M3,14 C3,8.5 13,8.5 13,14',
    estrela: 'M8,1.5 L10,6 L14.5,6.4 L11.1,9.4 L12.2,14 L8,11.5 L3.8,14 L4.9,9.4 L1.5,6.4 L6,6 Z',
    engrenagem: 'M12.83,6.71 L14.7,6.82 L14.7,9.18 L12.83,9.29 L12.33,10.5 L13.57,11.9 L11.9,13.57 L10.5,12.33 L9.29,12.83 L9.18,14.7 L6.82,14.7 L6.71,12.83 L5.5,12.33 L4.1,13.57 L2.43,11.9 L3.67,10.5 L3.17,9.29 L1.3,9.18 L1.3,6.82 L3.17,6.71 L3.67,5.5 L2.43,4.1 L4.1,2.43 L5.5,3.67 L6.71,3.17 L6.82,1.3 L9.18,1.3 L9.29,3.17 L10.5,3.67 L11.9,2.43 L13.57,4.1 L12.33,5.5 Z M5.8,8 A2.2,2.2 0 1 1 10.2,8 A2.2,2.2 0 1 1 5.8,8 Z',
    senha: 'M3.5,7 H12.5 V13.5 H3.5 Z M5.5,7 V4.5 A2.5,2.5 0 0 1 10.5,4.5 V7',
    campainha: 'M3,11.5 H13 C11,9.5 11.5,4 8,3 C4.5,4 5,9.5 3,11.5 Z M7,14 H9 M8,1.5 V3',
    invisivel: 'M1.5,8 C4,3.5 12,3.5 14.5,8 C12,12.5 4,12.5 1.5,8 Z M2.5,14 L13.5,2',
};
const minha = s => !s.publica && !s.remota;
const gente = s => estadoRedeSalas.lotacao?.[s.id] ?? (s === salaAtualObj ? 1 : 0);

function linhaDaSala(s) {
    const max = s.maxPessoas ?? 50, pessoas = gente(s), dono = s.publica ? 'Espaço público' : minha(s) ? 'Seu quarto' : `de ${s.donoNome || 'jogador'}`;
    const lotacao = novo('b', { title: `${pessoas}/${max} pessoas` }, traco(TRACOS.pessoa), `${pessoas}/${max}`);
    lotacao.style.color = pessoas >= max * .92 ? '#b3261e' : pessoas >= max * .5 ? '#8a5a00' : pessoas ? '#2c6e2f' : '#56666c';
    const acesso = TRACOS[s.acesso] ? traco(TRACOS[s.acesso], { senha: 'Com senha', campainha: 'Campainha', invisivel: 'Invisível' }[s.acesso]) : '';
    const abrir = novo('button', { className: 'entrar', title: [s.desc, (s.etiquetas ?? []).map(e => `#${e}`).join(' ')].filter(Boolean).join('\n'), onclick: () => solicitarEntrada(s) },
        miniatura(s.planta, s.piso.cor),
        novo('span', {}, novo('strong', {}, acesso, s.nome), novo('small', { textContent: s.categoria ? `${dono} · ${s.categoria}` : dono })), lotacao);
    const estrela = novo('button', { className: 'estrela', title: 'Favorito', onclick: () => { s.favorita = !s.favorita; if (minha(s)) salvar(); renderizarSalas(); } }, traco(TRACOS.estrela));
    estrela.setAttribute('aria-label', `Favorito: ${s.nome}`); estrela.setAttribute('aria-pressed', !!s.favorita);
    if (!minha(s)) return novo('div', { className: 'sala' }, abrir, estrela);
    const info = novo('button', { title: 'Configurar', onclick: () => abrirFicha(estado.salas.indexOf(s)) }, traco(TRACOS.engrenagem));
    info.setAttribute('aria-label', `Configurar ${s.nome}`);
    return novo('div', { className: 'sala' }, abrir, estrela, info);
}

function listarSalas() {
    atualizarEstadoSalas().then(() => { if (!$('#salas').hidden) renderizarSalas(); });
    renderizarSalas();
}
function renderizarSalas() {
    const texto = $('#busca-salas').value.trim(), tudo = texto ? acharSalas(todasSalas(), 'tudo', texto) : todasSalas();
    const destaqueCinema = s => s.id === 'pub-bilheteria' ? 0 : s.id === 'pub-cinema' ? 1 : 2;
    const lista = tudo.filter({ meus: minha, favoritos: s => s.favorita, publicos: s => s.publica }[abaSalas] ?? (() => true)).sort((a, b) => destaqueCinema(a) - destaqueCinema(b) || gente(b) - gente(a) || minha(b) - minha(a)); // v4.22: Bilheteria/Cinema no topo do site e do app
    $$('#abas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === abaSalas));
    $('#secoes').replaceChildren(...lista.map(linhaDaSala), ...(lista.length ? [] : [novo('p', { textContent: texto ? 'Nenhum quarto encontrado.'
        : { meus: 'Você ainda não tem quarto. Crie o primeiro.', favoritos: 'Clique na estrela de um quarto para guardá-lo aqui.' }[abaSalas] ?? 'Nenhum quarto encontrado.' })]));
}
$$('#abas button').forEach(b => { b.onclick = () => { abaSalas = b.dataset.aba; renderizarSalas(); }; });
$('#busca-salas').oninput = renderizarSalas;

// ---------- Criar e configurar sala

let naFicha = null, modelo;   // naFicha: sala em edição, ou null ao criar
const campos = $('#dados-sala').elements;
campos.categoria.append(...CATEGORIAS.map(c => new Option(c)));
campos.acesso.onchange = () => { $('#campo-senha').hidden = campos.acesso.value !== 'senha'; };

function abrirFicha(i = null) { naFicha = i === null ? null : estado.salas[i]; abrirPainel('ficha'); }
$('#criar').onclick = () => abrirFicha();
$('#configurar').onclick = () => { const i = estado.salas.indexOf(salaAtualObj); if (i >= 0) abrirFicha(i); };

function mostrarFicha() {
    const s = naFicha;
    $('#ficha h2').textContent = s ? 'Configurar sala' : 'Criar sala';
    $('#dados-sala > button').textContent = s ? 'Salvar' : 'Criar sala';
    $('#decorar').hidden = $('#excluir').hidden = !s; $('#modelos').hidden = !!s; $('#separada').hidden = true;
    $('#excluir').disabled = estado.salas.length < 2;
    campos.nome.value = s?.nome ?? ''; campos.desc.value = s?.desc ?? ''; campos.categoria.value = s ? categoriaDe(s) : CATEGORIAS[0]; campos.etiquetas.value = s?.etiquetas?.join(', ') ?? '';
    campos.acesso.value = s?.acesso ?? 'aberta'; campos.senha.value = s?.senha ?? ''; campos.maxPessoas.value = s?.maxPessoas ?? 50;
    $('#campo-senha').hidden = campos.acesso.value !== 'senha';
    const cc = { ...CHAT_PADRAO, ...s?.chatCfg };
    campos.chatAlcance.value = cc.alcance; campos.chatVelocidade.value = cc.velocidade; campos.chatLargura.value = cc.largura; campos.chatProtecao.value = cc.protecao;
    if (s) {
        $('[name=piso]').value = s.piso.cor; $('[name=parede]').value = s.parede.cor; $('[name=xadrez]').checked = s.piso.xadrez; $('[name=trama]').checked = !!s.parede.trama;
        $('[name=paredesOcultas]').checked = !!s.parede.oculta; $('[name=atravessar]').checked = !!s.atravessar;
        return;
    }
    const escolher = (planta, b) => { modelo = planta; marcar($('#modelos'), b); $('#separada').hidden = !SEPARADAS.includes(planta); };
    // Os modelos do Habbo primeiro, depois as plantas deste hotel.
    const plantas = Object.keys(PLANTAS).sort((a, b) => b.startsWith('modelo_') - a.startsWith('modelo_'));
    $('#modelos').replaceChildren(...plantas.map(k => {
        const b = novo('button', { type: 'button', title: PLANTAS[k].nome, onclick: () => escolher(k, b) }, miniatura(k, '#989865'), `${casasDa(k)} casas`);
        b.setAttribute('aria-label', `${PLANTAS[k].nome}, ${casasDa(k)} casas`);
        return b;
    }));
    escolher(plantas[0], $('#modelos').firstChild);
}

$('#dados-sala').onsubmit = e => {
    e.preventDefault();
    const nome = campos.nome.value.trim();
    if (!nome) return avisar('Dê um nome para a sala.');
    const dados = {
        nome, desc: campos.desc.value.trim(), categoria: campos.categoria.value,
        etiquetas: campos.etiquetas.value.split(',').map(t => t.trim()).filter(Boolean).slice(0, 2),
        acesso: campos.acesso.value, senha: campos.senha.value, maxPessoas: Math.max(10, Math.min(100, +campos.maxPessoas.value || 50)),
        chatCfg: {
            alcance: Math.max(4, Math.min(40, +campos.chatAlcance.value || 14)),
            velocidade: [3, 6, 12].includes(+campos.chatVelocidade.value) ? +campos.chatVelocidade.value : 6,
            largura: ['estreita', 'normal', 'larga'].includes(campos.chatLargura.value) ? campos.chatLargura.value : 'normal',
            protecao: ['baixa', 'media', 'alta'].includes(campos.chatProtecao.value) ? campos.chatProtecao.value : 'media',
        },
    };
    if (naFicha) {
        Object.assign(naFicha, dados); naFicha.id ??= crypto.randomUUID();
        mostrarTitulo(); salvar(); return abrirPainel('salas');
    }
    const nova = Object.assign(montar(nome, modelo, '#989865', '#bdbfce', []), dados, { id: crypto.randomUUID() });
    estado.salas.push(nova);
    abrirPainel(null); entrar(estado.salas.length - 1);
};
$('#excluir').onclick = () => {
    const s = naFicha, i = estado.salas.indexOf(s);
    if (!confirm(`Excluir "${s.nome}"? Os móveis dela voltam para o inventário.`)) return;
    s.moveis.forEach(devolver); contarNovos();
    estado.salas.splice(i, 1); rede.excluirSalaRede(s.id);
    if (s === salaAtualObj) entrar(0); else { if (i < estado.atual) estado.atual--; salvar(); }
    abrirPainel('salas');
};
$('#decorar').oninput = () => {
    naFicha.piso = { cor: $('[name=piso]').value, xadrez: $('[name=xadrez]').checked };
    naFicha.parede = { cor: $('[name=parede]').value, trama: $('[name=trama]').checked, oculta: $('[name=paredesOcultas]').checked };
    naFicha.atravessar = $('[name=atravessar]').checked;
    if (naFicha === salaAtualObj) {
        motor.pintarSala();
        rede?.enviarSalaOp('decorar', { decoracao: { piso: naFicha.piso, parede: naFicha.parede, atravessar: naFicha.atravessar } });
    }
    salvar();
};

const editorPlanta = ligarEditorPlanta({
    motor, novo, avisar,
    aplicarPlanta: novaPlanta => {
        const dados = salaAtualObj;
        if (!dados || !ehDonoSala()) return avisar('Não é possível editar a planta desta sala.');
        dados.planta = novaPlanta;
        const salaNova = new Sala(dados, catalogo);
        const mantidos = [];
        for (const m of dados.moveis) {
            if (m.lado) { mantidos.push(m); continue; }
            const z = salaNova.encaixe(catalogo.get(m.classe), m.x, m.y, m.dir, m);
            if (z !== null) { m.z = z; mantidos.push(m); }
            else if (!m.temporario) devolver(m);
        }
        dados.moveis = mantidos;
        rede?.enviarSalaOp('planta', { planta: novaPlanta, moveis: mantidos });
        contarNovos(); salvar(); entrar(dados);
        avisar('Planta aplicada!');
    },
});
$('#abrir-planta').onclick = () => {
    if (salaAtualObj?.publica) return avisar('Espaços públicos não podem ter a planta editada.');
    abrirPainel(null); editorPlanta.abrir();
};

// Esteiras (rollers): movem móveis e avatares parados a cada 2 s.
setInterval(() => {
    if (!motor.sala || motor.colocando) return;
    const { moveis, avatares } = passoEsteiras(motor.sala, motor.avatares, (x, y, a) => motor.ocupada(x, y, a));
    for (const { m, de } of moveis) motor.deslizar(m, de, 650, 0);
    for (const { a, de, para } of avatares) {
        const saiu = motor.sala.apoio(...de)?.movel;
        motor.levar(a, para, 650, 0);
        if (a === eu) wired.pisou(saiu, motor.sala.apoio(...para)?.movel, eu);
    }
    if (moveis.length) salvar();
}, 2000);

// Cancelar arraste do inventário caso solte fora da sala.
addEventListener('pointerup', e => {
    if (motor.colocando?.arrasto && e.target !== $('#cena')) { motor.cancelar(); abrirPainel('inventario'); }
});

// Campainha ao vivo
let campainhaAtual = null;
function mostrarCampainha(pedido) {
    campainhaAtual = pedido;
    $('#campainha p').textContent = `🔔 ${pedido.nome} está tocando a campainha!`;
    $('#campainha').hidden = false;
}
$$('[data-camp]').forEach(b => {
    b.onclick = async () => {
        const p = campainhaAtual; $('#campainha').hidden = true; campainhaAtual = null;
        if (!p) return;
        await pedir('/salas-acesso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'campainha_responder', id: p.id, aceitar: b.dataset.camp === 'aceitar' }) }).catch(() => {});
    };
});

// Visitantes sincronizados e interações entre avatares
function sincronizarVisitantes(pessoas, meuId) {
    if (!motor.sala) return;
    const ids = new Set(pessoas.filter(p => p.id !== meuId).map(p => p.id));
    motor.avatares = motor.avatares.filter(a => a.tipo !== 'visitante' || ids.has(a.idSessao));
    for (const p of pessoas) {
        if (p.id === meuId) continue;
        const ja = motor.avatares.find(a => a.idSessao === p.id);
        if (ja) { // v4.38 nome chega depois: etiqueta atualiza
            if (p.nome && ja.nome !== p.nome) ja.nome = p.nome;
            if (p.avatar?.figura && ja.figura !== p.avatar.figura) {
                ja.figura = p.avatar.figura; figurino.carregar(ja.figura);
            }
            if (p.avatar?.lema != null) ja.lema = p.avatar.lema;
            continue;
        }
        const av = p.avatar ?? {};
        const [px, py] = motor.sala.porta;
        const preferida = typeof av.x === 'number' && typeof av.y === 'number' && motor.sala.apoio(av.x, av.y) ? [av.x, av.y] : null;
        const casa = preferida ?? [[px + 1, py], [px + 2, py], [px + 1, py + 1], [px, py]].find(c => motor.sala.apoio(...c) && !motor.ocupada(...c)) ?? [px, py];
        const v = new Avatar(p.nome, av.figura || 'hd-180-10.hr-100-45.ch-255-92.lg-280-82.sh-305-62', casa[0], casa[1], av.dir ?? 2);
        v.tipo = 'visitante'; v.idSessao = p.id;
        v.lema = av.lema || ''; v.danca = av.danca || 0; v.noChao = !!av.noChao; v.dormindo = !!av.dormindo;
        v.handitem = av.handitem || 0; v.efeitoId = av.efeitoId || 0;
        motor.avatares.push(v); figurino.carregar(v.figura);
    }
}

function receberInteracao(ev) {
    if (ev.paraId !== chat.id) return;
    if (ev.tipo === 'respeitar') { estado.respeitos = (estado.respeitos ?? 0) + 1; salvar(); avisar(`${ev.deNome} respeitou você! (${estado.respeitos})`); }
    else if (ev.tipo === 'passar_item') { eu.handitem = ev.item; eu.bebendo = 0; avisar(`${ev.deNome} passou ${infoItemMao(ev.item)?.nome ?? 'um item'} para você.`); }
    else if (ev.tipo === 'acenar') avisar(`${ev.deNome} acenou para você.`);
    else if (ev.tipo === 'beijar') { eu.rosto = 'sml'; eu.rostoAte = motor.tempo + 4; avisar(`${ev.deNome} mandou um beijo!`); }
}

function abrirOutroAvatar(a) {
    if (a.tipo === 'pet') { abrirPainel('companheiros'); return companheiros.abrir('pets'); }
    const linhas = [
        ['Acenar', () => { agir('Acenar'); if (a.idSessao) chat.enviarInteracao('acenar', a.idSessao); }],
        ['Respeitar', () => { agir('Curtir'); if (a.idSessao) chat.enviarInteracao('respeitar', a.idSessao); jogos.avancar('sociavel', 1); avisar(`Você respeitou ${a.nome}!`); }],
        ['Beijar', () => { agir('Beijo'); if (a.idSessao) chat.enviarInteracao('beijar', a.idSessao); }],
        ['Trocar', () => { abrirPainel('economia'); economia.abrir('trocas', a.nome); }],
        ['Denunciar', () => { abrirPainel('comunidade'); social.abrirComunidade('moderacao', a.nome); }],
    ];
    if (a.idSessao) linhas.unshift(['Sussurrar', () => chat.escolher(a.idSessao)]);
    linhas.unshift(['Mensagem', () => { abrirPainel('comunidade'); social.abrirComunidade('mensagens', a.nome); }]);
    if (eu.handitem > 0) linhas.push(['Passar item', () => {
        const item = eu.handitem; eu.handitem = 0; a.handitem = item;
        if (a.idSessao) chat.enviarInteracao('passar_item', a.idSessao, item);
        avisar(`Você passou ${infoItemMao(item)?.nome ?? 'o item'} para ${a.nome}.`);
    }]);
    if (salaAtualObj && !salaAtualObj.publica && a.idSessao) {
        linhas.push(['Silenciar', () => { pedir('/moderacao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'silenciar', sala: salaAtualObj.id, alvo: a.nome, minutos: 5 }) }).catch(() => {}); avisar(`${a.nome} silenciado por 5m.`); abrirPainel(null); }]);
        linhas.push(['Expulsar', () => { pedir('/moderacao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'expulsar', sala: salaAtualObj.id, alvo: a.nome }) }).catch(() => {}); avisar(`${a.nome} expulso da sala.`); abrirPainel(null); }]);
    }
    abrirPainel('outro-avatar');
    desenharBalao($('#outro-avatar'), a, linhas); mostrarCartao(a);
}

// Uma linha do balão; escolhida a ação, o balão some e o cartão fica. Quem devolve true só troca de página.
let alvoBalao, balaoRecolhido = false, quadroBalao;
function desenharBalao(painel, a, linhas) {
    alvoBalao = a;
    painel.querySelector('h2').textContent = a.nome;
    painel.querySelector('.linhas').replaceChildren(...linhas.map(([texto, faz]) => novo('button', { type: 'button', textContent: texto, onclick: () => {
        const antes = painel.querySelector('.linhas').firstChild;
        if (faz() !== true && painel.querySelector('.linhas').firstChild === antes && !painel.hidden) abrirPainel(null);
    } })));
    const recolher = painel.querySelector('.recolher');
    const mostrar = () => { painel.classList.toggle('recolhido', balaoRecolhido); recolher.textContent = balaoRecolhido ? '▲' : '▼'; recolher.setAttribute('aria-label', balaoRecolhido ? 'Mostrar ações' : 'Recolher ações'); };
    recolher.onclick = () => { balaoRecolhido = !balaoRecolhido; mostrar(); };
    mostrar(); posicionarBalao();
}
// Acompanha o boneco pela sala, sem sair da janela.
function posicionarBalao() {
    cancelAnimationFrame(quadroBalao);
    const painel = BALOES.map(id => $(`#${id}`)).find(p => !p.hidden);
    if (!painel || !alvoBalao) return;
    if (!motor.avatares.includes(alvoBalao)) return abrirPainel(null);   // saiu do quarto
    const [wx, wy] = noMundo(alvoBalao.x, alvoBalao.y, alvoBalao.z), [x, y] = motor.paraTela(wx, wy - 108);
    painel.style.left = `${Math.round(Math.max(4, Math.min(x - painel.offsetWidth / 2, motor.largura - painel.offsetWidth - 4)))}px`;
    painel.style.top = `${Math.round(Math.max(4, Math.min(y - painel.offsetHeight - 9, motor.altura - painel.offsetHeight - 4)))}px`;
    quadroBalao = requestAnimationFrame(posicionarBalao);
}

function mostrarCartao(a) {
    const cartao = $('#cartao'), meu = a === eu, lema = cartao.querySelector('input'), corpo = cartao.querySelector('canvas');
    cartao.hidden = false; $('#movel').hidden = true;
    cartao.querySelector('h2').textContent = a.nome;
    corpo.getContext('2d').clearRect(0, 0, corpo.width, corpo.height);
    const figura = a.figura; if (figura) figurino.carregar(figura).then(() => {
        const img = figurino.compor(figura, 4, { base: 'std' });
        if (img && cartao.querySelector('h2').textContent === a.nome) { corpo.getContext('2d').imageSmoothingEnabled = false; corpo.getContext('2d').drawImage(img, 48, 48, 64, 104, 0, 0, 128, 208); }
    }).catch(() => {});
    lema.hidden = !meu; lema.value = eu.lema ?? '';
    const texto = cartao.querySelector('p'); texto.hidden = meu || !a.lema; texto.textContent = a.lema ?? '';
    const relacao = cartao.querySelector('.outro-relacao'); relacao.hidden = meu;
    relacao.replaceChildren(...['♥', '☺', '☠'].map(simb => {
        const b = novo('button', { type: 'button', textContent: simb, title: `Relação ${simb}`, onclick: () => { estado.relacoes[a.nome] = estado.relacoes[a.nome] === simb ? '' : simb; salvar(); mostrarCartao(a); } });
        b.setAttribute('aria-pressed', estado.relacoes[a.nome] === simb);
        return b;
    }));
}
$('#fechar-cartao').onclick = () => { $('#cartao').hidden = true; if (BALOES.some(id => !$(`#${id}`).hidden)) abrirPainel(null); };
$('#cartao input').onchange = e => { $('#lema').value = e.target.value; $('#lema').onchange({ target: $('#lema') }); };
$('#cartao input').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

// ---------- Fala e gestos

const chat = ligarChat({
    motor, eu, estado, wired, novo, avisar, abrirPainel, agir, recolherTudo,
    getSalaAtual: () => salaAtualObj,
    getToken: () => conta?.token || '',
    onPessoas: sincronizarVisitantes,
    onAvatar: ev => rede?.receberAvatar(ev),
    onSalaEvento: ev => ev.reforma ? reformar(ev.sala) : rede?.receberSalaEvento(ev),
    onWiredSync: ev => wired.receberSyncRede(ev),
    // Mudou no app nativo. A sala aberta aqui já recebe cada mudança por onSalaEvento.
    onContaMudou: ({ inventario, sala }) => {
        const minha = sala && estado.salas.find(s => s.id === sala.id && s !== salaAtualObj);
        if (minha) Object.assign(minha, sala);
        if (!inventario) return;
        estado.inventario = inventario; estado.pares = maiorPar(); contarNovos();
        if (!$('#inventario').hidden) listarInventario();
    },
    onTroca: ev => economia.receberTroca(ev),
    onCampainha: p => { mostrarCampainha(p); social.notificar('campainha', `${p.nome} tocou a campainha.`); },
    onInteracao: ev => { receberInteracao(ev); if (ev.paraId === chat.id) social.notificar('social', `${ev.deNome}: ${ev.tipo}`); },
    onDm: dm => social.receberDm(dm),
    onAmizade: ev => social.receberAmizade(ev),
    onModeracao: ev => social.receberModeracao(ev),
    onPresente: p => { guardar(estado.inventario, p.classe, 1); contarNovos(); salvar(); social.notificar('presente', `${p.de} enviou um presente: ${catalogo.get(p.classe)?.nome ?? p.classe}!`); avisar(`Você recebeu um presente de ${p.de}!`); },
    onFalaLocal: texto => { companheiros.processarFala(texto); jogos.avancar('comunicador', 1); },
});
const jogos = ligarJogos({
    motor, eu, estado, novo, avisar, salvar,
    getSalaAtual: () => salaAtualObj, entrarSala: solicitarEntrada, salasPublicas,
    notificar: (...a) => social.notificar(...a),
});
const camera = ligarCamera({
    motor, estado, novo, avisar, salvar,
    notificar: (...a) => social.notificar(...a), onFoto: () => jogos.avancar('fotografo', 1),
});
const economia = ligarEconomia({
    estado, catalogo, novo, avisar, salvar, contarNovos, icone,
    getChat: () => chat,
    notificar: (...a) => social.notificar(...a), onProgresso: (k, d) => jogos.avancar(k, d),
});
conta = ligarConta({
    getEstado: () => estado,
    novo, avisar,
    aplicarNome: nome => { estado.nome = eu.nome = $('#nome').value = nome; },
    aplicarEstadoConta: async daConta => {
        // Conta nova começa com as salas prontas, cada uma com um id só dela.
        const minhas = daConta.salas.filter(salaValida);
        const salas = minhas.length ? minhas : inicial().salas.map(s => ({ ...s, id: crypto.randomUUID() }));
        Object.assign(estado, daConta, { salas, atual: 0 });
        estado.salas.forEach(arrumarSala);
        aplicarPublicasEditadas();
        estado.pares = maiorPar();
        eu.nome = estado.nome; eu.figura = estado.figura; eu.lema = estado.lema || '';
        document.body.classList.remove('sem-conta'); $('#vista-hotel').hidden = true; abrirPainel(null);
        await figurino.carregar(eu.figura);
        mostrarRosto(); contarNovos(); social.atualizarBadgeNotif();
        entrar(0);
    },
});
rede = ligarRede({
    motor, eu, estado, catalogo, figurino,
    getSalaAtual: () => salaAtualObj, getChat: () => chat,
    avisar, salvar, contarNovos, devolver, wired,
});
const companheiros = ligarCompanheiros({
    motor, eu, estado, figurino, novo, avisar, salvar,
    // Com autor (bot/NPC) o balão sai sobre a cabeça dele e entra
    // no histórico com o nome dele; sem autor, recado do sistema.
    balao: (texto, autor) => autor
        ? chat.balao({ nome: autor.nome, de: autor.idSessao, texto })
        : chat.balao({ texto, modo: 'wired' }),
    getSalaAtual: () => salaAtualObj, onProgresso: (k, d) => jogos.avancar(k, d),
});
ligarRadio({ novo, avisar });
const social = ligarSocial({
    motor, eu, estado, figurino, novo, avisar, salvar, abrirPainel,
    entrarSala: solicitarEntrada, salasPublicas, getSalaAtual: () => salaAtualObj, chat,
    onProgresso: (k, d) => jogos.avancar(k, d),
    onAbrirTroca: nome => { abrirPainel('economia'); economia.abrir('trocas', nome); },
});
$('#logo').append(logo()); $('#logo').onclick = () => social.alternarVistaHotel();
porIcones();
function mostrarRosto() { $('#btn-eu').replaceChildren(cabeca(figurino, eu.figura)); }
$('#btn-sair').onclick = () => { if (!conta.contaAtual) return abrirPainel('conta'); if (confirm('Sair da conta?')) conta.sair(); };
$('#btn-procurar').onclick = () => { abrirPainel('comunidade'); $('.com-corpo input')?.focus(); };
$('#btn-agentes').onclick = () => { abrirPainel(null); $('#cartao').hidden = true; $('#agentes-barra button')?.click(); };   // o painel é da ponte-mobile.js
$('#ver-hotel').onclick = () => social.abrirVistaHotel();
social.atualizarBadgeNotif();
function alternarGestos() {
    if ($('#gestos').hidden) motor.selecionar(null);
    abrirPainel($('#gestos').hidden ? 'gestos' : null);
}

let paginaGestos = '';
function mostrarGestos() { paginaGestos = ''; desenharGestos(); mostrarCartao(eu); $('#gestos .linhas button').focus({ preventScroll: true }); }
const levantarOuSentar = () => eu.noChao || ['sit', 'lay'].includes(eu.base) ? 'Levantar' : 'Sentar';
const gestoDe = g => [g, () => agir(g)];
const DANCAS = [0, 1, 2, 3, 4].map(n => [n ? `Dança ${n}` : 'Parar de dançar', () => agir('Dançar', n)]);
const itensWired = () => wired.itensMenuContexto('avatar').map(item => [item.rotulo, () => wired.clicarMenuContexto(item)]);
function desenharGestos() {
    const pagina = p => () => { paginaGestos = p; desenharGestos(); return true; };
    const paginas = {
        'Dançar': DANCAS,
        'Expressões': [eu.dormindo ? 'Acordar' : 'Dormir', 'Beijo', 'Rir', 'Curtir', 'Pular'].map(gestoDe),
        'Placas': PLACAS.map((p, i) => [`${i} · ${p}`, () => agir('Placa', i)]),
    };
    desenharBalao($('#gestos'), eu, paginaGestos ? [...paginas[paginaGestos], ['◂ Voltar', pagina('')]] : [
        ...Object.keys(paginas).map(p => [`${p} ▸`, pagina(p)]),
        ['Visual', () => abrirPainel('roupas')],
        ...(eu.handitem > 0 ? [['Beber ou usar', () => { eu.bebendo = 2; }], ['Largar item', () => { eu.handitem = 0; eu.bebendo = 0; }]] : []),
        gestoDe('Acenar'), gestoDe(levantarOuSentar()), ...itensWired(), ['Centralizar', enquadrar],
    ]);
}
// O menu do botão Ações da barra.
function mostrarAcoes() {
    const linha = ([texto, faz]) => novo('button', { type: 'button', textContent: texto, onclick: () => { abrirPainel(null); faz(); } });
    const [expressao, ...resto] = [eu.dormindo ? 'Acordar' : 'Dormir', 'Beijo', 'Rir', 'Curtir', 'Pular'];
    $('#acoes-boneco').replaceChildren(...['Acenar', levantarOuSentar(), expressao, ...resto].map(gestoDe).map(linha),
        novo('details', {}, novo('summary', {}, 'Dançar'), ...DANCAS.map(linha)), ...itensWired().map(linha), linha(['Centralizar câmera', enquadrar]));
}

function agir(gesto, n) {
    if (!$('#gestos').hidden) abrirPainel(null);
    if (gesto === 'Planta') return $('#abrir-planta').click();
    if (viajando || eu.de || eu.caminho.length) return avisar('Espere o avatar parar.');
    if (gesto === 'Placa' && eu.base === 'lay') return avisar('Sente-se ou levante-se para mostrar uma placa.');
    const emPe = eu.base === 'std' && !eu.noChao;
    if (['Sentar', 'Dançar', 'Pular'].includes(gesto) && !emPe) return avisar('Levante-se primeiro.');
    if (gesto === 'Dormir' && eu.dormindo) gesto = 'Acordar';
    if (gesto === 'Levantar' && !eu.noChao) {
        if (emPe) return;
        const saidas = motor.sala.lugar(...eu.casa).flatMap(([x, y]) => vizinhas({ x, y }));
        if (wired.congelado || !saidas.some(c => motor.sala.apoio(...c)?.base === 'std' && motor.andar(eu, ...c))) return avisar('Não dá para levantar aqui.');
    }
    eu.dormindo = gesto === 'Dormir';
    eu.gesto = null; eu.aceno = 0;
    if (gesto === 'Acenar') eu.aceno = 2;
    else if (gesto === 'Dançar') eu.danca = n ?? (eu.danca + 1) % (dancas.length + 1);
    else if (gesto === 'Sentar') { eu.noChao = true; eu.danca = 0; }
    else if (gesto === 'Levantar') eu.levantar();
    else if (eu.dormindo) { eu.danca = 0; eu.fala = 0; }
    else if (gesto !== 'Acordar') {
        eu.gesto = gesto; eu.placa = n;
        eu.restante = gesto === 'Pular' ? 1 : gesto === 'Placa' ? 5 : 2;
        eu.danca = 0;
    }
    if (gesto !== 'Dançar' || eu.danca) wired.disparar({ tipo: 'acao', acao: GESTOS.indexOf(gesto), danca: eu.danca });
    rede?.enviarAvatar({}, true);
}

const integrado = parent !== window && (() => {
    try { return parent.document.getElementById('hotelFrame')?.contentWindow === window && !!parent.contatosHotel; }
    catch { return false; }
})();
window.equipeHotel = () => integrado ? parent.contatosHotel() : [];
if (integrado) {
    $('#quadro').onclick = () => parent.go('tarefas');
    $('#fila-global').onclick = () => parent.go('agentes');
    $('#livre').onclick = () => {
        const id = salaAtualObj.id;
        if (parent.saldoQuarto(id) == null && !confirm('Usar a cota dos agentes para criar e executar até 10 ideias neste quarto?')) return;
        parent.alternarQuarto(id);
        atualizarEquipe();
        if (parent.saldoQuarto(id) == null && (!parent.equipeAtiva().length || parent.equipeAtiva().some(a=>a.filaPausada))) avisar('Configure um provedor com chave e retome as filas pausadas.');
    };
    $('#debater').onclick = async () => {
        const pauta = prompt('Qual é a pauta da reunião?')?.trim();
        if (!pauta) return;
        if (window.agentesQuarto) return window.agentesQuarto.reuniao(pauta);
        const lista = window.equipeHotel();
        try {
            await parent.reuniaoAoVivo(pauta,lista.map(a=>a.id),(id,texto)=>
                chat.balao({modo:'wired',texto:lista.find(a=>a.id===id).nome+' · '+texto}));
        } catch(e) { avisar(e.message); }
    };
    if (!window.agentesQuarto) addEventListener('message', async ev => {
        if (ev.source !== parent || ev.origin !== location.origin || !salaAtualObj) return;
        const {tipo,id,texto,agente} = ev.data || {};
        if (!['hotel-quarto-contexto','hotel-quarto-executar'].includes(tipo)) return;
        const contexto = tipo === 'hotel-quarto-contexto';
        const sala = salaAtualObj.id, mandar = corpo => pedir('/construir',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({sala,agente,...corpo})}).then(r=>r.ok ? r.json() : null).catch(()=>null);
        let r = await mandar({resposta:contexto ? undefined : texto});
        while (r?.obra) r = await mandar({obra:r.obra});   // uma ação por vez, no ritmo do servidor
        parent.postMessage({id,ok:!!r,tipo:contexto?'hotel-quarto-contexto-resposta':'hotel-quarto-resultado',
            contexto:r?.contexto, fala:r?.fala, resultado:r?.retorno || (!r ? 'Falha ao acessar o quarto.' : '')},location.origin);
    });
    setInterval(atualizarEquipe,2000);
}
let ultimaBarra, primeiraVaga = 0, online = new Set();
async function atualizarOnline(){
    if (!integrado || !conta.contaAtual) return;
    const dados = await pedir('/amizade').then(r=>r.ok ? r.json() : null).catch(()=>null);
    if (dados?.amigos) online = new Set(dados.amigos.filter(a=>a.online).map(a=>a.nome));
    atualizarEquipe();
}
window.amigoOnline = nome => online.has(nome) || motor.avatares.some(v=>v.nome === nome);
setInterval(atualizarOnline,20000);
addEventListener('resize',()=>{ if (integrado) atualizarEquipe(); });
function atualizarEquipe(){
    if (!salaAtualObj) return;
    $('#atalhos-equipe').hidden = !!parent.guestSession;
    const saldo = parent.saldoQuarto(salaAtualObj.id);
    $('#livre').textContent = saldo == null ? 'Liberdade' : 'Parar · saldo '+saldo;
    $('#livre').disabled = !ehDonoSala();
    const amigos = (estado.amigos || []).filter(a=>window.amigoOnline(a.nome));
    // v4.07: agente cadastrado que tambem e amigo online nao duplica
    // na barra (mesmo nome, uma vaga so; fica a do agente).
    const equipeBarra = window.equipeHotel();
    const nomesEquipe = new Set(equipeBarra.map(a =>
        String(a.nome || '').trim().toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
    const pessoas = [...amigos.filter(a => !nomesEquipe.has(
        String(a.nome || '').trim().toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, ''))),
      ...equipeBarra];
    const vagas = Math.max(0,Math.min(3,Math.floor((innerWidth-850)/112)));
    primeiraVaga = Math.max(0,Math.min(primeiraVaga,pessoas.length-vagas));
    const assinatura = JSON.stringify([pessoas,vagas,primeiraVaga]);
    if (assinatura === ultimaBarra) return;
    ultimaBarra = assinatura;
    const barra = $('#vagas');
    barra.replaceChildren();
    if (!vagas) return;
    const seta = (passo,disabled) => novo('button',{type:'button',disabled,
        title:passo<0?'Amigos anteriores':'Próximos amigos',onclick:()=>{ primeiraVaga+=passo; atualizarEquipe(); }},passo<0?'◀':'▶');
    barra.append(seta(-1,!primeiraVaga));
    for (let i=0;i<vagas;i++){
        const p = pessoas[primeiraVaga+i], nome = p?.nome || 'Procurar amigos';
        const vaga = novo('button',{className:'vaga',type:'button',title:nome,onclick:()=>{
            if (p?.funcao) return parent.abrirMensageiro(p.id);
            abrirPainel('comunidade');
            social.abrirComunidade(p ? 'mensagens' : 'amigos',p?.nome);
        }},novo('span',{},nome));
        if (p?.figura) figurino.carregar(p.figura).then(()=>vaga.prepend(cabeca(figurino,p.figura))).catch(()=>{});
        barra.append(vaga);
    }
    barra.append(seta(1,primeiraVaga+vagas>=pessoas.length));
}
if (!await conta.restaurarSessao()) { social.abrirVistaHotel(); abrirPainel('conta'); }
