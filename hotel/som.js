// Os sons originais do Habbo e as rádios. A lista de rádios é a mesma de app-nativo/Som.cs.
const ARQUIVOS = {
    mensagem: 'sound_console_new_message', enviada: 'sound_console_message_sent', convite: 'sound_guide_received_invitation',
    campainha: 'sound_guide_help_requested', respeito: 'sound_respect_received', moeda: 'sound_catalogue_duckets', foto: 'sound_camera_shutter',
};
const RADIOS = [
    ['Sertanejo (Radio Skol)', 'https://stream.zeno.fm/sczeexhc1eruv'],
    ['Pop (Positividade FM)', 'https://27573.live.streamtheworld.com/POSITIVIDADE_FM_SC'],
    ['Disney 91.3 FM', 'https://playerservices.streamtheworld.com/api/livestream-redirect/DISNEY_BRA_SP.mp3'],
    ['Rap Brasil', 'https://stream.zeno.fm/7c83b37e32quv'],
    ['Forró e brega', 'https://stream.zeno.fm/38zc8xggntzuv'],
    ['Flashback (Bateu Saudade)', 'https://kauankubaski.stream.laut.fm/kauankubaski'],
    ['Rock clássico', 'https://stream.zeno.fm/nbq1aq62gd0uv'],
    ['Anime (Animu)', 'https://stream.animu.moe/192'],
];

const salvo = (() => { try { return JSON.parse(localStorage.getItem('hotelSom')) ?? {}; } catch { return {}; } })();
const prefs = { sons: true, volume: 60, ...salvo };
const gravar = () => localStorage.setItem('hotelSom', JSON.stringify(prefs));

export function tocar(nome) {
    if (!prefs.sons) return;
    new Audio(`sons/${ARQUIVOS[nome]}.mp3`).play().catch(() => {});   // o navegador só toca depois do primeiro clique
}

export function ligarRadio({ novo, avisar }) {
    const painel = document.querySelector('#radio'), radio = new Audio();
    const parar = () => { radio.removeAttribute('src'); radio.load(); marcar(); };
    const botoes = RADIOS.map(([nome, url]) => novo('button', { type: 'button', textContent: nome, onclick: () => {
        radio.src = url; radio.volume = prefs.volume / 100; marcar(url);
        radio.play().catch(e => { if (e.name !== 'AbortError') { parar(); avisar('A rádio não respondeu.'); } });
    } }));
    const marcar = url => botoes.forEach((b, i) => b.setAttribute('aria-pressed', RADIOS[i][1] === url));
    painel.querySelector('.radios').replaceChildren(...botoes);
    painel.querySelector('[data-radio=parar]').onclick = parar;
    const volume = painel.querySelector('[name=volume]'), sons = painel.querySelector('[name=sons]');
    volume.value = prefs.volume; sons.checked = prefs.sons;
    volume.oninput = () => { prefs.volume = +volume.value; radio.volume = prefs.volume / 100; gravar(); };
    sons.onchange = () => { prefs.sons = sons.checked; gravar(); };
    marcar();
}
