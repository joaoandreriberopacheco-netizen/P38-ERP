# Excel — edição final (7 camadas + referência)

Planilha **enxuta** com o que está **hoje no Supabase** (SQL), uma aba para editar.

## Gerar (no PC ou Cloud Agent com `DATABASE_URL`)

```bash
npm run export:catalogo-7camadas-edicao
```

Ficheiro: [`docs/exports/P38-catalogo-7camadas-edicao.xlsx`](../exports/P38-catalogo-7camadas-edicao.xlsx)

| Coluna | Significado |
|--------|-------------|
| `codigo_interno` | Referência fixa do SKU (não apagar) |
| `nome_atual` | Só leitura — nome no cadastro hoje |
| `etapa` | Camada 1 |
| `categoria` | Camada 2 |
| `subcategoria` | Camada 3 (`campo_hierarquico_5`) |
| `linha` | Camada 4 (`campo_hierarquico_4`) |
| `comp1` | Produto compra |
| `comp2` | Atributo 1 (ex.: 62×120) |
| `comp3` | Atributo 2 (modelo/cor) |

## Gravar no Supabase

1. Simular:  
   `node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-catalogo-7camadas-edicao.xlsx`
2. Aplicar:  
   `node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-catalogo-7camadas-edicao.xlsx --apply`

A aba deve chamar-se **`Catálogo 4×3`** (o sync lê esse nome).

## Excel completo (modelo / legenda / PDF)

[`docs/exports/P38-catalogo-4x3.xlsx`](../exports/P38-catalogo-4x3.xlsx) — `npm run export:catalogo-4x3`