# Reescrever as anotações do Obsidian

Pacote para pôr as 29 anotações (as 22 de assunto e os 7 livros) numa voz pública. O texto original é
pessoal, então tudo isto roda **na sua máquina** e fica em `conteudo/privado/reescrita/` (fora do git) até você
publicar.

| Passo | Comando (PowerShell, na raiz do projeto) | O que faz |
|---|---|---|
| 0 | `$env:PYTHONUTF8 = "1"` | UTF-8 em todos os scripts |
| 1 | `python scripts/reescrita/preparar.py` | Divide as anotações em 42 trechos (nota longa em partes) |
| 2 | os agentes (ver `PROMPT.md`) | Reescrevem os trechos, cada um valida o seu |
| 3 | `python scripts/reescrita/montar.py` | Junta os trechos validados em notas inteiras (`prontas/`) |
| 4 | você lê `prontas/` | A aprovação é sua: o validador não avalia se o texto está bom nem se os fatos seguem certos |
| 5 | `python scripts/reescrita/publicar.py --ids a,b` | Copia a aprovada para `conteudo/notas/` e guarda o original |
| 6 | `pnpm validar` e `pnpm vitest run` | O acervo continua íntegro |
| 7 | traduzir de novo para EN/ES | As traduções antigas foram movidas: o texto mudou |

O validador (`validar.py`) confere o que dá para conferir sem entender o assunto: ligações `[[ ]]`, números de 3+
dígitos, ausência de voz pessoal, formatação que o site não estiliza, tamanho, e que não é cópia do original.
**Não confere fatos.** Um modelo pode reescrever bonito e errar uma causa. Por isso o passo 4 existe: leia as
notas que publicar, pelo menos o primeiro parágrafo de cada uma e tudo o que tiver número ou nome, e use os
`AVISO` que os agentes deixarem.

Requisitos: ter as anotações em `conteudo/privado/notas/` (ver `docs/notas-privadas.md`).
