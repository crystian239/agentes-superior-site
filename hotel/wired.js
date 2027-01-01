// WIRED na página: relógios, execução dos efeitos e a janela de cada peça. As regras ficam em motor/wired.js.
import { pedir } from './conta-ui.js';
import { Mobi } from './motor/mobi.js';
import { Avatar } from './motor/motor.js';
import { DIRS, EQUIPES, acionar, acharVariavel, alvosDe, calcularNivel, cfg, cofreUsuario, ehWired, faltaPara, fisica, hojeStr, itensNoBau, mobisDe, montarPlacar, operar, pecaDe, pedeHabbo, planejar, preencherTexto, resolverVariavel, semHabbo, usuariosDe, variaveis } from './motor/wired.js';
import { criarTelaWired } from './wired-tela.js';

const RELOGIO = /^(bb|fball|es)_counter$|^wf_(game_)?upcounter\d$|^fball_c26_/, PLACAR = /^(?:bb|es|fball)_score_([rgby])$/, PLACA = /^wf_(pressure|ring|arrow)plate/;
const BLOB = /^wf_blob/, ESPECIAL = /^wf_(storage_coins|storage_furni|ui_|contract_|label$)/;
const MEDIDOR = /^wf_teammeter([1-4])$/, PISO_TIME = /^wf_teamcolor(tile|quarter)$/, HIGHSCORE = /^highscore_([a-z]+)(?:\*(\d+))?$/;
const EQUIPE_MEDIDOR = { 1: 4, 2: 3, 3: 1, 4: 2 };
export const ehRelogio = m => RELOGIO.test(m.classe);
const sobe = m => /up/.test(m.classe), deJogo = m => !/^wf_upcounter/.test(m.classe), TEMPOS = [30, 60, 120, 180, 300, 600];
const MAX_MOBIS = 5, MAX_TEMPORARIOS = 50, MAX_POR_SEGUNDO = 200;
const FIGURA_BOT = 'hd-180-10.hr-100-45.ch-215-66.lg-280-110.sh-305-62';
const MOEDA_NOME = { creditos: 'créditos', duckets: 'duckets', diamantes: 'diamantes' };

export function ligarWired({ motor, eu, estado, novo, icone, salvar, avisar, balao, entrar, teleportar, viajando, premiar, abrirPainel, onSyncRede }) {
    const janela = document.querySelector('#wired'), form = janela.querySelector('form');
    let alarmes = new WeakMap(), vezes = new WeakMap(), zerado = 0, placar = [0, 0, 0, 0, 0], equipe = 0, congelado = null, gastos = 0, deSaida = false, inicioDoSegundo = 0, antes = performance.now(), salvarDepois = null;
    let efeitoTimer = null;
    const transacoes = new Map();
    const registros = [];
    const canalRede = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('aurora-wired-rede') : null;

    const mudar = (m, novo) => { m.estado = novo; m.desde = motor.tempo; };
    // O estado das caixas não muda o desenho, só toca a animação de ativada.
    const piscar = m => mudar(m, m.estado ? 0 : 1);
    // Um Wired pode mexer na sala vinte vezes por segundo: grava no máximo três.
    const guardar = () => { salvarDepois ??= setTimeout(() => { salvarDepois = null; salvar(); }, 300); };
    // Quem está andando confere o caminho a cada casa; reacomodar agora só o faria parar.
    const acomodar = () => { if (!eu.de && !eu.caminho.length) motor.assentar(); };
    function estadoMudou(m) { acomodar(); guardar(); disparar({ tipo: 'estado', mobi: m }); }

    const mundo = () => {
        equipe = eu.equipe ?? 0;   // o portão dos jogos também troca o time
        return {
            sala: motor.sala, moveis: motor.sala.dados.moveis, salas: estado.salas, eu, usuarios: motor.avatares, nome: estado.nome, equipe, placar, pessoas: motor.avatares.length,
            agora: new Date(), desde: (performance.now() - zerado) / 1000, ocupada: (x, y) => motor.ocupada(x, y), direcoes: classe => motor.visual(classe)?.direcoes ?? [0],
            cameraControlada: tela.cameraControlada, uiAberta: tela.uiAberta,
            grupos: estado.grupos, grupoSala: motor.sala.dados.grupo || motor.sala.dados.nome,
            emblemas: estado.emblemas, efeitosUsuario: estado.efeitos, moedas: estado.moedas, conquistas: estado.conquistas,
        };
    };

    const tela = criarTelaWired({ motor, eu, novo, disparar, mundo });

    // ---------- Rede entre quartos

    function receberRede(pacote) {
        const sala = motor.sala;
        if (!pacote || !sala) return;
        if (pacote.salaDestino && pacote.salaDestino !== sala.dados.id) return;
        if (pacote.tipo === 'rede_msg') {
            for (const sp of sala.dados.moveis.filter(m => m.classe === 'wf_xtra_link_speaker')) {
                const ws = cfg(sp);
                if (ws.anunciar && (!ws.canal || ws.canal.toLowerCase() === (pacote.canal || '').toLowerCase())) {
                    balao(`[${pacote.canal || 'rede'}] ${pacote.mensagem}`);
                    sala.dados.moveis.filter(a => /^wf_(link|room_linker)$/.test(a.classe)).forEach(piscar);
                }
            }
        }
        disparar(pacote);
    }
    if (canalRede) canalRede.onmessage = e => receberRede(e.data);
    function enviarRede(pacote, remoto = false) {
        canalRede?.postMessage(pacote);
        if (!remoto) onSyncRede?.(pacote, pacote.salaDestino);
        if (!pacote.salaDestino || pacote.salaDestino === motor.sala?.dados.id) setTimeout(() => receberRede(pacote), 0);
    }
    function receberSyncRede(msg) {
        if (msg?.evento) receberRede(msg.evento);
    }

    // ---------- Bots e mascotes locais

    function salvarEntidade(a) {
        const dados = motor.sala?.dados;
        if (!dados) return;
        const chave = a.tipo === 'pet' ? 'mascotes' : 'bots';
        dados[chave] ??= [];
        let reg = dados[chave].find(e => e.nome.toLowerCase() === a.nome.toLowerCase());
        if (!reg) { reg = { nome: a.nome }; dados[chave].push(reg); }
        Object.assign(reg, { figura: a.figura, x: a.casa[0], y: a.casa[1], dir: a.dir });
        guardar();
    }

    function casaLivre(preferida) {
        const s = motor.sala;
        if (preferida && s.apoio(...preferida) && !motor.ocupada(...preferida)) return [...preferida];
        const [px, py] = s.porta;
        for (const [dx, dy] of [[1, 0], [2, 0], [1, 1], [1, -1], [2, 1], [2, -1], [0, 1]]) {
            const c = [px + dx, py + dy];
            if (s.apoio(...c) && !motor.ocupada(...c)) return c;
        }
        for (let y = 0; y < s.fundo; y++) for (let x = 0; x < s.largura; x++) if (s.apoio(x, y) && !motor.ocupada(x, y)) return [x, y];
        return [px, py];
    }

    function acharOuCriarEntidade(tipo, nome) {
        const alvo = (nome || (tipo === 'pet' ? 'Mascote' : 'Bot')).trim();
        let a = motor.avatares.find(x => x.tipo === tipo && x.nome.toLowerCase() === alvo.toLowerCase());
        if (a) return a;
        const casa = casaLivre();
        a = new Avatar(alvo, tipo === 'pet' ? 'hd-180-1.ch-255-71.lg-280-71.sh-305-71' : FIGURA_BOT, casa[0], casa[1], 2);
        a.tipo = tipo;
        motor.avatares.push(a);
        motor.assentar();
        motor.figurino.carregar(a.figura);
        salvarEntidade(a);
        return a;
    }

    // ---------- Disparo de pilhas e Web API

    async function sincronizarWebApi(box) {
        const w = cfg(box), sala = motor.sala, moveis = sala?.dados.moveis;
        if (!w.variavel || !sala) return;
        const v = acharVariavel(w.variavel, moveis);
        const chave = w.chave || v?.wired?.nome || w.variavel;
        // Endereço escolhido pelo dono da sala nunca recebe a sessão de quem está jogando.
        const base = w.url || '/wired-var', chamar = w.url ? fetch : pedir;
        try {
            if (w.metodo === 1) {
                const atual = v ? resolverVariavel(w.variavel, box, { pilha: [], habbo: true, vars: {} }, mundo(), false) : null;
                const val = atual?.virtual ? atual.ler() : atual?.cofres[0]?.[atual.chave]?.v ?? 0;
                await chamar(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chave, valor: val }) });
            } else {
                const u = base.includes('?') ? `${base}&chave=${encodeURIComponent(chave)}` : `${base}?chave=${encodeURIComponent(chave)}`;
                const r = await chamar(u);
                if (!r.ok || motor.sala !== sala) return;
                const json = await r.json(), val = Number(json.valor ?? json.value ?? json);
                if (!Number.isNaN(val)) {
                    const res = resolverVariavel(w.variavel, box, { pilha: [], habbo: true, vars: {} }, mundo(), true);
                    if (res.v && !res.somenteLeitura && !res.virtual) {
                        const agora = Date.now();
                        for (const c of res.cofres) c[res.chave] = { criada: agora, ...c[res.chave], v: val, mudou: agora };
                        guardar();
                    }
                }
            }
        } catch { /* offline / endpoint indisponível */ }
    }

    function verificarPosVariavel(idVar, valor) {
        const moveis = motor.sala?.dados.moveis ?? [];
        const v = acharVariavel(idVar, moveis);
        if (!v) return;
        for (const lvl of moveis.filter(m => m.classe === 'wf_xtra_var_lvlup_system')) {
            const w = cfg(lvl);
            if (w.variavel !== idVar || !w.nivelVar) continue;
            const res = calcularNivel(valor, w);
            const dest = resolverVariavel(w.nivelVar, lvl, { pilha: [], habbo: true, vars: {} }, mundo(), true);
            if (dest.v && !dest.somenteLeitura && !dest.virtual) {
                const antesNv = dest.cofres[0]?.[dest.chave]?.v ?? 0, agora = Date.now();
                for (const c of dest.cofres) c[dest.chave] = { criada: agora, ...c[dest.chave], v: res.nivel, mudou: agora };
                if (res.nivel > antesNv) avisar(`Nível ${res.nivel} alcançado!`);
            }
        }
        const vw = cfg(v);
        if (v.classe === 'wf_var_quest' && valor >= (vw.meta ?? 1)) avisar(`Tarefa concluída: ${vw.nome}`);
        if (v.classe === 'wf_var_dailytask' && valor >= (vw.meta ?? 1)) avisar(`Tarefa diária concluída: ${vw.nome}`);
        if (v.classe === 'wf_var_quest_chain' && valor >= (vw.etapas ?? 1)) avisar(`Cadeia de tarefas concluída: ${vw.nome}`);
    }

    function disparar(evento) {
        const sala = motor.sala;
        if (!sala || gastos > MAX_POR_SEGUNDO) return {};
        const { moveis } = sala.dados, r = acionar({ nome: estado.nome, ...evento }, mundo());
        r.gatilhos.forEach(piscar);
        gastos += r.efeitos.length;
        if (gastos > MAX_POR_SEGUNDO) avisar('Os Wireds desta sala estão se ativando sem parar. Alguns foram pausados.');
        const pilhasVistas = new Set();
        for (const { m, ctx } of r.efeitos) {
            if (!pilhasVistas.has(ctx.pilha)) {
                pilhasVistas.add(ctx.pilha);
                for (const box of ctx.pilha) if (box.classe === 'wf_xtra_var_web_api') sincronizarWebApi(box);
            }
            const rodar = () => { if (motor.sala === sala && moveis.includes(m)) executar(m, ctx, sala); };
            // Ao sair, a sala some logo em seguida: não dá para esperar.
            if (evento.tipo === 'saida' && !m.wired?.atraso) rodar(); else setTimeout(rodar, (m.wired?.atraso ?? 0) * 1000);
        }
        return r;
    }

    // ---------- Tempo

    setInterval(() => {
        const agora = performance.now(), dt = Math.min(1, (agora - antes) / 1000), caixas = new Set();
        antes = agora;
        if (agora - inicioDoSegundo > 1000) { inicioDoSegundo = agora; gastos = 0; }
        if (!motor.sala) return;
        for (const m of motor.sala.dados.moveis) {
            const tipo = pecaDe(m.classe)?.relogio;
            if (m.rodando) correr(m, dt);
            if (!tipo || alarmes.get(m) > agora) continue;
            const prazo = alarmes.get(m), w = cfg(m);
            if (prazo != null) caixas.add(m);
            // Conta a partir do prazo, para não atrasar, menos quando a aba ficou parada.
            alarmes.set(m, prazo != null && tipo === 'uma' ? Infinity : (prazo > agora - 1000 ? prazo : agora) + (w.ms ?? w.segundos * 1000));
        }
        if (caixas.size) disparar({ tipo: 'tempo', caixas });
    }, 50);

    function marcarTempo(m, tempo) {
        const antes = m.tempo ?? 0;
        m.tempo = Math.max(0, Math.min(5999, tempo));
        m.estado = m.classe === 'wf_upcounter2' ? +!!m.rodando : sobe(m) ? Math.floor(m.tempo) : Math.ceil(m.tempo);
        if (m.tempo !== antes) disparar({ tipo: 'relogio', mobi: m, antes, depois: m.tempo });
    }
    function correr(m, dt) {
        marcarTempo(m, m.tempo + (sobe(m) ? dt : -dt));
        if (!sobe(m) && !m.tempo) parar(m);
    }
    const inicial = m => sobe(m) ? 0 : m.duracao ?? TEMPOS[0];
    function comecar(m) {
        if (m.rodando) return;
        if (!sobe(m) && !m.tempo) marcarTempo(m, inicial(m));
        m.rodando = true; marcarTempo(m, m.tempo ?? 0);
        if (!deJogo(m) || m.jogando) return;
        m.jogando = true; placar = [0, 0, 0, 0, 0]; vezes = new WeakMap(); mostrarPlacar();
        disparar({ tipo: 'jogo' });
    }
    function pausar(m) { m.rodando = false; marcarTempo(m, m.tempo ?? 0); guardar(); }
    function parar(m) {
        pausar(m);
        if (m.jogando) {
            m.jogando = false;
            registrarRecordes(m);
            disparar({ tipo: 'fim' });
        }
    }
    function zerar(m) { parar(m); marcarTempo(m, inicial(m)); }
    function usarRelogio(m, tag) {
        if (tag !== 'reset') return m.rodando ? pausar(m) : comecar(m);
        if (m.rodando) return;
        if (!sobe(m)) m.duracao = TEMPOS[(TEMPOS.indexOf(inicial(m)) + 1) % TEMPOS.length];
        zerar(m);
    }

    // ---------- Pontos

    function mostrarPlacar() {
        const topo = Math.max(10, ...placar.slice(1));
        for (const m of motor.sala.dados.moveis) {
            const t = m.classe.match(PLACAR);
            if (t) m.estado = placar['_rgby'.indexOf(t[1])];
            const med = m.classe.match(MEDIDOR);
            if (med) {
                const eq = EQUIPE_MEDIDOR[med[1]];
                m.estado = placar[eq] <= 0 ? 0 : Math.min(5, Math.ceil(placar[eq] * 5 / topo));
            }
        }
    }
    function registrarRecordes(relogio) {
        const tempoJogo = Math.round(relogio.duracao ?? relogio.tempo ?? 0);
        const maior = Math.max(0, ...placar.slice(1));
        const venc = maior > 0 ? placar.findIndex((p, i) => i > 0 && p === maior) : 0;
        const agora = Date.now();
        for (const m of motor.sala.dados.moveis) {
            const h = m.classe.match(HIGHSCORE);
            if (!h) continue;
            const tipo = h[1];
            m.recordes ??= [];
            if (tipo === 'perteam' || tipo === 'mostwin') {
                if (venc > 0) m.recordes.push({ nome: `Time ${EQUIPES[venc]}`, pontos: tipo === 'mostwin' ? 1 : maior, data: agora });
            } else if (tipo === 'fastesttime' || tipo === 'longesttime') {
                if (tempoJogo > 0) m.recordes.push({ nome: estado.nome, pontos: tempoJogo, data: agora });
            } else if (maior > 0) {
                m.recordes.push({ nome: equipe ? `${estado.nome} (${EQUIPES[equipe]})` : estado.nome, pontos: equipe ? placar[equipe] : maior, data: agora });
            }
            m.recordes = m.recordes.slice(-200);
        }
        guardar();
    }
    function abrirHighscore(m) {
        const h = m.classe.match(HIGHSCORE);
        const tipo = h?.[1] ?? 'classic', periodo = +(h?.[2] ?? 1);
        const agora = new Date(), inicioDia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
        const limite = periodo === 2 ? inicioDia : periodo === 3 ? agora.getTime() - 7 * 864e5 : periodo === 4 ? agora.getTime() - 30 * 864e5 : 0;
        const agrupado = new Map();
        for (const r of m.recordes ?? []) {
            if (r.data < limite) continue;
            if (tipo === 'mostwin') agrupado.set(r.nome, (agrupado.get(r.nome) ?? 0) + r.pontos);
            else if (tipo === 'fastesttime') agrupado.set(r.nome, Math.min(agrupado.get(r.nome) ?? Infinity, r.pontos));
            else agrupado.set(r.nome, Math.max(agrupado.get(r.nome) ?? -Infinity, r.pontos));
        }
        const lista = [...agrupado.entries()].sort((a, b) => tipo === 'fastesttime' ? a[1] - b[1] : b[1] - a[1]).slice(0, 10);
        const rotPeriodo = ['', 'Geral', 'Diário', 'Semanal', 'Mensal'][periodo] ?? 'Geral';
        const un = tipo === 'mostwin' ? 'vit.' : /time/.test(tipo) ? 's' : 'pts';
        const texto = lista.length ? lista.map(([n, p], i) => `${i + 1}. ${n} — ${p} ${un}`).join('\n') : 'Nenhum recorde registrado ainda.';
        tela.abrirUi({ idUi: `hs:${m.classe}`, tipo: 4, titulo: `${motor.sala.info(m).nome} (${rotPeriodo})`, texto, opcoes: 'Fechar\nZerar recordes' }, resp => {
            if (resp === 'Zerar recordes') { m.recordes = []; guardar(); avisar('Recordes zerados.'); }
        });
    }
    const rodadas = new WeakMap();
    function girarRoda(m) {
        if (rodadas.has(m)) return;
        mudar(m, 9);
        const t = setTimeout(() => {
            rodadas.delete(m);
            if (!motor.sala?.dados.moveis.includes(m)) return;
            mudar(m, 1 + Math.floor(Math.random() * 8));
            estadoMudou(m);
        }, 1200);
        rodadas.set(m, t);
    }
    function pontuar(m, w, time) {
        const n = vezes.get(m) ?? 0;
        if (!time || n >= w.vezes) return;
        vezes.set(m, n + 1);
        const antes = placar[time], depois = Math.max(0, antes + (w.tira ? -w.pontos : w.pontos));
        placar[time] = depois; mostrarPlacar();
        avisar(`Time ${EQUIPES[time]}: ${depois} pontos`);
        disparar({ tipo: 'pontos', antes, depois });
    }

    // ---------- Efeitos

    async function trocar(m, passo) {
        const { sala } = motor;
        if (sala.info(m).cat === 'teleport' || ehRelogio(m) || PLACAR.test(m.classe)) return;
        if (m.classe === 'wf_colorwheel') return girarRoda(m);
        if (!motor.visual(m.classe)) {
            try { await Mobi.abrir(m.classe); } catch { return; }
            if (motor.sala !== sala || !sala.dados.moveis.includes(m)) return;
        }
        if (motor.usar(m, passo(motor.visual(m.classe)?.estados.length ?? 1))) estadoMudou(m);
    }

    function mover(m, ctx, sala) {
        const f = fisica(ctx.pilha);
        for (const { a, x, y, z, dir, bate, estado: novoEstado } of planejar(m, ctx, mundo())) {
            if (bate) setTimeout(() => disparar({ tipo: 'batida', mobi: a }));
            if (novoEstado != null && novoEstado !== (a.estado ?? 0)) { mudar(a, novoEstado); estadoMudou(a); }
            // O mobi que a pessoa está reposicionando fica com ela.
            if (bate || z == null || motor.colocando?.movel === a || x === a.x && y === a.y && z === a.z && dir === a.dir) continue;
            const carrega = f.carona && !eu.de && !eu.caminho.length && (f.carona === 1 ? sala.apoio(...eu.casa)?.movel === a : sala.em(...eu.casa).includes(a));
            const de = [a.x, a.y, a.z], girou = dir !== a.dir, casa = [eu.casa[0] + x - a.x, eu.casa[1] + y - a.y];
            Object.assign(a, { x, y, z, dir });
            if (!f.seco && !girou) motor.deslizar(a, de, f.ms, f.curva);
            if (carrega && sala.apoio(...casa)) motor.levar(eu, casa, f.seco ? 0 : f.ms, f.curva);
            acomodar(); guardar();
        }
    }

    // Pisos de pressão descem com quem pisa; pisos de equipe mudam de cor; depois avisa os ativadores de andar.
    function pisou(saiu, entrou, quem = eu) {
        if (saiu === entrou) return;
        for (const [m, e] of [[saiu, 0], [entrou, 1]]) if (m && PLACA.test(m.classe) && m.estado !== e) { mudar(m, e); estadoMudou(m); }
        const eq = quem === eu ? equipe : quem?.equipe ?? 0;
        if (entrou && PISO_TIME.test(entrou.classe) && eq > 0 && entrou.estado !== eq) { mudar(entrou, eq); estadoMudou(entrou); }
        if (entrou && BLOB.test(entrou.classe) && (entrou.estado ?? 0) === 0 && eq) {
            mudar(entrou, 1);
            const pts = entrou.classe.includes('blob2') ? 5 : 1;
            const antes = placar[eq], depois = antes + pts;
            placar[eq] = depois; mostrarPlacar();
            avisar(`+${pts} ponto${pts > 1 ? 's' : ''} para o time ${EQUIPES[eq]}!`);
            disparar({ tipo: 'pontos', antes, depois, usuario: quem, habbo: true });
        }
        if (saiu) disparar({ tipo: 'saiu', mobi: saiu, usuario: quem, habbo: true });
        if (entrou) disparar({ tipo: 'entrou', mobi: entrou, usuario: quem, habbo: true });
    }
    function passoAvatar(de, para, avatar) {
        const saiu = motor.sala.apoio(...de)?.movel, entrou = motor.sala.apoio(...para)?.movel;
        if (!avatar || avatar === eu) {
            pisou(saiu, entrou, eu);
            for (const b of motor.avatares) {
                if (b.tipo === 'bot' && b.seguindo === eu) {
                    const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [eu.casa[0] + dx, eu.casa[1] + dy]).find(c => motor.sala.apoio(...c) && !motor.ocupada(...c, b));
                    if (adj) motor.andar(b, ...adj);
                }
            }
            return;
        }
        if (entrou && PISO_TIME.test(entrou.classe) && (avatar.equipe ?? 0) > 0 && entrou.estado !== avatar.equipe) { mudar(entrou, avatar.equipe); estadoMudou(entrou); }
        if (avatar.tipo === 'bot') {
            salvarEntidade(avatar);
            const dist = Math.max(Math.abs(avatar.casa[0] - eu.casa[0]), Math.abs(avatar.casa[1] - eu.casa[1]));
            if (dist <= 1) disparar({ tipo: 'bot_usuario', bot: avatar.nome, avatar, usuario: eu, habbo: true });
            if (entrou) disparar({ tipo: 'bot_mobi', bot: avatar.nome, avatar, usuario: avatar, mobi: entrou });
        } else if (avatar.tipo === 'pet') salvarEntidade(avatar);
    }
    function levarAvatar(u, casa, ctx) {
        const { sala } = motor, f = fisica(ctx.pilha);
        if ((u === eu && viajando()) || !sala.apoio(...casa)) return;
        const saiu = sala.apoio(...u.casa)?.movel;
        motor.levar(u, casa, f.seco ? 0 : f.ms, f.curva);
        pisou(saiu, sala.apoio(...u.casa)?.movel, u);
    }
    const lugarEm = m => motor.sala.lugares(m)[0]?.[0];

    function aplicarEfeitoAvatar(id, duracao) {
        clearTimeout(efeitoTimer);
        eu.efeitoId = id;
        if (id > 0 && !estado.efeitos.includes(id)) { estado.efeitos.push(id); salvar(); }
        if (id > 0 && duracao > 0) efeitoTimer = setTimeout(() => { eu.efeitoId = 0; }, duracao * 1000);
    }

    function executarTransacao(idTransacao, moeda, valor, premioClasse, bauMobi) {
        const saldo = estado.moedas[moeda] ?? 0;
        if (valor > saldo) {
            avisar(`Saldo insuficiente em ${MOEDA_NOME[moeda] ?? moeda} (${saldo}/${valor}).`);
            return disparar({ tipo: 'transacao_falha', idTransacao, habbo: true });
        }
        estado.moedas[moeda] = saldo - valor;
        if (bauMobi) {
            bauMobi.bau ??= { moedas: {}, itens: [] };
            bauMobi.bau.moedas ??= {};
            bauMobi.bau.moedas[moeda] = (bauMobi.bau.moedas[moeda] ?? 0) + valor;
        }
        if (premioClasse) premiar(premioClasse);
        salvar();
        avisar(`Transação concluída (-${valor} ${MOEDA_NOME[moeda] ?? moeda}).`);
        disparar({ tipo: 'transacao_ok', idTransacao, habbo: true });
    }

    function executar(m, ctx, sala) {
        const w = cfg(m), { dados } = sala, { moveis } = dados, alvos = mobisDe(m, ctx, { moveis }).filter(a => moveis.includes(a)), sorteado = alvos[Math.floor(Math.random() * alvos.length)];
        const mAtual = mundo(), usuariosAlvo = usuariosDe(m, ctx, mAtual);
        const falar = () => { const t = preencherTexto(w.texto, ctx, mAtual); if (t) balao(t); };
        const varRes = w.variavel ? resolverVariavel(w.variavel, m, ctx, mAtual, true) : null;
        const v = varRes?.v, donos = varRes?.cofres ?? [], chaveVar = varRes?.chave ?? w.variavel;
        const avisarVariavel = (i, modo, antes, depois) => {
            if (!v || v.classe === 'wf_var_context') return;
            if (modo !== 'apagada') verificarPosVariavel(v.idWired, depois);
            disparar({ tipo: 'variavel', id: w.variavel, modo, antes, depois, habbo: ctx.habbo, usuario: ctx.usuario, mobi: v.classe === 'wf_var_furni' ? alvos[i] : undefined });
        };
        piscar(m);
        if (pecaDe(m.classe).planeja) return mover(m, ctx, sala);
        switch (m.classe.replace(/^wf_act_(neg_)?/, '')) {
            case 'toggle_state': return alvos.forEach(a => trocar(a, () => w.tipo ? -1 : 1));
            case 'toggle_to_rnd': return alvos.forEach(a => trocar(a, n => 1 + Math.floor(Math.random() * (n - 1))));
            case 'show_message': case 'kick_user': case 'mute_triggerer': return falar();
            case 'teleport_to':
                return usuariosAlvo.forEach(u => {
                    if (u === eu) { if (congelado?.solta) congelado = null; teleportar(sala, alvos, w.rapido); }
                    else { const c = sorteado && lugarEm(sorteado); if (c) { if (u.congelado?.solta) u.congelado = null; levarAvatar(u, c, ctx); } }
                });
            case 'teleport_to_room': { const i = estado.salas.findIndex(s => s.id === w.sala); if (i >= 0 && !viajando() && !deSaida && usuariosAlvo.includes(eu)) entrar(i); return; }
            case 'user_to_furni': { const c = sorteado && lugarEm(sorteado); if (c) usuariosAlvo.forEach(u => levarAvatar(u, c, ctx)); return; }
            case 'user_walk_to_furni': { const c = sorteado && !viajando() && lugarEm(sorteado); if (c) usuariosAlvo.forEach(u => { if (u === eu ? !congelado : !u.congelado) motor.andar(u, ...c); }); return; }
            case 'move_rotate_user':
                return usuariosAlvo.forEach(u => {
                    if (w.mover >= 0) { const c = [u.casa[0] + DIRS[w.mover][0], u.casa[1] + DIRS[w.mover][1]]; if (!motor.ocupada(...c, u)) levarAvatar(u, c, ctx); }
                    if (w.girar >= 0 && u.base === 'std') u.dir = w.girar;
                });
            case 'freeze': return usuariosAlvo.forEach(u => { u.parar(); u.congelado = { solta: w.solta }; if (u === eu) congelado = u.congelado; });
            case 'unfreeze': return usuariosAlvo.forEach(u => { u.congelado = null; if (u === eu) congelado = null; });
            case 'reset_timers': zerado = performance.now(); alarmes = new WeakMap(); return;
            case 'join_team': return usuariosAlvo.forEach(u => { u.equipe = w.equipe; if (u === eu) { equipe = w.equipe; avisar(`Você entrou no time ${EQUIPES[equipe]}.`); } });
            case 'leave_team': return usuariosAlvo.forEach(u => { if (u === eu) { if (equipe) avisar(`Você saiu do time ${EQUIPES[equipe]}.`); equipe = 0; } u.equipe = 0; });
            case 'give_score': return usuariosAlvo.forEach(u => pontuar(m, w, u === eu ? equipe : u.equipe ?? 0));
            case 'give_score_tm': return pontuar(m, w, w.equipe);
            case 'control_clock': return alvos.filter(ehRelogio).forEach(a => [() => { zerar(a); comecar(a); }, () => parar(a), () => zerar(a), () => pausar(a), () => comecar(a)][w.acao]());
            case 'adjust_clock': return alvos.filter(ehRelogio).forEach(a => { const s = w.minutos * 60 + w.segundos; marcarTempo(a, w.op === 2 ? s : (a.tempo ?? 0) + (w.op ? -s : s)); guardar(); });
            case 'call_stacks': return void disparar({ tipo: 'pilhas', pilhas: new Set(alvosDe(m, moveis).map(a => `${a.x},${a.y}`)), habbo: ctx.habbo, usuario: ctx.usuario, mobi: ctx.mobi, sinal: ctx.sinal });
            case 'send_signal': {
                const mobis = { gatilho: ctx.mobi ? [ctx.mobi] : [], seletor: ctx.mobis ?? [], sinal: ctx.sinal?.mobis ?? [] }[w.enviar], antenas = alvosDe(m, moveis);
                antenas.filter(a => a.classe.startsWith('wf_antenna')).forEach(piscar);
                for (const l of w.separar && mobis.length ? mobis.map(a => [a]) : [mobis]) disparar({ tipo: 'sinal', antenas, sinal: { mobis: l, habbo: usuariosAlvo.length > 0, usuarios: usuariosAlvo }, mobi: l[0], usuario: usuariosAlvo[0], habbo: usuariosAlvo.length > 0 });
                return;
            }
            case 'log': registros.push(`${new Date().toLocaleTimeString('pt-BR')} ${preencherTexto(w.texto, ctx, mundo())}`); registros.splice(0, registros.length - 50); return;
            case 'set_visibility': return alvos.forEach(a => motor.aparencias.set(a, { ...motor.aparencias.get(a), alfa: w.nivel / 100, atravessa: w.atravessa }));
            case 'set_highlight': return alvos.forEach(a => motor.aparencias.set(a, { ...motor.aparencias.get(a), cor: w.ligado ? w.cor : null, forca: w.forca / 100 }));
            case 'place_furni':
                for (const a of alvos) {
                    const x = a.x + w.dx, y = a.y + w.dy, z = sala.info(a).cat === 'teleport' ? null : sala.encaixe(sala.info(a), x, y, a.dir, null, (i, j) => motor.ocupada(i, j));
                    if (z !== null && moveis.filter(b => b.temporario).length < MAX_TEMPORARIOS) moveis.push({ classe: a.classe, x, y, z, dir: a.dir, estado: a.estado, temporario: true });
                }
                return acomodar();
            case 'remove_furni': dados.moveis.splice(0, moveis.length, ...moveis.filter(a => !(a.temporario && alvos.includes(a)))); if (!moveis.includes(motor.selecionado)) motor.selecionar(null); return acomodar();
            case 'give_reward': {
                const premios = alvos.filter(a => sala.info(a).cat !== 'teleport'), p = premios[Math.floor(Math.random() * premios.length)];
                if (!p) return;
                if (m.premiado && (!w.limite || Date.now() - m.premiado < w.limite)) return avisar('Você já recebeu este prêmio.');
                m.premiado = Date.now(); return premiar(p.classe);
            }
            case 'give_var': return donos.forEach((c, i) => {
                if (varRes.somenteLeitura || varRes.virtual) return;
                const antes = c[chaveVar], agora = Date.now(), dia = varRes.diario ? hojeStr(agora) : undefined;
                if (antes && !w.trocar) return;
                c[chaveVar] = { v: w.valor, criada: agora, mudou: agora, ...(dia && { dia }) }; guardar();
                avisarVariavel(i, antes ? 'mudou' : 'criada', antes?.v ?? 0, w.valor);
            });
            case 'remove_var': return donos.forEach((c, i) => {
                if (varRes.somenteLeitura || varRes.virtual) return;
                const antes = c[chaveVar]; if (antes) { delete c[chaveVar]; guardar(); avisarVariavel(i, 'apagada', antes.v, 0); }
            });
            case 'change_var_val': {
                if (varRes.somenteLeitura || varRes.virtual) return;
                const outroRes = w.outra ? resolverVariavel(w.outra, m, ctx, mundo(), false) : null;
                const outros = outroRes ? (outroRes.virtual ? [outroRes.ler()] : outroRes.cofres.map(c => c[outroRes.chave]?.v)) : null;
                const dia = varRes.diario ? hojeStr(Date.now()) : undefined;
                return donos.forEach((c, i) => {
                    const atual = c[chaveVar], b = outros ? outros[i] ?? outros[0] : w.valor;
                    if (!atual || b == null) return;
                    const antes = atual.v;
                    atual.v = operar(w.op, antes, b); atual.mudou = Date.now(); if (dia) atual.dia = dia; guardar();
                    avisarVariavel(i, 'mudou', antes, atual.v);
                });
            }
            // Bots e mascotes
            case 'bot_clothes': {
                const b = acharOuCriarEntidade('bot', w.bot);
                b.figura = w.figura || eu.figura; motor.figurino.carregar(b.figura); salvarEntidade(b); return;
            }
            case 'bot_follow_avatar': {
                const b = acharOuCriarEntidade('bot', w.bot);
                b.seguindo = w.parar ? null : eu;
                if (!w.parar) {
                    const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [eu.casa[0] + dx, eu.casa[1] + dy]).find(c => sala.apoio(...c) && !motor.ocupada(...c, b));
                    if (adj) motor.andar(b, ...adj);
                }
                return;
            }
            case 'bot_give_handitem': acharOuCriarEntidade('bot', w.bot); eu.handitem = w.item; return avisar(w.item ? `${w.bot || 'Bot'} entregou um item.` : 'Você largou o item.');
            case 'bot_move': {
                const b = acharOuCriarEntidade('bot', w.bot), c = sorteado && lugarEm(sorteado);
                if (c) motor.andar(b, ...c);
                return;
            }
            case 'bot_talk': {
                const b = acharOuCriarEntidade('bot', w.bot), t = preencherTexto(w.texto, ctx, mundo());
                if (t) balao(`${b.nome}: ${t}`);
                return;
            }
            case 'bot_talk_to_avatar': {
                const b = acharOuCriarEntidade('bot', w.bot), t = preencherTexto(w.texto, ctx, mundo());
                if (t) balao(`${w.sussurrar ? '[sussurro] ' : ''}${b.nome}: ${t}`);
                return;
            }
            case 'bot_teleport': {
                const b = acharOuCriarEntidade('bot', w.bot), c = sorteado && lugarEm(sorteado);
                if (c) {
                    motor.levar(b, c, 0, 0); salvarEntidade(b);
                    disparar({ tipo: 'bot_mobi', bot: b.nome, avatar: b, mobi: sorteado });
                    if (Math.max(Math.abs(b.casa[0] - eu.casa[0]), Math.abs(b.casa[1] - eu.casa[1])) <= 1) disparar({ tipo: 'bot_usuario', bot: b.nome, avatar: b, habbo: true });
                }
                return;
            }
            case 'pet_move': {
                const pet = acharOuCriarEntidade('pet', w.pet), c = sorteado && lugarEm(sorteado);
                if (c) motor.andar(pet, ...c);
                return;
            }
            // Cinema
            case 'cine_control_camera': return tela.controlarCamera(w);
            case 'cine_stop_camera': return tela.pararCamera(w.centralizar);
            case 'cine_move_camera': return tela.moverCamera(w, alvos);
            case 'cine_zoom_camera': return tela.zoomCamera(w);
            case 'cine_follow_object': return tela.seguirObjeto(w, alvos);
            case 'cine_camera_shake': return tela.tremerCamera(w);
            case 'cine_camera_fx': return tela.aplicarFxCamera(w);
            case 'cine_darkness': return tela.definirEscuridao(w, alvos);
            case 'cine_speech': return tela.mostrarFalaCine(w, preencherTexto(w.texto, ctx, mundo()));
            case 'cine_close_speech': return tela.fecharFalaCine();
            // UI e clique
            case 'open_ui': {
                const ref = alvos.find(a => a.classe.startsWith('wf_ui_')), u = ref?.uiCfg;
                const tipoPadrao = { wf_ui_notification: 0, wf_ui_warning: 1, wf_ui_confirmation: 2, wf_ui_keyboard: 3, wf_ui_cutscene_options: 4 }[ref?.classe] ?? w.tipo;
                const conf = {
                    idUi: u?.idUi || w.idUi, tipo: u?.tipo ?? tipoPadrao,
                    titulo: u?.titulo || w.titulo, texto: preencherTexto(u?.texto || w.texto, ctx, mundo()), opcoes: u?.opcoes || w.opcoes,
                };
                return tela.abrirUi(conf,
                    (resposta, indice, idUi) => disparar({ tipo: 'ui_entrada', idUi, resposta, indice, habbo: true }),
                    idUi => disparar({ tipo: 'ui_fechada', idUi, habbo: true }));
            }
            case 'close_ui': return tela.fecharUi(w.idUi, true);
            case 'click_conf': return alvos.forEach(a => motor.cliques.set(a, { modo: w.modo, semSelecao: w.semSelecao, semUso: w.semUso }));
            // Efeitos no avatar
            case 'give_user_effect':
            case 'give_user_effect_sandbox':
                return usuariosAlvo.forEach(u => {
                    if (u === eu) aplicarEfeitoAvatar(w.efeito, w.duracao);
                    else u.efeitoId = w.efeito;
                });
            // Grupos
            case 'invite_group': {
                const grupo = w.grupo || dados.grupo || dados.nome;
                const entrarGrupo = () => {
                    if (!estado.grupos.some(g => g.toLowerCase() === grupo.toLowerCase())) estado.grupos.push(grupo);
                    salvar(); avisar(`Você entrou no grupo ${grupo}.`);
                    disparar({ tipo: 'grupo', acao: 'entrou', grupo, habbo: true });
                };
                if (w.direto) return entrarGrupo();
                return tela.abrirUi({ idUi: `grupo:${grupo}`, tipo: 2, titulo: 'Convite de grupo', texto: `Deseja entrar no grupo "${grupo}"?` },
                    resp => { if (resp === 'sim') entrarGrupo(); });
            }
            case 'remove_group': {
                const grupo = w.grupo || dados.grupo || dados.nome;
                estado.grupos = estado.grupos.filter(g => g.toLowerCase() !== grupo.toLowerCase());
                salvar(); avisar(`Você saiu do grupo ${grupo}.`);
                return disparar({ tipo: 'grupo', acao: 'saiu', grupo, habbo: true });
            }
            // Transações e baús
            case 'init_transaction': {
                const cMobi = alvos.find(a => a.classe.startsWith('wf_contract_')), bau = alvos.find(a => a.classe.startsWith('wf_storage_'));
                const extra = ctx.pilha.find(a => a.classe === 'wf_xtra_custom_contract');
                const cc = extra ? cfg(extra) : cMobi?.contractCfg;
                const moeda = cc?.moeda || w.moeda || 'creditos', valor = cc?.valor ?? w.valor ?? 0, premio = cc?.premio || w.premio || '';
                const idTr = w.idTransacao || cc?.titulo || 'tx';
                if (w.direto) return executarTransacao(idTr, moeda, valor, premio, bau);
                transacoes.set(idTr, true);
                return tela.abrirUi({ idUi: `tx:${idTr}`, tipo: 2, titulo: cc?.titulo || 'Confirmar transação', texto: `Pagar ${valor} ${MOEDA_NOME[moeda] ?? moeda}${premio ? ` por ${premio}` : ''}? (Saldo: ${estado.moedas[moeda] ?? 0})` },
                    resp => { transacoes.delete(idTr); if (resp === 'sim') executarTransacao(idTr, moeda, valor, premio, bau); else disparar({ tipo: 'transacao_falha', idTransacao: idTr, habbo: true }); },
                    () => { transacoes.delete(idTr); disparar({ tipo: 'transacao_falha', idTransacao: idTr, habbo: true }); });
            }
            case 'cancel_transaction': {
                const idTr = w.idTransacao || [...transacoes.keys()][0];
                if (idTr) { transacoes.delete(idTr); tela.fecharUi(`tx:${idTr}`, false); disparar({ tipo: 'transacao_falha', idTransacao: idTr, habbo: true }); }
                return;
            }
            case 'give_currency': {
                const bau = alvos.find(a => a.classe.startsWith('wf_storage_coins'));
                let qtd = w.valor;
                if (w.doBau && bau) {
                    const disp = bau.bau?.moedas?.[w.moeda] ?? 0;
                    qtd = Math.min(qtd, disp);
                    if (qtd <= 0) return avisar('O baú não tem moedas suficientes.');
                    bau.bau.moedas[w.moeda] = disp - qtd;
                }
                estado.moedas[w.moeda] = (estado.moedas[w.moeda] ?? 0) + qtd;
                salvar(); return avisar(`Você recebeu ${qtd} ${MOEDA_NOME[w.moeda] ?? w.moeda}.`);
            }
            case 'give_furni': {
                const bau = alvos.find(a => a.classe.startsWith('wf_storage_furni'));
                let classe = w.classe;
                if (!classe && bau?.bau?.itens?.length) {
                    const item = bau.bau.itens[0];
                    classe = item.classe;
                    item.qtd = (item.qtd ?? 1) - 1;
                    if (item.qtd <= 0) bau.bau.itens.shift();
                }
                if (!classe) return avisar('Nenhum mobi disponível no baú.');
                for (let i = 0; i < Math.max(1, w.qtd ?? 1); i++) premiar(classe);
                return guardar();
            }
            // Rede entre quartos
            case 'send_message': {
                alvos.filter(a => /^wf_(link|room_linker)$/.test(a.classe)).forEach(piscar);
                return enviarRede({ tipo: 'rede_msg', canal: w.canal, mensagem: preencherTexto(w.mensagem, ctx, mundo()), salaDestino: w.sala || '' });
            }
            case 'send_dataframe': {
                alvos.filter(a => /^wf_(link|room_linker)$/.test(a.classe)).forEach(piscar);
                const val = w.variavel ? (resolverVariavel(w.variavel, m, ctx, mundo(), false).cofres[0]?.[w.variavel]?.v ?? w.valor) : w.valor;
                return enviarRede({ tipo: 'rede_df', canal: w.canal, dados: { [w.chave || 'valor']: val }, salaDestino: w.sala || '' });
            }
            // Conquistas e som Trax
            case 'progress_ach': {
                const en = moveis.find(a => a.classe === 'wf_xtra_achievement_enabler' && (!w.codigo || cfg(a).codigo === w.codigo));
                if (en && !cfg(en).ativo) return;
                const cod = w.codigo || 'geral', atual = (estado.conquistas[cod] ?? 0) + w.pontos;
                estado.conquistas[cod] = atual;
                if (w.emblema && atual >= w.meta && !estado.emblemas.includes(w.emblema)) {
                    estado.emblemas.push(w.emblema);
                    avisar(`Conquista concluída! Emblema desbloqueado: ${w.emblema}`);
                } else avisar(`Conquista "${cod}": ${atual}/${w.meta}`);
                return salvar();
            }
            case 'play_trax_sound': return tela.tocarTrax(w);
        }
    }

    // ---------- Entrada e saída da sala

    const limpar = dados => { dados.moveis = dados.moveis.filter(m => !m.temporario); for (const m of dados.moveis) { delete m.rodando; delete m.jogando; } };
    function saindo() {
        if (!motor.sala) return;
        deSaida = true;
        try { disparar({ tipo: 'saida' }); } finally { deSaida = false; }
        limpar(motor.sala.dados);
    }
    function entrou() {
        const { dados } = motor.sala;
        alarmes = new WeakMap(); vezes = new WeakMap(); zerado = performance.now(); placar = [0, 0, 0, 0, 0]; equipe = eu.equipe = 0; congelado = null; motor.aparencias = new WeakMap(); motor.cliques = new WeakMap();
        transacoes.clear(); tela.resetar(); clearTimeout(efeitoTimer);
        for (const [chave, tipo] of [['bots', 'bot'], ['mascotes', 'pet']]) {
            for (const reg of dados[chave] ?? []) {
                const casa = casaLivre([reg.x, reg.y]);
                const a = new Avatar(reg.nome, reg.figura || FIGURA_BOT, casa[0], casa[1], reg.dir ?? 2);
                a.tipo = tipo; motor.avatares.push(a); motor.figurino.carregar(a.figura);
            }
        }
        motor.assentar();
        for (const v of dados.moveis) if (v.classe.startsWith('wf_var_') && !cfg(v).dura && v.classe !== 'wf_var_dailytask') for (const c of [dados.varsHabbo, dados.varsSala, ...dados.moveis.map(m => m.vars)]) if (c) delete c[v.idWired];
        for (const imp of dados.moveis.filter(m => m.classe === 'wf_xtra_var_import')) {
            const w = cfg(imp), res = w.variavel ? resolverVariavel(w.variavel, imp, { pilha: [], habbo: true, vars: {} }, mundo(), true) : null;
            if (!res?.v || res.somenteLeitura || res.virtual) continue;
            for (const linha of (w.dados || '').split('\n')) {
                const par = linha.match(/^\s*([^=]+?)\s*=\s*(-?\d+)\s*$/);
                if (par) for (const c of res.cofres) c[res.chave] = { criada: Date.now(), ...c[res.chave], v: +par[2], mudou: Date.now() };
            }
        }
        for (const m of dados.moveis) { if (PLACA.test(m.classe) || BLOB.test(m.classe)) m.estado = 0; if (ehRelogio(m)) marcarTempo(m, m.tempo ?? inicial(m)); }
        mostrarPlacar();
        disparar({ tipo: 'inicio' }); disparar({ tipo: 'entrada' });
    }

    // ---------- Janela: um bloco por campo da tabela, com os textos do Habbo

    function fechar() { janela.hidden = true; motor.marcados = motor.area = motor.eventos.marcar = motor.eventos.marcarCasa = null; }

    const bloco = (titulo, ...itens) => novo('fieldset', {}, novo('legend', { textContent: titulo }), ...itens);
    const marca = (type, name, texto, checked) => novo('label', {}, novo('input', { type, name, checked }), ` ${texto}`);
    const selecao = (titulo, itens, valor) => { const s = novo('select', { ariaLabel: titulo }, ...itens.map(([v, t]) => new Option(t, v, false, String(v) === String(valor)))); return [s, bloco(titulo, s)]; };
    const DONOS = { user: 'Usuário', furni: 'Mobi', room: 'Quarto', context: 'Contexto', echo: 'Eco', pointer: 'Ponteiro', reference: 'Referência', quest: 'Tarefa', quest_chain: 'Cadeia', dailytask: 'Diária' };

    // Devolve o que mostrar e como ler o valor na hora de salvar.
    function campo(c, valor) {
        const entrada = props => novo('input', { ariaLabel: c.titulo, ...props });
        const num = v => v === '' ? null : +v;
        switch (c.t) {
            case 'aviso': return { no: novo('p', { textContent: c.texto }) };
            case 'registros': return { no: bloco('Visualizar registros', novo('pre', { textContent: registros.slice(-10).join('\n') || 'Nenhum registro ainda.' })) };
            case 'regua': {
                const r = entrada({ type: 'range', min: c.min, max: c.max, step: c.passo, value: valor, ariaLabel: c.titulo.replace('{v}', '') }), no = bloco('', r);
                (r.oninput = () => { no.firstChild.textContent = c.titulo.replace('{v}', r.value); })();
                return { no, ler: () => +r.value };
            }
            case 'numero': { const e = entrada({ type: 'number', min: c.min, max: c.max, step: c.passo, value: valor, required: true }); return { no: bloco(c.titulo, e), ler: () => +e.value }; }
            case 'faixa': {
                const l = [0, 1].map(i => entrada({ type: 'number', min: c.min, max: c.max, value: valor?.[i] ?? '', placeholder: ['de', 'até'][i], ariaLabel: `${c.titulo} ${['de', 'até'][i]}` }));
                return { no: bloco(`${c.titulo} (vazio: não filtrar)`, novo('div', { className: 'lado' }, ...l)), ler: () => l.map(e => num(e.value)) };
            }
            case 'opcao': { const l = c.itens.map(([v, t]) => marca('radio', c.nome, t, v === valor || v === +valor)); return { no: bloco(c.titulo, ...l), ler: () => c.itens[Math.max(0, l.findIndex(r => r.firstChild.checked))][0] }; }
            case 'varias': { const l = c.itens.map(([v, t]) => marca('checkbox', c.nome, t, valor.includes(v))); return { no: bloco(c.titulo, ...l), ler: () => c.itens.filter((_, i) => l[i].firstChild.checked).map(([v]) => v) }; }
            case 'escolha': { const [s, no] = selecao(c.titulo, c.itens, valor); return { no, ler: () => +s.value }; }
            case 'caixa': { const no = marca('checkbox', c.nome, c.texto, !!valor); return { no, ler: () => no.firstChild.checked }; }
            case 'texto': { const e = entrada({ maxLength: c.max, value: valor }); return { no: bloco(c.titulo, e), ler: () => e.value.trim() }; }
            case 'linhas': { const e = novo('textarea', { rows: 4, maxLength: 1000, value: valor, placeholder: c.dica, ariaLabel: c.titulo }); return { no: bloco(c.titulo, e), ler: () => e.value }; }
            case 'data': { const e = entrada({ type: 'datetime-local', value: valor }); return { no: bloco(c.titulo, e), ler: () => e.value }; }
            case 'cor': { const e = entrada({ type: 'color', value: valor }); return { no: bloco(c.titulo, e), ler: () => e.value }; }
            case 'quem': {
                const e = entrada({ maxLength: 18, value: valor || '', ariaLabel: 'Nome do Habbo' }), l = [marca('radio', 'quem', 'Qualquer Habbo', !valor), marca('radio', 'quem', 'Especificar Habbo', !!valor)], no = bloco('Selecione o nome do ativador:', ...l, e);
                (no.onchange = () => { e.hidden = l[0].firstChild.checked; })();
                return { no, ler: () => l[0].firstChild.checked ? '' : e.value.trim() };
            }
            case 'lista': {
                const itens = c.de === 'salas' ? estado.salas.map(s => [s.id ??= crypto.randomUUID(), s.nome])
                    : variaveis(motor.sala.dados.moveis).map(v => [v.idWired, `${v.wired.nome} (${DONOS[v.classe.slice(7)]})`]);
                const [s, no] = selecao(c.titulo, [['', itens.length ? 'Nenhuma' : c.de === 'salas' ? 'Nenhum quarto' : 'Coloque e configure antes uma caixa de variável'], ...itens], valor);
                return { no, ler: () => s.value };
            }
            case 'vizinhos': {
                const l = [];
                for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const v = `${x},${y}`; l.push(novo('input', { type: 'checkbox', value: v, checked: valor.includes(v), ariaLabel: `Casa ${v}`, className: x || y ? '' : 'centro' })); }
                return { no: bloco(c.titulo, novo('div', { className: 'vizinhos' }, ...l)), ler: () => l.filter(e => e.checked).map(e => e.value) };
            }
            case 'area': {
                let area = valor, aberta = false;
                const no = bloco(c.titulo, 'Clique em um canto da área no quarto e depois no canto oposto.');
                const pintar = () => { motor.area = []; if (area) for (let y = Math.min(area[1], area[3]); y <= Math.max(area[1], area[3]); y++) for (let x = Math.min(area[0], area[2]); x <= Math.max(area[0], area[2]); x++) motor.area.push([x, y]); };
                motor.eventos.marcarCasa = ([x, y]) => { area = aberta ? [area[0], area[1], x, y] : [x, y, x, y]; aberta = !aberta; pintar(); };
                pintar();
                return { no, ler: () => area };
            }
        }
    }

    function configurar(m) {
        abrirPainel(null); motor.selecionar(null); fechar();
        const { sala } = motor, { moveis } = sala.dados, { nome, desc } = sala.info(m), w = cfg(m), p = pecaDe(m.classe), campos = [], ler = {};
        const por = (c, valor = w[c.nome]) => { const { no, ler: l } = campo(c, valor); if (l) ler[c.nome] = l; campos.push(no); };
        const falta = faltaPara(m.classe);
        if (!p) campos.push(novo('p', { textContent: falta ? `Esta peça ainda não funciona: ela precisa de ${falta}, e este hotel ainda não tem isso.` : 'Este mobi Wired ainda não funciona neste hotel.' }));
        p?.campos.forEach(c => por(c));
        const pilha = moveis.filter(a => a.x === m.x && a.y === m.y), nomes = f => pilha.filter(f).map(a => sala.info(a).nome).join(', ');

        const listas = !p ? [] : [...(p.mobis || p.dono ? [['ids', p.mobis?.length ? p.mobis : null]] : []), ...(p.mobis2 ? [['ids2', p.mobis2]] : [])].map(([chave, titulo]) => ({ chave, titulo, set: new Set(alvosDe(m, moveis, chave)) }));
        if (listas.length) {
            let atual = listas[0];
            const contagem = novo('strong'), contar = () => { contagem.textContent = `Selecionar Mobi [${atual.set.size}/${MAX_MOBIS}]`; motor.marcados = atual.set; };
            const abas = listas.length > 1 ? listas.map((l, i) => { const r = marca('radio', 'qualLista', l.titulo, !i); r.onchange = () => { atual = l; contar(); }; return r; }) : [];
            campos.push(bloco('', contagem, ...abas, novo('span', { textContent: 'Você deve selecionar um ou mais mobis para esta ação. Você pode selecionar ou cancelar a seleção de mobis no seu quarto clicando neles.' })));
            motor.eventos.marcar = a => {
                if (a.lado || ehWired(a) !== !!p.caixas) return;
                if (!atual.set.delete(a) && atual.set.size < MAX_MOBIS) atual.set.add(a);
                contar();
            };
            contar();
        } else motor.marcados = new Set();

        if (p && ['act', 'cnd', 'xtra'].includes(p.grupo)) {
            const avancadas = [], fonte = (chave, titulo, itens) => { const [s, no] = selecao(titulo, itens, m.wired?.[chave] ?? itens[0][0]); ler[chave] = () => s.value; avancadas.push(no); };
            if (p.dono || p.mobis && !p.caixas && !p.foto && !m.classe.endsWith('send_signal')) fonte('fonte', 'Selecione a fonte do Mobi:', [['escolhidos', 'Use mobis escolhidos'], ['gatilho', 'Use o item de ativação'], ['seletor', 'Usar mobis do seletor'], ['sinal', 'Usar mobis do sinal'], ['todos', 'Todos os mobis do quarto']]);
            if (p.dono || p.habbo || m.classe.endsWith('output_username')) fonte('fonteHabbo', 'Selecionar usuários fonte:', [['gatilho', 'Use o usuário acionador'], ['seletor', 'Usar usuários do seletor'], ['sinal', 'Usar usuários do Sinal'], ['todos', 'Todos os usuários no quarto']]);
            if (avancadas.length) campos.push(novo('details', {}, novo('summary', { textContent: 'Configurações avançadas' }), ...avancadas));
        }
        if (m.classe === 'wf_xtra_var_leaderboard') {
            const v = acharVariavel(w.variavel, moveis), linhas = montarPlacar(v, w, mundo());
            campos.push(bloco('Prévia do placar', novo('pre', { textContent: linhas.length ? linhas.map((l, i) => `${i + 1}. ${l.nome}: ${l.valor}`).join('\n') : 'Sem registros ainda.' })));
        }
        if (p?.grupo === 'act') por({ t: 'regua', nome: 'atraso', titulo: 'Efeito de atraso de {v} segundos', min: 0, max: 10, passo: .5 }, m.wired?.atraso ?? 0);
        if (semHabbo(m) && pilha.some(pedeHabbo)) campos.push(bloco('Aviso: Efeitos incompatíveis', `Este Ativador não especifica um Habbo. Você juntou este Ativador com Efeitos (${nomes(pedeHabbo)}) que precisam de alguém para ativá-lo.`));
        if (pedeHabbo(m) && pilha.some(semHabbo)) campos.push(bloco('Aviso: Ativadores incompatíveis', `Este Efeito precisa de um Habbo para ativá-lo. (${nomes(semHabbo)})`));

        form.replaceChildren(novo('div', {}, icone(m.classe), novo('strong', { textContent: nome })), novo('p', { textContent: / desc$/.test(desc) ? '' : desc }), ...campos,
            novo('div', { className: 'acoes' }, novo('button', { textContent: 'Pronto', disabled: !p }), novo('button', { type: 'button', textContent: 'Cancelar', onclick: fechar })));
        form.onsubmit = e => {
            e.preventDefault();
            const ids = l => [...l].filter(a => moveis.includes(a)).map(a => a.idWired ??= crypto.randomUUID());
            m.idWired ??= crypto.randomUUID();
            m.wired = { ...Object.fromEntries(Object.entries(ler).map(([k, f]) => [k, f()])), ...Object.fromEntries(listas.map(l => [l.chave, ids(l.set)])) };
            if (p.foto) m.wired.fotos = Object.fromEntries([...listas[0].set].map(({ idWired, estado = 0, dir, x, y, z }) => [idWired, { estado, dir, x, y, z }]));
            alarmes.delete(m); vezes.delete(m); salvar(); fechar();
        };
        janela.hidden = false;
    }

    // ---------- Configuração dos mobis auxiliares (baús, interfaces e contratos)

    function configurarEspecial(m) {
        abrirPainel(null); motor.selecionar(null); fechar();
        const { nome } = motor.sala.info(m), campos = [];
        let salvarEspecial = () => {};
        if (m.classe.startsWith('wf_storage_coins')) {
            m.bau ??= { moedas: { creditos: 0, duckets: 0, diamantes: 0 }, itens: [] };
            const cr = novo('input', { type: 'number', min: 0, value: m.bau.moedas.creditos ?? 0 });
            const dk = novo('input', { type: 'number', min: 0, value: m.bau.moedas.duckets ?? 0 });
            const dm = novo('input', { type: 'number', min: 0, value: m.bau.moedas.diamantes ?? 0 });
            campos.push(bloco('Créditos no baú:', cr), bloco('Duckets no baú:', dk), bloco('Diamantes no baú:', dm));
            salvarEspecial = () => { m.bau.moedas = { creditos: +cr.value || 0, duckets: +dk.value || 0, diamantes: +dm.value || 0 }; };
        } else if (m.classe.startsWith('wf_storage_furni')) {
            m.bau ??= { moedas: {}, itens: [] };
            const ta = novo('textarea', { rows: 5, placeholder: 'classe=quantidade\nex: chair_plasto=2', value: (m.bau.itens ?? []).map(it => `${it.classe}=${it.qtd ?? 1}`).join('\n') });
            campos.push(bloco('Mobis guardados (classe=qtd):', ta));
            salvarEspecial = () => {
                m.bau.itens = ta.value.split('\n').map(l => l.match(/^\s*([^=\s]+)\s*=\s*(\d+)\s*$/)).filter(Boolean).map(([, classe, qtd]) => ({ classe, qtd: +qtd }));
            };
        } else if (m.classe.startsWith('wf_ui_')) {
            const u = m.uiCfg ??= {};
            const id = novo('input', { value: u.idUi ?? '', maxLength: 30 });
            const tit = novo('input', { value: u.titulo ?? nome, maxLength: 60 });
            const txt = novo('textarea', { rows: 3, value: u.texto ?? '', maxLength: 200 });
            const opc = novo('textarea', { rows: 3, value: u.opcoes ?? '', placeholder: 'Uma opção por linha' });
            campos.push(bloco('ID da interface:', id), bloco('Título:', tit), bloco('Mensagem:', txt), bloco('Opções:', opc));
            salvarEspecial = () => { m.uiCfg = { idUi: id.value.trim(), titulo: tit.value.trim(), texto: txt.value.trim(), opcoes: opc.value }; };
        } else if (m.classe.startsWith('wf_contract_')) {
            const c = m.contractCfg ??= { titulo: nome, moeda: 'creditos', valor: 10, premio: '' };
            const tit = novo('input', { value: c.titulo ?? nome, maxLength: 40 });
            const [moedaSel, moedaBloco] = selecao('Moeda:', [['creditos', 'Créditos'], ['duckets', 'Duckets'], ['diamantes', 'Diamantes']], c.moeda);
            const val = novo('input', { type: 'number', min: 0, value: c.valor ?? 10 });
            const prem = novo('input', { value: c.premio ?? '', maxLength: 60 });
            campos.push(bloco('Título:', tit), moedaBloco, bloco('Valor:', val), bloco('Classe de mobi prêmio:', prem));
            salvarEspecial = () => { m.contractCfg = { titulo: tit.value.trim(), moeda: moedaSel.value, valor: +val.value || 0, premio: prem.value.trim() }; };
        } else if (m.classe === 'wf_label') {
            const txt = novo('input', { value: m.rotulo ?? '', maxLength: 60, placeholder: 'Texto da anotação' });
            const fixo = marca('checkbox', 'fixo', 'Mostrar sempre sobre o mobi', m.rotuloFixo !== false);
            campos.push(bloco('Anotação Wired:', txt), fixo);
            salvarEspecial = () => { m.rotulo = txt.value.trim(); m.rotuloFixo = fixo.firstChild.checked; };
        }
        form.replaceChildren(novo('div', {}, icone(m.classe), novo('strong', { textContent: nome })), ...campos,
            novo('div', { className: 'acoes' }, novo('button', { textContent: 'Pronto' }), novo('button', { type: 'button', textContent: 'Cancelar', onclick: fechar })));
        form.onsubmit = e => { e.preventDefault(); salvarEspecial(); salvar(); fechar(); };
        janela.hidden = false;
    }

    function itensMenuContexto(onde) {
        const moveis = motor.sala?.dados.moveis ?? [], modo = onde === 'avatar' ? 0 : 1;
        return moveis.filter(m => m.classe === 'wf_xtra_context_menu_item').map(m => cfg(m)).filter(w => w.rotulo && (w.onde === 2 || w.onde === modo));
    }

    function clicarMenuContexto(item, mobi) {
        disparar({ tipo: 'menu_contexto', idAcao: item.idAcao, rotulo: item.rotulo, mobi, habbo: true });
    }

    return {
        disparar, configurar, fechar, pisou, passoAvatar, usarRelogio, estadoMudou, saindo, entrou, receberSyncRede,
        ehPlacar: m => PLACAR.test(m.classe), ehEspecial: m => ESPECIAL.test(m.classe), configurarEspecial,
        ehRoda: m => m.classe === 'wf_colorwheel', girarRoda,
        ehHighscore: m => HIGHSCORE.test(m.classe), abrirHighscore,
        itensMenuContexto, clicarMenuContexto,
        podeUsar: m => !motor.cliques.get(m)?.semUso,
        posDesenho: ctx => tela.desenharExtras(ctx),
        get congelado() { return !!congelado; },
    };
}
