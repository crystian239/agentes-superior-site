// Camada visual, modal e áudio controlada pelo WIRED: câmera de cinema, UIs, Variable FX, placar e som Trax.
import { noMundo } from './motor/motor.js';
import { calcularNivel, cfg, cofreUsuario, montarPlacar, resolverVariavel, valorVariavel, acharVariavel } from './motor/wired.js';

export function criarTelaWired({ motor, eu, novo, disparar, mundo }) {
    const bossEl = document.querySelector('#wired-boss');
    const placarEl = document.querySelector('#wired-placar');
    const pularEl = document.querySelector('#wired-pular-cena');
    const falaCineEl = document.querySelector('#wired-fala-cine');
    const uiEl = document.querySelector('#wired-ui');
    const uiTitulo = uiEl.querySelector('header h2');
    const uiCorpo = uiEl.querySelector('.corpo');
    const uiFechar = uiEl.querySelector('.fechar');

    // ---------- Estado da câmera cinematográfica

    const cine = {
        controlada: false,
        podePular: false,
        seguindo: null,      // avatar ou mobi
        animCam: null,       // { deX, deY, paraX, paraY, inicio, dura }
        animZoom: null,      // { de, para, inicio, dura }
        tremor: null,        // { forca, inicio, dura }
        fx: { efeito: 0, cor: '#102040', forca: 50 },
        escuridao: { nivel: 0, raio: 140, foco: 0, alvos: [] },
        falaTimer: null,
    };

    let uiAtual = null;      // { idUi, onFechar }
    let audioCtx = null;
    let mascCtx = null;      // canvas auxiliar para o recorte radial do holofote

    const pontoDe = alvo => alvo ? noMundo(alvo.x ?? 0, alvo.y ?? 0, alvo.z ?? 0) : null;
    const aplicarFiltro = () => {
        const { efeito, forca } = cine.fx, p = Math.max(0, Math.min(1, (forca ?? 50) / 100));
        const mapa = [
            '',
            `grayscale(${p})`,
            `sepia(${p})`,
            `invert(${p})`,
            `blur(${(p * 6).toFixed(1)}px)`,
            '',
            '',
        ];
        motor.canvas.style.filter = mapa[efeito] ?? '';
    };

    function atualizarBotaoPular() {
        pularEl.hidden = !(cine.controlada && cine.podePular);
    }

    function fecharFalaCine() {
        clearTimeout(cine.falaTimer);
        cine.falaTimer = null;
        falaCineEl.hidden = true;
    }

    function mostrarFalaCine(w, texto) {
        fecharFalaCine();
        const corpo = novo('div', { className: 'fala-cine-corpo' },
            w.autor ? novo('strong', { textContent: w.autor }) : '',
            novo('p', { textContent: texto }),
        );
        const btn = novo('button', { type: 'button', textContent: '×', ariaLabel: 'Fechar fala', onclick: fecharFalaCine });
        falaCineEl.className = w.posicao ? 'topo' : 'base';
        falaCineEl.replaceChildren(corpo, btn);
        falaCineEl.hidden = false;
        if (w.segundos > 0) cine.falaTimer = setTimeout(fecharFalaCine, w.segundos * 1000);
    }

    function pararCamera(centralizar = false) {
        cine.controlada = false;
        cine.podePular = false;
        cine.seguindo = null;
        cine.animCam = null;
        cine.animZoom = null;
        motor.cameraTravada = false;
        atualizarBotaoPular();
        if (centralizar) motor.centralizar();
    }

    function controlarCamera(w) {
        cine.controlada = true;
        cine.podePular = !!w.podePular;
        motor.cameraTravada = !!w.travar;
        atualizarBotaoPular();
    }

    function moverCamera(w, alvos) {
        const alvo = alvos[0];
        const [paraX, paraY] = alvo ? noMundo(alvo.x, alvo.y, alvo.z ?? 0) : noMundo(w.x, w.y, 0);
        if (w.ms <= 0 || motor.reduzir.matches) {
            cine.animCam = null;
            Object.assign(motor.camera, { x: paraX, y: paraY });
            return;
        }
        cine.animCam = { deX: motor.camera.x, deY: motor.camera.y, paraX, paraY, inicio: performance.now(), dura: w.ms };
    }

    function zoomCamera(w) {
        const para = Math.max(.5, Math.min(4, w.zoom ?? 1));
        if (w.ms <= 0 || motor.reduzir.matches) {
            cine.animZoom = null;
            motor.camera.zoom = para;
            return;
        }
        cine.animZoom = { de: motor.camera.zoom, para, inicio: performance.now(), dura: w.ms };
    }

    function seguirObjeto(w, alvos) {
        cine.seguindo = w.alvo === 2 ? null : w.alvo === 1 ? alvos[0] ?? null : eu;
    }

    function tremerCamera(w) {
        if (motor.reduzir.matches) return;
        cine.tremor = { forca: w.forca ?? 6, inicio: performance.now(), dura: w.ms ?? 500 };
    }

    function aplicarFxCamera(w) {
        cine.fx = { efeito: w.efeito ?? 0, cor: w.cor ?? '#102040', forca: w.forca ?? 50 };
        aplicarFiltro();
    }

    function definirEscuridao(w, alvos) {
        cine.escuridao = { nivel: w.nivel ?? 0, raio: w.raio ?? 140, foco: w.foco ?? 0, alvos: [...alvos] };
    }

    pularEl.onclick = () => {
        pararCamera(false);
        disparar({ tipo: 'pular_camera', habbo: true });
    };

    // ---------- Modais UI

    function fecharUi(idUi, cancelado = false) {
        if (!uiAtual || (idUi && uiAtual.idUi && uiAtual.idUi.toLowerCase() !== idUi.toLowerCase())) return;
        const { idUi: ativo, onFechar } = uiAtual;
        uiAtual = null;
        uiEl.hidden = true;
        if (cancelado) onFechar?.(ativo);
    }

    uiFechar.onclick = () => fecharUi(null, true);

    function abrirUi(opcoes, onResposta, onFechar) {
        const { idUi = '', tipo = 0, titulo = 'Aviso', texto = '', opcoes: listaOpcoes = '', destaque = false } = opcoes;
        uiAtual = { idUi, onFechar };
        uiTitulo.textContent = titulo || (tipo === 1 ? 'Atenção' : 'Mensagem Wired');
        uiEl.classList.toggle('aviso', tipo === 1 || destaque);
        const corpo = [novo('p', { textContent: texto })];
        const terminar = (resposta, indice = 0) => {
            fecharUi(null, false);
            onResposta?.(resposta, indice, idUi);
        };
        if (tipo === 0 || tipo === 1) {
            corpo.push(novo('div', { className: 'acoes' }, novo('button', { type: 'button', textContent: 'OK', onclick: () => terminar('ok', 0) })));
        } else if (tipo === 2) {
            corpo.push(novo('div', { className: 'acoes' },
                novo('button', { type: 'button', className: 'primario', textContent: 'Sim', onclick: () => terminar('sim', 1) }),
                novo('button', { type: 'button', textContent: 'Não', onclick: () => terminar('nao', 0) }),
            ));
        } else if (tipo === 3) {
            const input = novo('input', { maxLength: 100, placeholder: 'Digite sua resposta…', ariaLabel: 'Resposta' });
            const form = novo('form', { className: 'ui-form' }, input,
                novo('div', { className: 'acoes' },
                    novo('button', { type: 'submit', className: 'primario', textContent: 'Enviar' }),
                    novo('button', { type: 'button', textContent: 'Cancelar', onclick: () => fecharUi(null, true) }),
                ));
            form.onsubmit = e => { e.preventDefault(); terminar(input.value.trim(), 0); };
            corpo.push(form);
            setTimeout(() => input.focus(), 0);
        } else if (tipo === 4) {
            const linhas = String(listaOpcoes || '').split('\n').map(l => l.trim()).filter(Boolean);
            const botoes = (linhas.length ? linhas : ['Continuar']).map((t, i) => novo('button', { type: 'button', textContent: t, onclick: () => terminar(t, i) }));
            corpo.push(novo('div', { className: 'ui-opcoes' }, ...botoes));
        }
        uiCorpo.replaceChildren(...corpo);
        uiEl.hidden = false;
    }

    // ---------- Variable FX e HUD de Placares / Chefe

    function desenharBarra(ctx, x, y, frac, cor, texto, largura = 46, altura = 6) {
        const bx = Math.round(x - largura / 2), by = Math.round(y);
        ctx.fillStyle = '#14232a';
        ctx.fillRect(bx - 1, by - 1, largura + 2, altura + 2);
        ctx.fillStyle = '#2d3b41';
        ctx.fillRect(bx, by, largura, altura);
        ctx.fillStyle = cor || '#48a84d';
        ctx.fillRect(bx, by, Math.round(largura * Math.max(0, Math.min(1, frac))), altura);
        if (texto) {
            ctx.font = 'bold 10px Verdana';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#14232a';
            ctx.fillStyle = '#fff';
            ctx.strokeText(texto, Math.round(x), by - 3);
            ctx.fillText(texto, Math.round(x), by - 3);
        }
    }

    let ultimoBoss = '', ultimoPlacar = '';
    function desenharVarFx(ctx, m) {
        const moveis = motor.sala?.dados?.moveis ?? [];
        const ctxBase = { pilha: [], habbo: true, vars: {} };
        let bossInfo = null, placarInfo = null;

        for (const box of moveis) {
            if (!/^wf_xtra_(varfx_|var_leaderboard$)/.test(box.classe)) continue;
            const w = cfg(box);
            if (box.classe === 'wf_xtra_var_leaderboard') {
                if (w.mostrar) {
                    const v = acharVariavel(w.variavel, moveis);
                    placarInfo = { titulo: w.titulo || v?.wired?.nome || 'Placar', linhas: montarPlacar(v, w, m) };
                }
                continue;
            }
            if (!w.variavel) continue;
            const v = acharVariavel(w.variavel, moveis);
            if (!v) continue;

            if (box.classe === 'wf_xtra_varfx_boss') {
                const entrada = valorVariavel(w.variavel, box, ctxBase, m);
                if (entrada) bossInfo = { titulo: w.titulo || v.wired?.nome || 'Chefe', v: entrada.v, max: Math.max(1, w.max || 100), cor: w.cor || '#c9342c' };
                continue;
            }

            const renderAlvo = (px, py, val) => {
                if (box.classe === 'wf_xtra_varfx_number') {
                    const txt = `${w.prefixo || ''}${val}${w.sufixo || ''}`;
                    ctx.font = 'bold 11px Verdana';
                    ctx.textAlign = 'center';
                    ctx.lineWidth = 3;
                    ctx.strokeStyle = '#14232a';
                    ctx.fillStyle = w.cor || '#ffd24a';
                    ctx.strokeText(txt, Math.round(px), Math.round(py));
                    ctx.fillText(txt, Math.round(px), Math.round(py));
                } else if (box.classe === 'wf_xtra_varfx_levelling') {
                    const info = calcularNivel(val, { base: w.base, crescimento: w.crescimento });
                    desenharBarra(ctx, px, py, info.progresso, w.cor || '#5a8fe0', `Nv ${info.nivel}`);
                } else if (box.classe === 'wf_xtra_varfx_status') {
                    desenharBarra(ctx, px, py, val / Math.max(1, w.max || 100), w.cor || '#f0b429', `${w.rotulo || ''} ${val}`.trim());
                } else {
                    const rot = box.classe === 'wf_xtra_varfx_hp' ? `${val}/${Math.max(1, w.max || 100)}` : `${Math.round(Math.max(0, Math.min(100, val * 100 / Math.max(1, w.max || 100))))}%`;
                    desenharBarra(ctx, px, py, val / Math.max(1, w.max || 100), w.cor || '#48a84d', rot);
                }
            };

            const res = resolverVariavel(w.variavel, box, ctxBase, m, false);
            if (v.classe === 'wf_var_furni') {
                for (const a of moveis) {
                    const entry = !a.lado && a.vars?.[res.chave];
                    if (!entry) continue;
                    const [sx, sy] = motor.paraTela(...noMundo(a.x, a.y, a.z ?? 0));
                    renderAlvo(sx, sy - 42 * motor.camera.zoom, entry.v);
                }
            } else if (/^wf_var_(user|quest|quest_chain|dailytask)$/.test(v.classe)) {
                for (const u of motor.avatares) {
                    const entry = cofreUsuario(u, m)?.[res.chave];
                    if (!entry) continue;
                    const [sx, sy] = motor.paraTela(...noMundo(u.x, u.y, u.z ?? 0));
                    renderAlvo(sx, sy - 114 * motor.camera.zoom, entry.v);
                }
            } else {
                const entry = valorVariavel(w.variavel, box, ctxBase, m);
                if (!entry) continue;
                const [sx, sy] = motor.paraTela(...noMundo(eu.x, eu.y, eu.z ?? 0));
                renderAlvo(sx, sy - 114 * motor.camera.zoom, entry.v);
            }
        }

        // Anotações Wired (wf_label)
        for (const a of moveis) {
            if (a.classe !== 'wf_label' || !a.rotulo || (a.rotuloFixo === false && motor.selecionado !== a)) continue;
            const [sx, sy] = motor.paraTela(...noMundo(a.x, a.y, a.z ?? 0));
            const py = Math.round(sy - 36 * motor.camera.zoom);
            ctx.save();
            ctx.font = 'bold 11px Verdana';
            const tw = Math.ceil(ctx.measureText(a.rotulo).width) + 12;
            ctx.fillStyle = '#fff5dbeb';
            ctx.strokeStyle = '#14232a';
            ctx.lineWidth = 1.5;
            ctx.fillRect(Math.round(sx - tw / 2), py - 10, tw, 20);
            ctx.strokeRect(Math.round(sx - tw / 2), py - 10, tw, 20);
            ctx.fillStyle = '#1b2a30';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(a.rotulo, Math.round(sx), py);
            ctx.restore();
        }

        if (bossInfo) {
            const key = `${bossInfo.titulo}|${bossInfo.v}|${bossInfo.max}|${bossInfo.cor}`;
            if (key !== ultimoBoss) {
                ultimoBoss = key;
                const pct = Math.max(0, Math.min(100, bossInfo.v * 100 / bossInfo.max));
                const barra = novo('div', { className: 'barra' }, novo('span', { style: `width:${pct}%;background:${bossInfo.cor}` }));
                bossEl.replaceChildren(novo('strong', { textContent: `${bossInfo.titulo} — ${bossInfo.v}/${bossInfo.max}` }), barra);
            }
            bossEl.hidden = false;
        } else { ultimoBoss = ''; bossEl.hidden = true; }

        if (placarInfo) {
            const key = JSON.stringify(placarInfo);
            if (key !== ultimoPlacar) {
                ultimoPlacar = key;
                const rows = placarInfo.linhas.length
                    ? placarInfo.linhas.map((l, i) => novo('li', {}, novo('span', { textContent: `${i + 1}. ${l.nome}` }), novo('b', { textContent: l.valor })))
                    : [novo('li', { textContent: 'Sem pontuação ainda.' })];
                placarEl.replaceChildren(novo('h3', { textContent: placarInfo.titulo }), novo('ol', {}, ...rows));
            }
            placarEl.hidden = false;
        } else { ultimoPlacar = ''; placarEl.hidden = true; }
    }

    // ---------- Loop chamado ao final de cada quadro

    function desenharExtras(ctx) {
        const agora = performance.now();
        if (cine.animCam) {
            const t = Math.min(1, (agora - cine.animCam.inicio) / cine.animCam.dura);
            const e = t * (2 - t);
            motor.camera.x = cine.animCam.deX + (cine.animCam.paraX - cine.animCam.deX) * e;
            motor.camera.y = cine.animCam.deY + (cine.animCam.paraY - cine.animCam.deY) * e;
            if (t >= 1) cine.animCam = null;
        } else if (cine.seguindo) {
            const pt = pontoDe(cine.seguindo);
            if (pt) {
                motor.camera.x += (pt[0] - motor.camera.x) * .12;
                motor.camera.y += (pt[1] - motor.camera.y) * .12;
            }
        }
        if (cine.animZoom) {
            const t = Math.min(1, (agora - cine.animZoom.inicio) / cine.animZoom.dura);
            const e = t * (2 - t);
            motor.camera.zoom = cine.animZoom.de + (cine.animZoom.para - cine.animZoom.de) * e;
            if (t >= 1) cine.animZoom = null;
        }
        if (cine.tremor) {
            const t = (agora - cine.tremor.inicio) / cine.tremor.dura;
            if (t >= 1) { cine.tremor = null; motor.tremor = { x: 0, y: 0 }; }
            else {
                const f = cine.tremor.forca * (1 - t);
                motor.tremor = { x: (Math.random() - .5) * 2 * f, y: (Math.random() - .5) * 2 * f };
            }
        } else if (motor.tremor.x || motor.tremor.y) motor.tremor = { x: 0, y: 0 };

        const w = motor.largura, h = motor.altura;
        if (cine.escuridao.nivel > 0) {
            mascCtx ??= document.createElement('canvas').getContext('2d');
            const c = mascCtx.canvas;
            if (c.width !== w || c.height !== h) { c.width = Math.max(1, w); c.height = Math.max(1, h); }
            mascCtx.clearRect(0, 0, c.width, c.height);
            mascCtx.fillStyle = `rgba(0,0,0,${(cine.escuridao.nivel / 100).toFixed(2)})`;
            mascCtx.fillRect(0, 0, c.width, c.height);
            if (cine.escuridao.foco !== 2) {
                const alvos = cine.escuridao.foco === 1 ? cine.escuridao.alvos : [eu];
                mascCtx.globalCompositeOperation = 'destination-out';
                for (const a of alvos) {
                    const [sx, sy] = motor.paraTela(...noMundo(a.x, a.y, a.z ?? 0));
                    const r = cine.escuridao.raio, g = mascCtx.createRadialGradient(sx, sy - 30, r * .2, sx, sy - 30, r);
                    g.addColorStop(0, 'rgba(0,0,0,1)');
                    g.addColorStop(1, 'rgba(0,0,0,0)');
                    mascCtx.fillStyle = g;
                    mascCtx.beginPath(); mascCtx.arc(sx, sy - 30, r, 0, Math.PI * 2); mascCtx.fill();
                }
                mascCtx.globalCompositeOperation = 'source-over';
            }
            ctx.drawImage(c, 0, 0);
        }

        if (cine.fx.efeito === 5 && cine.fx.forca > 0) {
            const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .68);
            g.addColorStop(0, 'rgba(0,0,0,0)');
            g.addColorStop(1, `rgba(0,0,0,${(cine.fx.forca / 100 * .85).toFixed(2)})`);
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        } else if (cine.fx.efeito === 6 && cine.fx.forca > 0) {
            ctx.save();
            ctx.globalAlpha = cine.fx.forca / 100 * .45;
            ctx.fillStyle = cine.fx.cor;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
        }

        if (motor.sala) desenharVarFx(ctx, mundo());
    }

    // ---------- Sintetizador Trax (Web Audio)

    function tocarTrax(w) {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            audioCtx ??= new Ctx();
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            const agora = audioCtx.currentTime, vol = Math.max(.02, Math.min(1, (w.volume ?? 40) / 100)) * .22;
            const nota = (freq, inicio, dura, tipo = 'square', fimFreq = freq) => {
                const o = audioCtx.createOscillator(), g = audioCtx.createGain();
                o.type = tipo;
                o.frequency.setValueAtTime(freq, agora + inicio);
                if (fimFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(40, fimFreq), agora + inicio + dura);
                g.gain.setValueAtTime(vol, agora + inicio);
                g.gain.exponentialRampToValueAtTime(.0001, agora + inicio + dura);
                o.connect(g); g.connect(audioCtx.destination);
                o.start(agora + inicio); o.stop(agora + inicio + dura + .02);
            };
            switch (w.som ?? 0) {
                case 0: nota(523, 0, .12, 'triangle'); nota(659, .1, .12, 'triangle'); nota(784, .2, .25, 'triangle'); break; // Fanfarra
                case 1: nota(988, 0, .07, 'square'); nota(1319, .07, .22, 'square'); break;                                   // Moeda
                case 2: nota(880, 0, .35, 'sine'); nota(1760, 0, .2, 'sine'); break;                                          // Sino
                case 3: nota(900, 0, .22, 'sawtooth', 180); break;                                                            // Laser
                case 4: [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .08, .18, 'triangle')); break;                    // Level up
                case 5: nota(180, 0, .25, 'sawtooth', 110); break;                                                            // Buzzer
                case 6: nota(260, 0, .18, 'square', 680); break;                                                              // Salto
                case 7: nota(140, 0, .12, 'sine', 55); nota(120, .18, .12, 'sine', 50); break;                                // Batida
                case 8: [440, 523, 659, 587, 523, 659, 784].forEach((f, i) => nota(f, i * .1, .11, 'square')); break;         // Melodia retrô
                default: nota(w.tom ?? 440, 0, .3, 'triangle'); break;                                                        // Nota custom
            }
        } catch { /* áudio opcional */ }
    }

    function resetar() {
        pararCamera(false);
        cine.fx = { efeito: 0, cor: '#102040', forca: 50 };
        cine.escuridao = { nivel: 0, raio: 140, foco: 0, alvos: [] };
        cine.tremor = null;
        motor.tremor = { x: 0, y: 0 };
        aplicarFiltro();
        fecharFalaCine();
        fecharUi(null, false);
        bossEl.hidden = true;
        placarEl.hidden = true;
    }

    return {
        controlarCamera, pararCamera, moverCamera, zoomCamera, seguirObjeto, tremerCamera,
        aplicarFxCamera, definirEscuridao, mostrarFalaCine, fecharFalaCine,
        abrirUi, fecharUi, desenharExtras, tocarTrax, resetar,
        get cameraControlada() { return cine.controlada; },
        get uiAberta() { return uiAtual?.idUi || (uiAtual ? 'ui' : null); },
    };
}
