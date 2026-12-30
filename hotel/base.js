// Sala pronta "Polícia Aurora": comando no alto, prisão e treinamento no meio, recepção na frente.
// Cada item é [classe, x, y, direção]; a direção 0 olha para o fundo e a 4 para a frente.
const fila = (classe, y, xs, dir = 0) => xs.map(x => [classe, x, y, dir]);
const coluna = (classe, x, ys, dir = 0) => ys.map(y => [classe, x, y, dir]);

export const BASE_POLICIA = [
    // Comando
    ['exe_rug', 8, 1], ['throne', 9, 0, 4], ['exe_chair2', 7, 0, 4], ['exe_chair2', 11, 0, 4], ['exe_table', 8, 2],
    ...fila('exe_chair', 2, [3, 4, 5, 13, 14, 15], 4), ['exe_plant', 1, 0], ['exe_plant', 18, 0], ['exe_globe', 2, 0],
    ['exe_drinks_cabinet', 15, 0], ['shelves_armas', 4, 0],
    // Prisão
    ['prison_crnr', 6, 7], ['prison_crnr', 6, 12], ...fila('prison_dvdr1', 7, [1, 2, 3, 4, 5]), ...coluna('prison_dvdr1', 6, [8, 9, 10, 11], 2),
    ...fila('prison_dvdr1', 12, [1, 2, 4, 5]), ['prison_gate', 3, 12], ['bench_armas', 1, 8, 4], ['bench_armas', 4, 8, 4], ['prison_stone', 1, 11],
    // Treinamento
    ['exe_wrkdesk', 14, 7], ['army_c15_notice', 17, 7],
    ...[9, 11].flatMap(y => fila('army_c15_chair', y, [13, 14, 15, 16, 17])),
    // Recepção
    ...fila('exe_bardesk', 14, [5, 6, 7, 8]), ...fila('army_c15_chair', 13, [6, 7], 4), ['computer_flatscreen', 9, 14, 4],
    ...fila('rope_divider', 16, [2, 4, 6]), ['sofa_silo*2', 2, 19], ['sofa_silo*2', 5, 19], ['plant_big_cactus', 1, 19],
    // Sala de descanso e arsenal
    ['exe_sofa', 13, 19], ['exe_s_table', 13, 17], ...coluna('army_c15_gunrack', 18, [14, 16], 2), ['army_c15_cabinet', 18, 18],
    ['exe_seccam', 1, 6], ['exe_seccam', 18, 6],
];
