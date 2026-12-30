// Interface e gestão de conta do Hotel Aurora (login, cadastro, migração local e sincronização).
const CHAVE_TOKEN = 'aurora_token';

export function lerToken() {
    try { return sessionStorage.getItem(CHAVE_TOKEN) || localStorage.getItem(CHAVE_TOKEN) || ''; } catch { return ''; }
}
export function gravarToken(token) {
    try {
        if (token) { sessionStorage.setItem(CHAVE_TOKEN, token); localStorage.setItem(CHAVE_TOKEN, token); }
        else { sessionStorage.removeItem(CHAVE_TOKEN); localStorage.removeItem(CHAVE_TOKEN); }
    } catch {}
}

// Todo pedido ao servidor leva a sessão desta aba: é ela que diz de quem é o pedido.
export function pedir(url, opcoes = {}) {
    const token = lerToken();
    return fetch(url, { ...opcoes, headers: { ...opcoes.headers, ...(token && { Authorization: `Bearer ${token}` }) } });
}
// O progresso de antes das contas entra em uma conta só; a cópia fica guardada, fora de uso.
function arquivarLocal() {
    try { localStorage.setItem('hotel-antigo', localStorage.getItem('hotel')); localStorage.removeItem('hotel'); } catch {}
}

export function ligarConta({ getEstado, aplicarEstadoConta, novo, avisar, aplicarNome }) {
    const painel = document.querySelector('#conta');
    const corpo = painel.querySelector('.conta-corpo');
    const abas = [...painel.querySelectorAll('.abas button')];
    let aba = 'entrar';
    let token = lerToken();
    let contaAtual = null;
    let timerSalvar = null;

    let pedeConvite = false;
    async function restaurarSessao() {
        const r = await pedir('/conta').then(x => x.ok ? x.json() : null).catch(() => null);
        if (r?.autenticado && r.conta) {
            contaAtual = r.conta;
            await aplicarEstadoConta(r.estado);
            return true;
        }
        pedeConvite = !!r?.convite;
        if (r && token) { token = ''; gravarToken(''); }
        return false;
    }

    let falhou = false;
    async function enviar(soPerfil) {
        clearTimeout(timerSalvar); timerSalvar = null;
        const { salas, ...perfil } = getEstado();
        const r = await pedir('/conta', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: soPerfil,
            body: JSON.stringify({ acao: 'salvar', estado: soPerfil ? perfil : { ...perfil, salas } }),
        }).catch(() => null);
        if (r?.status === 401) { gravarToken(''); location.reload(); return false; }   // a sessão acabou: volta para a entrada
        if (!r?.ok && !falhou) avisar('Não consegui salvar na sua conta. Vou tentar de novo na próxima mudança.', 6000);
        falhou = !r?.ok;
        const nome = r?.ok && (await r.json()).nome;
        if (nome && nome !== perfil.nome && nome !== getEstado().nome && perfil.nome === getEstado().nome) {
            aplicarNome(nome); avisar(`Esse nome já é de outra pessoa. Você continua como ${nome}.`);
        }
        return !falhou;
    }
    function salvarNaConta(imediato = false) {
        if (!contaAtual) return Promise.resolve(false);
        if (imediato) return enviar();
        clearTimeout(timerSalvar);
        timerSalvar = setTimeout(enviar, 600);
        return Promise.resolve(true);
    }
    // Fechou a aba logo depois de mudar algo: manda o que faltava. As salas não cabem neste envio, mas a atual já é salva na hora.
    addEventListener('pagehide', () => { if (timerSalvar) enviar(true); });

    function renderizar() {
        const navAbas = painel.querySelector('.abas');
        if (contaAtual) {
            navAbas.hidden = true;
            corpo.replaceChildren(
                novo('div', { className: 'conta-card' },
                    novo('strong', { textContent: contaAtual.nome }),
                    novo('small', { textContent: `@${contaAtual.usuario} · Sessão salva no servidor` }),
                ),
                novo('p', { className: 'vazio-txt', textContent: 'Seu visual, inventário, carteira e salas ficam guardados nesta conta.' }),
                novo('div', { className: 'acoes' }, ...[
                    novo('button', { type: 'button', textContent: 'Sincronizar agora', onclick: async () => {
                        const ok = await salvarNaConta(true);
                        avisar(ok ? 'Progresso sincronizado com a conta!' : 'Falha ao sincronizar.');
                    } }),
                    localStorage.getItem('hotel') && novo('button', { type: 'button', textContent: 'Importar progresso local', onclick: async () => {
                        let local = null;
                        try { local = JSON.parse(localStorage.getItem('hotel') || 'null'); } catch {}
                        if (!local) return avisar('Nenhum progresso local encontrado.');
                        const r = await pedir('/conta', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ acao: 'migrar', estadoLocal: local }),
                        }).then(x => x.ok ? x.json() : null).catch(() => null);
                        if (!r?.estado) return avisar('Não foi possível importar o progresso.');
                        arquivarLocal();
                        await aplicarEstadoConta(r.estado);
                        renderizar();
                        avisar(`Importado: ${r.migrados?.salas ?? 0} salas e ${r.migrados?.itens ?? 0} itens.`);
                    } }),
                    novo('button', { type: 'button', textContent: 'Sair da conta', onclick: async () => {
                        if (!await salvarNaConta(true) && !confirm('As últimas mudanças não foram salvas. Sair mesmo assim?')) return;
                        contaAtual = null;
                        await pedir('/conta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'sair' }) }).catch(() => {});
                        gravarToken(''); location.reload();
                    } }),
                ].filter(Boolean)),
            );
            return;
        }

        navAbas.hidden = false;
        abas.forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
        const temLocal = !!localStorage.getItem('hotel');
        const usrIn = novo('input', { name: 'usuario', placeholder: 'Usuário (a-z, 0-9, _)', minLength: 3, maxLength: 18, required: true, autocomplete: 'username' });
        const senhaIn = novo('input', { name: 'senha', type: 'password', placeholder: 'Senha (mín. 4 caracteres)', minLength: 4, maxLength: 64, required: true, autocomplete: aba === 'entrar' ? 'current-password' : 'new-password' });
        const nomeIn = aba === 'criar' ? novo('input', { name: 'nome', placeholder: 'Nome no hotel', maxLength: 18, value: getEstado().nome === 'Visitante' ? '' : getEstado().nome }) : null;
        const migCb = aba === 'criar' && temLocal ? novo('input', { name: 'migrar', type: 'checkbox', checked: true }) : null;
        const conviteIn = aba === 'criar' && pedeConvite ? novo('input', { name: 'convite', placeholder: 'Código de convite', required: true, autocomplete: 'off' }) : null;
        const form = novo('form', { className: 'conta-form' },
            usrIn,
            ...(nomeIn ? [nomeIn] : []),
            senhaIn,
            ...(conviteIn ? [conviteIn] : []),
            ...(migCb ? [novo('label', { className: 'inline-cb' }, migCb, ' Trazer o progresso que já tenho neste navegador')] : []),
            novo('button', { type: 'submit', className: 'primario', textContent: aba === 'entrar' ? 'Entrar' : 'Criar conta' }),
        );
        form.onsubmit = async e => {
            e.preventDefault();
            const acao = aba === 'entrar' ? 'entrar' : 'registrar';
            const body = { acao, usuario: usrIn.value.trim(), senha: senhaIn.value };
            if (acao === 'registrar') {
                body.nome = nomeIn.value.trim() || usrIn.value.trim();
                body.convite = conviteIn?.value;
                if (migCb?.checked) body.estadoLocal = getEstado();
            }
            const resp = await fetch('/conta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                .then(async x => ({ ok: x.ok, data: await x.json().catch(() => ({})) }))
                .catch(() => null);
            if (!resp) return avisar('Servidor indisponível.');
            if (!resp.ok) return avisar(resp.data.erro || 'Não foi possível autenticar.');
            token = resp.data.token; gravarToken(token); contaAtual = resp.data.conta;
            if (body.estadoLocal) arquivarLocal();
            await aplicarEstadoConta(resp.data.estado);
            avisar(acao === 'entrar' ? `Bem-vindo de volta, ${contaAtual.nome}!` : `Conta @${contaAtual.usuario} criada!`);
        };
        corpo.replaceChildren(
            novo('p', { className: 'vazio-txt', textContent: aba === 'entrar' ? 'Entre com a sua conta para jogar.' : 'Crie sua conta. Seu visual, inventário e salas ficam ligados a ela.' }),
            form,
        );
    }

    abas.forEach(b => { b.onclick = () => { aba = b.dataset.aba; renderizar(); }; });

    return {
        abrir(qual) { if (qual) aba = qual; renderizar(); },
        restaurarSessao,
        salvarNaConta,
        get token() { return token; },
        get contaAtual() { return contaAtual; },
    };
}
