// Espaços públicos oficiais do Hotel Aurora. Todas as classes foram validadas em cache/dados/moveis.json.
const fila = (classe, y, xs, dir = 0) => xs.map(x => [classe, x, y, dir]);
const coluna = (classe, x, ys, dir = 0) => ys.map(y => [classe, x, y, dir]);

export const QUARTO_INICIAL = {
    nome: 'Meu Quarto',
    desc: 'Meu quarto aconchegante, decorado e pronto para morar, trabalhar e receber visitas.',
    categoria: 'Casas',
    etiquetas: ['casa', 'decorado'],
    planta: 'ampla',
    piso: '#b9a77c',
    parede: '#efdbc3',
    maxPessoas: 50,
    itens: [
        // Tapetes primeiro (pisáveis, ficam sob os móveis)
        ['carpet_polar', 2, 1], ['carpet_standard*1', 6, 3], ['exe_rug', 10, 9],
        // Dormitório
        ['lamp_basic', 1, 0], ['bed_polyfon', 2, 0], ['shelves_polyfon', 4, 0, 4],
        // Sala de estar e lareira
        ['plant_rose', 6, 0], ['fireplace_polyfon', 7, 0, 4], ['plant_pineapple', 10, 0],
        ['sofa_silo*2', 6, 2, 4], ['sofa_silo*2', 9, 2, 4], ['table_silo_med*2', 7, 4],
        ['chair_silo', 6, 6, 0], ['chair_silo', 9, 6, 0],
        // Home office (mesa com PC funcional e cadeira virada para ele)
        ['shelves_armas', 12, 0, 4], ['exe_plant', 14, 0], ['exe_globe', 14, 1],
        ['exe_bardesk', 12, 2, 4], ['exe_bardesk', 13, 2, 4],
        ['computer_flatscreen', 12, 2, 4], ['coffee_cup', 13, 2], ['exe_chair', 12, 3, 0],
        // Copa, música e lounge
        ['jukebox*1', 1, 8, 2], ['fridge', 1, 10, 2], ['lamp_armas', 1, 12], ['samovar', 2, 12, 0],
        ['table_plasto_round*3', 4, 10], ['chair_plasto*3', 3, 10, 2], ['chair_plasto*3', 5, 10, 6],
        ['exe_s_table', 10, 9], ['exe_sofa', 10, 11, 0],
        ['plant_sunflower', 14, 7], ['plant_big_cactus', 14, 12],
    ],
};

export const SALAS_PUBLICAS = [
    {
        id: 'pub-recepcao',
        nome: 'Recepção Aurora',
        desc: 'Espaço público de boas-vindas do Hotel Aurora.',
        categoria: 'Bate-papo',
        planta: 'ampla',
        piso: '#989865',
        parede: '#bdbfce',
        maxPessoas: 50,
        itens: [
            ['carpet_standard*1', 4, 4], ['sofa_silo*2', 4, 3, 4], ['sofa_silo*2', 7, 3, 4],
            ['table_silo_med*2', 5, 5], ['chair_silo', 4, 6, 0], ['chair_silo', 7, 6, 0],
            ['rare_fountain', 11, 6], ['jukebox*1', 9, 0, 4], ['shelves_polyfon', 2, 0, 4],
            ['plant_pineapple', 1, 0], ['plant_big_cactus', 14, 0], ['lamp_armas', 1, 12],
            ['rare_dragonlamp*4', 13, 11, 2], ['exe_bardesk', 10, 2, 4], ['exe_bardesk', 11, 2, 4],
            ['exe_bardesk', 12, 2, 4], ['exe_chair', 11, 1, 4],
        ],
    },
    {
        id: 'pub-cafe',
        nome: 'Cafeteria Sol Nascente',
        desc: 'Cafés, chás, bolos e mesas para conversar.',
        categoria: 'Bate-papo',
        planta: 'palco',
        piso: '#ddb386',
        parede: '#efdbc3',
        maxPessoas: 40,
        itens: [
            ['exe_bardesk', 3, 2, 4], ['exe_bardesk', 4, 2, 4], ['exe_bardesk', 5, 2, 4], ['exe_bardesk', 6, 2, 4],
            ['bar_basic', 2, 0, 4], ['bar_polyfon', 4, 0, 4], ['fridge', 6, 0, 4], ['samovar', 8, 0, 4],
            ['coffee_cup', 3, 2], ['habbocake', 5, 2], ['romantique_tray1', 6, 2],
            ...fila('table_plasto_round*3', 6, [3, 6, 9]),
            ...fila('chair_plasto*3', 5, [3, 6, 9], 4), ...fila('chair_plasto*3', 7, [3, 6, 9], 0),
            ['plant_rose', 1, 0], ['plant_sunflower', 12, 0], ['jukebox*1', 10, 0, 4],
        ],
    },
    {
        id: 'pub-teatro',
        nome: 'Teatro & Palco Central',
        desc: 'Apresentações, música e encontros no mezanino.',
        categoria: 'Festas',
        planta: 'mezanino',
        piso: '#986500',
        parede: '#fecc00',
        maxPessoas: 60,
        itens: [
            ['throne', 6, 1, 4], ['rare_dragonlamp*4', 3, 1, 2], ['rare_dragonlamp*4', 9, 1, 2],
            ['rope_divider', 2, 3], ['rope_divider', 10, 3],
            ...fila('chair_plasto*3', 7, [3, 4, 5, 7, 8, 9], 0),
            ...fila('chair_plasto*3', 9, [3, 4, 5, 7, 8, 9], 0),
            ...fila('chair_plasto*3', 11, [3, 4, 5, 7, 8, 9], 0),
            ['plant_pineapple', 1, 0], ['plant_pineapple', 12, 0],
        ],
    },
    {
        // Cinema montado do zero com o conjunto oficial cine_* do catálogo:
        // tela grande e cortina vermelha na parede do fundo, fileiras de
        // assentos vermelhos virados para a tela e corredor no meio com
        // tapete vermelho, projetor atrás da última fileira.
        id: 'pub-cinema',
        nome: 'Cinema Aurora',
        desc: 'Sala de cinema do Hotel Aurora: tela grande, fileiras de assentos, corredor no meio e pipoca. A bilheteria fica no cômodo separado ao lado, com passagem livre pelo teleporte no fundo do corredor.',
        categoria: 'Cinema',
        etiquetas: ['cinema', 'filme', 'pipoca', 'sessao'],
        planta: 'ampla',
        piso: '#241a2e',
        parede: '#571f2e',
        maxPessoas: 60,
        itens: [
            // Corredor do meio: tapete vermelho da entrada até o fundo
            ['pixel_carpet_red', 7, 3], ['pixel_carpet_red', 7, 6], ['pixel_carpet_red', 7, 9],
            ['cine_star', 1, 5], ['cine_star', 2, 5],
            // Tela grande com cortina vermelha atrás e plataforma na frente
            ['cine_curtain_red', 4, 0, 4], ['cine_screen', 5, 1, 4], ['cine_platform', 6, 2, 4],
            ['cine_pillarlight', 2, 1, 4], ['cine_pillarlight', 12, 1, 4],
            ['cine_starchair', 1, 1, 4], ['cine_starchair', 14, 1, 4],
            ['rare_dragonlamp*4', 1, 0, 2], ['rare_dragonlamp*4', 14, 0, 2],
            ['rope_divider', 3, 2], ['rope_divider', 11, 2],
            // Fileiras de assentos vermelhos, dois blocos com corredor no meio
            ...[4, 6, 8, 10].flatMap(y => fila('cine_bench', y, [1, 4, 9, 12], 0)),
            // Fundo da sala: bilheteria, pipoca, refrigerante e o projetor
            ['cine_ticket_booth', 1, 12, 4], ['cine_soda', 2, 12], ['sound_set_37', 3, 12],
            ['cine_projector', 7, 12, 0],
            ['cine_bigcorn', 13, 12], ['cine_popcorn', 14, 12, 6],
            // Passagem livre para a Bilheteria (cômodo separado): só o
            // teleporte entra no corredor; nada aprovado muda de lugar.
            ['cine_teleport1', 7, 11, 0, { par: 411 }],
        ],
    },
    {
        // Bilheteria em cômodo separado e grande (correção do dono):
        // só bilheteria aqui dentro — cabines, balcão comprido,
        // cartazes dos filmes nas paredes e fila de cordas no meio.
        // Passagem livre para o Cinema Aurora pelo teleporte.
        id: 'pub-bilheteria',
        nome: 'Bilheteria do Cinema',
        desc: 'Cômodo separado só da bilheteria: escolha o filme nos cartazes, siga a fila de cordas, pegue o bilhete no balcão e passe livre para o Cinema Aurora pelo teleporte.',
        categoria: 'Cinema',
        etiquetas: ['bilheteria', 'cinema', 'filme', 'bilhete'],
        planta: 'ampla',
        piso: '#241a2e',
        parede: '#571f2e',
        maxPessoas: 60,
        itens: [
            // Tapete vermelho e estrelas da fila até o balcão
            ['pixel_carpet_red', 7, 5], ['pixel_carpet_red', 7, 8], ['pixel_carpet_red', 7, 11],
            ['cine_star', 7, 4], ['cine_star', 7, 7], ['cine_star', 7, 10],
            // Cabines atrás do balcão comprido, placa na ponta
            ['cine_ticket_booth', 3, 1, 4], ['cine_ticket_booth', 5, 1, 4],
            ['cine_ticket_booth', 7, 1, 4], ['cine_ticket_booth', 9, 1, 4],
            ['cine_ticket_booth', 11, 1, 4], ['cine_vipsign', 13, 3, 4],
            ...fila('exe_bardesk', 3, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 4),
            // Fila de cordas dos dois lados do tapete
            ['rope_divider', 4, 5, 2], ['rope_divider', 4, 7, 2], ['rope_divider', 4, 9, 2],
            ['rope_divider', 10, 5, 2], ['rope_divider', 10, 7, 2], ['rope_divider', 10, 9, 2],
            // Passagem livre para o Cinema Aurora
            ['cine_teleport1', 13, 11, 6, { par: 411 }],
            // Cartazes dos filmes e luzes de cinema nas duas paredes
            ['cine_pstr_1', 0, 0, 2, { lado: 'd', linha: 1, pos: 2, alt: 96, ordem: 1 }],
            ['cine_pstr_2', 0, 0, 2, { lado: 'd', linha: 1, pos: 4, alt: 96, ordem: 2 }],
            ['cine_pstr_16', 0, 0, 2, { lado: 'd', linha: 1, pos: 6, alt: 96, ordem: 3 }],
            ['cine_pstr_4', 0, 0, 2, { lado: 'd', linha: 1, pos: 8, alt: 96, ordem: 4 }],
            ['cine_pstr_3', 0, 0, 2, { lado: 'd', linha: 1, pos: 10, alt: 96, ordem: 5 }],
            ['cine_pstr_20', 0, 0, 2, { lado: 'd', linha: 1, pos: 12, alt: 96, ordem: 6 }],
            ['cine_light1', 0, 0, 2, { lado: 'e', linha: 1, pos: 3, alt: 110, ordem: 7 }],
            ['cine_light1', 0, 0, 2, { lado: 'e', linha: 1, pos: 9, alt: 110, ordem: 8 }],
        ],
    },
    {
        id: 'pub-arena',
        nome: 'Arena Wired & Esteiras',
        desc: 'Circuito de esteiras, dados, roda de cores e placar oficial.',
        categoria: 'Jogos',
        planta: 'ampla',
        piso: '#81a2cd',
        parede: '#438dba',
        maxPessoas: 50,
        itens: [
            // Circuito retangular de esteiras (queue_tile1*)
            ...fila('queue_tile1*3', 4, [5, 6, 7, 8], 2),
            ...coluna('queue_tile1*6', 9, [4, 5, 6, 7], 4),
            ...fila('queue_tile1*2', 8, [6, 7, 8, 9], 6),
            ...coluna('queue_tile1*9', 5, [5, 6, 7, 8], 0),
            // Jogos e acessórios
            ['edice', 3, 2], ['edicehc', 4, 2], ['wf_colorwheel', 12, 2], ['wf_floor_switch1', 11, 2],
            ['wf_colortile', 6, 6], ['wf_colortile', 7, 6], ['wf_colortile', 8, 6],
            ['wf_teammeter1', 2, 1], ['wf_teammeter2', 3, 1], ['wf_teammeter3', 4, 1], ['wf_teammeter4', 5, 1],
            ['highscore_classic*1', 13, 1, 4],
            ['sofa_silo*2', 11, 10, 0], ['plant_big_cactus', 14, 11],
        ],
    },
];
