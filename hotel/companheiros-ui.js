// Painel e rotinas autônomas de Bots (falas, passeio, garçom) e Mascotes (cuidados, carinhos 3x/dia e treinamento).
import { Avatar } from './motor/motor.js';
import {
    COMANDOS_PET, ESPECIES, MAX_CARINHOS_DIA, acariciarPet, alimentarPet,
    criarBot, criarMascote, decaimentoPet, proximaFalaBot, respostaGarcom, treinarPet, xpParaNivelPet,
} from './motor/companheiros.js';

const FIGURA_BOT_PADRAO = 'hd-180-10.hr-100-45.ch-215-66.lg-280-110.sh-305-62';

export function ligarCompanheiros({ motor, eu, estado, figurino, novo, avisar, balao, salvar, getSalaAtual, onProgresso }) {
    const painel = document.querySelector('#companheiros');
    const corpo = painel.querySelector('.comp-corpo');
    const abas = [...painel.querySelectorAll('.abas button')];
    let aba = 'bots';
    let ultimoCiclo = Date.now();
    const proxFala = new WeakMap();

    function casaLivre() {
        const s = motor.sala, [px, py] = s.porta;
        for (const [dx, dy] of [[2, 1], [3, 1], [2, 2], [1, 1], [3, 2]]) {
            const c = [px + dx, py + dy];
            if (s.apoio(...c) && !motor.ocupada(...c)) return c;
        }
        for (let y = 0; y < s.fundo; y++) for (let x = 0; x < s.largura; x++) if (s.apoio(x, y) && !motor.ocupada(x, y)) return [x, y];
        return [px, py];
    }

    function garantirAvatar(reg, tipo) {
        let a = motor.avatares.find(x => x.tipo === tipo && x.nome.toLowerCase() === reg.nome.toLowerCase());
        if (!a) {
            const c = reg.x != null && motor.sala.apoio(reg.x, reg.y) && !motor.ocupada(reg.x, reg.y) ? [reg.x, reg.y] : casaLivre();
            a = new Avatar(reg.nome, reg.figura || FIGURA_BOT_PADRAO, c[0], c[1], reg.dir ?? 2);
            a.tipo = tipo;
            motor.avatares.push(a);
            if (tipo === 'bot') figurino.carregar(a.figura);
        }
        if (tipo === 'bot') {
            // Identidade do NPC para o balão sair sobre a cabeça dele.
            a.idSessao ??= 'npc-' + reg.nome.toLowerCase();
            a.funcao = reg.funcao || 'normal';
            a.posto = reg.posto || [reg.x ?? a.casa[0], reg.y ?? a.casa[1]];
        }
        if (tipo === 'pet') { a.especie = reg.especie; a.corPet = reg.cor; }
        return a;
    }

    function aplicarAcaoPet(pet, acao) {
        const a = garantirAvatar(pet, 'pet');
        a.dormindo = false; a.noChao = false; a.gesto = null; a.danca = 0;
        if (acao === 'sentar') a.noChao = true;
        else if (acao === 'deitar') a.noChao = true;
        else if (acao === 'dormir') a.dormindo = true;
        else if (acao === 'pular') { a.gesto = 'Pular'; a.restante = 1; }
        else if (acao === 'dancar') a.danca = 1;
        else if (acao === 'girar') a.dir = (a.dir + 2) % 8;
        else if (acao === 'vir') {
            const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [eu.casa[0] + dx, eu.casa[1] + dy]).find(c => motor.sala.apoio(...c) && !motor.ocupada(...c, a));
            if (adj) motor.andar(a, ...adj);
        }
    }

    function renderizarBots() {
        const sala = getSalaAtual();
        if (!sala) return;
        const nomeIn = novo('input', { placeholder: 'Nome do Bot', maxLength: 18, required: true });
        const funcSel = novo('select', {}, new Option('Normal', 'normal'), new Option('Garçom (serve pedidos no chat)', 'garcom'), new Option('Guia', 'guia'));
        const falasIn = novo('textarea', { rows: 3, placeholder: 'Uma fala por linha' });
        const intIn = novo('input', { type: 'number', min: 4, max: 120, value: 14, style: 'width:68px' });
        const passCb = novo('input', { type: 'checkbox', checked: true });
        const form = novo('form', { className: 'grupo-form' },
            nomeIn, funcSel, falasIn,
            novo('div', { className: 'lado' }, novo('label', {}, 'Intervalo (s) ', intIn), novo('label', {}, passCb, ' Passear')),
            novo('button', { type: 'submit', textContent: 'Adicionar Bot' }),
        );
        form.onsubmit = e => {
            e.preventDefault();
            const c = casaLivre();
            const b = criarBot({ nome: nomeIn.value, figura: eu.figura, funcao: funcSel.value, falas: falasIn.value, intervalo: intIn.value, passear: passCb.checked, x: c[0], y: c[1] });
            sala.bots ??= []; sala.bots.push(b);
            garantirAvatar(b, 'bot');
            salvar(); avisar(`Bot "${b.nome}" adicionado!`); renderizarBots();
        };
        const itens = (sala.bots ?? []).map((b, i) => novo('div', { className: 'com-item' },
            novo('div', { style: 'flex:1;min-width:0' }, novo('strong', { textContent: `${b.nome} (${b.funcao || 'normal'})` }), novo('small', { textContent: `${(b.falas ?? []).length} fala(s) · ${b.intervalo ?? 14}s` })),
            novo('button', { type: 'button', textContent: 'Remover', onclick: () => {
                sala.bots.splice(i, 1);
                motor.avatares = motor.avatares.filter(a => !(a.tipo === 'bot' && a.nome === b.nome));
                salvar(); renderizarBots();
            } }),
        ));
        corpo.replaceChildren(novo('h3', { textContent: 'Novo Bot na sala' }), form, novo('h3', { textContent: 'Bots neste quarto' }), ...(itens.length ? itens : [novo('p', { className: 'vazio-txt', textContent: 'Nenhum bot configurado.' })]));
    }

    function barra(rotulo, valor, cor) {
        const b = novo('div', { className: 'pet-barra' }, novo('span', { style: `width:${Math.max(0, Math.min(100, valor))}%;background:${cor}` }));
        return novo('div', { className: 'pet-stat' }, novo('small', { textContent: `${rotulo}: ${valor}%` }), b);
    }

    function renderizarPets() {
        const sala = getSalaAtual();
        if (!sala) return;
        const nomeIn = novo('input', { placeholder: 'Nome do mascote', maxLength: 18, required: true });
        const espSel = novo('select', {}, ...ESPECIES.map(e => new Option(e.nome, e.id)));
        const corIn = novo('input', { type: 'color', value: ESPECIES[0].cor });
        espSel.onchange = () => { corIn.value = ESPECIES.find(e => e.id === espSel.value)?.cor ?? '#c58b4e'; };
        const form = novo('form', { className: 'grupo-form' },
            nomeIn, novo('div', { className: 'lado' }, espSel, corIn, novo('button', { type: 'submit', textContent: 'Adotar' })),
        );
        form.onsubmit = e => {
            e.preventDefault();
            const c = casaLivre();
            const p = criarMascote({ nome: nomeIn.value, especie: espSel.value, cor: corIn.value, x: c[0], y: c[1] });
            sala.mascotes ??= []; sala.mascotes.push(p);
            garantirAvatar(p, 'pet');
            salvar(); avisar(`${p.nome} foi adotado!`); renderizarPets();
        };
        const itens = (sala.mascotes ?? []).map((p, i) => {
            const cmds = COMANDOS_PET.filter(c => c.nivel <= (p.nivel ?? 1)).slice(0, 6);
            return novo('div', { className: 'pet-card' },
                novo('div', { className: 'pet-head' },
                    novo('strong', { textContent: `${p.nome} · ${p.especie} Nv ${p.nivel ?? 1}` }),
                    novo('small', { textContent: `XP ${p.xp ?? 0}/${xpParaNivelPet(p.nivel ?? 1)}` }),
                ),
                barra('Fome', p.fome ?? 80, '#d48c19'),
                barra('Energia', p.energia ?? 80, '#3c8dc5'),
                barra('Felicidade', p.felicidade ?? 80, '#3f9a35'),
                novo('div', { className: 'acoes' },
                    novo('button', { type: 'button', textContent: `Carinho (${MAX_CARINHOS_DIA - (p.carinhosDia ?? 0)})`, onclick: () => {
                        const r = acariciarPet(p);
                        if (!r.ok) return avisar('Você já deu os 3 carinhos de hoje.');
                        onProgresso?.('treinador', 1); salvar();
                        avisar(`${p.nome} adorou!${r.subiuNivel ? ` Subiu para Nv ${p.nivel}!` : ''}`);
                        renderizarPets();
                    } }),
                    novo('button', { type: 'button', textContent: 'Alimentar', onclick: () => {
                        alimentarPet(p); onProgresso?.('treinador', 1); salvar();
                        avisar(`${p.nome} comeu e recuperou energia.`); renderizarPets();
                    } }),
                    novo('button', { type: 'button', textContent: 'Soltar', onclick: () => {
                        sala.mascotes.splice(i, 1);
                        motor.avatares = motor.avatares.filter(a => !(a.tipo === 'pet' && a.nome === p.nome));
                        salvar(); renderizarPets();
                    } }),
                ),
                novo('div', { className: 'pet-cmds' }, ...cmds.map(c => novo('button', { type: 'button', textContent: c.rotulo, onclick: () => {
                    const r = treinarPet(p, c.cmd);
                    if (!r?.ok) return avisar(`${p.nome} está sem energia ou nível insuficiente.`);
                    aplicarAcaoPet(p, r.acao); onProgresso?.('treinador', 1); salvar();
                    balao(`${p.nome}: ${r.som}${r.subiuNivel ? ` (Nv ${r.nivel}!)` : ''}`);
                    renderizarPets();
                } }))),
            );
        });
        corpo.replaceChildren(novo('h3', { textContent: 'Adotar mascote' }), form, novo('h3', { textContent: 'Mascotes neste quarto' }), ...(itens.length ? itens : [novo('p', { className: 'vazio-txt', textContent: 'Nenhum mascote aqui ainda.' })]));
    }

    function processarFala(texto) {
        const sala = getSalaAtual();
        if (!sala) return;
        // Atendentes da bilheteria respondem no chat do hotel: vêm
        // até a frente do cliente atrás do balcão e orientam, sem
        // cobrar nada (bilhete é simulado).
        if (sala.id === 'pub-bilheteria' &&
            /\b(bilhete|ingresso|filme|sessao|vip|pipoca|preco|quanto|comprar|vender|atendente|bilheteria)\b/i
                .test(texto.normalize('NFD').replace(/\p{M}/gu, ''))) {
            const b = (sala.bots ?? []).find(x => x.funcao === 'bilheteria');
            if (b) {
                const a = garantirAvatar(b, 'bot');
                a.atendendoAte = Date.now() + 12000;
                const x = Math.max(3, Math.min(20, eu.casa[0] - (eu.casa[0] % 2)));
                if (motor.sala.apoio(x, 3) && !motor.ocupada(x, 3, a)) motor.andar(a, x, 3);
                a.dir = 4;
                balao('Oi! Escolha o filme num cartaz da parede e clique no balcão que eu te entrego o bilhete simulado, sem cobrança. A área VIP fica aqui do lado direito.', a);
            }
        }
        for (const b of sala.bots ?? []) {
            if (b.funcao !== 'garcom') continue;
            const r = respostaGarcom(texto);
            if (r) { eu.handitem = r.itemId; eu.bebendo = 1.6; balao(r.resposta, garantirAvatar(b, 'bot')); break; }
        }
        for (const p of sala.mascotes ?? []) {
            if (!texto.toLowerCase().includes(p.nome.toLowerCase())) continue;
            const r = treinarPet(p, texto);
            if (r?.ok) {
                aplicarAcaoPet(p, r.acao); onProgresso?.('treinador', 1); salvar();
                balao(`${p.nome}: ${r.som}${r.subiuNivel ? ` (Nv ${r.nivel}!)` : ''}`);
            } else if (r?.motivo === 'nivel') avisar(`${p.nome} precisa estar no nível ${r.exige} para aprender isso.`);
        }
    }

    // Loop autônomo: falas/passeio de bots e decaimento suave de mascotes.
    setInterval(() => {
        const sala = getSalaAtual();
        if (!sala || !motor.sala) return;
        const agora = Date.now(), min = (agora - ultimoCiclo) / 60000;
        ultimoCiclo = agora;
        for (const b of sala.bots ?? []) {
            const a = garantirAvatar(b, 'bot');
            if ((proxFala.get(b) ?? 0) <= agora) {
                proxFala.set(b, agora + (b.intervalo ?? 14) * 1000);
                const f = proximaFalaBot(b);
                if (f) balao(f, a);
                // Agente de IA tem a rotina dele (ponte-mobile.js).
                if (b.funcao === 'catraca') {
                    if ((a.atendendoAte ?? 0) > agora) a.dir = 6;
                    else if (!a.de && !a.caminho.length && a.posto &&
                             (a.casa[0] !== a.posto[0] || a.casa[1] !== a.posto[1]) &&
                             motor.sala.apoio(...a.posto) && !motor.ocupada(...a.posto, a))
                        motor.andar(a, ...a.posto);
                } else if (b.funcao === 'bilheteria') {
                    // Atendente anda atrás do balcão entre as cabines e
                    // volta ao posto; atendendo, fica de frente p/ fila.
                    if ((a.atendendoAte ?? 0) > agora) a.dir = 4;
                    else if (!a.de && !a.caminho.length) {
                        const alvoX = Math.max(3, Math.min(20,
                            (a.posto?.[0] ?? a.casa[0]) + Math.floor(Math.random() * 5) - 2));
                        if (motor.sala.apoio(alvoX, 3) && !motor.ocupada(alvoX, 3, a))
                            motor.andar(a, alvoX, 3);
                    }
                } else if (b.passear !== false && !a.agenteId && !a.de && !a.caminho.length && !a.seguindo) {
                    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
                    const c = [a.casa[0] + dx, a.casa[1] + dy];
                    if (motor.sala.apoio(...c) && !motor.ocupada(...c, a)) motor.andar(a, ...c);
                }
            }
        }
        for (const p of sala.mascotes ?? []) {
            const a = garantirAvatar(p, 'pet');
            decaimentoPet(p, min * .5);
            if ((p.fome ?? 80) < 35) {
                const tigela = motor.sala.dados.moveis.find(m => /petfood|waterbowl/i.test(m.classe));
                if (tigela && !a.de && !a.caminho.length) {
                    motor.andar(a, tigela.x, tigela.y);
                    alimentarPet(p, 25);
                }
            }
        }
    }, 4000);

    function renderizar() {
        abas.forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
        if (aba === 'pets') renderizarPets(); else renderizarBots();
    }
    abas.forEach(b => { b.onclick = () => { aba = b.dataset.aba; renderizar(); }; });

    return {
        abrir(qual) { if (qual) aba = qual; renderizar(); },
        processarFala,
    };
}
