# Deserto & Oceano - estrutura modular

- `index.html`: inicializador. Pequeno, carrega three.js e cannon.js pelo CDN e depois os sistemas listados no manifesto.
- `src/manifest.json`: ordem de carregamento e hash de cada arquivo. Scripts clássicos carregam primeiro, depois os módulos, na mesma ordem do arquivo original.
- `src/*.js` / `src/*.mjs`: sistemas do jogo, sem alteração de conteúdo em relação ao original.
- `original.html`: arquivo original, mantido como referência.

## Publicar
1. Envie a pasta `src/` (com `manifest.json`) para o GitHub Pages ou CDN.
2. Em `index.html`, troque `https://SEU-USUARIO.github.io/deserto-jogo/src/` pelo endereço real da pasta `src/`.
3. Abra `index.html` no navegador.

## Testar localmente
Abra `index.html?base=./src/` com um servidor local (módulos não funcionam com file://).

## Editar
Altere o arquivo do sistema em `src/`, atualize o `sha256` e `bytes` correspondentes no `manifest.json` (o sha muda o cache automaticamente). Para adicionar um sistema, crie o arquivo e acrescente uma entrada na lista certa do manifesto.
