# Estoque integrado ao SIC

Implementado em 02/12/2026 no projeto existente.

## Arquivos
- server/src/database/estoque.sql: cinco tabelas, integridade, categoria Pedidos e orientação na base de conhecimento.
- scripts/migrate-stock.js: backup pg_dump custom, validação pg_restore, lock e aplicação transacional.
- server/src/modules/stock/: rotas, permissões, movimentações, baixa e exportações PDF/XLSX.
- client/src/pages/stock/: dashboard, materiais, entradas, dispensações, pedidos, histórico, relatórios, permissões, formulário e entrega.
- Sidebar, App, portal, abertura e detalhes dos chamados: integração visual.
- tickets.controller, groups.controller, assistant.controller e inicializadores: integração com fluxo, gestores, Chip e porta única.
- scripts/test-stock.js: testes isolados com PostgreSQL WASM; nenhuma conexão de teste com produção.

## Atualização
1. Instalar dependências: npm --prefix server ci.
2. Compilar: npm run build.
3. Aplicar migration: npm run stock:migrate. O script faz backup e não reaplica se já instalada.
4. Reiniciar SOMENTE o processo correto, após autorização para interromper atendimentos: pm2 restart sic --update-env.
5. Recarregar o navegador. Master: Gestão & Controle > Permissões de Estoque. Grupo TI recebe permissões iniciais. Colaboradores solicitam pelo Portal > Pedidos.

Neste computador a migration já foi aplicada. Backup: backups/estoque_1796231764453.dump.
O processo PM2 identificado no dump é sic, script server.js, diretório deste projeto; listener principal porta 5002, PID 8828 na verificação. Não foi reiniciado.

## Operação
O técnico assume a OS e usa Materiais solicitados > Confirmar entrega e concluir OS. Entregas parciais exigem justificativa. Quantidades zero são permitidas na entrega justificada. A baixa ocorre na transação de conclusão; cancelamento não baixa; reabertura não repete baixa. Correções usam estorno/devolução vinculados à movimentação original.
Materiais são inativados, sem exclusão do histórico. Saldo nunca é editado diretamente pela interface.
Relatórios consideram movimentos efetivos e estornos/devoluções. Saldo é atual; período filtra eventos. Permissões são aplicadas no backend, inclusive exportações.

## Validação e limites
- TypeScript e Vite compilados; Vite informa apenas aviso de bundle maior que 500 kB.
- Rotas, exports e integração testados com PostgreSQL em memória isolado. Concorrência HTTP exercitada, mas o motor WASM serializa transações: não equivale a um ensaio de contenção entre conexões PostgreSQL nativas. O código utiliza locks FOR UPDATE e índice único para proteger a produção.
- Snapshot comparado de 11 tabelas: 1495 usuários, 75 setores, 4 perfis, 42 chamados, 50 mensagens, 16 anexos, 143 ramais, 7 formulários, 20 campos e 5 vínculos de equipes preservados; configurações preservadas.
- Estoque oficial permanece vazio, sem dados fictícios.
- Testes HTTP com server.js em porta local separada validaram autenticação, categorias, permissões, materiais, dashboard, configuração e arquivos compilados.
- Inspeção visual automatizada indisponível: navegador recusou acesso ao endereço local. Não foi contornada a restrição.
- Testes: npm run stock:test.
## Atualização v2 — Unidades, NF e dispensação direta

Arquivos novos: `server/src/database/estoque-v2.sql`, `scripts/migrate-stock-v2.js`, `scripts/atualizar-estoque-v2.ps1`, `scripts/test-stock-v2.js`, `client/src/pages/stock/StockOperations.tsx`.
Alterados: stock.service.ts, stock.routes.ts, stock.export.ts, StockPage.tsx, OrderForm.tsx, scripts/test-stock.js e package.json.

- UN/CX inteiros; M até 3 casas decimais, numeric(15,3) no PostgreSQL.
- Materiais existentes recebem UN; categoria antiga preservada.
- NF opcional textual por entrada, incluindo inicial; Enter no campo de leitura não submete formulário. Leitor USB físico não foi testado neste ambiente.
- Dispensa direta multitem, confirmação, operação UUID idempotente, validação de setor/material ativo/saldo e transação integral.
- Permissão dispensar separada; inicialmente grupo TI e Master. Trigger de auditoria para novas movimentações.
- Devoluções parciais e totais, consumo líquido, filtros e totais separados por UN/M/CX, PDF/XLSX com NF textual.
- Master dispõe de Correção de unidade 1:1, justificada e auditada. Não altera valores históricos nem faz conversão física de caixa/unidade. Não é permitida com pedidos pendentes ou frações incompatíveis.
- Testes: 28 grupos de regressão + 14 grupos v2 em PostgreSQL WASM isolado. O motor serializa transações; não substitui teste de carga multiconexão em PostgreSQL nativo. Nenhum registro fictício em produção.

**Ativação v2 pendente:** controle do PM2 negado por EPERM. Migration v2 validada em banco isolado, ainda não aplicada no banco oficial para evitar que o backend antigo opere com numeric. Backup prévio validado: `backups/estoque_v2_pre_1796239614445.dump`. O script de ativação gera outro backup antes de migrar.

Execute no PowerShell normal, no diretório do projeto:

```powershell
.\scripts\atualizar-estoque-v2.ps1
```

Ele identifica o processo sic pelo caminho exato de server.js, verifica TypeScript, pausa, aplica migration com backup, gera frontend e reinicia. Depois use Ctrl+F5. Não executar somente a migration enquanto o backend antigo estiver atendendo.
