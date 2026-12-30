// Sala pronta "Arena WIRED": jogo 100% automático com pilhas WIRED.
// Cada item é [classe, x, y, direção, extras] (idWired, wired, etc.).
const pilha = (x, y, caixas) => caixas.map(([classe, wired]) => [classe, x, y, 0, wired ? { wired } : undefined]);

export const JOGO_WIRED = [
    // Entrada e espera
    ['wf_ringplate', 2, 5, 0, { idWired: 'inicio' }],
    ['wf_ringplate', 2, 7, 0, { idWired: 'saida' }],
    ['sofa_silo*2', 1, 9, 2],

    // Placar e relógio
    ['bb_counter', 7, 0, 4],
    ['bb_score_g', 9, 0, 4],

    // Arena: piso central, pisos de pontuação, placa bônus móvel e dragões perseguidores
    ['wf_colortile', 7, 6, 0, { idWired: 'centro' }],
    ['wf_colortile', 6, 4, 0, { idWired: 'ponto1' }],
    ['wf_colortile', 9, 4, 0, { idWired: 'ponto2' }],
    ['wf_colortile', 6, 8, 0, { idWired: 'ponto3' }],
    ['wf_colortile', 9, 8, 0, { idWired: 'ponto4' }],
    ['wf_pressureplate', 10, 6, 0, { idWired: 'premio' }],
    ['rare_dragonlamp*4', 5, 2, 2, { idWired: 'perseguidor1' }],
    ['rare_dragonlamp*4', 11, 10, 6, { idWired: 'perseguidor2' }],

    // Pilha 1: boas-vindas ao entrar
    ...pilha(13, 0, [
        ['wf_trg_enter_room'],
        ['wf_act_show_message', { texto: 'Bem-vindo à Arena WIRED! Pise no anel da entrada para começar o jogo automático.' }],
    ]),

    // Pilha 2: início automático ao pisar no anel
    ...pilha(13, 1, [
        ['wf_trg_walks_on_furni', { ids: ['inicio'] }],
        ['wf_act_join_team', { equipe: 2 }],
        ['wf_act_teleport_to', { ids: ['centro'], rapido: true }],
        ['wf_act_show_message', { texto: 'Valendo! Pise nos pisos coloridos (+10) e na placa móvel (+25). Fuja dos dragões!' }],
    ]),

    // Pilha 3: pontuação nos pisos coloridos
    ...pilha(13, 2, [
        ['wf_trg_walks_on_furni', { ids: ['ponto1', 'ponto2', 'ponto3', 'ponto4'] }],
        ['wf_act_toggle_state', { ids: ['ponto1', 'ponto2', 'ponto3', 'ponto4'] }],
        ['wf_act_give_score', { pontos: 10, vezes: 10, tira: 0 }],
        ['wf_act_show_message', { texto: '+10 pontos!' }],
    ]),

    // Pilha 4: perseguição automática a cada 1 segundo
    ...pilha(13, 3, [
        ['wf_trg_periodically', { segundos: 1 }],
        ['wf_act_chase', { ids: ['perseguidor1', 'perseguidor2'] }],
    ]),

    // Pilha 5: colisão com perseguidor = fim da rodada automático
    ...pilha(13, 4, [
        ['wf_trg_collision'],
        ['wf_act_teleport_to', { ids: ['saida'], rapido: true }],
        ['wf_act_leave_team'],
        ['wf_act_show_message', { texto: 'Pego pelo dragão! Pise no anel da entrada para tentar de novo.' }],
    ]),

    // Pilha 6: placa bônus se move aleatoriamente a cada 3 segundos
    ...pilha(14, 0, [
        ['wf_trg_periodically', { segundos: 3 }],
        ['wf_act_move_rotate', { ids: ['premio'], mover: 1, girar: 0 }],
    ]),

    // Pilha 7: bônus ao pisar na placa móvel
    ...pilha(14, 1, [
        ['wf_trg_walks_on_furni', { ids: ['premio'] }],
        ['wf_act_give_score', { pontos: 25, vezes: 10, tira: 0 }],
        ['wf_act_show_message', { texto: 'Bônus! +25 pontos!' }],
    ]),
];
