# Estoque integrado ao SIC

Módulo de Estoque integrado ao **SIC — Sistema Integrado de Chamados** (Santa Casa de Pelotas).

## Estrutura do Módulo

### Banco de Dados e Migrations
- `server/src/database/migrate.ts`: mecanismo unificado de migrations com controle na tabela `schema_migrations` (`core_schema`, `stock_v1`, `stock_v2`, `stock_v3`).
- `server/src/database/estoque.sql` (`stock_v1`): tabelas base (`estoque_materiais`, `estoque_permissoes`, `estoque_pedidos`, `estoque_pedido_itens`, `estoque_movimentacoes`), índices, categoria `pedidos` e artigo na `base_conhecimento`.
- `server/src/database/estoque-v2.sql` (`stock_v2`): unidades de medida (`UN`, `M`, `CX`), quantidades `numeric(15,3)`, `nota_fiscal`, `dispensa_direta`, `estoque_operacoes`, `estoque_conversoes` e trigger `estoque_movimento_auditoria`.
- `server/src/database/estoque-v3.sql` (`stock_v3`): coluna `aceita_pedido` em `estoque_materiais` (materiais existentes preservados com `true`; novos materiais com padrão `false`) e índice `estoque_materiais_catalogo_idx`.
- Scripts com backup automático via `pg_dump` + validação `pg_restore --list`:
  - `scripts/migrate-stock.js` (`npm run stock:migrate`)
  - `scripts/migrate-stock-v2.js` (`npm run stock:migrate:v2`)
  - `scripts/migrate-stock-v3.js` (`npm run stock:migrate:v3`)

### Tabelas Utilizadas
- `estoque_materiais`: `id`, `codigo`, `nome`, `categoria`, `unidade` (`UN`/`M`/`CX`), `saldo`, `minimo`, `ativo`, `aceita_pedido`, `created_at`.
- `estoque_permissoes`: `id`, `grupo_id`, `setor_id`, `permissao` (`visualizar`, `materiais`, `entradas`, `ajustes`, `movimentacoes`, `relatorios`, `dispensar`).
- `estoque_pedidos`: `chamado_id`, `dispensado_em`, `justificativa_parcial`, `tecnico_id`.
- `estoque_pedido_itens`: `chamado_id`, `material_id`, `solicitado`, `entregue`.
- `estoque_movimentacoes`: `id`, `material_id`, `tipo`, `quantidade`, `saldo_anterior`, `saldo_posterior`, `usuario_id`, `setor_id`, `solicitante_id`, `chamado_id`, `original_id`, `observacao`, `data_movimento`, `unidade`, `nota_fiscal`, `operacao_id`, `created_at`.
- `estoque_operacoes`: controle de idempotência para dispensação direta por setor.
- `estoque_conversoes`: auditoria de correções cadastrais 1:1 de unidade (Master).
- `schema_migrations`: registro das migrations executadas.

### Backend e Frontend
- Backend: `server/src/modules/stock/stock.routes.ts`, `stock.service.ts`, `stock.export.ts`.
- Frontend: `client/src/pages/stock/StockPage.tsx`, `StockOperations.tsx`, `OrderForm.tsx`, `stock.css`.

## Funcionalidades e Regras de Negócio

1. **Cadastro de Materiais e "Aceita pedido"**:
   - Checkbox **Aceita pedido** próximo a **Material ativo** com o texto: *"Quando marcado, este material estará disponível para solicitação pelos colaboradores."*
   - Novos materiais iniciam com **Aceita pedido** desmarcado por padrão (uso interno).
   - Materiais ativos com **Aceita pedido** desmarcado não aparecem no formulário de pedidos dos colaboradores, mas continuam disponíveis para uso interno da T.I. (entradas, dispensas diretas por setor, ajustes, devoluções, relatórios e dashboards).
   - Materiais inativos não aparecem no catálogo de pedidos independentemente da flag `aceita_pedido`.
   - Na tabela de **Cadastro de Materiais**, a coluna **Aceita pedido** exibe `Sim — Disponível para pedidos` ou `Não — Uso interno`, com filtro (`Todos`, `Aceitam pedidos`, `Uso interno`).

2. **Formulário de Pedido de Materiais (Colaboradores)**:
   - Formulário simplificado sem campo de pesquisa: setor solicitante, seleção de material, quantidade, múltiplos itens (`+ Adicionar Material` / `Remover`) e observações.
   - Componente personalizado `MaterialSelect`: exibe primeiro os materiais disponíveis (`saldo > 0`) e depois os materiais sem estoque (`saldo <= 0`) em **vermelho**, **riscado**, com etiqueta `SEM ESTOQUE` e seleção bloqueada.
   - O saldo total interno não é exibido aos colaboradores.

3. **Validações e Transações**:
   - Frontend e backend bloqueiam pedidos de materiais inativos, que não aceitam pedidos, sem estoque ou com quantidade solicitada (incluindo soma de itens repetidos no mesmo pedido) superior ao saldo disponível.
   - Não há reserva ou baixa na abertura do pedido; a baixa ocorre exclusivamente na transação de conclusão da OS (`FOR UPDATE` + índice único `estoque_baixa_unica`).
   - Pedidos antigos são preservados e podem ser concluídos normalmente mesmo que o material deixe de aceitar pedidos posteriormente.

4. **Unidades, NF e Dispensação Direta**:
   - `UN`/`CX` aceitam apenas inteiros; `M` aceita até 3 casas decimais (`numeric(15,3)`).
   - Campo opcional de Nota Fiscal textual nas entradas (compatível com leitor USB; `Enter` não submete o formulário).
   - Dispensação direta multitem por setor com confirmação em duas etapas e idempotência por UUID (`operacao_id`).
   - Exportações em PDF e Excel (`exceljs`, `pdfkit`).

## Dependências Necessárias

- **Backend (`server/package.json`)**: `pg`, `express`, `cors`, `dotenv`, `jsonwebtoken`, `bcryptjs`, `exceljs`, `pdfkit`, `zod`, `socket.io`, `uuid`. Dev/test: `typescript`, `tsx`, `@electric-sql/pglite`.
- **Frontend (`client/package.json`)**: `react`, `react-router-dom`, `lucide-react`, `vite`, `typescript`.

## Comandos de Atualização e Manutenção

```powershell
# Verificar status das migrations
npm run migrate:status

# Aplicar migrations pendentes (core + estoque)
npm run migrate

# Aplicar migration v3 com backup automático
npm run stock:migrate:v3

# Compilar backend e frontend
npm run build

# Reiniciar processo PM2 existente (sem duplicar)
pm2 restart sic --update-env
```

Consulte também [ATUALIZACAO-SERVIDOR.md](./ATUALIZACAO-SERVIDOR.md) para o fluxo completo de deploy via Git.

## Procedimento de Backup e Recuperação

- **Backup manual (`pg_dump`)**:
  ```powershell
  & "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -p 5434 -U sic -d sic -Fc -f ".\backups\sic_manual.dump"
  & "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" --list ".\backups\sic_manual.dump" | Out-Null
  ```
- **Recuperação (`pg_restore`)**:
  ```powershell
  pm2 stop sic
  & "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5434 -U sic -d sic --clean --if-exists ".\backups\<arquivo>.dump"
  pm2 restart sic --update-env
  ```

## Testes Realizados

- Suíte isolada em PostgreSQL WASM (`@electric-sql/pglite`), sem alterar dados de produção:
  ```powershell
  npm run stock:test:v2
  ```
- Resultado validado: **28 cenários (v1)** + **15 cenários (v2/v3)** aprovados.
- Nenhum material ou pedido fictício inserido no banco de produção.
