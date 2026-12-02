"""
Junta os trechos validados de cada nota numa nota inteira, em conteudo/privado/reescrita/prontas/<id>.json,
para você ler antes de publicar. Só monta nota com TODOS os trechos validados.

Uso: python3 scripts/reescrita/montar.py
"""
import os, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _comum import *
from validar import problemas, avisos

indice = ler(os.path.join(BASE, "indice.json"))
notas = {}
for i in indice: notas.setdefault(i["nota"], []).append(i["unidade"])
hoje = datetime.date.today().isoformat()
prontas, faltam = [], []
for nid, unidades in sorted(notas.items()):
    if any(problemas(u) for u in unidades):
        faltam.append(nid); continue
    partes = [ler(os.path.join(SAIDA, f"{u}.json")) for u in unidades]
    orig = ler(os.path.join(NOTAS_PRIVADAS, f"{nid}.json"))
    nota = {"id": nid, "titulo": partes[0]["titulo"].strip(), "pasta": orig["pasta"],
            "corpo": "\n\n".join(p["corpo"].strip() for p in partes), "atualizadaEm": hoje,
            "alvos": orig.get("alvos", []), "fontes": orig.get("fontes", [])}
    if orig.get("livro"): nota["livro"] = orig["livro"]
    gravar(os.path.join(PRONTAS, f"{nid}.json"), nota)
    n_av = sum(len(avisos(u)) for u in unidades)
    prontas.append((nid, palavras(orig["corpo"]), palavras(nota["corpo"]), n_av))
for nid, a, d, av in prontas: print(f"pronta  {nid:34} {a:>6} -> {d:>6} palavras   {av} aviso(s) do agente")
for nid in faltam: print(f"falta   {nid}")
print(f"\n{len(prontas)} prontas em {PRONTAS}; {len(faltam)} ainda com trecho pendente")
