# Supercharger P38 — Excel de edição hierárquica

Ficheiro único para reorganizar **todas** as 7 camadas + ver o nome concatenado + referência do SKU.

## Gerar (dados actuais do Supabase)

```bash
npm run export:supercharger-p38
```

Saída: [`docs/exports/P38-supercharger.xlsx`](../exports/P38-supercharger.xlsx)  
Aba: **`Supercharger P38`**

### Colunas (ordem fixa)

| # | Coluna | Uso |
|---|--------|-----|
| 1–4 | `etapa` … `linha` | Classificação 4×3 |
| 5–7 | `comp1` … `comp3` | Produto compra + atributos |
| 8 | `descricao_concatenada` | Só leitura / conferência no Excel — **o sync não grava** esta coluna no `nome` |
| 9 | `codigo_interno` | **Referência** — não apagar (última coluna) |

Sem preços. Só catálogo activo com código interno.

## Gravar no sistema

```bash
node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-supercharger.xlsx --sheet "Supercharger P38"
node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-supercharger.xlsx --sheet "Supercharger P38" --apply
```

Requer `DATABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.

## Link no GitHub (após gerar e commitar o ficheiro)

`docs/exports/P38-supercharger.xlsx` no repositório **P38-ERP** — ou gere localmente com o comando acima.