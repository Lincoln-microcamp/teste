# SZT — site que se desenha com a rolagem (linhas pretas sobre branco)

Demo **não oficial**, baseada no estilo público de @stefanozt. Sem dependências e sem build: abra `index.html`.

## Ideia
A página começa toda branca (logo + apresentação). Ao rolar, as linhas neo tribal vão se desenhando:
calhas laterais, o contorno de uma figura de costas sendo preenchido pelo desenho, cartões de peças e,
no fim, a página inteira fica preta.

## Arquivos
- `main.js` — tudo é SVG vetorial. Cada linha (`Ink`) é um traço cujo comprimento visível (`stroke-dasharray`) depende da rolagem.
  `figureSpec()` define o desenho nas costas (metade esquerda; a direita é o espelho), `plateSpec()` gera as peças aleatórias.
- `silhouette.js` — contorno plano de costas, extraído da malha-base MakeHuman (CC0, domínio público).
- `style.css` — layout e tipografia (fontes locais em `fonts/`).

## Editar
- Textos, logo (SVG no `index.html`) e link de orçamento são placeholders.
- Trocar as peças geradas por fotos reais: em `buildPlates()`.
