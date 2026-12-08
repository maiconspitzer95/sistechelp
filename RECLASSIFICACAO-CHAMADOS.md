# SIC — Impressão de OS e Reclassificação de Chamados

Documentação das melhorias implementadas para liberação da impressão/exportação em PDF de Ordens de Serviço em todas as categorias e para a funcionalidade de reclassificação de categoria com transferência automática entre filas.

## 1. Correção das Permissões de Impressão e PDF

### Causa da restrição anterior
1. No frontend (`client/src/pages/tickets/TicketDetailPage.tsx`), os botões **Salvar PDF** e **Imprimir OS** estavam condicionados a `isStaff && ticket.categoria_slug === 'manutencao'`, ocultando-os para colaboradores e para todas as demais categorias.
2. No backend (`server/src/modules/tickets/tickets.controller.ts`, função `exportTicketPdf`), havia bloqueio explícito para não-staff (`403`) e para categorias diferentes de `manutencao` (`400`).

### Correção aplicada
- **Backend (`GET /api/tickets/:id/pdf`)**: utiliza as mesmas regras de permissão de visualização do chamado (`getTicket`):
  - O solicitante pode exportar seu próprio chamado.
  - Técnicos/gestores podem exportar chamados dos seus grupos autorizados ou atribuídos a si.
  - O Master possui acesso integral.
  - Notas internas (`eh_nota_interna = true`) e credenciais nunca são incluídas no PDF.
- **Layout adaptativo (`server/src/modules/tickets/ticket.pdf.ts` e `client/src/components/MaintenanceOrderPrint.tsx`)**:
  - Disponível em **todas as categorias** e para chamados abertos, em atendimento ou concluídos.
  - Mantém o padrão A4 retrato com fundo branco, logo oficial da Santa Casa de Pelotas, protocolo, identificação dinâmica (Área de manutenção quando `manutencao`, VNC/IP quando aplicável, ou Grupo de atendimento), descrição completa, dados de execução e assinaturas.

## 2. Reclassificação de Categoria e Transferência entre Filas

### Rota e Permissões
- **Endpoint**: `POST /api/tickets/:id/reclassify`
- **Permitido para**: Técnicos, gestores autorizados com acesso operacional ao chamado e Master.
- **Bloqueado para**: Colaboradores solicitantes (`403`) e usuários de outros grupos (`403`).
- **Bloqueios adicionais**:
  - Não permite alterar para a mesma categoria atual (`400`).
  - Não permite transferir para categorias inativas (`400`).
  - Não permite reclassificar chamados `concluido` ou `cancelado` sem reabertura prévia (`400`).
  - Transação PostgreSQL com `FOR UPDATE OF c` impede transferências duplicadas por cliques consecutivos.

### Regras de Transferência
- **Mudança de departamento** (`grupo_atendimento_id` diferente):
  - Remove o chamado imediatamente da fila anterior e insere na fila do departamento responsável pela nova categoria.
  - Remove o técnico anteriormente atribuído (`tecnico_id = NULL`) e define o status como `aberto`.
  - Notifica os membros ativos da equipe de destino.
- **Mesmo departamento** (ex.: `Software` → `Hardware e Rede`, ambos T.I.):
  - Atualiza a categoria mantendo o técnico atribuído e o status atual.

### Preservação de Dados, Histórico e Notificação
- O chamado mantém o mesmo `id`, `protocolo`, título, descrição, solicitante, setor, data de abertura, mensagens públicas, notas internas e anexos.
- As respostas anteriores em `respostas_formulario` são preservadas via merge JSONB.
- Nenhuma movimentação de estoque é executada.
- Registra evento `reclassificacao` em `historico_chamados` (usuário, data/hora, categoria anterior/nova, departamento origem/destino, técnico anterior e motivo) e auditoria em `auditoria`.
- Envia mensagem pública ao solicitante sem expor justificativas administrativas internas: *"Seu chamado foi redirecionado para a equipe responsável pelo atendimento. Não é necessário abrir uma nova solicitação."*
- Emite `queue_updated` e `new_message` via Socket.IO para atualização em tempo real das filas e contadores.

## 3. Banco de Dados e Migrations
- **Não foi necessária nova migration** para esta entrega, pois todas as colunas e tabelas utilizadas (`chamados`, `categorias`, `equipes_atendimento`, `respostas_formulario`, `historico_chamados`, `atribuicoes_chamados`, `mensagens_chamados`, `notificacoes`, `auditoria`) já existiam no banco.

## 4. Procedimento de Atualização no Servidor de Produção

```powershell
cd C:\Projetos\SIC
git pull
npm run migrate:status
npm run build
pm2 restart sic --update-env
pm2 status
```

Para executar os testes isolados (PostgreSQL WASM, sem impacto na produção):

```powershell
npm run reclassify:test
npm run maintenance:test
npm run stock:test:v2
```
