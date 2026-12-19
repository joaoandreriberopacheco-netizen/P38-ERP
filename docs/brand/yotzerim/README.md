# Yotzerim — Kit de Marca e Assets para Produção

Este pacote reúne os arquivos oficiais da identidade visual da **Yotzerim (Catálogo & Pedidos)** prontos para uso na produção das telas do sistema (Next.js, Vite, Tailwind CSS ou Figma).

## Estrutura do Pacote

- `logos/`
  - `yotzerim-logo-horizontal-light.svg` — Logomarca horizontal para fundos claros (`#FFFFFF`).
  - `yotzerim-logo-horizontal-dark.svg` — Logomarca horizontal para fundos escuros (`#14171A`).
  - `yotzerim-symbol.svg` — Símbolo em losango isolado (fundo claro).
  - `yotzerim-symbol-white.svg` — Símbolo em losango isolado (fundo escuro).
  - `yotzerim-favicon.svg` — Ícone quadrado para aba do navegador (`favicon`) e app icon.
- `tokens/`
  - `colors.json` — Paleta de cores e tipografia em formato JSON.
  - `brand-tokens.css` — Variáveis CSS (`:root`) prontas para importar no `globals.css`.
  - `tailwind-theme-snippet.js` — Trecho pronto para o `tailwind.config`.
- `preview/`
  - `brand-sheet.html` — Abra no navegador para visualizar todos os logos e cores.
