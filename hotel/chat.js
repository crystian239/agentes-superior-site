import { pedir } from './conta-ui.js';
import { noMundo, PLACAS } from './motor/motor.js';
import { simples } from './motor/navegador.js';
import { tocar } from './som.js';
import { CHAT_PADRAO, abafarFala, alcanceFala, estaBloqueado, estaSilenciado, extrairCorHc } from './motor/social.js';
import { hcAtivo } from './motor/economia.js';

const ROSTOS = [[/>:\(|😠/, 'agr'], [/:-?\(|😢/, 'sad'], [/:-?o\b|😮/i, 'srp'], [/:-?[)D]|😀|🙂/, 'sml']];
const ATALHOS = {
    'o/': 'Acenar', ':wave': 'Acenar', ':acenar': 'Acenar', ':sit': 'Sentar', ':sentar': 'Sentar',
    ':stand': 'Levantar', ':levantar': 'Levantar', ':idle': 'Dormir', ':dormir': 'Dormir', ':acordar': 'Acordar',
    ':kiss': 'Beijo', ':beijo': 'Beijo', ':laugh': 'Rir', ':rir': 'Rir', ':jump': 'Pular', ':pular': 'Pular',
    ':help': 'Ajuda', ':ajuda': 'Ajuda', '_b': 'Curtir', ':d': 'Rir',
    ':pickall': 'Recolher tudo', ':recolher': 'Recolher tudo', ':recolhertudo': 'Recolher tudo',
    ':floor': 'Planta', ':planta': 'Planta',
};

const AGENTE = /^:(claude|codex|antigravity|muse)(?=\s|$)/i;

export function comando(texto) {
    const t = simples(texto.trim());
    if (Object.hasOwn(ATALHOS, t)) return [ATALHOS[t]];
    const [nome, valor, sobra] = t.split(/\s+/);
    const placa = [':sign', ':placa'].includes(nome);
    if (!placa && ![':dance', ':dancar'].includes(nome)) return;
    if (!placa && !valor) return ['Dançar'];
    if (sobra || !/^\d+$/.test(valor) || +valor > (placa ? PLACAS.length - 1 : 4)) return ['Ajuda'];
    return [placa ? 'Placa' : 'Dançar', +valor];
}

// Como no .exe: ":gritar mensagem" e ":sussurrar nome mensagem". O nome pode ter espaço: vale o mais comprido de quem está na sala.
export function lerFala(digitado, presentes) {
    const c = digitado.match(/^\s*:(sussurrar|whisper|gritar|shout)(\s+|$)/i);
    if (!c) return { modo: 'falar', texto: digitado.trim(), prefixo: 0 };
    const resto = digitado.slice(c[0].length);
    if (/gritar|shout/i.test(c[1])) return { modo: 'gritar', texto: resto.trim(), prefixo: c[0].length };
    const para = [...presentes].sort((a, b) => b.nome.length - a.nome.length)
        .find(p => resto.toLowerCase().startsWith(p.nome.toLowerCase()) && (resto.length === p.nome.length || resto[p.nome.length] === ' '));
    const prefixo = c[0].length + (para ? Math.min(resto.length, para.nome.length + 1) : 0);
    return { modo: 'sussurrar', para, texto: digitado.slice(prefixo).trim(), prefixo };
}

export function ligarChat({ motor, eu, estado, wired, novo, avisar, abrirPainel, agir, recolherTudo, getSalaAtual, getToken, onPessoas, onAvatar, onSalaEvento, onContaMudou, onWiredSync, onTroca, onCampainha, onInteracao, onDm, onAmizade, onModeracao, onPresente, onFalaLocal }) {
    const $ = s => document.querySelector(s), campo = $('#fala input');
    // Ambiente celular: no APK o pai e de outra origem (file:// x
    // https://hotel.local) e ler parent.comandoEquipe lanca
    // SecurityError -- a fala morria antes de enviar e o texto
    // ficava no campo (relato 01/01 02:24, botao enviar). So chama
    // funcao do pai se der para ler; senao a fala segue normal e o
    // pedido ao agente executa na ponte, como ja era na v4.05.
    const funcaoPai = nome => { try { return typeof parent[nome] === 'function' ? parent[nome] : null; } catch { return null; } };
    const equipe = () => { try { return window.equipeHotel?.() || []; } catch { return []; } };
    const mensagens = $('#mensagens'), baloes = $('#baloes'), historicos = new WeakMap();
    let conexao, chave, id, historico, presentes = [];
    const mostrar = () => { mensagens.scrollTop = mensagens.scrollHeight; };
    const cfgChat = () => ({ ...CHAT_PADRAO, ...(getSalaAtual?.()?.chatCfg ?? {}) });

    function noChat(texto) { campo.value = texto; campo.focus(); campo.oninput(); }
    function escolher(alvo) {
        const p = presentes.find(p => p.id === alvo);
        if (!p) return avisar('Esta pessoa já saiu da sala.');
        noChat(`:sussurrar ${p.nome} `);
    }

    function balao({ modo, texto, nome, de, para, fim: acabou, x: mx, y: my, soBalao }) {
        const meu = de === id, recado = modo === 'wired';
        if (!recado && !meu && nome && estaBloqueado(estado?.bloqueados, nome)) return;
        if (!meu && (para || acabou)) tocar('mensagem');   // sussurro, ou o agente terminou
        const cfg = cfgChat();
        const alc = !recado && !meu && mx != null && my != null ? alcanceFala(modo, [mx, my], eu.casa, cfg.alcance) : { visivel: true, distante: false };
        if (!alc.visivel) return;
        const corInfo = !recado ? extrairCorHc(texto, meu ? hcAtivo(estado) : true) : { texto, cor: null };
        const exibido = alc.distante ? abafarFala(corInfo.texto) : corInfo.texto;
        const autor = recado ? 'WIRED' : para ? (meu ? `Você → ${para}` : `${nome} → você`) : nome;
        const titulo = `${autor}: `;
        const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const quem = recado || meu ? novo('strong', {}, titulo) : novo('button', { title: `Sussurrar para ${nome}`, onclick: () => escolher(de) }, titulo);
        const linha = novo('p', { className: `${modo}${alc.distante ? ' distante' : ''}` }, novo('time', {}, hora), quem, exibido);
        if (corInfo.cor) linha.style.color = corInfo.cor;
        const fim = mensagens.scrollTop + mensagens.clientHeight >= mensagens.scrollHeight - 8;
        // Conversa entre agentes aparece só no balão sobre a cabeça, não no histórico.
        if (!soBalao) {
            historico.push(linha); mensagens.append(linha);
            if (historico.length > 100) historico.shift().remove();
            if (fim || meu) mostrar();
        }

        const falante = meu ? eu : motor.avatares.find(a => a.idSessao === de);
        const [wx, wy] = falante ? noMundo(falante.x, falante.y, falante.z) : [0, 0];
        const [x, y] = falante || recado ? motor.paraTela(wx, wy - ((falante?.gesto || falante?.dormindo) ? 130 : 108)) : [motor.largura / 2, motor.altura * .35];
        const largCls = cfg.largura === 'estreita' ? ' balao-estreito' : cfg.largura === 'larga' ? ' balao-largo' : '';
        const b = novo('div', { className: `${modo}${alc.distante ? ' distante' : ''}${largCls}` }, recado ? '' : novo('strong', {}, titulo), exibido.length > 160 ? `${exibido.slice(0, 160)}… (continua no histórico)` : exibido);
        if (corInfo.cor) b.style.color = corInfo.cor;
        baloes.append(b);
        const meia = b.offsetWidth / 2, alt = b.offsetHeight + 3;
        b.style.left = `${Math.max(meia + 4, Math.min(motor.largura - meia - 4, x))}px`;
        let topo = Math.max(alt, Math.min(motor.altura, y));
        b.style.top = `${topo}px`;
        for (let atual = b; atual.previousElementSibling; atual = atual.previousElementSibling) {
            const anterior = atual.previousElementSibling;
            topo = Math.min(parseFloat(anterior.style.top), topo - atual.offsetHeight - 3);
            anterior.style.top = `${topo}px`;
        }
        setTimeout(() => { b.style.opacity = 0; setTimeout(() => b.remove(), 400); }, (cfg.velocidade || 6) * 1000);
    }

    function lista(pessoas) {
        presentes = pessoas.filter(p => p.id !== id);
        $('#titulo small').textContent = chave ? '' : 'Conectando ao chat…';
        onPessoas?.(pessoas, id);
    }

    function entrar(sala) {
        conexao?.close(); chave = null; lista([]);
        historico = historicos.get(sala) ?? [];
        historicos.set(sala, historico);
        mensagens.replaceChildren(...historico); mostrar(); baloes.replaceChildren();
        campo.value = '';
        const params = { sala: sala.id, figura: eu.figura, lema: eu.lema || '', x: String(eu.casa[0]), y: String(eu.casa[1]), dir: String(eu.dir) };
        const tk = getToken?.();
        if (tk) params.token = tk;
        conexao = new EventSource('/chat?' + new URLSearchParams(params));
        conexao.onmessage = e => {
            if (e.target !== conexao) return;
            const m = JSON.parse(e.data);
            if (m.chave) { chave = m.chave; id = m.id; }
            else if (m.pessoas) lista(m.pessoas);
            else if (m.avatar) onAvatar?.(m.avatar);
            else if (m.salaEvento) onSalaEvento?.(m.salaEvento);
            else if (m.contaMudou) onContaMudou?.(m.contaMudou);
            else if (m.wiredSync) onWiredSync?.(m.wiredSync);
            else if (m.troca) onTroca?.(m.troca);
            else if (m.campainha) onCampainha?.(m.campainha);
            else if (m.interacao) onInteracao?.(m.interacao);
            else if (m.conviteIA && parent !== window && document.referrer && new URL(document.referrer).origin === location.origin) parent.atualizarTime?.();
            else if (m.dm) onDm?.(m.dm);
            else if (m.amizade) onAmizade?.(m.amizade);
            else if (m.moderacao) onModeracao?.(m.moderacao);
            else if (m.presente) onPresente?.(m.presente);
            else balao(m);
        };
        conexao.onerror = () => { chave = null; lista([]); };
    }

    // Pedido ao agente: ele procura a cadeira livre mais próxima de você; sem cadeira, fica de pé ao lado.
    async function pedirAoAgente(tipo, texto) {
        if (!chave) return avisar('O chat está desconectado. Tente de novo em instantes.');
        const [ex, ey] = eu.casa, vagas = [];
        for (let x = ex - 6; x <= ex + 6; x++) for (let y = ey - 6; y <= ey + 6; y++) {
            const base = motor.sala.apoio(x, y)?.base;
            if (['sit', 'std'].includes(base) && !motor.ocupada(x, y)) vagas.push({ casa: [x, y], custo: Math.hypot(x - ex, y - ey) + (base === 'sit' ? 0 : 50) });
        }
        const lugar = vagas.sort((a, b) => a.custo - b.custo)[0]?.casa;
        const r = await pedir('/agente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chave, tipo, texto, lugar }) }).catch(() => null);
        if (r?.ok) { if (campo.value.startsWith(':')) campo.value = ''; return; }
        avisar((await r?.json().catch(() => null))?.erro || 'O pedido não chegou ao agente. Tente de novo.');
    }
    campo.oninput = () => {
        campo.maxLength = AGENTE.test(campo.value) ? 1014 : 120 + lerFala(campo.value, presentes).prefixo;
        const prefixo = campo.value.match(/^@([^@]*)$/)?.[1]?.toLowerCase();
        const nomes = ['todos', ...equipe().map(a => a.nome), ...presentes.map(p => p.nome)];
        $('#mencoes').replaceChildren(...(prefixo == null ? [] : [...new Set(nomes)]
            .filter(n => n.toLowerCase().startsWith(prefixo)).map(n => new Option('', '@'+n+' '))));
    };

    async function falar(gritar) {
        const digitado = campo.value, lida = lerFala(digitado, presentes), { texto } = lida;
        const tipo = gritar && lida.modo === 'falar' ? 'gritar' : lida.modo;
        if (lida.modo === 'sussurrar' && !lida.para) return avisar('Ninguém com esse nome na sala. Escreva :sussurrar nome mensagem.');
        if (!texto) return;
        const comandoEquipe = !lida.prefixo && equipe().length ? funcaoPai('comandoEquipe') : null;
        if (comandoEquipe && comandoEquipe(texto)) { campo.value = ''; return; }
        const ordem = !lida.prefixo && texto.match(AGENTE);
        if (ordem) return pedirAoAgente(ordem[1].toLowerCase(), texto.slice(ordem[0].length).trim());
        const acao = !lida.prefixo && comando(texto);
        if (acao) {
            campo.value = '';
            if (acao[0] === 'Ajuda') return abrirPainel('ajuda');
            if (acao[0] === 'Recolher tudo') return recolherTudo();
            return agir(...acao);
        }
        const privado = tipo === 'sussurrar', para = lida.para?.id;
        if (!chave) return avisar('O chat está desconectado. Tente de novo em instantes.');
        campo.value = '';
        eu.dormindo = false;
        eu.fala = Math.min(4, .6 + texto.length * .06);
        const r = ROSTOS.find(([re]) => re.test(texto));
        if (r) { eu.rosto = r[1]; eu.rostoAte = motor.tempo + 4; }
        if (estaSilenciado(getSalaAtual?.()?.moderacao, eu.nome)) return avisar('Você está silenciado nesta sala.');
        if (!privado && wired.disparar({ tipo: 'fala', fala: texto }).ocultar) return;
        onFalaLocal?.(texto);
        const origem = conexao;
        const resposta = await pedir('/chat', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chave, modo: tipo, texto, para, x: eu.casa[0], y: eu.casa[1] }),
        }).catch(() => null);
        const mencionarHotel = resposta?.ok && origem === conexao && !privado && texto.startsWith('@') && equipe().length ? funcaoPai('mencionarHotel') : null;
        if (mencionarHotel) mencionarHotel(texto,getSalaAtual().id,eu.nome);
        if (resposta?.ok || origem !== conexao) return;
        if (!campo.value) campo.value = digitado;
        avisar(resposta?.status === 403 ? 'Você está silenciado nesta sala.' : resposta?.status === 429 ? 'Muitas mensagens. Aguarde alguns segundos.' : resposta?.status === 409 ? 'O destinatário saiu da sala.' : 'Não foi possível enviar. Tente novamente.');
    }
    $('#fala').onsubmit = e => { e.preventDefault(); falar(); };
    campo.onkeydown = e => {
        // Enter do teclado do celular envia na hora (com datalist
        // alguns teclados nao disparam o submit do formulario).
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); falar(); }
        else if (e.key === 'Enter' && e.shiftKey && !e.isComposing) { e.preventDefault(); falar(true); }
        // Apagar logo depois de ":sussurrar nome " tira o comando inteiro.
        else if (e.key === 'Backspace' && campo.selectionStart === campo.value.length && campo.value.endsWith(' ') && lerFala(campo.value, presentes).prefixo === campo.value.length) { e.preventDefault(); campo.value = ''; }
    };
    async function enviarInteracao(tipo, para, item) {
        if (!chave) return false;
        const r = await pedir('/interacao', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chave, tipo, para, item }),
        }).catch(() => null);
        return !!r?.ok;
    }
    const ultimasFalas = (n = 5) => (historico ?? []).slice(-n).map(p => p.textContent);
    return { entrar, balao, mostrar, escolher, enviarInteracao, ultimasFalas, get chave() { return chave; }, get id() { return id; } };
}
