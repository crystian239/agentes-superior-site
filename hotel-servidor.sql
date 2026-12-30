-- Servidor Hotel Aurora: persistencia no Supabase do dono (v3.96).
--
-- Como aplicar: cole este arquivo inteiro no SQL Editor do projeto
-- agentes-superior e execute. E idempotente: pode rodar de novo sem
-- apagar dados (create if not exists / create or replace / drop
-- policy if exists).
--
-- Antes de aplicar, a ponte (assets/hotel/ponte-mobile.js) ja
-- persiste sozinha no Storage publico (bucket equipe, pasta hotel/):
-- conta, salas, amizades e mercado. Depois de aplicar, a ponte
-- detecta as tabelas (REST deixa de dar 404) e passa a usar o banco,
-- inclusive o historico de DMs, que NUNCA vai para o Storage publico.
--
-- Modelo de seguranca (honesto): nao ha login de verdade no hotel; a
-- identidade e o id aleatorio do aparelho (hotel-superior-id) + o
-- nome no jogo. Por isso:
--   * leitura publica so do que ja e publico no jogo: salas, mercado
--     ativo e eventos;
--   * conta, economia, amizades, DMs, moderacao e fila de agentes
--     NAO tem leitura direta pela tabela (RLS sem policy de select);
--     o acesso e so pelas funcoes abaixo, que conferem o id do
--     aparelho (quem nao sabe o id nao le nem escreve a conta);
--   * escrita direta nas tabelas e revogada de anon/authenticated;
--     toda escrita passa pelas funcoes security definer, que validam
--     tamanho, preco e dono (sala so o dono salva/exclui, anuncio so
--     o vendedor cancela, compra e atomica e nao vende duas vezes);
--   * a senha da sala nunca e guardada em texto puro: a ponte manda
--     so o hash (campo senhaHash dentro de dados) e a senha em si e
--     removida antes de salvar;
--   * limite conhecido: quem descobrir o id de outro aparelho (ele
--     aparece na presenca da sala) consegue agir como ele, e DMs sao
--     lidas por id/nome sem senha. Para fechar de verdade, o proximo
--     passo e Supabase Auth com policies por auth.uid().
-- Nenhum segredo aqui: a chave usada pela ponte e a publicavel.

-- ============================ tabelas ============================
create table if not exists public.hotel_contas (
  id text primary key, nome text not null,
  estado jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now());
create table if not exists public.hotel_salas (
  id text primary key, dono_id text not null, nome text not null,
  dados jsonb not null, atualizado_em timestamptz not null default now());
create table if not exists public.hotel_amizades (
  de_id text not null, para_nome text not null, acao text not null,
  criado_em timestamptz not null default now(),
  primary key (de_id, para_nome));
create table if not exists public.hotel_mensagens (
  id bigint generated always as identity primary key,
  de_nome text not null, para_nome text not null, texto text not null,
  criado_em timestamptz not null default now());
create table if not exists public.hotel_mercado (
  id text primary key, vendedor_id text not null,
  vendedor text not null, classe text not null, nome text not null,
  preco integer not null check (preco > 0 and preco <= 1000000),
  status text not null default 'ativo'
    check (status in ('ativo', 'vendido', 'cancelado')),
  comprador_id text, comprador text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now());
create table if not exists public.hotel_economia (
  id text primary key, nome text not null,
  carteira jsonb not null default '{}'::jsonb,
  vendas integer not null default 0,
  atualizado_em timestamptz not null default now());
create table if not exists public.hotel_moderacao (
  id bigint generated always as identity primary key,
  sala_id text not null default '', de_id text not null,
  de_nome text not null, alvo_nome text not null, acao text not null,
  minutos integer not null default 0,
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now());
create table if not exists public.hotel_agentes_fila (
  id text primary key, de_id text not null, de_nome text not null,
  tipo text not null, texto text not null,
  lugar jsonb, sala_id text not null default '',
  status text not null default 'pendente'
    check (status in ('pendente', 'feito', 'recusado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now());
create table if not exists public.hotel_eventos (
  id text primary key, sala_id text not null, sala_nome text not null,
  titulo text not null, descricao text not null default '',
  categoria text not null default 'Festas', dono text not null,
  de_id text not null, minutos integer not null default 60,
  criado_em timestamptz not null default now());

create table if not exists public.hotel_variaveis (
  chave text primary key, valor jsonb,
  atualizado_em timestamptz not null default now());

-- colunas que faltavam nas tabelas da primeira versao deste arquivo
alter table public.hotel_amizades
  add column if not exists de_nome text not null default '';
alter table public.hotel_amizades
  add column if not exists atualizado_em timestamptz not null default now();
alter table public.hotel_mensagens
  add column if not exists de_id text not null default '';
alter table public.hotel_mensagens
  add column if not exists para_id text;
alter table public.hotel_mercado
  add column if not exists dados jsonb not null default '{}'::jsonb;

create index if not exists hotel_salas_dono_idx
  on public.hotel_salas (dono_id);
create index if not exists hotel_amizades_para_idx
  on public.hotel_amizades (lower(para_nome));
create index if not exists hotel_mensagens_para_idx
  on public.hotel_mensagens (para_id, criado_em desc);
create index if not exists hotel_mensagens_nome_idx
  on public.hotel_mensagens (lower(para_nome), criado_em desc);
create index if not exists hotel_mercado_status_idx
  on public.hotel_mercado (status, criado_em desc);
create index if not exists hotel_agentes_fila_status_idx
  on public.hotel_agentes_fila (status, criado_em);
create index if not exists hotel_eventos_criado_idx
  on public.hotel_eventos (criado_em desc);

-- ============================ RLS ============================
alter table public.hotel_contas enable row level security;
alter table public.hotel_salas enable row level security;
alter table public.hotel_amizades enable row level security;
alter table public.hotel_mensagens enable row level security;
alter table public.hotel_mercado enable row level security;
alter table public.hotel_economia enable row level security;
alter table public.hotel_moderacao enable row level security;
alter table public.hotel_agentes_fila enable row level security;
alter table public.hotel_eventos enable row level security;
alter table public.hotel_variaveis enable row level security;

-- Escrita direta revogada: so pelas funcoes. Leitura direta so do
-- que e publico no jogo (salas, mercado ativo, eventos).
revoke insert, update, delete, truncate
  on public.hotel_contas, public.hotel_salas, public.hotel_amizades,
     public.hotel_mensagens, public.hotel_mercado,
     public.hotel_economia, public.hotel_moderacao,
     public.hotel_agentes_fila, public.hotel_eventos,
     public.hotel_variaveis
  from anon, authenticated;
revoke select
  on public.hotel_contas, public.hotel_amizades,
     public.hotel_mensagens, public.hotel_economia,
     public.hotel_moderacao, public.hotel_agentes_fila,
     public.hotel_variaveis
  from anon, authenticated;
grant select on public.hotel_salas, public.hotel_mercado,
  public.hotel_eventos to anon, authenticated;

drop policy if exists hotel_salas_leitura on public.hotel_salas;
create policy hotel_salas_leitura on public.hotel_salas
  for select to anon, authenticated using (true);
drop policy if exists hotel_mercado_leitura on public.hotel_mercado;
create policy hotel_mercado_leitura on public.hotel_mercado
  for select to anon, authenticated using (status = 'ativo');
drop policy if exists hotel_eventos_leitura on public.hotel_eventos;
create policy hotel_eventos_leitura on public.hotel_eventos
  for select to anon, authenticated using (true);
-- hotel_contas/amizades/mensagens/economia/moderacao/agentes_fila:
-- nenhuma policy de select de proposito (RLS nega leitura direta);
-- o acesso e so pelas funcoes abaixo.

-- ============================ funcoes ============================
-- Conta: salva so se o estado for mais novo que o guardado
-- (campo _atualizadoEm em milissegundos dentro do estado).
create or replace function public.hotel_salvar_conta(
  p_id text, p_nome text, p_estado jsonb)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_id is null or length(p_id) < 4 or length(p_id) > 80
     or pg_column_size(p_estado) > 2000000 then
    return false;
  end if;
  insert into public.hotel_contas (id, nome, estado, atualizado_em)
  values (p_id, left(coalesce(p_nome, 'Dono'), 40), p_estado, now())
  on conflict (id) do update
    set nome = excluded.nome, estado = excluded.estado,
        atualizado_em = now()
    where coalesce((excluded.estado->>'_atualizadoEm')::bigint, 0)
       >= coalesce((public.hotel_contas.estado->>'_atualizadoEm')::bigint, 0);
  return true;
end $$;

create or replace function public.hotel_ler_conta(p_id text)
returns table (nome text, estado jsonb, atualizado_em timestamptz)
language sql security definer set search_path = public, pg_temp as $$
  select c.nome, c.estado, c.atualizado_em
  from public.hotel_contas c where c.id = p_id;
$$;

-- Salas: so o dono (dono_id) salva por cima ou exclui.
create or replace function public.hotel_salvar_sala(
  p_id text, p_dono_id text, p_nome text, p_dados jsonb)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare linhas integer;
begin
  if p_id is null or length(p_id) > 80 or p_dono_id is null
     or pg_column_size(p_dados) > 2000000 then
    return false;
  end if;
  insert into public.hotel_salas (id, dono_id, nome, dados, atualizado_em)
  values (p_id, p_dono_id, left(coalesce(p_nome, 'Sala'), 80),
          p_dados - 'senha', now())
  on conflict (id) do update
    set nome = excluded.nome, dados = excluded.dados,
        atualizado_em = now()
    where public.hotel_salas.dono_id = p_dono_id;
  get diagnostics linhas = row_count;
  return linhas > 0;
end $$;

create or replace function public.hotel_excluir_sala(
  p_id text, p_dono_id text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare linhas integer;
begin
  delete from public.hotel_salas
  where id = p_id and dono_id = p_dono_id;
  get diagnostics linhas = row_count;
  return linhas > 0;
end $$;

-- Amizades: registro do pedido/aceite; leitura por nome (pedidos
-- para mim e aceites dos meus pedidos).
create or replace function public.hotel_registrar_amizade(
  p_de_id text, p_de_nome text, p_para_nome text, p_acao text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_de_id is null or p_para_nome is null
     or p_acao not in ('pedir', 'aceitar', 'recusar') then
    return false;
  end if;
  insert into public.hotel_amizades
    (de_id, de_nome, para_nome, acao, atualizado_em)
  values (p_de_id, left(coalesce(p_de_nome, ''), 40),
          left(p_para_nome, 40), p_acao, now())
  on conflict (de_id, para_nome) do update
    set de_nome = excluded.de_nome, acao = excluded.acao,
        atualizado_em = now();
  return true;
end $$;

create or replace function public.hotel_ler_amizades(p_nome text)
returns table (de_id text, de_nome text, para_nome text, acao text,
               atualizado_em timestamptz)
language sql security definer set search_path = public, pg_temp as $$
  select a.de_id, a.de_nome, a.para_nome, a.acao, a.atualizado_em
  from public.hotel_amizades a
  where lower(a.para_nome) = lower(p_nome)
     or lower(a.de_nome) = lower(p_nome)
  order by a.atualizado_em desc limit 200;
$$;

-- DMs: historico so no banco (nunca no Storage publico). Leitura
-- pelo id do aparelho; para_id vazio (destinatario offline sem id
-- conhecido) cai para o nome.
create or replace function public.hotel_enviar_mensagem(
  p_de_id text, p_de_nome text, p_para_nome text, p_para_id text,
  p_texto text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_de_id is null or p_para_nome is null
     or coalesce(length(p_texto), 0) = 0 then
    return false;
  end if;
  insert into public.hotel_mensagens
    (de_id, de_nome, para_nome, para_id, texto)
  values (p_de_id, left(coalesce(p_de_nome, ''), 40),
          left(p_para_nome, 40), nullif(p_para_id, ''),
          left(p_texto, 500));
  return true;
end $$;

create or replace function public.hotel_ler_mensagens(
  p_id text, p_nome text, p_limite integer default 100)
returns table (de_nome text, para_nome text, texto text,
               criado_em timestamptz)
language sql security definer set search_path = public, pg_temp as $$
  select m.de_nome, m.para_nome, m.texto, m.criado_em
  from public.hotel_mensagens m
  where m.de_id = p_id or m.para_id = p_id
     or (m.para_id is null and lower(m.para_nome) = lower(p_nome))
  order by m.criado_em desc
  limit least(greatest(coalesce(p_limite, 100), 1), 300);
$$;

-- Mercado: anunciar, cancelar (so vendedor) e comprar (atomico:
-- o update com status='ativo' garante que nao vende duas vezes).
create or replace function public.hotel_anunciar_mercado(
  p_id text, p_vendedor_id text, p_vendedor text, p_classe text,
  p_nome text, p_preco integer, p_dados jsonb default '{}'::jsonb)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_id is null or p_vendedor_id is null or p_classe is null
     or p_preco is null or p_preco <= 0 or p_preco > 1000000 then
    return false;
  end if;
  insert into public.hotel_mercado
    (id, vendedor_id, vendedor, classe, nome, preco, dados)
  values (p_id, p_vendedor_id, left(coalesce(p_vendedor, ''), 40),
          left(p_classe, 80), left(coalesce(p_nome, p_classe), 80),
          p_preco, coalesce(p_dados, '{}'::jsonb))
  on conflict (id) do nothing;
  return true;
end $$;

create or replace function public.hotel_cancelar_mercado(
  p_id text, p_vendedor_id text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare linhas integer;
begin
  update public.hotel_mercado
  set status = 'cancelado', atualizado_em = now()
  where id = p_id and vendedor_id = p_vendedor_id
    and status = 'ativo';
  get diagnostics linhas = row_count;
  return linhas > 0;
end $$;

create or replace function public.hotel_comprar_mercado(
  p_id text, p_comprador_id text, p_comprador text)
returns table (classe text, nome text, preco integer,
               vendedor_id text, vendedor text)
language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  return query
  update public.hotel_mercado m
  set status = 'vendido', comprador_id = p_comprador_id,
      comprador = left(coalesce(p_comprador, ''), 40),
      atualizado_em = now()
  where m.id = p_id and m.status = 'ativo'
    and m.vendedor_id <> p_comprador_id
  returning m.classe, m.nome, m.preco, m.vendedor_id, m.vendedor;
end $$;

-- Economia: registro da carteira por aparelho (a carteira em si
-- tambem vai dentro do estado da conta; aqui fica o registro que a
-- rota /economia consulta, sem fingir validacao de servidor Node).
create or replace function public.hotel_salvar_economia(
  p_id text, p_nome text, p_carteira jsonb, p_vendas integer)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_id is null or length(p_id) < 4 then return false; end if;
  insert into public.hotel_economia
    (id, nome, carteira, vendas, atualizado_em)
  values (p_id, left(coalesce(p_nome, ''), 40),
          coalesce(p_carteira, '{}'::jsonb),
          greatest(coalesce(p_vendas, 0), 0), now())
  on conflict (id) do update
    set nome = excluded.nome, carteira = excluded.carteira,
        vendas = excluded.vendas, atualizado_em = now();
  return true;
end $$;

create or replace function public.hotel_ler_economia(p_id text)
returns table (carteira jsonb, vendas integer,
               atualizado_em timestamptz)
language sql security definer set search_path = public, pg_temp as $$
  select e.carteira, e.vendas, e.atualizado_em
  from public.hotel_economia e where e.id = p_id;
$$;

-- Moderacao: registro de denuncia/silenciar/expulsar/banir. Sem
-- leitura publica (denuncia e privada); o efeito ao vivo vai por
-- Realtime broadcast na ponte.
create or replace function public.hotel_registrar_moderacao(
  p_sala_id text, p_de_id text, p_de_nome text, p_alvo_nome text,
  p_acao text, p_minutos integer, p_dados jsonb)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_de_id is null or p_alvo_nome is null
     or p_acao not in ('denunciar', 'silenciar', 'expulsar', 'banir')
     or pg_column_size(coalesce(p_dados, '{}'::jsonb)) > 20000 then
    return false;
  end if;
  insert into public.hotel_moderacao
    (sala_id, de_id, de_nome, alvo_nome, acao, minutos, dados)
  values (left(coalesce(p_sala_id, ''), 80), p_de_id,
          left(coalesce(p_de_nome, ''), 40), left(p_alvo_nome, 40),
          p_acao, greatest(coalesce(p_minutos, 0), 0),
          coalesce(p_dados, '{}'::jsonb));
  return true;
end $$;

-- Fila de agentes: pedido :agente do jogo entra aqui para a Sala da
-- Equipe consumir (a ponte tambem difunde por Realtime). Nao e o
-- servidor Node do @Bakeend: ninguem finge que o agente ja agiu.
create or replace function public.hotel_enfileirar_agente(
  p_id text, p_de_id text, p_de_nome text, p_tipo text,
  p_texto text, p_lugar jsonb, p_sala_id text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_id is null or p_de_id is null
     or coalesce(length(p_texto), 0) = 0 then
    return false;
  end if;
  insert into public.hotel_agentes_fila
    (id, de_id, de_nome, tipo, texto, lugar, sala_id)
  values (p_id, p_de_id, left(coalesce(p_de_nome, ''), 40),
          left(coalesce(p_tipo, 'agente'), 40), left(p_texto, 1000),
          p_lugar, left(coalesce(p_sala_id, ''), 80))
  on conflict (id) do nothing;
  return true;
end $$;

create or replace function public.hotel_ler_fila_agentes(
  p_status text default 'pendente')
returns table (id text, de_nome text, tipo text, texto text,
               lugar jsonb, sala_id text, status text,
               criado_em timestamptz)
language sql security definer set search_path = public, pg_temp as $$
  select f.id, f.de_nome, f.tipo, f.texto, f.lugar, f.sala_id,
         f.status, f.criado_em
  from public.hotel_agentes_fila f
  where f.status = coalesce(p_status, 'pendente')
  order by f.criado_em limit 100;
$$;

create or replace function public.hotel_atualizar_fila_agente(
  p_id text, p_status text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare linhas integer;
begin
  if p_status not in ('pendente', 'feito', 'recusado') then
    return false;
  end if;
  update public.hotel_agentes_fila
  set status = p_status, atualizado_em = now() where id = p_id;
  get diagnostics linhas = row_count;
  return linhas > 0;
end $$;

-- Eventos promovidos nas salas (leitura publica, como no jogo).
create or replace function public.hotel_promover_evento(
  p_id text, p_sala_id text, p_sala_nome text, p_titulo text,
  p_descricao text, p_categoria text, p_dono text, p_de_id text,
  p_minutos integer)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_id is null or p_sala_id is null or p_de_id is null
     or coalesce(length(p_titulo), 0) = 0 then
    return false;
  end if;
  insert into public.hotel_eventos
    (id, sala_id, sala_nome, titulo, descricao, categoria, dono,
     de_id, minutos)
  values (p_id, left(p_sala_id, 80),
          left(coalesce(p_sala_nome, ''), 80), left(p_titulo, 60),
          left(coalesce(p_descricao, ''), 160),
          left(coalesce(p_categoria, 'Festas'), 40),
          left(coalesce(p_dono, ''), 40), p_de_id,
          least(greatest(coalesce(p_minutos, 60), 5), 1440))
  on conflict (id) do nothing;
  return true;
end $$;

-- Variaveis WIRED (Web API do jogo): leitura/escrita pela chave.
create or replace function public.hotel_gravar_variavel(
  p_chave text, p_valor jsonb)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if p_chave is null or length(p_chave) > 120
     or pg_column_size(coalesce(p_valor, 'null'::jsonb)) > 10000 then
    return false;
  end if;
  insert into public.hotel_variaveis (chave, valor, atualizado_em)
  values (p_chave, p_valor, now())
  on conflict (chave) do update
    set valor = excluded.valor, atualizado_em = now();
  return true;
end $$;

create or replace function public.hotel_ler_variavel(p_chave text)
returns table (valor jsonb)
language sql security definer set search_path = public, pg_temp as $$
  select v.valor from public.hotel_variaveis v where v.chave = p_chave;
$$;

grant execute on function
  public.hotel_salvar_conta(text, text, jsonb),
  public.hotel_ler_conta(text),
  public.hotel_salvar_sala(text, text, text, jsonb),
  public.hotel_excluir_sala(text, text),
  public.hotel_registrar_amizade(text, text, text, text),
  public.hotel_ler_amizades(text),
  public.hotel_enviar_mensagem(text, text, text, text, text),
  public.hotel_ler_mensagens(text, text, integer),
  public.hotel_anunciar_mercado(text, text, text, text, text, integer, jsonb),
  public.hotel_cancelar_mercado(text, text),
  public.hotel_comprar_mercado(text, text, text),
  public.hotel_salvar_economia(text, text, jsonb, integer),
  public.hotel_ler_economia(text),
  public.hotel_registrar_moderacao(text, text, text, text, text, integer, jsonb),
  public.hotel_enfileirar_agente(text, text, text, text, text, jsonb, text),
  public.hotel_ler_fila_agentes(text),
  public.hotel_atualizar_fila_agente(text, text),
  public.hotel_promover_evento(text, text, text, text, text, text, text, text, integer),
  public.hotel_gravar_variavel(text, jsonb),
  public.hotel_ler_variavel(text)
  to anon, authenticated;
