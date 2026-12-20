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

## Decisões P38 para Alfagrês (estudo — **sem código ainda**)

Registro das regras acordadas com João André para o **mesmo layout** B2B, corrigindo a classificação simplificada do site.

### Textura — **sem menu “Linha”**

- **Remover o filtro Linha** (Bold/Retificada não se aplica).
- Tudo o que o site chama **Linha** (Madeira, Marmorizada, Granilhada, Mate relevo, …) passa a ser o nosso **filtro Textura**.
- O campo do site **“Acabamento Superficial”** (só Mate / Brilhante) fica **fora do filtro principal** — no máximo informação secundária no card, porque **não descreve o desenho** (ex.: granilhada não é “brilhante” no sentido que o revendedor espera).
- Observação de negócio: a Alfagrês **simplificou demais** no portal; é limitação deles, não nossa. Feedback ao fabricante é opcional; no P38 **normalizamos para venda**.

| Textura P38 (= Linha do site) | Produtos |
|-------------------------------|----------|
| Mate | 38 |
| Marmorizada | 34 |
| Técnica | 17 |
| Mate relevo | 17 |
| Madeira | 16 |
| Rústica | 16 |
| Brilhante relevo | 12 |
| Hidráulica | 8 |
| Granilhada | 5 |
| Geométrica | 1 |

### Local de uso — **classe única = a maior**

Regra: **“quem pode mais, pode menos”**. Se a ficha diz `1 e 3`, gravamos só **3**. Extraímos o **máximo** entre os números citados no texto.

| Classe P38 (máxima) | Produtos após regra |
|---------------------|---------------------|
| 1 | 21 |
| 2 | 2 |
| 3 | 50 *(inclui os 29 que eram `1 e 3`)* |
| 4 | 78 |
| 5 | 12 |
| *(vazio no site)* | 1 |

O filtro **Local de uso** usa a tabela institucional **1–5** (secção acima), **um badge por produto**, não lista 1+3.

## Por que “embola” os nossos filtros padrão

Os catálogos B2B P38 hoje assumem um **pacote de campos** (Savane, Formigres, Rocha, Carmelo, Gabriella). A Alfagrês **não segue o mesmo dicionário** — se reaproveitarmos o motor sem adaptar, os filtros ficam confusos ou vazios.

| Nosso parâmetro (menu lateral) | O que esperamos hoje | O que a Alfagrês dá | Problema |
|--------------------------------|---------------------|---------------------|----------|
| **Local de uso** | Códigos **PEI / NBR** (LA, LB, LC, LD…) com legenda fixa | **Classes 1–5** + texto livre (`1 e 3 – Tráfego Médio`) | O motor procura `LA`/`LB` e **não acha**; cada texto vira um chip diferente ou some do filtro. |
| **Textura** | `tipologia` / acabamento (PEDRA, CIMENTO, POLIDO…) | Só **Mate** e **Brilhante** em “Acabamento Superficial” | Filtro de textura fica com **2 botões**; o desenho (madeira, mármore…) não está aqui. |
| **Linha** | **Bold / Retificada** (ou coleção Rocha) | **Linha visual** (Madeira, Marmorizada, Mate Relevo…) | Mesma palavra “Mate” aparece como **linha** e como **acabamento**. “Retificada” **quase não existe**. |
| **Material** | Cerâmica vs porcelanato | Tudo tratado como cerâmica no portal | Filtro de material **não separa** nada útil. |
| **Uso × ambiente** | Um eixo “local de uso” | Três campos: **Local de uso (1–5)**, **Ambiente** (interno/externo, ~14 redações), **Tipo** (55% vazio) | Se misturarmos tudo em um filtro, o vendedor **não sabe qual regra vale**. |
| **Antiderrapante** | Às vezes ligado a textura / LS | **Zero** no texto; só **Linha granilhada** (5 produtos) | Quem busca “antiderrapante” **não acha** pelo filtro padrão. |

### Princípio para o mesmo layout (sem embaralhar)

1. **Local de uso** — legenda **própria Alfagrês (1–5)**, não reutilizar tabela LA/LB dos outros sem tradução (seria errado de negócio). Filtro: “produto **inclui** a classe” quando vier `1 e 3`.
2. **Textura** — no UI rotular **“Acabamento”** (Mate / Brilhante); não prometer “textura” no sentido Savane.
3. **Linha** — usar o rail **“Linha”** ou **“Família”** para `mate`, `madeira`, `marmorizada`, etc. (dados do site), **não** Bold/Retificada.
4. **Ambiente interno/externo** — normalizar para 3–4 valores no **card** ou filtro secundário; não fundir com classe 1–5.
5. **Ocultar ou fixar** filtros que não fazem sentido: porcelanato, retificado, PEI LA/LB até haver mapeamento explícito.

Isto é **estudo de modelo**; a implementação no `gerar-html` modo `alfagres` virá depois da tua validação.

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