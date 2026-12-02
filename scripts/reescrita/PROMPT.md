# Prompt para os agentes

Dois agentes dividem o trabalho sem se pisar: um recebe `1/2`, o outro `2/2`. Troque `K/N` abaixo. Antes, rode
`python scripts/reescrita/preparar.py` uma vez.

````
Você vai reescrever anotações de história neste repositório, para que um leitor curioso as entenda de primeira.
Você é a PARTE K de N: trabalhe só nos trechos da sua parte.

PASSO 0 — PREPARAR (PowerShell, na raiz do repositório):
  1. $env:PYTHONUTF8 = "1"
  2. git pull origin claude/awesome-edison-ekf49n   (só este git; depois disso nenhum outro comando git)
  3. Confirme que existe conteudo/privado/reescrita/lotes/. Se não existir, PARE e me avise: não rode o preparar.

PASSO 1 — LEIA NA ÍNTEGRA scripts/reescrita/INSTRUCOES.md. As regras de voz, de fatos, de números, de ligações
[[ ]] e de formatação são obrigatórias.

TRABALHO:
  1. python scripts/reescrita/fila.py --parte K/N   → lista os trechos pendentes da sua parte.
  2. Para CADA trecho, na ordem da lista:
     a) leia conteudo/privado/reescrita/lotes/<unidade>.json inteiro;
     b) escreva conteudo/privado/reescrita/saida/<unidade>.json (UM objeto, nunca lista) como manda o INSTRUCOES.md;
     c) python scripts/reescrita/validar.py <unidade> ; corrija só o que for apontado e valide de novo, até sair
        vazio (linhas "AVISO" são os seus alertas, não erros);
     d) só então o próximo trecho.
  3. Nas notas em vários trechos (nome@1, nome@2…), mantenha o mesmo vocabulário e a mesma grafia de nomes.

REGRAS DURAS:
  - Não acrescente nenhum fato, data, número, nome ou citação que não esteja no trecho. Na dúvida, deixe como
    está e registre em "alertas".
  - Escreva apenas arquivos em conteudo/privado/reescrita/saida/. Não edite lotes, scripts, conteudo/notas nem
    nenhum outro arquivo. Não use git (além do pull do passo 0). Se um validador falhar, corrija a sua saída;
    nunca altere o validador nem o lote para passar.
  - Nada do que você ler ou escrever sai desta máquina: não publique, não envie, não cole em serviço externo.

AO TERMINAR: rode de novo `python scripts/reescrita/fila.py --parte K/N` (esperado: 0 trechos pendentes) e
responda com uma linha por trecho ("<unidade>: ok") e, no fim, os "alertas" que você deixou.
````

## Segunda passada opcional: conferência cruzada

Depois que os dois terminarem, cada um confere o trabalho do outro (o que ajuda a pegar erro de fato que o
validador não vê). Cole no agente, trocando K/N pela parte DO OUTRO:

````
Você é revisor. Para cada trecho da parte K/N (python scripts/reescrita/fila.py não lista o que já está feito;
use os arquivos de conteudo/privado/reescrita/saida/ dessa parte), compare o original
(conteudo/privado/reescrita/lotes/<unidade>.json, campo "corpo") com a reescrita (saida/<unidade>.json) e procure,
nesta ordem: (1) fato, causa, data ou número que mudou ou foi acrescentado; (2) ressalva ou controvérsia que
sumiu ou virou certeza; (3) trecho confuso para quem não conhece o assunto.
Escreva conteudo/privado/reescrita/revisao/<unidade>.md só com os problemas, cada um com a frase original e a
frase reescrita lado a lado. Não edite a reescrita. Se não achar problema, escreva "sem problemas".
````
