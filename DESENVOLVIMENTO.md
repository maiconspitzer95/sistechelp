# Módulo de Gestão de Desenvolvimento — SIC
**Santa Casa de Pelotas — Tecnologia da Informação**
**Ambiente: Windows Server / Node.js / PM2 / PostgreSQL 17**

Este documento descreve o módulo **Desenvolvimento** do SIC: funcionalidades, banco de dados, permissões, rotas, procedimento de atualização em produção, backup e rollback.

---

## 1. Funcionalidades

| Tela (menu DESENVOLVIMENTO) | Rota | O que faz |
|---|---|---|
| Visão Geral | `/dev` | Cards e gráficos com dados reais (sem dados fictícios); projetos com vários participantes contam uma única vez |
| Cadastrar Projeto | `/dev/novo` | Cadastro interno com escolha da etapa inicial, inclusive projetos já entregues (históricos) |
| Fila de Projetos | `/dev/fila` | Filtros e ações (assumir, atribuir/transferir, participante, prioridade, etapa) |
| Meus Projetos | `/dev/meus` | Projetos em que o usuário é responsável ou participante |
| Projetos da Equipe | `/dev/equipe` | Distribuição por profissional e redistribuição |
| Backlog | `/dev/backlog` | Ordem manual de execução e botão “Iniciar Desenvolvimento” |
| Quadro Kanban | `/dev/kanban` | Arrastar entre etapas; retornos, aprovações e entregas pedem confirmação |
| Agenda de Reuniões | `/dev/agenda` | Visões mês, semana e lista |
| Registro de Atividades | `/dev/atividades` | Horas trabalhadas (opcional, máx. 24 h/dia, sem datas futuras) |
| Catálogo de Sistemas | `/dev/sistemas` | Sistemas, versões, documentos e botão “Nova melhoria” |
| Projetos Entregues | `/dev/entregues` | Lista com exportação |
| Indicadores | `/dev/indicadores` | Tempos por etapa, relatórios em tela, PDF e Excel |
| Projeto | `/dev/projetos/:id` | Abas Visão Geral, Requisitos, Reuniões, Tarefas, Equipe, Documentos, Comunicação, Histórico e Entregas |
| Configurações | `/dev/config` | Permissões, equipe, cadastros auxiliares, matriz de priorização, notificações e integração com chamados |

**Portal do colaborador**
- O botão **Novo Software** abre o formulário de solicitação de desenvolvimento, com 4 tipos: novo software, melhoria, automação de processos e integração entre sistemas.
- A solicitação **não é um chamado** e não entra nos SLAs.
- O colaborador acompanha em `/collaborator/dev-requests` (“Minhas Solicitações de Desenvolvimento”). Lá ele vê a etapa, conversa com a equipe e envia anexos.
- Os links para essa tela aparecem no portal e em “Meus Chamados”.

**Reuniões e confirmação de presença (convidados)**
- Ao ser incluído como participante de uma reunião agendada, o usuário recebe a notificação “Convite para reunião”, que abre `/reunioes/:id`. Notificações de reagendamento e cancelamento abrem a mesma tela.
- `/reunioes/:id` mostra apenas os dados destinados aos participantes:
  - título, projeto e protocolo;
  - data, horário de início e término previsto (quando informado);
  - local, organizador, pauta e observações aos participantes;
  - a situação da confirmação.
  Não mostra ata, decisões, pendências, requisitos, tarefas, prioridade nem observações internas.
- **Confirmação de presença:**
  - Os botões são **Confirmar presença** e **Não poderei participar**. A recusa exige um motivo.
  - Cada resposta grava o usuário, a data/hora e a situação (Confirmado ou Recusado).
  - A resposta pode ser alterada até o início da reunião. Sem horário definido, o limite é o fim do dia da reunião.
  - Todas as respostas ficam no histórico (`dev_reuniao_respostas`) e no histórico do projeto.
  - Ler a notificação não conta como confirmação. A situação inicial é **Aguardando confirmação**.
- **Avisos ao organizador:** ele é avisado das recusas e das mudanças de resposta.
- **Visão da equipe:** a equipe vê, na aba Reuniões do projeto, a situação de cada participante e o motivo das recusas.
- **Reagendamento:** se a data ou o horário mudar, as respostas voltam para “Aguardando confirmação”, porque valiam para o horário anterior. O histórico registra a reinicialização, e os convidados são avisados para confirmar de novo.
- **Página principal do colaborador:**
  - A seção **Próximas reuniões** fica logo abaixo do banner do CHIP.
  - Ela só aparece quando há reuniões futuras e não ocupa espaço quando não há.
  - Os cards seguem a ordem de data e horário. Cada um mostra contagem regressiva, situação, botão de detalhes e botões de resposta.
  - A reunião continua visível até o término previsto (ou até o fim do dia, quando não há término), mesmo se a participação foi recusada.
  - O link “Ver todas” abre `/reunioes` (“Minhas reuniões”).
- **Notificações antigas:** as notificações enviadas antes desta versão apontavam para `/dev/agenda`. Quem não tem acesso ao módulo agora é redirecionado para `/reunioes`.

**Regras principais**
- Protocolo `DEV-000001`, gerado por sequência no banco: é único mesmo com requisições simultâneas.
- **Etapas:** Solicitação recebida → Análise inicial → Levantamento de requisitos → Análise de viabilidade → Aguardando aprovação → Backlog → Em desenvolvimento → Testes e homologação → Implantação → Entregue.
- **Situações:** ativo, aguardando informações, suspenso, reprovado e cancelado. Durante a espera ou a suspensão, a etapa é preservada e o tempo de etapa fica pausado.
- Exigem justificativa: reprovação, cancelamento, suspensão, reativação, retorno de etapa, transferência de responsável e alteração manual de prioridade.
- Tudo fica em `dev_historico`.
- Dois usuários nunca assumem o mesmo projeto: o UPDATE é condicional e o segundo recebe HTTP 409.
- Concluir todas as tarefas **não** entrega o projeto. A entrega exige a confirmação explícita com a data real de conclusão.
- **Tempos:** os intervalos (`dev_intervalos`) começam no cadastro e nunca são retroativos. Projetos históricos mostram “Não registrado” nas etapas anteriores ao cadastro.
- **Matriz de priorização (configurável):**
  - Critérios e pesos: segurança do paciente 25, exigência legal 20, impacto financeiro 20, produtividade 15, abrangência 10, urgência operacional 10.
  - Faixas de classificação: média a partir de 40, alta a partir de 60, crítica a partir de 80.
  - Os pesos dos critérios ativos devem somar 100.
- Opções auxiliares (tipos, origens, complexidades, tipos de atividade) **não são excluídas**, apenas desativadas.
- O catálogo de sistemas começa **vazio**: nenhum sistema é cadastrado automaticamente.
- Endereços e repositórios com usuário, senha ou token são recusados pelo backend e por uma CHECK no banco. Credenciais devem ficar no cofre de senhas da T.I.
- Anexos ficam em `uploads/dev`. O acesso direto via `/uploads/dev` é bloqueado (403); os arquivos só são entregues pela API, com controle de acesso, extensão permitida e verificação de assinatura do conteúdo.
- **Notificações internas** (sino da Navbar, tabela `notificacoes`), cada tipo podendo ser desligado em Configurações.
  - Eventos: nova solicitação, atribuição, transferência, tarefa, etapa, aprovação, reunião, mensagem, prazos e entregas.
  - Avisos de prazo próximo ou vencido são verificados de hora em hora e enviados uma única vez. Para desligar a verificação, defina `DEV_DEADLINE_JOB=off`.

---

## 2. Permissões

As permissões são verificadas **no backend** em todas as rotas. O menu apenas reflete o que o usuário pode fazer.

| Código | Significado |
|---|---|
| `visualizar` | Acessar o módulo (vê os próprios projetos) |
| `cadastrar` | Cadastrar projetos |
| `assumir` | Assumir projetos da fila (vê a fila completa) |
| `gerenciar` | Gerenciar projetos sob sua responsabilidade |
| `participar` | Ser participante de projetos |
| `ver_equipe` | Visualizar projetos da equipe |
| `atribuir` | Atribuir e transferir responsáveis |
| `aprovar` | Aprovar e reprovar projetos |
| `priorizar` | Definir prioridade e ordem do backlog |
| `catalogo` | Gerenciar o catálogo de sistemas |
| `indicadores` | Visualizar indicadores e relatórios |
| `exportar` | Exportar PDF e Excel |
| `configurar` | Configurar o módulo |
| `reunioes_convidado` | Consultar **somente** as reuniões para as quais foi convidado e responder ao convite. Não dá acesso ao módulo nem ao projeto |

- **Master:** acesso total, sempre.
- **Gestor** vinculado ao grupo de atendimento da T.I. (`equipes_atendimento.slug = 'ti'`): acesso gerencial completo, exceto `configurar`.
- **Demais usuários:** recebem a soma das permissões concedidas por **usuário, perfil, setor e grupo de atendimento**. A matriz fica em Configurações → Permissões, e as alterações são auditadas em `auditoria`.
- **Padrão inicial:** somente na primeira instalação, o grupo de atendimento da T.I. recebe `visualizar`, `cadastrar`, `assumir`, `gerenciar` e `participar`.
- Colaboradores sem perfil técnico que recebam `visualizar` passam a ver o menu lateral com a seção DESENVOLVIMENTO.
- **`reunioes_convidado` (v2):**
  - Concedida automaticamente a todos os perfis, uma única vez, na aplicação da v2. Pode ser revogada na matriz.
  - O backend (`/api/dev/invites`) exige essa permissão (ou `visualizar`) **e** que o usuário seja participante da reunião.
  - Para quem não foi convidado, a resposta é 404, sem revelar a reunião.

---

## 3. Banco de dados

Arquivo: `server/src/database/desenvolvimento.sql`. A migration é incremental, idempotente (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`) e não altera nem remove tabelas existentes.

| Tabela | Conteúdo |
|---|---|
| `sic_migracoes` | Registro das migrations aplicadas |
| `seq_dev_protocolo` (sequence) | Numeração DEV |
| `dev_opcoes` | Tipos, origens, complexidades, tipos de atividade |
| `dev_permissoes`, `dev_equipe` | Permissões e equipe de desenvolvimento |
| `dev_sistemas`, `dev_sistema_setores`, `dev_sistema_participantes`, `dev_sistema_versoes` | Catálogo |
| `dev_projetos`, `dev_projeto_setores`, `dev_projeto_equipe` | Projetos e equipe (histórico preservado com `ativo=false`) |
| `dev_historico`, `dev_intervalos` | Histórico e tempos por etapa, situação e período sem responsável |
| `dev_requisitos`, `dev_tarefas`, `dev_tarefa_dependencias`, `dev_tarefa_checklist` | Requisitos e tarefas |
| `dev_reunioes`, `dev_reuniao_participantes`, `dev_reuniao_pendencias` | Reuniões. Na v2: `hora_fim` e `observacoes_participantes` na reunião; `resposta`, `respondido_em`, `justificativa` e `convidado_em` no participante |
| `dev_reuniao_respostas` (v2) | Histórico de todas as respostas aos convites (confirmado, recusado, reiniciada) |
| `dev_mensagens`, `dev_anexos`, `dev_entregas`, `dev_avaliacoes_prioridade`, `dev_horas`, `dev_notificacoes_enviadas` | Comunicação, documentos, versões, prioridade, horas e controle de avisos |

- **Função de permissão:** `dev_tem_permissao(usuario uuid, permissao text)`.
- **Chaves em `configuracoes`:** `dev_prioridade_matriz` e `dev_notificacoes`.
- **Versões aplicadas** (`sic_migracoes`): `desenvolvimento_v1` e `desenvolvimento_v2_reunioes`.
  - A v2 está no mesmo arquivo e roda com o mesmo `npm run dev:migrate`.
  - Ela só acrescenta colunas, uma tabela e a nova permissão.
  - Os convites anteriores ficam “Aguardando confirmação” e nenhuma resposta é inventada.

### Integração dos chamados “Novo Software”
O script de migração (e o botão em Configurações → Integração) converte os chamados existentes da categoria `novo-programa` em projetos:

- **Mapeamento da etapa:**
  - chamado `aberto` → Solicitação recebida;
  - chamado `em_triagem` → Análise inicial;
  - qualquer outro status → Análise inicial, marcado “revisar integração” para a equipe conferir.
- Chamados concluídos **não** viram projetos entregues automaticamente.
- Mensagens, anexos (mesmos arquivos) e histórico do chamado são copiados.
- O **chamado original não é alterado nem excluído**. Ele passa a exibir uma faixa com link para o projeto.
- A operação é idempotente: chave única `chamado_id`, executada sob advisory lock.

---

## 4. Dependências

**Nenhuma dependência nova.** O módulo reutiliza as dependências já presentes:
- servidor: `express`, `pg`, `multer`, `exceljs`, `pdfkit`, `jsonwebtoken`;
- cliente: `react`, `react-router-dom`, `lucide-react`, `tailwind`;
- testes: `@electric-sql/pglite`, já usado pelos testes do Estoque.

Os arquivos de migration (`server/src/database/desenvolvimento.sql`, `scripts/migrate-dev.js`) e de testes (`scripts/test-dev.js`) estão versionados no Git.

---

## 5. Rotas da API (`/api/dev`, todas autenticadas)

- **Projetos:** `GET /projects`, `POST /projects` (multipart), `GET|PUT /projects/:id`.
- **Responsável e equipe:** `POST /projects/:id/assume`, `POST /projects/:id/assign`, `POST|DELETE /projects/:id/team[/:memberId]`.
- **Etapa e prioridade:** `POST /projects/:id/transition`, `POST /projects/:id/priority`.
- **Histórico e tempos:** `GET /projects/:id/history|times`.
- **Itens do projeto:** `/projects/:id/requirements`, `/tasks`, `/meetings`, `/messages`, `/attachments`, `/deliveries`; arquivo em `GET /attachments/:id/preview|download`.
- **Planejamento:** `GET /backlog`, `PUT /backlog/order`, `GET /team-overview`, `GET /meetings`, `GET|POST|DELETE /hours`.
- **Catálogo:** `GET|POST /systems`, `GET|PUT /systems/:id`, `POST /systems/:id/attachments|versions`.
- **Indicadores e relatórios:** `GET /dashboard`, `GET /indicators`, `GET /reports/:tipo?format=json|pdf|xlsx`. Tipos: andamento, entregues, responsavel, setor, sistema, atrasados, backlog, horas, entregas, produtividade, tempo_etapa, projeto.
- **Portal do colaborador:** `GET /requests/meta`, `POST /requests`, `GET /requests/mine`, `GET /requests/:id`, `POST /requests/:id/messages`.
- **Configuração:** `GET /config`, `PUT /config/permissions|team|matrix|notifications`, `POST|PUT /config/options`, `POST /config/import-tickets`.
- **Apoio:** `GET /meta`, `GET /permissions`, `GET /tickets/:chamadoId/link`.
- **Convites de reunião (sem acesso ao módulo):** `GET /invites?escopo=proximas|todas`, `GET /invites/:id`, `POST /invites/:id/response` com `{ resposta: 'confirmado'|'recusado', justificativa }`.

Se a migration ainda não foi aplicada, as rotas respondem **503** com uma orientação, e o menu DESENVOLVIMENTO não aparece. O restante do SIC continua funcionando normalmente.

---

## 6. Atualização em produção (após `git pull`)

Execute no PowerShell, na pasta do projeto, em horário de baixo uso:

```powershell
git pull
npm --prefix server ci
npm --prefix client ci
npm run build
npm run dev:migrate
```

- `npm run build` compila o servidor (`server/dist`) e o frontend (`dist`). Esses diretórios **não são versionados**, por isso o build é obrigatório após o pull.
- **`npm run dev:migrate`:**
  1. Obtém advisory lock (impede duas execuções simultâneas).
  2. Conta chamados, usuários, setores, mensagens, anexos e históricos.
  3. Gera **backup completo** em `backups\backup_sic_pre_desenvolvimento_<data>.dump` (`pg_dump -Fc`) e o valida com `pg_restore --list`. Se o backup falhar, nada é alterado.
  4. Aplica `desenvolvimento.sql` em uma transação.
  5. Integra os chamados “Novo Software”.
  6. Confere que as contagens continuam idênticas.
- Variáveis opcionais: `PG_BIN` (pasta do `pg_dump.exe`, se não estiver em `C:\Program Files\PostgreSQL\17\bin`) e `BACKUP_DIR`.
- O usuário do banco (`mp_app`) precisa ter permissão de `CREATE` no schema `public`. A migration não exige superusuário.

**Reinício do serviço** — somente com autorização, em janela combinada:

```powershell
pm2 restart sistech
```

Confira em seguida:

```powershell
pm2 logs sistech --lines 50
```

Valide também `http://IP-DO-SERVIDOR:5002/api/health`.

### Testes

```powershell
npm run dev:test
```

O comando roda 23 grupos de cenários em banco isolado (PGlite em memória). Não toca o banco real.

```powershell
npm run stock:test:v2
```

Esse comando é a regressão do Estoque.

---

## 7. Backup e rollback

**Backup manual a qualquer momento:**

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -p 5434 -U mp_app -d sistech_desk -Fc -f backups\backup_manual.dump
```

**Rollback do código** (volta à versão anterior sem tocar no banco). As tabelas `dev_*` ficam sem uso e não interferem nos módulos de Atendimento e Estoque:

```powershell
git log --oneline -5
```

```powershell
git checkout <commit-anterior>
```

```powershell
npm run build
```

Depois, com autorização, `pm2 restart sistech`.

**Rollback completo do banco** — destrutivo: descarta tudo o que foi registrado após o backup. Faça somente com autorização e após um backup do estado atual:

```powershell
pm2 stop sistech
```

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5434 -U mp_app -d sistech_desk --clean --if-exists backups\backup_sic_pre_desenvolvimento_<data>.dump
```

```powershell
pm2 start sistech
```

Os arquivos `.dump` ficam em `backups\` e são ignorados pelo Git (`.gitignore`). Copie-os para um local seguro fora do servidor.

---

## 8. Validação realizada

- **Build:** `tsc` do servidor e `tsc -b && vite build` do cliente concluídos sem erros.
- **Testes:**
  - `npm run dev:test`: 23 grupos aprovados (o 23º cobre os convites de reunião) (permissões, concorrência de protocolo e de “assumir”, fluxo de etapas, tempos, tarefas, reuniões, anexos, prioridade, relatórios, notificações, integração de chamados e preservação do Atendimento).
  - Regressão do Estoque: 28 + 14 cenários aprovados.
- **Migração no banco local:** contagens idênticas antes e depois. Uma segunda execução não duplicou nada. O chamado original continuou com status `aberto`.
- **Smoke test da API** em porta separada:
  - Master acessa todas as rotas.
  - Colaborador recebe 403 nas rotas da equipe e acessa as próprias solicitações.
  - `/uploads/dev` bloqueado.

## 9. Pendências conhecidas

- As telas não foram verificadas visualmente em navegador nesta entrega: só o build e a API foram testados. Recomenda-se uma conferência com usuários Master, Gestor de T.I., técnico e colaborador antes da liberação geral.
- Notificações por e-mail não foram implementadas, somente as internas do SIC.
- O bundle do frontend passou de 500 kB (aviso do Vite). Dividir em carregamento sob demanda (`React.lazy`) é uma melhoria futura.
