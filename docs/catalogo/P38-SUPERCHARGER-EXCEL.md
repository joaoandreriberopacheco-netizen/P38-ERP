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

## Sufixo M²/CX no `comp3` (cerâmica e porcelanato)

Para não preencher à mão o fator vitrine no **atributo 2** (modelo), use o cadastro de unidades do Supabase:

```bash
npm run supercharger:comp3-sufixo-vitrine-ceramica -- --xlsx docs/exports/P38-supercharger.xlsx
npm run supercharger:comp3-sufixo-vitrine-ceramica -- --xlsx docs/exports/P38-supercharger.xlsx --apply
```

Regra: só linhas cerâmica/porcelanato; base fator 1 = **M²**; vitrine = ex. **CX**; sufixo `(2,00 M²/ CX)` no fim do `comp3`. Se o `comp3` **já terminar** com sufixo `(… M²/ …)`, a linha é **ignorada**.

## Gravar no sistema

```bash
node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-supercharger.xlsx --sheet "Supercharger P38"
node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-supercharger.xlsx --sheet "Supercharger P38" --apply
```

Requer `DATABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.

## Link no GitHub (após gerar e commitar o ficheiro)

`docs/exports/P38-supercharger.xlsx` no repositório **P38-ERP** — ou gere localmente com o comando acima.