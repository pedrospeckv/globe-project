# Tradução de notas de conexão entre eventos históricos (PT → EN ou ES)

**ATENÇÃO: o prompt indica UM idioma (`en` ou `es`) e uma lista de lotes. Faça SÓ esse idioma: escreva apenas `traducao-NNN-<idioma>.json` e valide só esse.**

Num atlas histórico, uma CONEXÃO liga dois eventos (um levou ao outro, um foi parte do outro, gente ou técnica se deslocou, um inspirou o outro). Cada conexão traz uma NOTA de uma ou duas frases que diz o mecanismo ("Fort-Lamy é a base da conquista francesa do Chade, e a coluna que ocupa Abéché em 1909 completa esse avanço…"). Você traduz essas notas de português do Brasil para inglês ou espanhol. Tom de enciclopédia: preciso, direto, sem florear, sem encurtar nem expandir; a nota afirma o mecanismo e você o preserva com a mesma força (não suavize "causa", não endureça "contribuiu").

## Entrada e saída
- Entrada: `lote-NNN.json` (lista de unidades). Cada unidade tem `id` (começa com `cx:`) e o campo `nota`.
- Saída, por lote: `traducao-NNN-<idioma>.json`, um objeto `{ "<id>": { "nota": … } }` com TODAS as unidades da entrada, cada uma com o campo `nota`. Não omita unidade, não acrescente campo.

## Regras que, se quebradas, quebram o site (um validador automático confere)
1. **Ligações** `[[alvo]]` / `[[alvo|texto]]`, se houver: o `alvo` fica exatamente como está; traduza só o `texto`.
2. **Markdown**: preserve `**negrito**` e `*itálico*`.
3. **Números e datas**: todo ano e número fica; anos sempre em algarismos. Era: EN "221 BC", "AD 44"; ES "221 a. C.", "44 d. C.". Séculos: EN "18th century"; ES "siglo XVIII".
4. Tamanho parecido com o original.

## Qualidade
- Forma estabelecida de cada nome no idioma (Pérsia → Persia, Cartago → Carthage / Cartago, Império Otomano → Ottoman Empire / Imperio otomano). Nomes sem forma estabelecida ficam como no original.
- Termos de história e ciência política no uso corrente da área.
- Não "corrija" fatos nem adicione informação. Erro óbvio de digitação: traduza o sentido pretendido; em dúvida, traduza como está.

## Como trabalhar
Escreva cada arquivo de saída por inteiro com a ferramenta de escrita (um por lote). Depois valide cada um:
`python3 scripts/traducao/validar.py scripts/traducao/pendentes/conexoes NNN <idioma>`
Se o validador listar problemas, corrija SÓ as unidades apontadas e valide de novo, até sair vazio.
Não mexa em nenhum arquivo fora da pasta dos lotes. Não use git. NÃO chame ferramentas de sessão (create_session, send_message, send_later etc.). Resposta final: uma linha por lote — "lote NNN <idioma>: ok" (ou o que restou falhando).
