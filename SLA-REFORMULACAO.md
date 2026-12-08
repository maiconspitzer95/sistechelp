# Reformulação do SLA, Conclusão e Reabertura de Chamados — SIC

Este documento descreve as regras de negócio, a arquitetura de banco de dados e os procedimentos de implantação da reformulação de SLA no **SIC — Sistema Integrado de Chamados**.

## 1. Contabilização de Tempo por Intervalos (`chamados_intervalos_tempo`)

Todos os tempos são calculados e persistidos no backend (PostgreSQL) com timestamps do servidor (`TIMESTAMP WITH TIME ZONE`), garantindo consistência após reinícios do servidor ou ações simultâneas.

Um índice único parcial (`uq_chamados_intervalo_ativo ON chamados_intervalos_tempo(chamado_id) WHERE fim IS NULL`) assegura no máximo **um intervalo ativo por chamado**.

### Indicadores separados
- **Tempo de espera na fila (`fila`)**: Chamado aberto ou devolvido à fila geral sem técnico responsável (`tecnico_id IS NULL`).
- **Tempo até a primeira atribuição (`tempo_ate_primeira_atribuicao_seg`)**: Diferença entre `created_at` e `data_primeira_atribuicao`.
- **Tempo técnico efetivo (`tecnico`)**: Período em que o chamado está atribuído a um técnico com ação pendente pela equipe técnica. Em transferências, cada técnico recebe exclusivamente os intervalos em que foi responsável.
- **Tempo aguardando solicitante (`aguardando_solicitante`)**: Período pausado após o técnico usar **"Responder e aguardar solicitante"** (`acao_resposta: 'aguardar_solicitante'`). Não compõe o tempo técnico efetivo.
- **Tempo total ativo (`tempo_total_ativo_seg`)**: Soma de fila + técnico + aguardando solicitante. Períodos em que o chamado permaneceu concluído são excluídos.

### Respostas no chat
- **"Responder e aguardar solicitante"**: Envia a mensagem, muda o status para `aguardando_usuario`, pausa o tempo técnico e inicia o intervalo `aguardando_solicitante`.
- **"Responder e continuar atendimento"**: Envia a mensagem mantendo o chamado em `em_atendimento` e o tempo técnico ativo.
- **Anotações internas (`eh_nota_interna = true`)**: Nunca alteram status nem intervalos de SLA.
- **Resposta do solicitante**: Quando o chamado está em `aguardando_usuario`, retoma automaticamente para `em_atendimento` (mantendo o técnico responsável e destacando o chamado com `destaque_tecnico = true`) ou retorna à fila geral (`aberto`) se não houver técnico atribuído.

## 2. Conclusão Definitiva e Avaliação Independente

- Ao clicar em **"Concluir chamado"** e registrar a solução, o técnico conclui o chamado imediatamente (`status = 'concluido'`), encerrando todos os intervalos de tempo.
- Não existe mais a etapa intermediária `resolvido` aguardando confirmação do solicitante.
- A **avaliação de satisfação** (`POST /api/tickets/:id/rate`) é opcional e independente, podendo ser registrada após a conclusão sem reabrir o chamado nem alterar o SLA.
- Para chamados da categoria **Pedidos** (`pedidos`), a baixa de estoque ocorre de forma transacional na primeira conclusão (`estoque_pedidos.dispensado_em`).

## 3. Reabertura de Chamados

- Disponível em chamados concluídos para o solicitante original, técnico/gestor autorizado do grupo responsável ou Master (`POST /api/tickets/:id/reopen`).
- Exige justificativa obrigatória (`justificativa`), registrada em `chamados_reaberturas` e `historico_chamados`.
- Preserva protocolo, solução anterior, mensagens, anexos e tempos acumulados.
- Se o técnico anterior continuar ativo e autorizado no grupo, mantém sua atribuição em `em_atendimento`; caso contrário, retorna para a fila geral (`aberto`).
- Em chamados de **Pedidos**, a reabertura não estorna materiais automaticamente e uma nova conclusão não realiza baixa duplicada.

## 4. Implantação em Outros Servidores

1. Realizar backup consistente do PostgreSQL (`node scripts/backup-db.js` ou `pg_dump`).
2. Atualizar o código (`git pull`) e instalar dependências se necessário.
3. Compilar backend e frontend: `npm run build`.
4. Verificar migrations: `npm run migrate:status`.
5. Aplicar a migration `sla_v1` (idempotente): `npm run migrate`.
   - Cria as novas colunas e tabelas (`chamados_intervalos_tempo`, `chamados_reaberturas`).
   - Converte chamados em status legado `resolvido` (com `data_resolucao`) para `concluido`.
   - Reconstrói os intervalos históricos a partir de `historico_chamados` e `atribuicoes_chamados`, marcando `historico_sla_incompleto = true` caso algum registro antigo não possua dados suficientes.
6. Executar os testes isolados: `npm run sla:test`.
7. Reiniciar o processo único no PM2: `pm2 restart sic`.
