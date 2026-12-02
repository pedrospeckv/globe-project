# Anotações privadas

O atlas lê anotações pessoais (as `notas`), mas **nenhuma anotação pessoal faz parte do acervo público**.

## Como funciona

- `conteudo/notas/` é o que o site publica: só entra ali o que foi reescrito em voz pública (`scripts/reescrita/`),
  passou pela revisão com fonte e que o autor aprovou.
- `conteudo/privado/` é **ignorada pelo git** (`.gitignore`). Nunca vai para o repositório nem para o site publicado.
  - `conteudo/privado/notas/*.json`: as anotações, no mesmo formato de `conteudo/notas/`.
  - `conteudo/privado/traducoes/<en|es>/notas/*.json`: as traduções delas.
- Na máquina de quem tem essa pasta, o atlas carrega as anotações privadas junto com o resto (`pnpm dev`, `pnpm build`).
  Em qualquer outra máquina (inclusive o site no ar) a pasta não existe, e a coleção fica só com o público.

## Importar do Obsidian

`scripts/importar-obsidian.ts` grava em `conteudo/privado/notas/`. A seleção de quais notas do cofre podem
ser importadas fica em `conteudo/privado/selecao-obsidian.json` (também fora do git).

## Limite: o git guarda o passado

Tirar um arquivo do repositório **não o apaga do histórico**. Em repositório público, o que já foi commitado
continua legível em commits antigos, em forks e em clones. Se um texto nunca devia ter sido publicado, a saída é
reescrever o histórico (`git filter-repo`) e forçar o push, o que reescreve os commits de todos os clones. Ver o
alerta no fim da conversa que originou esta pasta, ou pergunte ao mantenedor antes.
