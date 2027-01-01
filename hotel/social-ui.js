// Vista do hotel, central de notificações e painel de Comunidade e Moderação.
import { pedir } from './conta-ui.js';
import { TELA } from './motor/avatar.js';
import { EMBLEMAS, nivelJogador } from './motor/jogos.js';
import {
    adicionarAmigo, adicionarNotificacao, alternarBloqueio, criarDenuncia, criarGrupo,
    entrarNoGrupo, estaBloqueado, normalizarNome, registrarDm, removerAmigo, sairDoGrupo,
} from './motor/social.js';

import { tocar } from './som.js';

const SOM_DE = { dm: 'mensagem', amizade: 'convite', campainha: 'campainha', social: 'respeito', presente: 'moeda' };

export function ligarSocial({ motor, eu, estado, figurino, novo, avisar, salvar, abrirPainel, entrarSala, salasPublicas, getSalaAtual, chat, onProgresso, onAbrirTroca }) {
    const vistaEl = document.querySelector('#vista-hotel');
    const vistaCanvas = vistaEl.querySelector('#vista-canvas');
    const notifEl = document.querySelector('#notificacoes');
    const notifQtd = document.querySelector('#notif-qtd');
    const comEl = document.querySelector('#comunidade');
    const comCorpo = comEl.querySelector('.com-corpo');
    const comAbas = [...comEl.querySelectorAll('.abas button')];

    let abaCom = 'perfil';
    let conversaAtual = '';

    // ---------- Notificações

    function atualizarBadgeNotif() {
        const naoLidas = (estado.notificacoes ?? []).filter(n => !n.lida).length;
        if (!notifQtd) return;
        notifQtd.textContent = naoLidas || '';
        // O "!" do balão só aparece quando há o que ler.
        notifQtd.previousElementSibling.src = `icones/barra/mensagens${naoLidas ? '' : '-vazio'}.png`;
    }

    function notificar(tipo, texto, acao = null) {
        if (SOM_DE[tipo]) tocar(SOM_DE[tipo]);
        adicionarNotificacao(estado, { tipo, texto, acao });
        salvar();
        atualizarBadgeNotif();
        if (!notifEl.hidden) renderizarNotificacoes();
    }

    function renderizarNotificacoes() {
        const lista = estado.notificacoes ?? [];
        const wrap = notifEl.querySelector('.notif-lista');
        if (!lista.length) {
            wrap.replaceChildren(novo('p', { className: 'vazio-txt', textContent: 'Tudo tranquilo por aqui.' }));
            return;
        }
        wrap.replaceChildren(...lista.map(n => novo('div', { className: `notif-item${n.lida ? '' : ' nova'}` },
            novo('span', { textContent: n.texto }),
            novo('time', { textContent: new Date(n.hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }),
        )));
    }

    notifEl.querySelector('[data-notif=ler]').onclick = () => {
        (estado.notificacoes ?? []).forEach(n => { n.lida = true; });
        salvar(); atualizarBadgeNotif(); renderizarNotificacoes();
    };
    notifEl.querySelector('[data-notif=limpar]').onclick = () => {
        estado.notificacoes = []; salvar(); atualizarBadgeNotif(); renderizarNotificacoes();
    };

    // ---------- Vista do Hotel

    function desenharCenarioHotel() {
        const c = vistaCanvas, ctx = c.getContext('2d');
        const w = c.width, h = c.height, hora = new Date().getHours();
        const noite = hora >= 19 || hora < 6, tarde = hora >= 16 && hora < 19;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (noite) { g.addColorStop(0, '#0f1c3a'); g.addColorStop(1, '#263d6e'); }
        else if (tarde) { g.addColorStop(0, '#3f5a99'); g.addColorStop(.6, '#d97a54'); g.addColorStop(1, '#f4c06d'); }
        else { g.addColorStop(0, '#3b95c4'); g.addColorStop(1, '#9be0f7'); }
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        // Sol / lua e estrelas
        if (noite) {
            ctx.fillStyle = '#fff9d6';
            for (let i = 0; i < 32; i++) ctx.fillRect((i * 97) % w, (i * 43) % Math.floor(h * .45), i % 3 ? 2 : 3, i % 3 ? 2 : 3);
            ctx.beginPath(); ctx.arc(w - 110, 68, 22, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillStyle = '#ffef96'; ctx.beginPath(); ctx.arc(w - 120, 72, 28, 0, Math.PI * 2); ctx.fill();
        }
        // Nuvens
        ctx.fillStyle = noite ? '#ffffff1a' : '#ffffffaa';
        for (const [cx, cy, cw] of [[120, 60, 90], [340, 95, 110], [600, 50, 80]]) {
            ctx.fillRect(cx, cy, cw, 16); ctx.fillRect(cx + 16, cy - 10, cw - 32, 12);
        }
        // Gramado e calçada
        ctx.fillStyle = '#4c8f43'; ctx.fillRect(0, h - 82, w, 82);
        ctx.fillStyle = '#cfd4d8'; ctx.fillRect(0, h - 42, w, 24);
        // Prédio principal do Hotel Aurora
        const bx = Math.round(w / 2 - 140), by = h - 258;
        ctx.fillStyle = '#e7d9bf'; ctx.fillRect(bx, by, 280, 210);
        ctx.fillStyle = '#2f7f86'; ctx.fillRect(bx - 12, by - 14, 304, 18);
        ctx.fillStyle = '#c4a982'; ctx.fillRect(bx + 210, by, 70, 210);
        // Janelas
        for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
            const acesa = (row + col + hora) % 3 !== 0;
            ctx.fillStyle = noite && acesa ? '#ffe27a' : '#73b4d4';
            ctx.fillRect(bx + 22 + col * 36, by + 26 + row * 30, 22, 18);
            ctx.strokeStyle = '#14232a'; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 22 + col * 36, by + 26 + row * 30, 22, 18);
        }
        // Porta e toldo
        ctx.fillStyle = '#14232a'; ctx.fillRect(bx + 82, h - 86, 56, 40);
        ctx.fillStyle = '#f0b429'; ctx.fillRect(bx + 72, h - 98, 76, 12);
        // Letreiro
        ctx.fillStyle = '#14232a'; ctx.fillRect(bx + 54, by - 50, 172, 30);
        ctx.strokeStyle = '#f0b429'; ctx.lineWidth = 2; ctx.strokeRect(bx + 54, by - 50, 172, 30);
        ctx.fillStyle = '#f0b429'; ctx.font = 'bold 16px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('HOTEL AURORA', bx + 140, by - 35);
    }

    function abrirVistaHotel() {
        abrirPainel(null);
        desenharCenarioHotel();
        const nv = nivelJogador(estado.xp ?? 0);
        const av = vistaEl.querySelector('.vista-avatar');
        const img = figurino.compor(eu.figura, 2, { base: 'std' });
        const c = novo('canvas', { width: 80, height: 112 });
        if (img) c.getContext('2d').drawImage(img, -(TELA.x + 32 - 40), -(TELA.y - 102));
        av.replaceChildren(
            c,
            novo('div', {},
                novo('strong', { textContent: `${estado.nome} · Nv ${nv.nivel}` }),
                novo('p', { textContent: estado.lema || 'Sem lema definido.' }),
                novo('small', { textContent: `${estado.moedas.creditos}c · ${estado.moedas.duckets}dk · ${estado.moedas.diamantes}dm · ${estado.respeitos ?? 0} respeitos` }),
            ),
        );
        const salasEl = vistaEl.querySelector('.vista-salas');
        salasEl.replaceChildren(...salasPublicas.map(s => novo('button', { type: 'button', textContent: s.nome, onclick: () => { vistaEl.hidden = true; entrarSala(s); } })));
        vistaEl.hidden = false;
    }

    vistaEl.querySelector('[data-vista=fechar]').onclick = () => { vistaEl.hidden = true; };
    vistaEl.querySelectorAll('[data-vista-painel]').forEach(b => {
        b.onclick = () => { vistaEl.hidden = true; abrirPainel(b.dataset.vistaPainel); };
    });

    // ---------- Comunidade e Moderação

    function renderizarPerfil() {
        const nv = nivelJogador(estado.xp ?? 0);
        const img = figurino.compor(eu.figura, 2, { base: 'std' });
        const c = novo('canvas', { width: 80, height: 112 });
        if (img) c.getContext('2d').drawImage(img, -(TELA.x + 32 - 40), -(TELA.y - 102));
        const emblemasAtivos = new Set(estado.emblemas ?? []);
        const desbl = estado.emblemasDesbloqueados ?? ['AURORA'];
        const gradeEmb = novo('div', { className: 'emb-grade' }, ...desbl.map(cod => {
            const def = EMBLEMAS.find(e => e.codigo === cod) ?? { codigo: cod, nome: cod, cor: '#2f7f86' };
            const b = novo('button', { type: 'button', title: `${def.nome} (${emblemasAtivos.has(cod) ? 'ativo' : 'clique para equipar'})`, textContent: def.nome, onclick: () => {
                if (emblemasAtivos.has(cod)) estado.emblemas = estado.emblemas.filter(x => x !== cod);
                else if (estado.emblemas.length < 5) estado.emblemas.push(cod);
                else return avisar('Você pode exibir até 5 emblemas.');
                salvar(); renderizarPerfil();
            } });
            b.style.borderColor = def.cor; b.setAttribute('aria-pressed', emblemasAtivos.has(cod));
            return b;
        }));
        const salasEl = novo('div', { className: 'perfil-salas' }, ...estado.salas.slice(0, 6).map(s => novo('button', { type: 'button', textContent: s.nome, onclick: () => { abrirPainel(null); entrarSala(s); } })));
        comCorpo.replaceChildren(
            novo('div', { className: 'perfil-topo' }, c,
                novo('div', {},
                    novo('strong', { textContent: estado.nome }),
                    novo('p', { textContent: estado.lema || 'Sem lema.' }),
                    novo('small', { textContent: `Nível ${nv.nivel} (${nv.xpNoNivel}/${nv.xpNecessario} XP) · ${estado.respeitos ?? 0} respeitos · ${(estado.amigos ?? []).length} amigos` }),
                    novo('small', { textContent: `No hotel desde ${new Date(estado.criadoEm ?? Date.now()).toLocaleDateString('pt-BR')}` }),
                ),
            ),
            novo('h3', { textContent: 'Emblemas no perfil (até 5)' }), gradeEmb,
            novo('h3', { textContent: 'Minhas salas' }), salasEl,
        );
    }

    function renderizarAmigos() {
        const input = novo('input', { placeholder: 'Nome do jogador', maxLength: 18 });
        const addForm = novo('form', { className: 'lado-form' }, input, novo('button', { type: 'submit', textContent: 'Adicionar' }));
        addForm.onsubmit = async e => {
            e.preventDefault();
            const nome = input.value.trim();
            if (!nome || normalizarNome(nome) === normalizarNome(estado.nome)) return;
            adicionarAmigo(estado, { nome });
            onProgresso?.('sociavel', 1);
            salvar();
            await pedir('/amizade', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'pedir', para: nome }) }).catch(() => {});
            avisar(`${nome} adicionado aos amigos!`);
            renderizarAmigos();
        };
        const pedidos = (estado.pedidosAmizade ?? []).map(nome => novo('div', { className: 'com-item' },
            novo('strong', { textContent: `Pedido de ${nome}` }),
            novo('div', { className: 'acoes' },
                novo('button', { type: 'button', textContent: 'Aceitar', onclick: () => {
                    estado.pedidosAmizade = estado.pedidosAmizade.filter(n => n !== nome);
                    adicionarAmigo(estado, { nome }); onProgresso?.('sociavel', 1); salvar();
                    pedir('/amizade', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'aceitar', para: nome }) }).catch(() => {});
                    renderizarAmigos();
                } }),
                novo('button', { type: 'button', textContent: 'Recusar', onclick: () => {
                    estado.pedidosAmizade = estado.pedidosAmizade.filter(n => n !== nome); salvar(); renderizarAmigos();
                } }),
            ),
        ));
        const agentes = window.equipeHotel().map(a => novo('div', { className:'com-item' },
            novo('strong', {}, '@'+a.nome+' · '+a.funcao),
            novo('button', { type:'button', onclick:()=>parent.abrirMensageiro(a.id) }, 'DM')));
        const lista = (estado.amigos ?? []).map(a => novo('div', { className: 'com-item' },
            novo('div', {}, novo('strong', { textContent: `${estado.relacoes?.[a.nome] ? estado.relacoes[a.nome] + ' ' : ''}${a.nome}` }), novo('small', { textContent: a.lema || 'Amigo' })),
            novo('div', { className: 'acoes' },
                novo('button', { type: 'button', textContent: 'DM', onclick: () => { conversaAtual = a.nome; abaCom = 'mensagens'; renderizarComunidade(); } }),
                novo('button', { type: 'button', textContent: 'Trocar', onclick: () => onAbrirTroca?.(a.nome) }),
                novo('button', { type: 'button', textContent: '×', title: 'Remover amigo', onclick: () => { removerAmigo(estado, a.nome); salvar(); renderizarAmigos(); } }),
            ),
        ));
        comCorpo.replaceChildren(
            addForm,
            ...(pedidos.length ? [novo('h3', { textContent: 'Pedidos pendentes' }), ...pedidos] : []),
            novo('h3', { textContent: `Amigos (${lista.length + agentes.length})` }),
            ...lista.filter((_,i)=>window.amigoOnline(estado.amigos[i].nome)), ...agentes,
            ...lista.filter((_,i)=>!window.amigoOnline(estado.amigos[i].nome)), ...(!lista.length && !agentes.length ? [novo('p', { className: 'vazio-txt', textContent: 'Nenhum amigo ainda.' })] : []),
        );
    }

    function renderizarMensagens() {
        const contatos = [...new Set([...(estado.amigos ?? []).map(a => a.nome), ...Object.keys(estado.mensagensPrivadas ?? {})])];
        if (!conversaAtual && contatos[0]) conversaAtual = contatos[0];
        const destIn = novo('input', { value: conversaAtual, placeholder: 'Nome do destinatário', maxLength: 18 });
        const sel = novo('select', { onchange: () => { if (sel.value) { conversaAtual = sel.value; renderizarMensagens(); } } },
            new Option('Conversas…', ''), ...contatos.map(n => new Option(n, n, false, normalizarNome(n) === normalizarNome(conversaAtual))));
        const k = normalizarNome(conversaAtual);
        const hist = novo('div', { className: 'dm-hist' }, ...(estado.mensagensPrivadas?.[k] ?? []).map(m => novo('p', { className: normalizarNome(m.de) === normalizarNome(estado.nome) ? 'eu' : '' },
            novo('strong', { textContent: `${m.de}: ` }), m.texto,
        )));
        const txt = novo('input', { placeholder: 'Mensagem privada…', maxLength: 200 });
        const form = novo('form', { className: 'lado-form' }, txt, novo('button', { type: 'submit', textContent: 'Enviar' }));
        form.onsubmit = async e => {
            e.preventDefault();
            const para = destIn.value.trim(), texto = txt.value.trim();
            if (!para || !texto) return;
            conversaAtual = para;
            registrarDm(estado, para, { de: estado.nome, texto, hora: Date.now() });
            tocar('enviada');
            salvar();
            await pedir('/mensagens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ para, texto }) }).catch(() => {});
            renderizarMensagens();
        };
        comCorpo.replaceChildren(sel, destIn, hist, form);
        hist.scrollTop = hist.scrollHeight;
    }

    function renderizarGrupos() {
        const nomeIn = novo('input', { placeholder: 'Nome do grupo', maxLength: 40, required: true });
        const descIn = novo('input', { placeholder: 'Descrição', maxLength: 120 });
        const cor1 = novo('input', { type: 'color', value: '#2f7f86', ariaLabel: 'Cor principal' });
        const cor2 = novo('input', { type: 'color', value: '#f0b429', ariaLabel: 'Cor secundária' });
        const emb = novo('input', { value: '★', maxLength: 2, ariaLabel: 'Símbolo', style: 'width:46px' });
        const form = novo('form', { className: 'grupo-form' },
            nomeIn, descIn,
            novo('div', { className: 'lado' }, cor1, cor2, emb, novo('button', { type: 'submit', textContent: 'Criar' })),
        );
        form.onsubmit = e => {
            e.preventDefault();
            const g = criarGrupo(estado, { nome: nomeIn.value, desc: descIn.value, cor1: cor1.value, cor2: cor2.value, emblema: emb.value, salaId: getSalaAtual()?.id ?? '', criador: estado.nome });
            if (g) { salvar(); avisar(`Grupo "${g.nome}" criado e vinculado ao WIRED!`); renderizarGrupos(); }
        };
        const itens = (estado.listaGrupos ?? []).map(g => {
            const ico = novo('span', { className: 'grupo-ico', textContent: g.emblema });
            ico.style.background = g.cor1; ico.style.borderColor = g.cor2;
            const sede = estado.salas.find(s => s.id === g.salaId);
            return novo('div', { className: 'com-item' },
                ico,
                novo('div', { style: 'flex:1;min-width:0' }, novo('strong', { textContent: g.nome }), novo('small', { textContent: g.desc || `${(g.membros ?? []).length} membro(s)` })),
                novo('div', { className: 'acoes' },
                    novo('button', { type: 'button', textContent: g.membro ? 'Sair' : 'Entrar', onclick: () => {
                        if (g.membro) sairDoGrupo(estado, g.id); else entrarNoGrupo(estado, g.id);
                        salvar(); renderizarGrupos();
                    } }),
                    ...(sede ? [novo('button', { type: 'button', textContent: 'Sede', onclick: () => { abrirPainel(null); entrarSala(sede); } })] : []),
                ),
            );
        });
        comCorpo.replaceChildren(novo('h3', { textContent: 'Criar grupo' }), form, novo('h3', { textContent: 'Grupos' }), ...(itens.length ? itens : [novo('p', { className: 'vazio-txt', textContent: 'Nenhum grupo criado ainda.' })]));
    }

    let denunciaAlvo = '';
    function renderizarModeracao() {
        const sala = getSalaAtual();
        const alvoDen = novo('input', { value: denunciaAlvo, placeholder: 'Quem denunciar', maxLength: 18 });
        const catDen = novo('select', {}, ...['Comportamento', 'Spam / Flood', 'Assédio', 'Golpe / Troca', 'Outro'].map(c => new Option(c)));
        const motDen = novo('textarea', { rows: 2, placeholder: 'Descreva o ocorrido (últimas 5 falas da sala vão anexadas)', maxLength: 300 });
        const fDen = novo('form', { className: 'grupo-form' }, alvoDen, catDen, motDen, novo('button', { type: 'submit', textContent: 'Enviar denúncia' }));
        fDen.onsubmit = async e => {
            e.preventDefault();
            if (!alvoDen.value.trim()) return avisar('Informe o nome do usuário.');
            const evidencias = chat.ultimasFalas(5);
            const den = criarDenuncia({ alvo: alvoDen.value, categoria: catDen.value, motivo: motDen.value, sala: sala?.nome ?? '', evidencias, autor: estado.nome });
            estado.denuncias ??= []; estado.denuncias.unshift(den); salvar();
            await pedir('/moderacao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'denunciar', sala: sala?.id ?? '', ...den }) }).catch(() => {});
            denunciaAlvo = ''; motDen.value = '';
            notificar('mod', `Denúncia contra ${den.alvo} enviada.`);
            avisar('Denúncia registrada.');
            renderizarModeracao();
        };

        const bloqIn = novo('input', { placeholder: 'Nome para bloquear', maxLength: 18 });
        const fBloq = novo('form', { className: 'lado-form' }, bloqIn, novo('button', { type: 'submit', textContent: 'Bloquear' }));
        fBloq.onsubmit = e => {
            e.preventDefault();
            const r = alternarBloqueio(estado.bloqueados, bloqIn.value);
            estado.bloqueados = r.lista; salvar(); bloqIn.value = ''; renderizarModeracao();
        };
        const bloqLista = (estado.bloqueados ?? []).map(n => novo('div', { className: 'com-item' },
            novo('span', { textContent: n }),
            novo('button', { type: 'button', textContent: 'Desbloquear', onclick: () => {
                estado.bloqueados = alternarBloqueio(estado.bloqueados, n).lista; salvar(); renderizarModeracao();
            } }),
        ));

        const modIn = novo('input', { placeholder: 'Alvo na sala', maxLength: 18 });
        const enviarMod = async (acao, minutos = 5) => {
            const alvo = modIn.value.trim();
            if (!alvo || !sala?.id) return;
            const r = await pedir('/moderacao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao, sala: sala.id, alvo, minutos }) }).catch(() => null);
            avisar(r?.ok ? `Ação "${acao}" aplicada em ${alvo}.` : r?.status === 404 ? `Não achei ninguém chamado ${alvo}.` : 'Só o dono da sala pode fazer isso.');
        };
        const fMod = novo('div', { className: 'grupo-form' }, modIn, novo('div', { className: 'acoes' },
            novo('button', { type: 'button', textContent: 'Silenciar 5m', onclick: () => enviarMod('silenciar', 5) }),
            novo('button', { type: 'button', textContent: 'Expulsar', onclick: () => enviarMod('expulsar') }),
            novo('button', { type: 'button', textContent: 'Banir', onclick: () => enviarMod('banir', 0) }),
        ));
        comCorpo.replaceChildren(
            novo('h3', { textContent: 'Denunciar' }), fDen,
            novo('h3', { textContent: 'Bloqueados (ocultam falas)' }), fBloq, ...bloqLista,
            novo('h3', { textContent: 'Moderar sala atual' }), fMod,
            ...(estado.denuncias?.length ? [novo('h3', { textContent: 'Denúncias enviadas' }), ...estado.denuncias.slice(0, 5).map(d => novo('p', { className: 'vazio-txt', textContent: `${d.alvo} · ${d.categoria} (${d.status})` }))] : []),
        );
    }

    function renderizarComunidade() {
        comAbas.forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === abaCom));
        ({ perfil: renderizarPerfil, amigos: renderizarAmigos, mensagens: renderizarMensagens, grupos: renderizarGrupos, moderacao: renderizarModeracao })[abaCom]?.();
    }
    comAbas.forEach(b => { b.onclick = () => { abaCom = b.dataset.aba; renderizarComunidade(); }; });

    return {
        alternarVistaHotel() { if (vistaEl.hidden) abrirVistaHotel(); else vistaEl.hidden = true; },
        abrirVistaHotel,
        abrirNotificacoes: renderizarNotificacoes,
        abrirComunidade(aba = abaCom, alvo = '') {
            abaCom = aba;
            if (aba === 'mensagens' && alvo) conversaAtual = alvo;
            if (aba === 'moderacao' && alvo) denunciaAlvo = alvo;
            renderizarComunidade();
        },
        notificar,
        atualizarBadgeNotif,
        receberDm(dm) {
            if (estaBloqueado(estado.bloqueados, dm.de)) return;
            registrarDm(estado, dm.de, dm); salvar();
            notificar('dm', `DM de ${dm.de}: ${dm.texto}`);
            if (!comEl.hidden && abaCom === 'mensagens') renderizarMensagens();
        },
        receberAmizade(ev) {
            if (ev.acao === 'pedir') {
                estado.pedidosAmizade ??= [];
                if (!estado.pedidosAmizade.includes(ev.de)) estado.pedidosAmizade.push(ev.de);
                salvar(); notificar('amizade', `${ev.de} enviou um pedido de amizade.`);
            } else if (ev.acao === 'aceitar') {
                adicionarAmigo(estado, { nome: ev.de }); salvar(); notificar('amizade', `${ev.de} aceitou seu pedido de amizade!`);
            }
            if (!comEl.hidden && abaCom === 'amigos') renderizarAmigos();
        },
        receberModeracao(ev) {
            if (ev.acao === 'silenciar') {
                notificar('mod', `Você foi silenciado por ${ev.minutos} min.`);
                avisar(`Você foi silenciado nesta sala por ${ev.minutos} minutos.`);
            } else if (ev.acao === 'expulsar' || ev.acao === 'banir') {
                notificar('mod', ev.acao === 'banir' ? 'Você foi banido da sala.' : 'Você foi expulso da sala.');
                avisar(ev.acao === 'banir' ? 'Você foi banido desta sala.' : 'Você foi expulso desta sala.');
                entrarSala(salasPublicas[0]);
            }
        },
    };
}
