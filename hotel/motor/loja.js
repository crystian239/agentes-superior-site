// Páginas do catálogo. O app nativo usa as mesmas (app-nativo/gerar-dados.mjs).
import { pecaDe } from './wired.js';
import { ehTeleporte } from './teleporte.js';
import { MESA_BAIXA, TAMPO_BAIXO } from './sala.js';

// O catálogo como as regras da sala o usam: classe -> móvel.
export function arrumarCatalogo(moveis) {
    for (const m of moveis) {
        m.cat = ehTeleporte(m) ? 'teleport' : m.cat === 'teleport' ? 'other' : m.cat;
        // A muralha de fogo, a porta de vidro e as pirâmides do WIRED são portões: fechadas, ninguém passa.
        if (/^wf_(firegate|glassdoor|pyramid|proto_pyramid)$/.test(m.classe)) { m.cat = 'gate'; m.pisa = 0; }
        if (MESA_BAIXA.test(m.classe)) m.altura = TAMPO_BAIXO;
    }
    return new Map(moveis.map(m => [m.classe, m]));
}

const TIPOS_DE_MOVEL = { chair: 'Cadeiras e sofás', table: 'Mesas', bed: 'Camas', rug: 'Tapetes', lighting: 'Iluminação', shelf: 'Estantes', divider: 'Divisórias', gate: 'Portões', wall_decoration: 'Enfeites de parede', window: 'Janelas', floor: 'Pisos', vending_machine: 'Máquinas', food: 'Comida', games: 'Jogos', music: 'Música', pets: 'Animais', trophy: 'Troféus', teleport: 'Teleportes', credit: 'Moedas', present: 'Presentes', roller: 'Esteiras' };
const TIPOS_DE_WIRED = { wired_trigger: 'Gatilhos', wired_effect: 'Efeitos', wired_condition: 'Condições', wired_add_on: 'Complementos', wired: 'Peças' };
const FESTAS = { easter: 'Páscoa', habboween: 'Habboween', xmas: 'Natal', valentine: 'Dia dos Namorados', newyear: 'Ano Novo', summer: 'Verão' };
const FESTA = new RegExp(`^(${Object.keys(FESTAS).join('|')})_?(\\d+)?_?(.*)$`);
const GRUPOS = [['Habbo Club', /^(habbo_club_gifts|old_hc_gifts|club_shop)$/], ['Festas', FESTA], ['Raros', /^(rare|bonusrare|diamond|collectibles)$/], ['Builders Club', /^buildersclub/], ['NFT', /^nft/]];
const LINHAS = { habbo_club_gifts: 'Presentes do HC', old_hc_gifts: 'Presentes antigos do HC', club_shop: 'Loja do HC', rare: 'Raros', bonusrare: 'Raros bônus', diamond: 'Diamantes', collectibles: 'Colecionáveis', trophies: 'Troféus', plants: 'Plantas', rugs: 'Tapetes', windows: 'Janelas', kitchen: 'Cozinha', garden: 'Jardim', school: 'Escola', credit_furni: 'Moedas', gifts: 'Lembranças', presents: 'Presentes', plushie: 'Pelúcias', '': 'Sem linha' };
function nomeDaLinha(linha) {
    const f = linha.match(FESTA);
    const nome = f ? [FESTAS[f[1]], f[2]?.padStart(4, '20'), f[3]].filter(Boolean).join(' ') : LINHAS[linha] ?? linha;
    return (nome[0].toUpperCase() + nome.slice(1)).replaceAll('_', ' ');
}
// Piso, papel de parede e paisagem são escolhidos em "Decorar esta sala".
export const ehVendido = m => !['wallpaper', 'floor_pattern', 'landscape'].includes(m.cat);

// [[grupo, [{ nome, itens, cat ou linha que os reúne }]]]
export function montarIndice(aVenda) {
    const porTipo = tipos => Object.entries(tipos).map(([cat, nome]) => ({ nome, cat, itens: aVenda.filter(m => m.cat === cat) })).filter(p => p.itens.length);
    const linhas = new Map();
    for (const m of aVenda) { const l = m.linha ?? ''; if (!linhas.has(l)) linhas.set(l, []); linhas.get(l).push(m); }
    const paginas = [...linhas].map(([linha, itens]) => ({ nome: nomeDaLinha(linha), linha, itens, grupo: GRUPOS.find(([, re]) => re.test(linha))?.[0] ?? 'Móveis por linha' }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const doGrupo = g => paginas.filter(p => p.grupo === g);
    const wired = [{ nome: 'Peças funcionais', itens: aVenda.filter(m => pecaDe(m.classe)) }, ...porTipo(TIPOS_DE_WIRED)];
    return [['Móveis por tipo', porTipo(TIPOS_DE_MOVEL)], ['Móveis por linha', doGrupo('Móveis por linha')], ...GRUPOS.map(([g]) => [g, doGrupo(g)]), ['Wired', wired]].filter(([, p]) => p.length);
}
