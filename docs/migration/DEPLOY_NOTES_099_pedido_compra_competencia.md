# Deploy — competência em `pedido_compra` (migration 099)

## Estado em produção (2026-12-01)

| Item | Status |
|------|--------|
| `099_pedido_compra_competencia.sql` | **Já aplicada** manualmente (`npm run db:apply-migrations`) |
| Registo `_p38_schema_migrations` | `099_pedido_compra_competencia.sql` presente — **pipeline ignora reexecução** |
| Backfill | `node scripts/backfill-pedido-compra-competencia.mjs --apply --only-empty` → **143** pedidos |
| Dados | Todos os pedidos com `competencia` preenchida; **YZ3-D29** = `2026-11` (emissão 2026-11-09) |

## Pipeline normal (`Supabase Deploy` / `npm run db:apply-migrations`)

- Só corre ficheiros **ausentes** em `public._p38_schema_migrations`.
- **Não voltar a aplicar** a 099: já está registada; `IF NOT EXISTS` no SQL seria idempotente, mas **não é necessário**.

## Deploy de aplicação (Vercel / `main`)

Incluído no repositório após merge da branch `cursor/pedido-compra-competencia-854f`:

- `src/lib/pedidoCompraCompetencia.js` — derivação `data_emissao` → `created_at`
- `src/components/compras/FiltroCompetenciaMulti.jsx` + `FiltrosCompras.jsx` / `PedidosCompra.jsx`
- Manifests `competencia` em `entityColumnManifest`
- `scripts/backfill-pedido-compra-competencia.mjs` (manutenção; **não** corre no CI)

## Se outro ambiente (staging) ainda não tiver a coluna

1. `npm run db:apply-migrations`
2. `node scripts/backfill-pedido-compra-competencia.mjs --apply --only-empty`