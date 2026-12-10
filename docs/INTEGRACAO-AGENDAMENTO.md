# Integração SIC ↔ Sistema de Agendamento de Salas

Reservas com a opção **"Necessita de suporte da T.I."** abrem automaticamente uma OS no SIC, na fila da equipe de T.I., na categoria interna **Suporte a reuniões**. A comunicação ocorre só entre os backends, por uma API REST interna autenticada por token exclusivo. Nenhum sistema grava no banco do outro.

## 1. Arquitetura

| Item | SIC (Node/Express/TypeScript + PostgreSQL) | Agendamento de Salas (Node puro + SQLite) |
|---|---|---|
| Papel | Recebe o estado da reserva e abre, atualiza ou cancela a OS | Envia o estado da reserva e guarda o vínculo com a OS |
| Código | `server/src/modules/integracoes/agendamento.*.ts` | `sic-integration.js` e as rotas em `server.js` |
| Banco | Tabelas `chamados_agendamento` e `integracao_agendamento_logs`, coluna `categorias.uso_interno` | Colunas novas em `bookings` e as tabelas `sic_integration_queue` e `sic_integration_logs` |
| Token | `AGENDAMENTO_INTEGRATION_TOKEN` (.env do SIC) | `SIC_INTEGRATION_TOKEN` (.env do Agendamento), com o **mesmo valor** |

### API interna (`/api/integracoes/agendamento`, header `Authorization: Bearer <token>`)

| Método | Rota | Função |
|---|---|---|
| GET | `/health` | Valida o token e a configuração da categoria |
| PUT | `/reservas/:id` | Sincroniza o estado completo da reserva: abre, atualiza ou cancela a OS |
| GET | `/reservas/:id` | Situação da OS vinculada (número, status, técnico, horário previsto) |

O token só dá acesso a essas três rotas. A API localiza a OS pela chave `agendamento_salas:<id da reserva>` na tabela de vínculo. Por isso não alcança chamados abertos por outros meios, e campos extras no payload (como `chamado_id`) são ignorados.

### Regras

- **Idempotência.** A chave única é formada pelo sistema de origem e pelo ID da reserva. Cada envio tem uma revisão crescente. O SIC aplica um bloqueio transacional por chave (`pg_advisory_xact_lock`) e um índice único parcial (uma OS ativa por reserva). Reenvios da mesma revisão, ou de revisões antigas, não alteram nada.
- **Abertura.** A OS usa as mesmas regras da abertura comum: protocolo `SC-AAAAMM-n`, SLA da categoria em `prazo_limite`, grupo de atendimento da categoria e status `aberto`. Nenhum técnico é atribuído. A T.I. recebe uma notificação como "Nova solicitação de suporte a reunião — Administração — 10/12/2026 às 14h.".
- **Horário previsto do suporte.** Fica em `chamados_agendamento.suporte_previsto_para` e vale o início da reunião menos `TI_SUPPORT_ADVANCE_MINUTES`. Esse campo é separado do SLA, que não é alterado.
- **Edição da reserva.** A mesma OS é atualizada: descrição, horário previsto, histórico com o "antes → depois" e notificação à T.I. e ao técnico. Se a OS já estiver concluída, nada é reaberto: a mudança só é registrada no histórico e a T.I. é avisada.
- **Cancelamento, reprovação ou retirada do suporte.** A OS em aberto é cancelada, com o motivo no histórico. O técnico responsável é notificado (ou a equipe, se ainda não houver técnico). Uma OS concluída não é cancelada.
- **Nova solicitação após cancelamento.** Abre uma nova OS. A anterior fica preservada, e só uma OS fica ativa por reserva.
- **Reserva pendente.** A OS é aberta com o aviso "a reunião ainda aguarda aprovação". Quando a reserva é aprovada, a OS é atualizada e a T.I. é notificada. Se for reprovada, a OS é cancelada.
- **SIC indisponível.** A reserva é salva mesmo assim e entra na fila persistente `sic_integration_queue`. A fila reenvia sozinha, em intervalos que dobram a cada tentativa até o limite de 15 minutos. Erros definitivos (token recusado, dados recusados) ficam como **FALHA** até um administrador reenviar na tela **Integração SIC**.

## 2. Variáveis de ambiente

**SIC**: arquivo `.env` na raiz, já ignorado pelo Git:

```
AGENDAMENTO_INTEGRATION_TOKEN=<token de 64 caracteres>
TI_SUPPORT_ADVANCE_MINUTES=15          # opcional (usado se o Agendamento não enviar)
INTEGRACAO_TIMEZONE=America/Sao_Paulo  # opcional
```

**Agendamento de Salas**: arquivo `.env` na pasta do sistema (modelo em `.env.example`, ignorado pelo `.gitignore`):

```
SIC_API_URL=http://192.168.0.10:5002/api
SIC_INTEGRATION_TOKEN=<mesmo token>
TI_SUPPORT_ADVANCE_MINUTES=15
# opcionais: SIC_WEB_URL, SIC_TIMEOUT_MS=8000, SIC_RETRY_INTERVAL_SECONDS=30
```

Para gerar o token (PowerShell):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 3. Atualização em produção (com autorização, em janela combinada)

Ordem obrigatória no SIC: build → parar → migration → reiniciar.

```powershell
cd C:\Users\maicon\Documents\Projetos\SIC
npm run build
pm2 stop sic
npm run agendamento:migrate
pm2 restart sic --update-env
```

- `npm run agendamento:migrate` gera e valida um backup (`pg_dump -Fc`) em `backups\`, aplica `server/src/database/integracao-agendamento.sql` em transação e confere as contagens de registros antes e depois. É idempotente.
- Se o build for publicado antes da migration, o SIC continua funcionando como antes. Os recursos de reunião ficam ocultos e a API de integração responde 503 até a migration ser aplicada.

Agendamento de Salas: a migration roda sozinha na inicialização. Ela faz antes uma cópia do banco em `backups\agenda_antes_2026-12-10_integracao_sic_*.db`.

```powershell
cd C:\Users\maicon\Documents\Projetos\agendamento_salas_santa_casa_nodejs
.\stop.bat
.\start.bat
```

Depois, entre como administrador em **Integração SIC** e use **Testar conexão**.

## 4. Testes

```powershell
npm run agendamento:test
```

Os testes rodam sobre PostgreSQL em memória (PGlite) e um banco SQLite temporário, sem tocar nos bancos reais. Para validar também a migration do Agendamento sobre uma cópia do banco real (aberto apenas para leitura), defina `AGENDA_DB_ORIGINAL` com o caminho do `agenda.db`.

## 5. Rollback

- **SIC:** volte ao commit anterior, rode `npm run build` e reinicie. As tabelas novas podem permanecer, porque o código antigo não as usa. Para restaurar o banco: `pg_restore` do backup gerado pela migration.
- **Agendamento:** volte `server.js` e `public\index.html` para a versão anterior. As colunas novas são ignoradas pelo código antigo. Para restaurar o banco: substitua `agenda.db` pela cópia em `backups\` com o sistema parado.
