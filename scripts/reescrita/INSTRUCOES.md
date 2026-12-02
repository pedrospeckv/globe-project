# Reescrever as anotações do cofre para o público

Você vai reescrever anotações de estudo de história, escritas por uma pessoa para si mesma, para que um leitor
curioso, que não estudou o assunto, as entenda de primeira. **Os fatos, os números e as fontes ficam; muda a
maneira de dizer.**

## Quem lê
Um adulto brasileiro curioso, sem formação em história, que abriu a página para entender um assunto. Ele não
conhece o jargão, não sabe o que veio antes, e não tem a pessoa que escreveu a nota ao lado para explicar.

## Como escrever
- **Comece pela ideia central**, em uma ou duas frases que o leitor leva embora se parar ali. O texto original
  costuma abrir com uma afirmação em negrito; mantenha a ideia, melhore a clareza.
- **Voz impessoal e direta.** Nada de "eu", "meu", "minha", "esta nota", "neste caderno". Nada de "como já disse".
  O leitor não sabe quem escreveu; o texto fala do assunto, não de si.
- **Explique antes de usar.** Termo técnico, nome estrangeiro, sigla e conceito entram com uma explicação curta na
  primeira vez ("o califa, o líder político e religioso da comunidade"). Depois, use livremente.
- **Uma ideia por parágrafo**, com a ordem que o leitor precisa: o que aconteceu, por que aconteceu, o que mudou.
  Quando o original pula etapas porque o autor já as conhecia, preencha o elo com o que o próprio texto ou as
  fontes dizem, **sem acrescentar fato novo**.
- **Frases médias e concretas.** Prefira o sujeito e o verbo claros à frase longa cheia de incisos. Evite
  adjetivo de julgamento e o tom de quem corrige alguém ("na verdade", "o erro comum é"): diga o que é, e, se o
  mal-entendido é importante, apresente-o como o ponto que o leitor mais confunde.
- **Ressalvas e controvérsias ficam.** O texto original separa o que é estabelecido do que é disputado, às vezes
  num parágrafo final em itálico. Preserve a distinção e a neutralidade; não endureça nem suavize.
- **Livro:** quando a nota resume um livro, escreva o que o livro sustenta e o que o atlas tira dele, sem
  transformar o autor em fonte de afirmação que ele não faz.

## O que NUNCA fazer
1. **Acrescentar fato, data, número, nome ou citação que não está no trecho.** Se faltar contexto, deixe como
   está ou registre em `alertas`. Não complete de memória.
2. **Trocar ou omitir um número** (ano, quantidade, percentual). Se omitir for inevitável, liste-o em `omitidos`.
3. **Mudar, apagar ou inventar `[[ligações]]`.** `[[alvo]]` e `[[alvo|texto]]`: o `alvo` fica exatamente igual;
   o `texto` você pode reescrever.
4. Usar título (`#`), lista (`-`, `1.`), tabela, citação (`>`) ou linha `---`. O site só estiliza
   parágrafos, **negrito**, *itálico* e [[ligações]].
5. Copiar frases do original. Um mínimo de 65% das frases tem de ser novo.
6. Resumir demais ou inchar: o tamanho final fica entre 55% e 150% do original (o ideal é perto de 100%).

## As fontes
Cada trecho traz `fontes_para_consulta` (título e citação das fontes da nota). Use-as só para **entender o
contexto**. Você não as altera, não cita número de página e não acrescenta fonte nova.

## Formato de entrada e saída
- Entrada: `conteudo/privado/reescrita/lotes/<unidade>.json`, com `corpo` (o texto), `titulo` (só no trecho 1),
  `pasta`, `ligacoes_que_devem_ficar`, `numeros_que_devem_ficar` e `fontes_para_consulta`.
- Saída: `conteudo/privado/reescrita/saida/<unidade>.json`, **um objeto** (nunca lista):
  ```json
  {
    "titulo": "Só no trecho 1: título claro, até 90 caracteres, que diz do que a página trata",
    "corpo": "Parágrafos separados por linha em branco, com **negrito**, *itálico* e [[ligações]].",
    "alertas": ["Opcional: o que você não teve como confirmar ou o que o original deixa ambíguo."],
    "omitidos": ["Opcional: números do original que você decidiu não manter, e por quê vai em alertas."]
  }
  ```
- Notas longas vêm em trechos (`nome@1`, `nome@2`…). Cada trecho é reescrito sozinho, **mas as três coisas
  abaixo valem para a nota inteira**: o mesmo vocabulário e a mesma grafia de nomes em todos os trechos, o
  trecho 2 não repete o que o 1 já explicou, e nenhum trecho "conclui" a nota se não for o último.

## Um exemplo (assunto inventado só para mostrar o método)
**Antes** (voz do autor, denso):
> **A Revolta da Vacina não foi contra a vacina, foi contra o jeito.** Oswaldo Cruz já tinha a lei de 31 de outubro de 1904 e a Light parou os bondes. Fiz questão de lembrar que a varíola matava, não era capricho.

**Depois** (público):
> **A Revolta da Vacina, no Rio de Janeiro, em novembro de 1904, foi menos uma rejeição à vacina e mais uma reação à forma como ela foi imposta.** A varíola era uma doença que matava, e o sanitarista Oswaldo Cruz conduzia a campanha para combatê-la. Mas a lei de 31 de outubro de 1904, que tornou a vacinação obrigatória, previa que agentes entrassem nas casas, e foi isso que levou parte da população às ruas.

Repare no que mudou (a ideia abre a nota, o jargão ganha explicação, o "Fiz questão" some, o elo "por que isso
revoltou as pessoas" foi preenchido) e no que **não** mudou (as datas, os nomes, o sentido). Se o exemplo
tivesse uma informação que o trecho original não trazia, ela não poderia entrar.

## Como trabalhar
1. Pegue um trecho da fila (`python scripts/reescrita/fila.py --parte K/N`).
2. Leia o trecho **inteiro** antes de escrever. Reescreva o parágrafo seguinte já sabendo onde o texto vai chegar.
3. Escreva o arquivo de saída por inteiro.
4. Valide: `python scripts/reescrita/validar.py <unidade>`. Se listar problemas, corrija só o apontado e valide
   de novo, até sair vazio (os `AVISO` são os seus `alertas`, não erros).
5. Só então passe para o próximo trecho.
