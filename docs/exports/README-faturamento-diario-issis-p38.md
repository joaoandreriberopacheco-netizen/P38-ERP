# Faturamento diário — ISSIs × P38

Comparativo ano a ano: relatório **ISSIs Empresarial** (fonte externa) vs **P38/Supabase** (vendas líquidas).

## Comando

```bash
npm run faturamento-diario:issis-p38 -- caminho/do/relatorio.txt
```

Sem argumento, usa `docs/exports/issis-relatorio-nov-dez-2025.txt`.

## Entrada ISSIs

- Copie a secção **VENTAS x DIA** para um ficheiro `.txt` (recomendado).
- PDF com texto embutido: `pdftotext` é tentado automaticamente.
- PDF só imagem (scan): exporte `.txt` no ISSIs ou cole o texto em `docs/exports/issis-....txt`.

## Layout do relatório gerado

1. **Por mês do ISSIs:** gráfico 2025 (esquerda) e mesmo mês em 2026 no P38 (direita), barras por dia + linha tracejada da média dos dias com venda.
2. **Abaixo:** grelha só P38 com os **outros meses de 2026** (jan–dez conforme o corte). Dezembro/2026 fica **incompleto** até fechar o mês.

Saída em `docs/exports/P38-faturamento-diario-issis-p38-YYYY-MM-DD.pdf` (e `.html`).