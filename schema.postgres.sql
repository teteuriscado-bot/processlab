create table if not exists app_settings (
  id text primary key,
  password_hash text,
  password_salt text,
  password_iterations integer not null default 210000,
  updated_at timestamptz not null default now()
);

create table if not exists processos (
  id text primary key,
  user_id text not null,
  nome text not null,
  descricao text,
  frequencia text,
  responsavel text,
  destinatarios text,
  ferramentas text,
  tempo_producao_horas double precision,
  fonte_dados text,
  classificacao text not null default 'NNVA',
  observacoes text,
  created_at timestamptz not null default now()
);

create table if not exists entrevistas (
  id text primary key,
  user_id text not null,
  entrevistado text not null,
  perfil text not null,
  data_entrevista text,
  etapa_mais_tempo text,
  atividade_repetitiva text,
  onde_erros text,
  info_dificil_obter text,
  o_que_automatizar text,
  entrega_no_prazo integer not null default 3,
  informacoes_confiaveis integer not null default 3,
  formato_adequado integer not null default 3,
  info_faltante text,
  maior_frustracao text,
  rotina_eliminaria text,
  notas text,
  created_at timestamptz not null default now()
);

create table if not exists problemas (
  id text primary key,
  user_id text not null,
  nome text not null,
  descricao text,
  frequencia_score integer not null default 3,
  impacto_score integer not null default 3,
  viabilidade_score integer not null default 3,
  esforco_score integer not null default 3,
  risco_score integer not null default 3,
  score_total double precision not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists iniciativas (
  id text primary key,
  user_id text not null,
  nome text not null,
  descricao text,
  horizonte text not null,
  status text not null default 'planejado',
  mes_inicio integer,
  mes_fim integer,
  responsavel text,
  problema_id text,
  created_at timestamptz not null default now()
);

create table if not exists lideres (
  id text primary key,
  user_id text not null,
  nome text not null,
  equipe text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists unidades (
  id text primary key,
  user_id text not null,
  nome text not null,
  cliente text,
  tipo text,
  status text,
  created_at timestamptz not null default now()
);

create table if not exists jobs (
  id text primary key,
  user_id text not null,
  numero text not null,
  descricao text not null,
  unidade_id text,
  lider_id text,
  po text,
  jpc text,
  status text,
  created_at timestamptz not null default now()
);

create table if not exists colaboradores (
  id text primary key,
  user_id text not null,
  matricula text not null,
  nome text not null,
  funcao text,
  cpf text,
  sispat text,
  regime text,
  cidade text,
  telefone text,
  email text,
  aso_status text,
  lider_id text,
  equipe text,
  fonte_cadastro text,
  importado_em timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists movimentacoes (
  id text primary key,
  user_id text not null,
  tipo text not null,
  colaborador_id text not null,
  unidade_id text,
  job_id text,
  lider_id text,
  data_prevista text,
  data_confirmada text,
  status text,
  observacao text,
  created_at timestamptz not null default now()
);

create index if not exists processos_user_created_idx on processos (user_id, created_at desc);
create index if not exists entrevistas_user_created_idx on entrevistas (user_id, created_at desc);
create index if not exists problemas_user_created_idx on problemas (user_id, created_at desc);
create index if not exists iniciativas_user_created_idx on iniciativas (user_id, created_at desc);
create index if not exists lideres_user_created_idx on lideres (user_id, created_at desc);
create index if not exists unidades_user_created_idx on unidades (user_id, created_at desc);
create index if not exists jobs_user_created_idx on jobs (user_id, created_at desc);
create index if not exists colaboradores_user_created_idx on colaboradores (user_id, created_at desc);
create index if not exists colaboradores_matricula_idx on colaboradores (matricula);
create index if not exists movimentacoes_user_created_idx on movimentacoes (user_id, created_at desc);

insert into app_settings (id, password_hash, password_salt, password_iterations)
values ('singleton', null, null, 210000)
on conflict (id) do nothing;
