"""
Lista os trechos que ainda faltam reescrever (sem saída, ou com saída que não passa no validar.py).

Uso: python3 scripts/reescrita/fila.py [--parte K/N]
Com --parte 1/2 e --parte 2/2, dois agentes dividem as notas sem se pisar: a divisão é por NOTA
(os trechos de uma nota ficam juntos) e equilibrada pelo número de palavras.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _comum import *
from validar import problemas

parte = None
if "--parte" in sys.argv:
    k, n = sys.argv[sys.argv.index("--parte") + 1].split("/")
    parte = (int(k), int(n))

indice = ler(os.path.join(BASE, "indice.json"))
por_nota = {}
for i in indice: por_nota.setdefault(i["nota"], []).append(i)
if parte:
    k, n = parte
    pesos = sorted(((sum(x["palavras"] for x in v), nota) for nota, v in por_nota.items()), reverse=True)
    cestas = [[0, []] for _ in range(n)]
    for peso, nota in pesos:
        c = min(cestas, key=lambda c: c[0]); c[0] += peso; c[1].append(nota)
    meus = set(cestas[k - 1][1])
    por_nota = {nota: v for nota, v in por_nota.items() if nota in meus}

pend = [i["unidade"] for v in por_nota.values() for i in v if problemas(i["unidade"])]
print(" ".join(pend)); print(f"{len(pend)} trechos pendentes", file=sys.stderr)
