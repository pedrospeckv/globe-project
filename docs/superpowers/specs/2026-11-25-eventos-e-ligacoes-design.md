# Eventos e conexões — o padrão de construção

*2026-11-25 · status: fase 0 feita, piloto aguardando o Pedro*

> **Nome.** O rascunho chamava o objeto novo de "ligação". Virou **conexão**
> porque `lib/conteudo/ligacoes.ts` já é o mecanismo de `[[link]]` no texto, e
> dois conceitos com o mesmo nome no mesmo diretório se confundem. A decisão é
> a mesma; só o nome mudou.

O atlas tem 824 períodos e 100 eventos. Os eventos estão em 16 dos 166 países,
e 89 deles vêm de sete dossiês reescritos (Coreia do Sul 17, Uganda 16, Irlanda
13, Paquistão 13, Zimbábue 11, Moçambique 10, Guiné-Bissau 9). Só 3 envolvem
mais de um país e só 4 são citados por `[[link]]` — conexão entre
acontecimentos, na prática, não existe.

Este documento fixa como chegar a ~1.700 eventos ligados entre si, escritos por
subagentes em paralelo, sem que dois deles disputem arquivo e sem que a
qualidade dependa de alguém lembrar a regra. Ele é a base do protocolo que vai
para `docs/trabalho-em-lote.md` e dos dois scripts de lote.

Os exemplos usam os dois casos que motivaram o pedido: o armistício de
Villafranca (1859) e a saída dos neerlandeses do Recife (1654).

---

## Decidido pelo Pedro (2026-11-25)

1. **Quantidade:** cerca de 10 eventos por país, na faixa de 8 a 15, e **pelo
   menos um em cada período** do dossiê.
2. **Conexões em arquivo à parte, numa segunda fase.** Primeiro os eventos, em
   paralelo e um arquivo por país. Depois as conexões, quando todos os ids já
   existem.
3. **Tipos de conexão, lista fechada:** `levou-a`, `parte-de`, `deslocou-para`,
   `inspirou`.
4. **O evento mora no país onde aconteceu.** Os outros países envolvidos entram
   em `paises` na segunda fase.

Tudo o que vem abaixo dessas quatro linhas é proposta minha, marcada como tal
quando não decorre diretamente delas.

---

## 1. O que é um evento

Acontecimento **datado**, **num lugar**, que mudou pelo menos uma de quatro
coisas:

| muda | exemplos |
|---|---|
| quem manda | golpe, coroação, independência, armistício |
| a fronteira | tratado, anexação, partilha |
| quem vive ali | migração, expulsão, epidemia, massacre, fome |
| como se vive | lei, técnica, moeda, religião oficial |

Três cortes que o subagente aplica antes de escrever:

- **Ponto, não processo.** "Revolução Industrial" não é evento; "inauguração da
  linha Liverpool–Manchester, 15 de setembro de 1830" é. Processo já tem casa:
  é período ou episódio.
- **Disputado não é evento, é alegação.** Regra do adendo de 2026-08-14, que
  não muda.
- **Teste de corte** *(proposta)*: *se este evento sumisse, o período seguinte
  do dossiê teria de ser reescrito?* Se não, ele não está entre os dez.

### Distribuição

- 8 a 15 por país, pelo menos 1 por período. A China tem 16 períodos: quando o
  país tem mais períodos que o teto, vale o número de períodos.
- **Viés de recência** *(proposta)*: modelo de linguagem sobrepesa o século XX.
  O `pnpm validar` passa a imprimir, por país, a fração dos eventos no último
  século e quantos períodos estão sem evento. Isso **mede e não reprova**, igual
  à fila de registro de prosa. Quantidade é meta editorial, não invariante.

---

## 2. Onde o evento mora

**`conteudo/eventos/<slug>.json`**, com o mesmo slug do arquivo do país
(`italia.json`, `brasil.json`). É uma lista. O carregador já lê todo `.json` da
pasta (`lerJsonDoDiretorio`), então dividir o `eventos.json` atual não exige
mudar o carregador.

**O dono é `paises[0]`**, e ele tem de ser **o país de hoje mais próximo do
ponto**. Quando o ponto cai dentro do país, a distância é zero. A regra é
"mais próximo", e não "dentro", por três motivos:

- o contorno de 110m é grosseiro e põe cidades costeiras (Recife, Lisboa) no mar;
- batalha naval acontece no mar (Trafalgar fica com a Espanha);
- uma única regra cobre terra, costa e mar.

Essa é a checagem nova que o validador faz, e ela **reprova**. O código já usa
`paises[0]` como dono: é para lá que `indexarAlvos` aponta o link do evento.

Consequências que valem saber:

- **A chegada de Vasco da Gama a Calicute é da Índia.** Portugal se liga a ela
  por `deslocou-para` saindo da partida em Belém. É o custo aceito da decisão 4.
- **Evento nos 8 territórios sem dossiê** (Israel, Palestina, Taiwan, Saara
  Ocidental…) não passa: o país mais próximo não está no atlas, e o validador já
  recusa país fora do atlas. Jerusalém espera os dossiês. Escolher um dono ali
  seria tomar posição, e isso é justamente o que o projeto evita.
- **Ponto dentro de feição sem ISO.** No `world-atlas` são três: Chipre do
  Norte, Somalilândia e Kosovo. A batalha do Kosovo (1389) e o cerco de
  Famagusta (1571) caem nelas. Aqui o validador **não escolhe dono**: aceita o
  `paises[0]` que o autor declarou e lista o caso para revisão. Deixar a máquina
  escolher o vizinho mais próximo seria tomar lado por acidente de geometria.

### Id

`<iso3 minúsculo>-<ano>-<slug>`, com `ac` para antes de Cristo:
`ita-1859-villafranca`, `chn-221ac-unificacao-qin`. *(proposta)* O prefixo
garante que dois subagentes em paralelo não colidam, e o ano afasta colisão com
id de período (o `Record` de alvos é plano, e em colisão um sobrescreve o outro
em silêncio). Os 100 eventos atuais **mantêm o id** que têm: renomear quebraria
links e não ganha nada. Por isso o prefixo é convenção do lote, não regra do
validador. A unicidade já é checada.

---

## 3. O formato do evento

**O schema não muda.** `Evento` continua com `id`, `data`, `titulo`, `ponto`
(`[lon, lat]`), `paises`, `textoMdx`, `fontes`, `imagem`.

O protocolo do lote exige mais do que o schema *(proposta)*:

| campo | schema | lote |
|---|---|---|
| `fontes` | opcional (adendo de 14/08) | **ao menos uma**. Hoje 90 de 100 já têm |
| `textoMdx` | opcional | **250 a 500 caracteres**. Hoje a mediana é 319 e o máximo 507 |
| `data` | `AAAA`, `AAAA-MM` ou `AAAA-MM-DD` | a mais precisa que a fonte sustentar |
| `imagem` | opcional | opcional. Nunca aproximada (comentário do schema) |

Valem as regras de prosa do `trabalho-em-lote.md` §3: teto de futuro do
pretérito e de adjetivo avaliativo, e o fato no lugar do advérbio.

```json
{
  "id": "ita-1859-villafranca",
  "data": "1859-07-11",
  "titulo": "Armistício de Villafranca",
  "ponto": [10.84, 45.35],
  "paises": ["ITA"],
  "textoMdx": "…",
  "fontes": ["<id-de-fonte>"]
}
```

`AUT` e `FRA` entram em `paises` na segunda fase, e não na primeira.

---

## 4. Conexão

**`conteudo/conexoes/<lote>.json`**, uma lista.

```ts
const TipoConexao = z.enum(["levou-a", "parte-de", "deslocou-para", "inspirou"]);

const Conexao = z.object({
  de: Id,            // sempre um evento
  para: Id,          // um evento; em parte-de, um episódio
  tipo: TipoConexao,
  nota: z.string().min(1),   // uma frase: o mecanismo, não o rótulo
  fontes: z.array(Id).min(1),
});
```

A conexão não tem id nem página. A identidade dela é o trio `(de, para, tipo)`.

**Fonte obrigatória no schema** *(proposta)*. O motivo é que causalidade é
interpretação, e é exatamente onde o lote inventa sem que ninguém perceba. O
evento pode ter fonte opcional porque é fato datado. A conexão afirma um "por
quê", e "por quê" precisa de lastro.

### Os quatro tipos

| tipo | significa | exemplo | no mapa *(proposta)* |
|---|---|---|---|
| `levou-a` | causa direta documentada | `ita-1859-solferino` → `ita-1859-villafranca` | arco tracejado |
| `parte-de` | o evento é um momento de um episódio | `bra-1654-taborda` → `brasil-holandes` | sem linha: acende os eventos do episódio |
| `deslocou-para` | gente, capital ou técnica que saiu daqui e chegou lá | `bra-1654-taborda` → `usa-1654-nova-amsterda` | arco contínuo com seta |
| `inspirou` | modelo copiado noutro lugar | independência dos EUA → Inconfidência Mineira | arco pontilhado |

Por que `parte-de` aponta para **episódio** *(proposta)*: o evento já pertence
ao período do próprio país pela data (`eventosDoPeriodo`), então apontar para
período seria redundante. Episódio é o recorte que o período não mostra, e é ele
que vira o "modo história" no mapa. Se um processo ainda não tem episódio (a
Segunda Guerra de Independência Italiana, por exemplo), a fase 2 **sugere** o
episódio e não o cria, porque episódio é prosa longa com regras próprias.

### O que o validador reprova *(proposta)*

1. `de` não existe ou não é evento; `para` não existe ou é do tipo errado.
2. Em `levou-a`, `deslocou-para` e `inspirou`, `para` vem **antes** de `de`.
   Causa não anda para trás.
3. Em `parte-de`, a data de `de` fica fora do intervalo do episódio.
4. `de` igual a `para`, ou trio repetido.
5. Fonte citada que não existe.

### O que só o protocolo segura

- **A `nota` nomeia o mecanismo.** "As baixas de Solferino e o risco de a
  Prússia entrar na guerra levam Napoleão III a negociar antes de tomar o
  Vêneto." Uma nota como "isso influenciou aquilo" não serve.
- **Em `inspirou`, a fonte diz a influência, e a nota nomeia o vetor:** a
  pessoa, o texto ou o documento que levou o modelo de um lugar ao outro. Na
  Inconfidência, o vetor é o exemplar das constituições americanas que
  circulava entre os conjurados.
- **Se a própria fonte trata a relação como tese disputada, ela não entra como
  conexão.** O caso de casa: a tese de que a produção neerlandesa no Caribe
  derrubou o açúcar brasileiro aparece no episódio `brasil-holandes` como
  explicação que concorre com outras. Ela fica no texto, como está, e não vira
  `levou-a`.
- **Não há cota de conexões.** A conexão entra quando a fonte a sustenta.

---

## 5. As fases

Segue o modelo dos lotes que já existem: `preparar-lote*.ts` monta o pacote,
`repartir` garante que nenhum país esteja em dois lotes, o modelo devolve um
JSON, e um `aplicar-*.ts` confere tudo antes de gravar e recusa o lote inteiro
se algo falhar.

### Fase 0 — infraestrutura e piloto (eu, uma vez)

1. Dividir `conteudo/eventos/eventos.json` em arquivos por país, pela regra do
   dono. A migração já serve de teste, porque os eventos atuais que quebrarem a
   regra aparecem aqui.
2. `lib/conteudo/conexao.ts` (schema e testes), leitura de `conteudo/conexoes/`
   em `carregar.ts` e as cinco checagens em `conexao.ts`, chamadas por `integridade.ts`.
3. A checagem do dono (`paises[0]` é o país mais próximo do ponto), com
   `world-atlas`, que já é dependência.
4. Métricas no `validar`: eventos por país, períodos sem evento e fração no
   último século.
5. `scripts/preparar-lote-eventos.ts` e `scripts/aplicar-lote-eventos.ts`.
6. `docs/trabalho-em-lote.md` §9: eventos e conexões. É o texto que vai inteiro
   para qualquer modelo.
7. **Piloto à mão: Itália e Brasil completos**, mais os poucos eventos de fora
   que as conexões de demonstração exigem (Nova Amsterdã, Zurique). O Pedro
   julga o piloto antes de qualquer lote, como foi feito com o Zimbábue.

### Fase 1 — eventos (subagentes em paralelo)

Lotes de 10 países, gerados por `pnpm lote-eventos --todos`. Cada subagente
recebe o dossiê dos seus países e o §9, e devolve:

```json
{
  "eventos": { "ITA": [ …Evento ] },
  "candidatas": [
    { "de": "ita-1859-villafranca", "tipo": "levou-a",
      "alvo": "Tratado de Zurique, 1859-11-10, Zurique",
      "nota": "…" }
  ],
  "fora": [
    { "titulo": "…", "data": "…", "motivo": "cai em território sem dossiê" }
  ]
}
```

`candidatas` guarda o que o subagente sabe sobre conexões com fora do lote sem
deixar que ele escreva no arquivo de outro. `fora` registra o que ficou de fora
e por quê.

`aplicar-lote-eventos.ts` **recusa** quando:

- o id não começa pelo iso de um país do lote, ou colide com outro;
- `paises[0]` não é o país mais próximo do ponto;
- falta fonte;
- o texto está fora de 250 a 500 caracteres.

Quantidade e cobertura de períodos são **impressas**, não recusadas.

### Fase 2 — conexões (depois que a fase 1 inteira entrou)

Os mesmos lotes de 10 países. Cada subagente recebe:

- os eventos do seu lote;
- as `candidatas` que apontam para eles ou saem deles;
- um índice enxuto de todos os eventos do atlas (id, data, título, países),
  para achar o alvo do outro lado.

Ele escreve:

- `conteudo/conexoes/<lote>.json`, só com conexões cujo `de` seja do seu lote;
- acréscimos em `paises`, só em eventos do seu lote.

A partição pelo dono do `de` garante que ninguém edita o arquivo de outro, nem
na segunda fase.

*(Ressalva)* Um lote regional daria mais contexto ao modelo do que um lote
montado pela fila, mas exigiria uma tabela de regiões que não existe. O índice
global cobre a descoberta. A tabela só vale a pena se a fase 2 sair rasa.

---

## 6. Na tela (direção; o desenho sai em mockup)

- **Linhas só a partir do evento selecionado, a um salto.** Duas mil linhas ao
  mesmo tempo são espaguete. Foi pelo mesmo motivo que as viagens ficaram
  estacionadas.
- `deslocou-para` desenha o arco quando a barra de tempo passa a data de
  chegada. A conexão nasce no tempo, como a rota da viagem.
- O evento ganha um painel com **o que veio antes** e **o que veio depois**.
  Hoje o link dele cai na página do país.
- `Viagem` continua existindo e não é a mesma coisa: viagem é uma rota com
  paradas, e `deslocou-para` liga dois acontecimentos.

---

## 7. Fora deste padrão

- **Transferência de território como mudança de polígono** (a Lombardia de
  1859 trocando de cor entre as fatias de 1815 e 1880). Precisa de geometria e
  vem depois.
- A fatia de 2026.
- Os 8 territórios sem dossiê.
- Nota numérica de importância ou ranking. O teste de corte faz esse papel sem
  criar um número para defender.

---

## 8. Fase 0 — o que foi feito, e o que mudou ao fazer (2026-11-25)

| peça | onde |
|---|---|
| eventos por país (o `eventos.json` saiu) | `conteudo/eventos/<slug>.json` |
| schema e checagens da conexão | `lib/conteudo/conexao.ts` (+ teste) |
| checagem do dono | `lib/geo/dono.ts` (+ teste), chamada no `validar` |
| métrica de eventos (mede, não reprova) | `coberturaDeEventos` em `lib/conteudo/integridade.ts` |
| pacote e aplicação do lote | `scripts/preparar-lote-eventos.ts` (`pnpm lote-eventos`), `scripts/aplicar-lote-eventos.ts` (+ teste) |
| protocolo para o modelo | `docs/trabalho-em-lote.md` §9 — o pacote o embute lido na hora |
| piloto | 28 eventos (Itália 13, Brasil 12, mais Zurique, Nova Amsterdã e a Declaração de 1776), 5 fontes novas, 7 conexões em `conteudo/conexoes/piloto.json` |

O piloto entrou **pelo próprio `aplicar-lote-eventos.ts`**, para testar o
caminho que os subagentes vão usar. Registro medido: zero futuro do pretérito
e zero avaliativo em 1.633 palavras.

O que mudou em relação ao rascunho, todos à espera de confirmação do Pedro:

- **Tolerância de 60 km, não 25.** Medida nos 100 eventos que existiam: o
  único falso alarme foi Kansala, que está na Guiné-Bissau real e fica a 54 km
  dela no contorno de 110m. Os donos errados de verdade estavam a 233 km ou
  mais.
- **Sete eventos mudaram de dono** pela regra: Lancaster House e o Tratado
  Anglo-Irlandês para o Reino Unido, o Acordo de Paz de Roma para a Itália, o
  assassinato de Amílcar Cabral para a Guiné, e três eventos de Daca para
  Bangladesh. O país de origem continua em `paises`, então o evento continua na
  página dele. O link do evento passa a apontar para o país onde ele aconteceu.
- **A Crimeia também é "dono a decidir"**, como Kosovo: é recorte disputado em
  `lib/geo/disputas.ts`, e a base a atribui à Rússia.
- **Na fase 1 o subagente já pode listar os outros países envolvidos** em
  `paises`, desde que no arquivo do próprio país. A fase 2 completa o que
  faltar. Esperar a segunda rodada para escrever "AUT" em Villafranca seria
  jogar fora o que o primeiro subagente já sabe.
- **Pendências da fase 2** (`candidatas` e `fora`) acumulam em
  `lotes/fase-2-pendencias.json`.
- **Bug latente corrigido:** `aplicar-lote.ts` decidia rodar o próprio `main`
  com `includes("aplicar-lote")`, e o novo `aplicar-lote-eventos.ts`, que
  importa dele, dispararia os dois. Agora usa `endsWith`, como
  `preparar-lote.ts` já fazia.

Fica para depois: o pacote e a aplicação da fase 2, e qualquer mudança na tela.
