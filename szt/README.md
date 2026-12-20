# SZT — conceito de site scroll-3D (neo tribal / ornamental freehand)

Demo **não oficial**, baseada no estilo público de @stefanozt.

## Ver
Abra `szt/index.html` no navegador (funciona direto, sem servidor).

## Como funciona
- `src/hero.js` — Three.js: as costas de uma pessoa (malha humana real) com shader de pele próprio. O scroll controla
  rotação, posição (esquerda ↔ direita), escala e o quanto do desenho já foi "tatuado" (`uReveal`).
- `src/human.js` — carrega a malha, realça a anatomia (coluna, escápulas, trapézio) e projeta a tatuagem nas costas.
- `src/ornament.js` — gera os desenhos neo tribal (linhas a 0°/45°/90°, blocos chanfrados, espelhamento).
- `src/main.js` — GSAP + ScrollTrigger (scrub, pin, rolagem horizontal) e Lenis (rolagem suave).

## Editar
```
cd szt && npm install && npm run build   # gera app.js
```
- Trocar os desenhos gerados por fotos reais: em `src/main.js`, array `works`, adicionar `src: 'img/foto.jpg'`.
- Textos, logo (SVG no `index.html`) e cores (`:root` no `style.css`) são placeholders.
- Link de orçamento: `https://tinyurl.com/contatoStefanoZT` (da bio do Instagram).

## Créditos
Modelo humano: malha-base do MakeHuman, liberada como CC0 (domínio público). Ver `src/assets/CREDITS-makehuman-base-CC0.txt`.
