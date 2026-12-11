# Atualização do SIC no Servidor de Produção

Este documento descreve o procedimento padrão e seguro para atualizar o **SIC — Sistema Integrado de Chamados** no servidor Windows via Git, preservando dados de produção, credenciais, configurações e o processo único no PM2 (`sic` rodando `server.js`).

## Pré-requisitos

- Acesso ao diretório do projeto: `C:\Projetos\SIC`
- Node.js e npm instalados
- PostgreSQL 17 (`pg_dump.exe` e `pg_restore.exe` em `C:\Program Files\PostgreSQL\17\bin` ou variável `PG_BIN`)
- PM2 configurado com o processo único `sic` (`server.js`)

## Passo a passo para atualização

### 1. Verificar o estado atual do serviço e do Git

```powershell
cd C:\Projetos\SIC
pm2 list
git status
```

Confirme que existe apenas **um** processo chamado `sic` apontando para `C:\Projetos\SIC\server.js`. Não crie processos duplicados.

### 2. Realizar backup do banco de dados antes de qualquer alteração

```powershell
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
New-Item -ItemType Directory -Force -Path .\backups | Out-Null
# Alternativamente, os scripts npm run stock:migrate* já executam pg_dump + pg_restore --list automaticamente.
```

Exemplo manual com `pg_dump` (substituindo pelas variáveis do `.env`):

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -p 5434 -U sic -d sic -Fc -f ".\backups\sic_manual_$ts.dump"
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" --list ".\backups\sic_manual_$ts.dump" | Out-Null
```

### 3. Atualizar o código via Git

```powershell
git pull
```

> **Importante:** Nunca versione `.env`, credenciais, backups (`backups/*.dump`) ou `node_modules/`.

### 4. Instalar dependências (quando `package.json` ou `package-lock.json` forem alterados)

```powershell
npm --prefix server ci
npm --prefix client ci
```

### 5. Compilar backend e frontend

```powershell
npm run build
```

Se houver qualquer erro de compilação TypeScript ou Vite, **não** reinicie o PM2. Corrija antes de continuar.

### 6. Verificar e aplicar migrations pendentes

Verifique o status das migrations registradas na tabela `schema_migrations`:

```powershell
npm run migrate:status
```

Para aplicar todas as migrations pendentes de forma incremental e idempotente:

```powershell
npm run migrate
```

Para migrations específicas de estoque com backup automático via `pg_dump` antes da aplicação:

```powershell
npm run stock:migrate
npm run stock:migrate:v2
npm run stock:migrate:v3
```

Confirme novamente com:

```powershell
npm run migrate:status
```

Todas as migrations devem aparecer como `[APPLIED]` (`core_schema`, `stock_v1`, `stock_v2`, `stock_v3`, `maintenance_v1`).

Para validar em ambiente isolado (PostgreSQL WASM, sem alterar produção):

```powershell
npm run stock:test:v2
npm run maintenance:test
```

### 7. Reiniciar o processo PM2 existente

Somente após build e migrations concluídos sem erros:

```powershell
pm2 restart sic --update-env
pm2 status
pm2 logs sic --lines 30 --nostream
```

> **Atenção:** Nunca execute `pm2 start server.js` se o processo `sic` já existir, para evitar processos duplicados na mesma porta. Use sempre `pm2 restart sic --update-env`.

### 8. Validação pós-atualização

1. Verifique se a aplicação responde na porta configurada no `.env` (padrão `5002`).
2. Teste o login e a abertura das telas principais (Chamados, Estoque, Portal > Pedidos).
3. Oriente os usuários a recarregar o navegador com `Ctrl+F5` caso haja cache de assets antigos.

## Notas sobre scripts PowerShell e PM2

No Windows PowerShell, `pm2 jlist | ConvertFrom-Json` pode falhar por chaves duplicadas (`username` e `USERNAME`) no objeto de ambiente do processo. Sempre filtre os campos necessários em Node.js antes de converter com `ConvertFrom-Json`, conforme implementado em `scripts/atualizar-estoque-v2.ps1`.

## Procedimento de recuperação (Rollback de banco)

Em caso de falha grave após uma migration, pare o serviço e restaure o backup validado:

```powershell
pm2 stop sic
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5434 -U sic -d sic --clean --if-exists ".\backups\<arquivo_backup>.dump"
pm2 restart sic --update-env
```
