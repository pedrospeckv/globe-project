# Traduções pendentes: anotações e notas de conexão (PT → EN/ES)

Pacote autocontido para rodar agentes de código (DeepSeek, Grok, etc.) direto no repositório.

| Pasta | O que é | Pares (lote × idioma) pendentes |
|---|---|---|
| `notas/` | 18 anotações de estudo, 1 por lote (`lote-008` é gigante: usar `partes-008/`) | 29 (EN 18, ES 11) |
| `conexoes/` | 499 notas de conexão entre eventos, ~45 por lote | 22 (EN 11, ES 11) |

Divisão sugerida (sem colisão de arquivos, pode rodar ao mesmo tempo no mesmo checkout):
- agente 1 → **EN** (notas + conexões)
- agente 2 → **ES** (notas + conexões)

Cada agente escreve só `traducao-NNN-<idioma>.json` na pasta do lote. Ninguém mexe em `conteudo/` nem usa git.

## Fila e validação
```
python3 scripts/traducao/fila.py scripts/traducao/pendentes/notas       # pares que faltam (en/es)
python3 scripts/traducao/fila.py scripts/traducao/pendentes/conexoes
python3 scripts/traducao/validar.py scripts/traducao/pendentes/<notas|conexoes> NNN <en|es>   # vazio = ok
```
O validador confere o que quebra o site: ids, campos, ligações `[[...]]`, nº de parágrafos, anos e proporção de tamanho.

## Fechamento (depois que os dois terminarem; rode UMA vez)
```
python3 scripts/traducao/juntar.py scripts/traducao/pendentes/notas
python3 scripts/traducao/juntar.py scripts/traducao/pendentes/conexoes
python3 scripts/traducao/titulos-eventos.py        # regenera lib/i18n/conexoes/{en,es}.json
pnpm vitest run
git add conteudo lib && git commit -m "notas e conexões: traduções EN/ES" && git push
```
O `juntar.py` só aceita lote que passa no validador; o resto é listado como "fora".
Depois de integrado, esta pasta `pendentes/` pode ser apagada.
