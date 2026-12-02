# Exemplos: notas de livro

Estes sete arquivos são **exemplos** de como um livro entra na estante de um país. Não fazem parte do
acervo: a pasta `docs/` não é lida pelo site, e um teste (`lib/conteudo/exemplos.test.ts`) confere que
continuam válidos e que apontam para países que existem.

Para publicar uma nota de livro de verdade, copie um deles para `conteudo/notas/<id>.json` e troque o texto.

## O que decide onde o livro aparece: o ASSUNTO, não o autor

O campo `alvos` lista os países (ou períodos, figuras) **de que o livro trata**. É por ele que a nota entra na
estante do dossiê (`/pais/NOR` → "Livros lidos sobre Noruega") e na página `/biblioteca`.

`vikings.json` é o modelo: o autor, Neil Price, é britânico e professor na Universidade de Uppsala, e o livro
foi escrito em inglês. Nada disso conta. O livro é sobre o mundo nórdico, então o `alvos` é
`["NOR", "SWE", "DNK", "ISL", "GBR", "RUS"]`: os quatro países nórdicos, a Inglaterra das incursões e dos
assentamentos, e a Rússia dos varegues.

Não confunda com **literatura** (`conteudo/obras/`): lá entra o que um país *produziu* (o poema, o romance, a
crônica), com a obra ligada ao país de origem. Livro de história sobre a Noruega não é literatura norueguesa.

## O molde

```json
{
  "id": "vikings",
  "titulo": "Vikings",
  "pasta": "Leitura",
  "corpo": "Texto em markdown. Parágrafos separados por linha em branco.",
  "atualizadaEm": "2025-01-25",
  "alvos": ["NOR", "SWE", "DNK", "ISL"],
  "livro": {
    "titulo": "Vikings",
    "autor": "Neil Price",
    "editora": "Crítica",
    "publicado": "2021-10-20",
    "paginas": 882,
    "capa": "https://…",
    "terminadoEm": "2023-02-01"
  },
  "fontes": ["id-de-uma-fonte-de-conteudo/fontes"]
}
```

- `titulo` e `autor` do `livro` são obrigatórios; o resto pode faltar.
- `capa`, se houver, tem de ser `https`.
- `fontes` são ids de `conteudo/fontes/`; uma nota de livro sem fonte é aceita, mas aparece como "ainda sem revisão".
- Traduções (inglês e espanhol) entram em `conteudo/traducoes/<idioma>/notas/<id>.json`, com a chave `no:<id>`.
  O título do livro em cada idioma vai em `livro.titulo`.

Os exemplos incluem o texto de leitura de quem os escreveu; o que importa para outro contribuidor é a **forma**.

## Título do livro em outros idiomas

Ao traduzir a nota de um livro, `livro.titulo` leva o título da edição naquele idioma, não uma tradução literal.
Confirmados:

| id | EN | ES |
|---|---|---|
| `vikings` | *The Children of Ash and Elm: A History of the Vikings* (Neil Price, título original) | *Vikingos: la historia definitiva de los pueblos del norte* (Ático de los Libros, 2020) |

`editora`, `publicado` e `paginas` do exemplo descrevem a edição lida pelo autor (Crítica, 882 p.), não a espanhola:
não copie esses campos para a tradução.
