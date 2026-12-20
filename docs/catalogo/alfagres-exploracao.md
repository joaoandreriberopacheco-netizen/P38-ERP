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

## Local de uso — tabela oficial (classes 1 a 5)

O fabricante classifica assim (igual à tabela institucional Alfagrês / Arbe):

| Classe | Tráfego no site | O que significa (resumo) |
|--------|-----------------|---------------------------|
| **1** | Sem tráfego | Só **revestimento de parede interna**. Não pode piso nem parede externa. |
| **2** | Tráfego baixo | Residencial interno **sem** acesso a área externa; **não** cozinha, corredor, garagem nem área descoberta. |
| **3** | Tráfego médio | Áreas residenciais internas; **não** garagem nem área descoberta. Também vale onde vale a classe 2. |
| **4** | Tráfego moderado | Comercial interno com tráfego baixo/médio; **todo** residencial; também vale 2 e 3. Área externa descoberta ou molhável: só com **CoF > 0,4**. |
| **5** | Tráfego alto | Residencial e comercial com tráfego alto; também vale 2, 3 e 4. Externo/molhável: só **CoF > 0,4**. |

Na ficha HTML o campo vem como **Local de Uso**, em texto livre, por exemplo:

- `3 – Tráfego Médio`
- `1 e 3 – Tráfego Médio` → o produto está homologado nas **duas** classes (parede sem tráfego **e** piso residencial médio)
- Às vezes só o número: `1`, `3`

**Inventário (164 produtos, dez/2026):**

| Como aparece no portal (texto exato, principais) | Qtd |
|--------------------------------------------------|-----|
| 4 – Tráfego Moderado | 77 |
| 1 e 3 – Tráfego Médio | 29 |
| 3 – Tráfego Médio | 19 |
| 1 – Sem Tráfego | 16 |
| 5 – Tráfego Alto | 12 |

| Classe (pode repetir no mesmo produto) | Fichas que citam a classe* |
|----------------------------------------|----------------------------|
| 4 | 78 |
| 1 | 50 |
| 3 | 50 |
| 5 | 12 |
| 2 | 2 |

\*Um produto com `1 e 3` conta nas classes 1 e 3. Há **1** ficha sem local de uso preenchido e **1** linha atípica (`4 – Tráfego Alto` — provável erro de digitação no site).

**Para o catálogo B2B (mesmo layout):** o filtro **Local de uso** pode usar esta legenda 1–5 (como o menu LA/LB nos outros portfólios), filtrando por “o produto **inclui** esta classe” quando o texto trouxer combinações (`1 e 3`).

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