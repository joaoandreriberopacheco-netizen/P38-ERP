# Alfagrês — exploração catálogo B2B (temporada)

**Site:** https://www.alfagres.com.br/produtos/  
**Grupo:** Arbecerâmica (também ES/EN em `arbeceramica.com`).  
**Contato comercial:** comercial@alfagres.com.br · +55 19 3199-3535

## O que o portal oferece

| Área | Observação |
|------|------------|
| Listagem | `/produtos/` com paginação (~11 páginas, **~150+ modelos** únicos `/produto/{slug}/`). |
| Filtros no site | Linhas (Mate, Madeira, Marmorizada, …) e formatos (15×60, 31×31, 31×60, 45×45, 56×56). |
| Ficha do produto | Título, formato, linha, ficha técnica (PDF), texto com **Número de Faces**. |
| Galeria (esquerda) | Faixas **F1…Fn** (ex.: `Belmont-F3-1080x287.jpg` ou `Angelin-Almond-F2-1-1080x270.jpg`); miniaturas em `ul.gallery` trocam a imagem grande (`.target-image`); lightbox **fancybox**; miniaturas podem paginar via **tilesgallery**. |
| Showcase (baixo) | Fotos de **ambiente** (`*-Ambiente-*`), aplicações (Transpasse, Escama/Espinha de peixe), etc. |
| Paginação texto | Blocos `cee-enhanced-content` com botões **Previous / Next** (`cee-content-nav`). |
| PDF institucional | [Catálogo Jun/2026](https://www.alfagres.com.br/wp-content/uploads/2023/09/Cat%C3%A1logo-Alfagr%C3%AAs-Jun-2026.pdf) na sidebar. |
| API REST | **Não** expõe WooCommerce Store API (`wp-json/wc/store/v1/products` → 404). Integração via **HTML** como Grupo Rocha. |

## Lacunas para B2B P38

- **Embalagem** (m²/caixa, caixas/palete, peso): não aparecem de forma estruturada no HTML da ficha — provável fonte PDF interno ou planilha do fabricante.
- **Preço / estoque:** não público.
- **Imagens:** formato panorâmico (faixas); no catálogo P38 convém recorte/thumb (peça preferir **F1** quando existir).

## Pipeline no repositório

```bash
# Contagem rápida (sem gravar)
npm run catalogo:snapshot-alfagres -- --dry-run --limit=5

# Snapshot completo (rede ~2–4 min)
npm run catalogo:snapshot-alfagres
```

Saída: `docs/imports-local/catalogo/revestimentos/alfagres/snapshot.json` (via `catalogoPaths`).

## Próximos passos sugeridos (após validação comercial)

1. Snapshot completo + classificação (`classificar-alfagres`, espelho Formigres/Rocha).
2. Identidade visual (logo vermelho/cinza do site, UF SP, regime se aplicável).
3. `gerar-html` modo `alfagres` + deploy Vercel isolado (preview antes de produção).
4. Embalagem: cruzar PDF catálogo ou pedir planilha técnica ao comercial.