// Sala pronta "Ping Pong WIRED": inspirada no clássico jogo de Ping Pong do Habbo.
// Cada item é [classe, x, y, direção, extras] (idWired, wired, etc.).
const pilha = (x, y, caixas) => caixas.map(([classe, wired]) => [classe, x, y, 0, wired ? { wired } : undefined]);
const fila = (classe, y, xs, dir = 0) => xs.map(x => [classe, x, y, dir]);

export const PING_PONG = [
    // Esteiras laterais (rollers sci-fi) nas bordas, sem bloquear a porta
    ...fila('sf_roller', 0, [3, 4, 5, 6, 7, 8, 9, 10], 2),
    ...fila('sf_roller', 12, [3, 4, 5, 6, 7, 8, 9, 10], 6),

    // Portões de vidro luminosos nas pontas da pista (funcionam como parede de rebote da bola!)
    ['wf_glassdoor', 2, 10, 2],
    ['wf_glassdoor', 12, 10, 2],
    ['wf_glassdoor', 2, 1, 2],
    ['wf_glassdoor', 12, 1, 2],

    // Divisórias baixas sci-fi separando a pista (com passagem livre para as duas pontas)
    ...fila('sf_mbar', 9, [4, 5, 6, 7, 8, 9, 10], 0),

    // Pista de Ping Pong na frente (y = 10, livre para pisar nas pontas)
    ['wf_pressureplate', 3, 10, 0, { idWired: 'raquete_esq' }],
    ['wf_arrowplate', 4, 10, 2, { idWired: 'seta_esq' }],
    ['wf_colortile', 5, 10, 0, { idWired: 'pista1' }],
    ['wf_colortile', 6, 10, 0, { idWired: 'pista2' }],
    ['wf_ringplate', 7, 10, 0, { idWired: 'meio' }],
    ['wf_colortile', 8, 10, 0, { idWired: 'pista3' }],
    ['wf_colortile', 9, 10, 0, { idWired: 'pista4' }],
    ['wf_arrowplate', 10, 10, 6, { idWired: 'seta_dir' }],
    ['wf_pressureplate', 11, 10, 0, { idWired: 'raquete_dir' }],

    // Bola luminosa do Ping Pong
    ['wf_glowball', 7, 10, 0, { idWired: 'bola' }],

    // Placar no fundo
    ['bb_score_g', 13, 2, 6],

    // Pilhas WIRED organizadas no centro da sala (igual à foto)
    // Pilha 1: boas-vindas ao entrar
    ...pilha(5, 3, [
        ['wf_trg_enter_room'],
        ['wf_act_join_team', { equipe: 2 }],
        ['wf_act_show_message', { texto: 'Bem-vindo ao Ping Pong WIRED! Pise nas placas brancas das pontas para rebater a bola.' }],
    ]),

    // Pilha 2: bola vai e volta automaticamente pela pista (bate nos portões e volta!)
    ...pilha(6, 3, [
        ['wf_trg_periodically', { segundos: 0.5 }],
        ['wf_act_move_to_dir', { ids: ['bola'], inicio: 2, vira: 5 }],
    ]),

    // Pilha 3: raquete esquerda rebate a bola para a direita e marca ponto
    ...pilha(7, 3, [
        ['wf_trg_walks_on_furni', { ids: ['raquete_esq', 'seta_esq'] }],
        ['wf_act_move_rotate', { ids: ['bola'], mover: 5, girar: 0 }],
        ['wf_act_toggle_state', { ids: ['pista1', 'pista2'] }],
        ['wf_act_give_score', { pontos: 1, vezes: 10, tira: 0 }],
        ['wf_act_show_message', { texto: 'Ping! (+1 ponto)' }],
    ]),

    // Pilha 4: raquete direita rebate a bola para a esquerda e marca ponto
    ...pilha(8, 3, [
        ['wf_trg_walks_on_furni', { ids: ['raquete_dir', 'seta_dir'] }],
        ['wf_act_move_rotate', { ids: ['bola'], mover: 7, girar: 0 }],
        ['wf_act_toggle_state', { ids: ['pista3', 'pista4'] }],
        ['wf_act_give_score', { pontos: 1, vezes: 10, tira: 0 }],
        ['wf_act_show_message', { texto: 'Pong! (+1 ponto)' }],
    ]),

    // Pilha 5: pisar no anel central acende a pista
    ...pilha(9, 3, [
        ['wf_trg_walks_on_furni', { ids: ['meio'] }],
        ['wf_act_toggle_state', { ids: ['pista1', 'pista2', 'pista3', 'pista4'] }],
        ['wf_act_show_message', { texto: 'Saque no centro!' }],
    ]),
];
