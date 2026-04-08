-- =========================================
-- SCHEMA: ProcessLab / Diagnostico de Processos
-- Execute este script no SQL Editor do Supabase
-- =========================================

create extension if not exists pgcrypto;

create table if not exists public.processos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  descricao text,
  frequencia text,
  responsavel text,
  destinatarios text,
  ferramentas text,
  tempo_producao_horas numeric,
  fonte_dados text,
  classificacao text default 'NNVA' check (classificacao in ('VA', 'NVA', 'NNVA')),
  observacoes text,
  created_at timestamptz not null default now()
);

create table if not exists public.entrevistas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entrevistado text not null,
  perfil text not null check (perfil in ('executor', 'cliente_interno', 'diretoria', 'cliente_externo')),
  data_entrevista date,
  etapa_mais_tempo text,
  atividade_repetitiva text,
  onde_erros text,
  info_dificil_obter text,
  o_que_automatizar text,
  entrega_no_prazo integer default 3 check (entrega_no_prazo between 1 and 5),
  informacoes_confiaveis integer default 3 check (informacoes_confiaveis between 1 and 5),
  formato_adequado integer default 3 check (formato_adequado between 1 and 5),
  info_faltante text,
  maior_frustracao text,
  rotina_eliminaria text,
  notas text,
  created_at timestamptz not null default now()
);

create table if not exists public.problemas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  descricao text,
  frequencia_score integer default 3 check (frequencia_score between 1 and 5),
  impacto_score integer default 3 check (impacto_score between 1 and 5),
  viabilidade_score integer default 3 check (viabilidade_score between 1 and 5),
  esforco_score integer default 3 check (esforco_score between 1 and 5),
  risco_score integer default 3 check (risco_score between 1 and 5),
  score_total numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.iniciativas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  descricao text,
  horizonte text not null check (horizonte in ('h1', 'h2', 'h3')),
  status text not null default 'planejado' check (status in ('planejado', 'em_andamento', 'concluido')),
  mes_inicio integer check (mes_inicio between 1 and 18),
  mes_fim integer check (mes_fim between 1 and 18),
  responsavel text,
  problema_id uuid references public.problemas(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint iniciativas_periodo_chk check (mes_fim is null or mes_inicio is null or mes_fim >= mes_inicio)
);

create index if not exists processos_user_created_idx on public.processos (user_id, created_at desc);
create index if not exists entrevistas_user_created_idx on public.entrevistas (user_id, created_at desc);
create index if not exists problemas_user_created_idx on public.problemas (user_id, created_at desc);
create index if not exists iniciativas_user_created_idx on public.iniciativas (user_id, created_at desc);
create index if not exists iniciativas_problema_idx on public.iniciativas (problema_id);

alter table public.processos enable row level security;
alter table public.entrevistas enable row level security;
alter table public.problemas enable row level security;
alter table public.iniciativas enable row level security;

drop policy if exists processos_select_own on public.processos;
drop policy if exists processos_insert_own on public.processos;
drop policy if exists processos_update_own on public.processos;
drop policy if exists processos_delete_own on public.processos;

create policy processos_select_own on public.processos for select using (auth.uid() = user_id);
create policy processos_insert_own on public.processos for insert with check (auth.uid() = user_id);
create policy processos_update_own on public.processos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy processos_delete_own on public.processos for delete using (auth.uid() = user_id);

drop policy if exists entrevistas_select_own on public.entrevistas;
drop policy if exists entrevistas_insert_own on public.entrevistas;
drop policy if exists entrevistas_update_own on public.entrevistas;
drop policy if exists entrevistas_delete_own on public.entrevistas;

create policy entrevistas_select_own on public.entrevistas for select using (auth.uid() = user_id);
create policy entrevistas_insert_own on public.entrevistas for insert with check (auth.uid() = user_id);
create policy entrevistas_update_own on public.entrevistas for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy entrevistas_delete_own on public.entrevistas for delete using (auth.uid() = user_id);

drop policy if exists problemas_select_own on public.problemas;
drop policy if exists problemas_insert_own on public.problemas;
drop policy if exists problemas_update_own on public.problemas;
drop policy if exists problemas_delete_own on public.problemas;

create policy problemas_select_own on public.problemas for select using (auth.uid() = user_id);
create policy problemas_insert_own on public.problemas for insert with check (auth.uid() = user_id);
create policy problemas_update_own on public.problemas for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy problemas_delete_own on public.problemas for delete using (auth.uid() = user_id);

drop policy if exists iniciativas_select_own on public.iniciativas;
drop policy if exists iniciativas_insert_own on public.iniciativas;
drop policy if exists iniciativas_update_own on public.iniciativas;
drop policy if exists iniciativas_delete_own on public.iniciativas;

create policy iniciativas_select_own on public.iniciativas for select using (auth.uid() = user_id);
create policy iniciativas_insert_own on public.iniciativas for insert with check (auth.uid() = user_id);
create policy iniciativas_update_own on public.iniciativas for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy iniciativas_delete_own on public.iniciativas for delete using (auth.uid() = user_id);