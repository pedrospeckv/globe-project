"""
Prepara os trechos que os agentes vão reescrever.

Lê as anotações privadas (conteudo/privado/notas/*.json) e escreve, em
conteudo/privado/reescrita/lotes/, um arquivo por trecho: `<nota>@<k>.json`. Nota longa (mais de ~2.200
palavras) é cortada em trechos de ~1.800 palavras nas quebras de parágrafo, porque nenhum agente reescreve 12 mil
palavras numa resposta só.

Cada trecho leva o texto, os `[[alvos]]` que ele cita, os números que não podem se perder e, para consulta,
o título e a citação das fontes da nota (conteudo/fontes/fontes.json). As fontes são CONTEXTO: o agente não as
altera nem acrescenta outras.

Uso: python3 scripts/reescrita/preparar.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _comum import *

LIMITE, ALVO = 2200, 1800

fontes = {f["id"]: f for f in ler(os.path.join(REPO, "conteudo", "fontes", "fontes.json"))}
if not os.path.isdir(NOTAS_PRIVADAS):
    sys.exit(f"Não achei {NOTAS_PRIVADAS}. Copie suas anotações para lá (ver docs/notas-privadas.md).")

indice = []
for nome in sorted(os.listdir(NOTAS_PRIVADAS)):
    if not nome.endswith(".json"): continue
    nota = ler(os.path.join(NOTAS_PRIVADAS, nome))
    pars = paragrafos(nota["corpo"])
    total = palavras(nota["corpo"])
    grupos = [[]]
    if total > LIMITE:
        acc = 0
        for p in pars:
            if acc >= ALVO and len(grupos) < 99:
                grupos.append([]); acc = 0
            grupos[-1].append(p); acc += palavras(p)
        if len(grupos) > 1 and sum(palavras(p) for p in grupos[-1]) < 400:  # sobra pequena volta ao trecho anterior
            grupos[-2] += grupos.pop()
    else:
        grupos = [pars]
    ctx = [{"id": i, "titulo": fontes[i]["titulo"], "citacao": fontes[i].get("citacao", "")} for i in nota.get("fontes", []) if i in fontes]
    for k, g in enumerate(grupos, 1):
        corpo = "\n\n".join(g)
        unidade = {
            "unidade": f"{nota['id']}@{k}", "nota": nota["id"], "parte": k, "de": len(grupos),
            "pasta": nota["pasta"],
            "corpo": corpo,
            "ligacoes_que_devem_ficar": sorted(set(LIGACAO.findall(corpo))),
            "numeros_que_devem_ficar": sorted(numeros_longos(corpo)),
            "fontes_para_consulta": ctx,
        }
        if k == 1:
            unidade["titulo"] = nota["titulo"]
            if nota.get("livro"):
                unidade["livro"] = {"titulo": nota["livro"]["titulo"], "autor": nota["livro"]["autor"]}
        gravar(os.path.join(LOTES, f"{nota['id']}@{k}.json"), unidade)
        indice.append({"unidade": f"{nota['id']}@{k}", "nota": nota["id"], "palavras": palavras(corpo)})
gravar(os.path.join(BASE, "indice.json"), indice)
print(f"{len({i['nota'] for i in indice})} notas em {len(indice)} trechos ({sum(i['palavras'] for i in indice)} palavras) em {LOTES}")
