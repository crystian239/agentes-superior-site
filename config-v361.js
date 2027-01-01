// Configuração da sala da equipe (guardada no serviço chamado Supabase).
// Projeto "agentes-superior" já criado: o endereço da sala e a chave
// pública da sala já vêm preenchidos, ele não precisa colar nada.
// Também dá para editar nos Ajustes (o que estiver salvo no aparelho manda).
window.AGENTES_CONFIG = {
  supabaseUrl: 'https://xrnasaatjalabztqsgpx.supabase.co',   // endereço da sala, ex.: https://abcdefgh.supabase.co
  anonKey: 'sb_publishable_evCBh1_V5maHrXXGxfGbBQ_UbYByfe2',       // chave pública da sala
  // Client ID público do aplicativo "Agentes Superior" no GitHub do dono
  // (criado com Enable Device Flow). É público, não é senha nem segredo;
  // o mesmo valor fica guardado no Supabase em equipe/github-aplicativo.json.
  githubClientId: 'Ov23li2QOAddYe4uAoWW'
};
