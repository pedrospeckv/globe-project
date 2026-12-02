# Traduzir as notas (PT → EN ou ES)

Cada `lote-NNN.json` é uma lista de unidades `{id, titulo, pasta, corpo}`. Produza `traducao-NNN-<en|es>.json`
com **a mesma lista**: mesmos `id`, mesmos campos, só `titulo`, `pasta` e `corpo` traduzidos.

- **Ligações** `[[alvo]]` e `[[alvo|texto]]`: o `alvo` fica idêntico e na mesma ordem; só o `texto` se traduz.
- **Parágrafos**: o mesmo número, separados por linha em branco; mantenha **negrito** e *itálico*.
- **Números**: todo número de 3+ dígitos (ano, quantidade) do original aparece na tradução.
- **Nomes**: países como em `lib/i18n/paises.ts`; figuras históricas pelo nome corrente no idioma (Pedro, o Eremita →
  Peter the Hermit / Pedro el Ermitaño). Em espanhol, "dossier" (plural "dossiers"), como na interface.
- **Voz**: a mesma do original (impessoal, direta). Não acrescente nem omita fato, ressalva ou frase de juízo.
- **Título de livro** (nota com ficha `livro`): use o título da edição naquele idioma, não tradução literal.
  Ex.: *Vikings* → EN *The Children of Ash and Elm: A History of the Vikings*; ES *Vikingos: la historia definitiva de los pueblos del norte*.

Validação: `python scripts/traducao/validar.py scripts/traducao/pendentes/notas NNN <en|es>` (sem saída = ok).
Fila: `python scripts/traducao/fila.py scripts/traducao/pendentes/notas`. Depois: `juntar.py`.
