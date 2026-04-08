# ProcessLab

Aplicativo para conduzir o piloto de otimizacao de processos com uma metodologia completa de diagnostico, escuta ativa, priorizacao e roadmap.

## O que o app entrega

- Inventario AS-IS dos processos, rotinas e do toque manual atual.
- Registro estruturado de entrevistas e surveys com satisfacao.
- Matriz de priorizacao ponderada para definir backlog de automacao.
- Roadmap executivo em tres horizontes, com governanca do piloto.
- Exportacao executiva em PDF e PPTX a partir do Dashboard.

## Modos de uso

### 1. Servidor local seguro

Modo recomendado para o seu caso agora.

- Nao precisa de Supabase.
- Salva os dados em um arquivo local em `data/processlab.json`.
- Protege o acesso com senha de administrador.
- Usa cookie HTTP-only no navegador para a sessao.
- Ideal para piloto individual ou uso controlado na rede interna.

Primeiro uso pelo terminal:

```bash
npm run secure
```

Ou, de forma mais simples, use os arquivos `.bat`:

- [1-Instalar-ProcessLab.bat](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de InovaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes\relatorio-app\1-Instalar-ProcessLab.bat)
- [2-Abrir-ProcessLab-Seguro.bat](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de InovaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes\relatorio-app\2-Abrir-ProcessLab-Seguro.bat)

Na primeira abertura, o sistema pede para criar a senha do administrador.

### 2. Piloto local no navegador

Se voce abrir apenas o front-end sem servidor local e sem Supabase, o app entra em modo piloto local com persistencia no navegador.

```bash
npm start
```

Esse modo e bom para demonstracao e refinamento da metodologia, mas nao e o mais indicado para guardar dados reais do piloto.

### 3. Producao com Supabase

Se um dia quiser evoluir para multiusuario e banco central, o app continua pronto para rodar com Supabase.

### 4. Deploy independente na nuvem

Fase 1 do plano: publicar o app sem depender do seu computador.

- O app continua usando o arquivo `processlab.json`, mas agora ele pode ficar em um volume persistente do host.
- O servidor ja aceita `PROCESSLAB_DATA_DIR` e `RAILWAY_VOLUME_MOUNT_PATH` para gravar os dados fora da pasta local do projeto.
- Em ambiente HTTPS com proxy, o cookie de sessao passa a usar a flag `Secure`.
- Ja deixei os arquivos [render.yaml](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\render.yaml) e [railway.json](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\railway.json) prontos para essa fase.

## Passo a passo simples

1. Instale o Node.js LTS, se ainda nao tiver: [nodejs.org](https://nodejs.org/).
2. Abra a pasta [relatorio-app](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de InovaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes\relatorio-app).
3. Clique duas vezes em [1-Instalar-ProcessLab.bat](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de InovaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes\relatorio-app\1-Instalar-ProcessLab.bat) apenas na primeira vez.
4. Depois clique em [2-Abrir-ProcessLab-Seguro.bat](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de InovaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes\relatorio-app\2-Abrir-ProcessLab-Seguro.bat).
5. O navegador vai abrir em `http://localhost:4010`.
6. No primeiro acesso, crie sua senha de administrador.
7. Para parar o sistema, feche a janela preta do servidor.

## Setup rapido

### Instalar dependencias

```bash
npm install
```

### Rodar com servidor local seguro

```bash
npm run secure
```

### Rodar front-end de desenvolvimento

```bash
npm start
```

### Rodar apenas o servidor local

Use isso quando o build ja existir e voce quiser apenas iniciar o ambiente seguro:

```bash
npm run server
```

## Publicar no Git

O projeto agora esta pronto para ser publicado sem levar arquivos pesados ou sensiveis do piloto.

O que fica de fora do repositorio:

- `node_modules/`
- `build/`
- `.env`
- `data/processlab.json`
- `server-test.log`

Fluxo sugerido:

1. abra a pasta [relatorio-app](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app);
2. inicialize o Git se ainda nao existir;
3. conecte o remoto do GitHub ou GitLab;
4. faca o primeiro commit;
5. envie para a branch principal;
6. conecte esse repositorio no Render.

Comandos tipicos:

```bash
git init -b main
git add .
git commit -m "Prepare ProcessLab for cloud deploy"
git remote add origin URL_DO_SEU_REPOSITORIO
git push -u origin main
```

## Estrutura principal

```text
server.js               servidor local seguro com login e persistencia em arquivo
src/
  App.js                shell, rotas e estados globais
  components/
    Sidebar.js          navegacao e contexto do piloto
    Toast.js            feedback de acoes
  lib/
    config.js           deteccao de modo local x cloud
    dataService.js      integracao com servidor local, Supabase ou piloto local
    methodology.js      fases, KPIs e diretrizes da metodologia
    supabase.js         cliente Supabase seguro
  pages/
    Dashboard.js        centro de comando do piloto
    Processos.js        diagnostico AS-IS
    Entrevistas.js      escuta ativa e satisfacao
    Priorizacao.js      backlog ponderado
    Roadmap.js          pipeline e governanca
```

## Recomendacoes de seguranca para o piloto

- Use o modo `servidor local seguro` como padrao.
- Crie uma senha forte no primeiro acesso.
- Mantenha o arquivo `data/processlab.json` em pasta protegida do seu computador ou servidor interno.
- Se publicar externamente no futuro, migre para banco central e TLS.

## Fase 1: subir o app na nuvem

### Opcao A: Render

Use essa opcao se voce quer um fluxo simples de deploy com disco persistente.

1. Publique a pasta [relatorio-app](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app) em um repositorio Git.
2. No Render, crie um novo `Web Service` apontando para esse repositorio.
3. Se o repositorio tiver outras pastas, configure `Root Directory` como `relatorio-app`.
4. O Render pode ler [render.yaml](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\render.yaml) automaticamente.
5. Confirme que o disco persistente foi criado com `mountPath` em `/var/data`.
6. No primeiro acesso, abra a URL publicada e crie a senha de administrador.

Observacao:
o deploy com disco persistente no Render exige plano pago do servico web. Para producao, esse e o caminho certo dentro desta Fase 1.

Variaveis importantes no Render:

- `NODE_ENV=production`
- `FORCE_SECURE_COOKIE=true`
- `PROCESSLAB_DATA_DIR=/var/data`

Com isso, o arquivo de dados passa a ser salvo no disco persistente da aplicacao, e nao no seu computador.

### Opcao B: Railway

Use essa opcao se voce prefere um deploy rapido e quer configurar o volume pela interface da Railway.

1. Publique a pasta [relatorio-app](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app) em um repositorio Git.
2. No Railway, crie um novo projeto a partir do repositorio.
3. Se precisar, configure a `Root Directory` como `relatorio-app`.
4. Adicione um `Volume` e monte no caminho `/app/data`.
5. Defina `FORCE_SECURE_COOKIE=true`.
6. O servidor vai usar automaticamente `RAILWAY_VOLUME_MOUNT_PATH` quando a plataforma expor esse caminho; se preferir, voce tambem pode definir `PROCESSLAB_DATA_DIR=/app/data`.
7. Abra a URL publicada e conclua o setup inicial da senha.

### O que esta incluso nesta fase

- deploy do front-end e do servidor em um unico app Node;
- persistencia por arquivo JSON em volume persistente;
- login com senha e cookie `HttpOnly`;
- endpoint de health check em `/api/health`;
- funcionamento independente do seu computador.

### O que ainda fica para a Fase 3

- autenticacao mais robusta para multiusuario;
- trilha de auditoria e governanca mais forte;
- dominio proprio e endurecimento final de publicacao.

## Fase 2: trocar JSON por Postgres

Nesta fase, o servidor continua igual para o usuario final, mas a persistencia deixa de usar `processlab.json` e passa a usar banco `Postgres`.

### Recomendacao pratica

Para o seu caso, eu recomendo subir o `Postgres gerenciado no Render` e manter o app web no mesmo provedor.

Motivos:

- o app ja ficou preparado para receber `DATABASE_URL` automaticamente pelo [render.yaml](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\render.yaml);
- o Render fornece URL interna para conectar servicos na mesma regiao;
- isso reduz latencia e evita expor o banco desnecessariamente.

### O que foi preparado

- o servidor detecta `DATABASE_URL` ou `POSTGRES_URL` e troca automaticamente para modo `postgres`;
- o login local seguro continua funcionando, mas a senha do administrador passa a ser armazenada na tabela `app_settings`;
- a mesma API `/api/records/...` continua valendo, entao o front-end nao precisou mudar;
- existe um script de migracao para levar o conteudo atual do JSON para o banco;
- o schema de referencia ficou em [schema.postgres.sql](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\schema.postgres.sql).

### Como ativar

1. Crie um banco Postgres gerenciado ou interno.
2. Defina a variavel `DATABASE_URL`.
3. Rode `npm install`.
4. Rode `npm run db:migrate:postgres` para copiar os dados atuais do arquivo JSON para o banco.
5. Inicie o app normalmente com `npm run secure` ou `npm run server`.

Quando `DATABASE_URL` existir, o servidor passa a operar em modo `postgres` automaticamente.

### Como criar no Render

Se voce usar o blueprint em [render.yaml](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\render.yaml), o Render pode criar junto:

- um `Web Service` chamado `processlab`;
- um `Postgres` chamado `processlab-db`;
- a variavel `DATABASE_URL` apontando para a `connectionString` interna do banco.

Fluxo resumido:

1. Suba a pasta [relatorio-app](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app) para um repositorio Git.
2. No Render, crie um novo Blueprint a partir desse repositorio.
3. Confirme a criacao do banco `processlab-db` e do web service `processlab`.
4. Depois do primeiro deploy, rode a migracao com `npm run db:migrate:postgres` em um ambiente que tenha a mesma `DATABASE_URL`, ou migre os dados antes do deploy final.

Se preferir criar manualmente pelo painel do Render:

1. `+ New > Postgres`
2. defina nome, plano e regiao;
3. copie a `Internal Database URL`;
4. configure essa URL na variavel `DATABASE_URL` do web service.

### Como criar no Railway

No Railway, o caminho mais simples hoje e:

1. abrir o projeto;
2. clicar em `+ New` ou `cmd/ctrl + k`;
3. adicionar `PostgreSQL`;
4. usar a `DATABASE_URL` disponibilizada pelo servico Postgres dentro do mesmo projeto.

Se o app tambem estiver no Railway, a comunicacao entre os servicos acontece na rede privada do projeto.

### Arquivos principais da Fase 2

- [serverStorage.js](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\serverStorage.js): camada unica de persistencia para `json-file` e `postgres`.
- [server.js](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\server.js): servidor HTTP com deteccao automatica do modo de armazenamento.
- [scripts/migrate_postgres.js](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\scripts\migrate_postgres.js): migracao do arquivo local para Postgres.
- [schema.postgres.sql](C:\Users\matheusriscado\3D Objects\OneDrive - Joulon\Documentos\CODEX - GPT\Setor de Inovações\relatorio-app\schema.postgres.sql): schema de referencia do banco.

### Observacoes importantes

- Se `DATABASE_URL` nao estiver definida, o app continua funcionando com arquivo local.
- A Fase 2 remove a dependencia do arquivo JSON como armazenamento principal, mas o JSON ainda pode ser usado como origem de migracao e fallback.
- O app segue com `usuario administrador unico`; multiusuario de verdade fica melhor resolvido na proxima etapa de autenticacao e governanca.

## Quando vale migrar para algo maior

Migre do servidor local para uma stack centralizada quando voce tiver:

- varios usuarios editando ao mesmo tempo;
- necessidade de auditoria mais forte;
- compartilhamento entre areas ou unidades;
- integracoes corporativas com outros sistemas.

