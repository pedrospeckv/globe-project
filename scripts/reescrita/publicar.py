"""
Publica as notas reescritas que você APROVOU: copia prontas/<id>.json para conteudo/notas/ (o acervo público).

Para cada uma, também tira o rastro da versão antiga para não haver duas notas com o mesmo id nem tradução velha
sobre texto novo: o original vai para conteudo/privado/originais/ e as traduções antigas (EN/ES) para
conteudo/privado/traducoes-antigas/. Depois é preciso traduzir de novo (ver README.md).

Uso: python3 scripts/reescrita/publicar.py --ids id1,id2   |   --todas
"""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _comum import *

args = sys.argv[1:]
if args[:1] == ["--todas"]:
    ids = sorted(f[:-5] for f in os.listdir(PRONTAS) if f.endswith(".json")) if os.path.isdir(PRONTAS) else []
elif args[:1] == ["--ids"] and len(args) > 1:
    ids = [x for x in args[1].split(",") if x]
else:
    sys.exit(__doc__)
destino = os.path.join(REPO, "conteudo", "notas")
os.makedirs(destino, exist_ok=True); os.makedirs(ORIGINAIS, exist_ok=True)
feitas = []
for nid in ids:
    pronta = os.path.join(PRONTAS, f"{nid}.json")
    if not os.path.exists(pronta): print(f"sem nota pronta: {nid}"); continue
    shutil.copy(pronta, os.path.join(destino, f"{nid}.json"))
    privada = os.path.join(NOTAS_PRIVADAS, f"{nid}.json")
    if os.path.exists(privada): shutil.move(privada, os.path.join(ORIGINAIS, f"{nid}.json"))
    for l in ("en", "es"):
        t = os.path.join(PRIVADO, "traducoes", l, "notas", f"{nid}.json")
        if os.path.exists(t):
            os.makedirs(os.path.join(PRIVADO, "traducoes-antigas", l), exist_ok=True)
            shutil.move(t, os.path.join(PRIVADO, "traducoes-antigas", l, f"{nid}.json"))
    feitas.append(nid)
print(f"{len(feitas)} notas publicadas em conteudo/notas/: {', '.join(feitas)}")
print("Próximo: pnpm validar && pnpm vitest run, e traduzir de novo (scripts/reescrita/README.md, passo 6).")
