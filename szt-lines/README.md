# SZT — site que se desenha com a rolagem (tinta que invade a página)

Demo **não oficial**, baseada no estilo público de @stefanozt. Sem dependências e sem build: abra `index.html`.

## Ideia
A página começa toda branca, só com o título em contorno. Ao rolar:
- o título (e todos os textos grandes) se **preenchem de preto**, linha a linha;
- linhas neo tribal grossas **invadem a página pelas laterais** (camada fixa `#ink`), cada vez mais, até a página fechar toda preta;
- os textos são brancos com `mix-blend-mode: difference`: ficam pretos sobre o branco e brancos sobre a tinta, sempre legíveis.

## Arquivos
- `main.js` — `Ink`/`Plate`/`Dot` são primitivas SVG cujo traço (`stroke-dasharray`) depende da rolagem. `inkSpec()` define a composição da tinta
  (metade esquerda; a direita é o espelho). `buildFill()` divide os textos em linhas que se preenchem. `plateSpec()` gera as peças do arquivo.
- `style.css` — tipografia (Archivo variável + JetBrains Mono, locais em `fonts/`) e layout.

## Editar
Textos, logo (SVG no `index.html`) e link de orçamento são placeholders. As peças do arquivo são geradas; trocar por fotos reais em `buildStrip()`.
