# Alfagrês — inventário do portal (2026-12-20)

Fonte: [alfagres.com.br/produtos](https://www.alfagres.com.br/produtos/) · **164** fichas únicas (`/produto/{slug}/`).

## Resumo executivo

| Métrica | Valor |
| --- | --- |
| Produtos no portal | 164 |
| Com indício de retificado / porcelanato no texto | 0 (0%) |
| Com foto de peça / galeria | 164 (100%) |
| Com foto de ambiente (showcase) | 163 (99.4%) |
| Com peça **e** ambiente | 163 (99.4%) |
| Sem peça nem ambiente detectados | 0 (0%) |
| Média de miniaturas na galeria lateral | 6.7 |
| Produtos com galeria sem padrão F{n} no nome | 44 (26.8%) |

## Como eles nomeiam “textura”

No HTML da ficha o campo aparece como **Acabamento Superficial** (é o que usamos no snapshot como `acabamento` / `tipologia`).

| Acabamento Superficial (portal) | Qtd | % |
| --- | --- | --- |
| Mate | 90 | 54.9% |
| Brilhante | 74 | 45.1% |

Na listagem eles também filtram por **Linha** (família visual — Madeira, Marmorizada, Mate, …). No snapshot: `linha_slug`.

| Linha (slug no site) | Qtd | % |
| --- | --- | --- |
| mate | 38 | 23.2% |
| marmorizada | 34 | 20.7% |
| mate-relavo | 17 | 10.4% |
| tecnica | 17 | 10.4% |
| madeira | 16 | 9.8% |
| rustica | 16 | 9.8% |
| brilhante-relevo | 12 | 7.3% |
| hidraulica | 8 | 4.9% |
| granilhada | 5 | 3% |
| geometrica | 1 | 0.6% |

## Aplicação / uso

**Tipo** = parede/piso; **Ambiente** = interno/externo; **Local de Uso** = classe de tráfego.

| Tipo (Parede / Piso / …) | Qtd | % |
| --- | --- | --- |
| — | 91 | 55.5% |
| Revestimento | 30 | 18.3% |
| Parede e Piso | 27 | 16.5% |
| Piso | 15 | 9.1% |
| Revestimento com linha coordenada (Classic 56×56) | 1 | 0.6% |

| Ambiente (Interno / Externo / …) | Qtd | % |
| --- | --- | --- |
| Interno | 75 | 45.7% |
| Interno (Piso ou Parede) | 24 | 14.6% |
| Interno (Piso ou parede) ou Externo (Piso) | 16 | 9.8% |
| Externo | 12 | 7.3% |
| Interno ou Externo | 9 | 5.5% |
| Piso: Interno e Externo | 7 | 4.3% |
| Interno e Externo | 5 | 3% |
| Externo e Interno | 3 | 1.8% |
| Interno / Externo | 3 | 1.8% |
| Interno e/ou Externo | 3 | 1.8% |
| Piso: Externo | 3 | 1.8% |
| Piso: Interno | 2 | 1.2% |
| Interno (Piso ou parede) | 1 | 0.6% |
| Parede e Piso | 1 | 0.6% |

| Local de Uso | Qtd | % |
| --- | --- | --- |
| 4 – Trafego Moderado | 77 | 47% |
| 1 e 3 – Trafego Medio | 29 | 17.7% |
| 3 – Trafego Medio | 19 | 11.6% |
| 1 – Sem Trafego | 16 | 9.8% |
| 5 – Trafego Alto | 12 | 7.3% |
| 1 | 5 | 3% |
| 2 – Trafego Baixo | 2 | 1.2% |
| 3 | 2 | 1.2% |
| — | 1 | 0.6% |
| 4 – Trafego Alto | 1 | 0.6% |

Menção explícita a **antiderrapante** (ou equivalente no texto da ficha): **0** de 164 (0%).

## Formato e faces

| Formato normalizado | Qtd | % |
| --- | --- | --- |
| 45x45 | 61 | 37.2% |
| 31x60 | 44 | 26.8% |
| 56x56 | 22 | 13.4% |
| 31x31 | 19 | 11.6% |
| 15x60 | 18 | 11% |

| Número de Faces (declarado) | Qtd | % |
| --- | --- | --- |
| 1 | 32 | 19.5% |
| 8 | 28 | 17.1% |
| 6 | 26 | 15.9% |
| 4 | 21 | 12.8% |
| 12 | 16 | 9.8% |
| 9 | 11 | 6.7% |
| 10 | 9 | 5.5% |
| 3 | 6 | 3.7% |
| 5 | 5 | 3% |
| 16 | 3 | 1.8% |
| 15 | 2 | 1.2% |
| 18 | 2 | 1.2% |
| 20 | 2 | 1.2% |
| 7 | 1 | 0.6% |

## Fotos (peça vs ambiente)

| Situação | Qtd | % |
| --- | ---: | ---: |
| Só peça / galeria | 1 | 0.6% |
| Só ambiente | 0 | 0% |
| Peça **e** ambiente | 163 | 99.4% |
| Nenhuma detectada | 0 | 0% |

## Notas para o catálogo B2B (mesmo layout dos outros)

- **Textura no filtro P38:** mapear principalmente **Acabamento Superficial**; linha Alfagrês pode virar filtro “família” separado.
- **Antiderrapante:** não aparece como rótulo próprio nas amostras — verificar se entra em **Acabamento** ou só em **Local de Uso** / ficha PDF.
- **Retificado:** expectativa do negócio (0 fichas com palavra-chave) — catálogo pode destacar “não retificado” como regra.
- **Imagens:** muitas peças são faixas panorâmicas (faces F1…Fn); ambiente quase sempre no **showcase** inferior, não na grelha lateral.

Comando para repetir: `npm run catalogo:estudar-alfagres`
