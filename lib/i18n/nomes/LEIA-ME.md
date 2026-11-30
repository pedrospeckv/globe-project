# Nomes das entidades do mapa, por idioma

A base de fronteiras (historical-basemaps) escreve em inglês. O nome inglês é a
**chave**: dele vem a cor da entidade, e ele nunca muda. Estes arquivos dizem só
o que se **escreve** na tela em cada idioma, e guardam apenas o que difere da
chave.

- Fonte: `scripts/dados/traducao-nomes.json`, os 3.045 nomes distintos das 56
  fatias (já com a grafia canônica de `lib/geo/nomes.ts`), cada um com `en`,
  `pt` e `es`.
- Gerados por `python3 scripts/juntar-nomes.py`.

## Critério

- **Exônimo consagrado quando existe** (Germany → Alemanha / Alemania; Hittites
  → Hititas). Nome próprio sem forma estabelecida fica como na base (Urartu,
  Ainu). Na dúvida, o original: inventar exônimo é pior que não traduzir.
- **Descrições traduzidas** ("Savanna hunter-gatherers" → "Caçadores-coletores
  da savana").
- **`en` só corrige erro de digitação da base** ("Kingfom of Italy", "Lybia",
  "Teotihuac�n"); não reescreve.
- **Grafias indígenas com minúscula inicial são de propósito** (ortografias
  salish, "eSwatini") e não ganham maiúscula — o script descarta essa "correção".
- Soberania contestada é traduzida literalmente, sem escolher lado.

A tradução foi feita em lotes por modelo de linguagem e revisada por amostra
(os mais frequentes e todas as correções do inglês). Erro achado se corrige em
`traducao-nomes.json` e se roda o script de novo.
