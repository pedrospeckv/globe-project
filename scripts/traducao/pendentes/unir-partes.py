"""
Une as partes de uma anotação gigante numa tradução única.

A anotação "os-egipcios-atual" (lote 008, ~12 mil palavras) é traduzida em 3 partes
(notas/partes-008/lote-00{1,2,3}.json -> traducao-00{1,2,3}-<idioma>.json). Este script junta
as três em notas/traducao-008-<idioma>.json, que é o que o validar.py e o juntar.py esperam.

Uso: python3 scripts/traducao/pendentes/unir-partes.py <en|es>
"""
import builtins, functools, sys
# Windows: o padrão de open() é cp1252 e o console não é UTF-8; os dados do atlas são UTF-8.
open = functools.partial(builtins.open, encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import json, os, sys
lang = sys.argv[1]
aqui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "notas")
partes = os.path.join(aqui, "partes-008")
juntas = None
for i in (1, 2, 3):
    p = json.load(open(os.path.join(partes, f"traducao-{i:03d}-{lang}.json")))
    (uid, campos), = p.items()
    if juntas is None:
        juntas = {"id": uid, "campos": dict(campos)}
    else:
        juntas["campos"]["corpo"] = juntas["campos"]["corpo"].rstrip() + "\n\n" + campos["corpo"].lstrip()
json.dump({juntas["id"]: juntas["campos"]}, open(os.path.join(aqui, f"traducao-008-{lang}.json"), "w"), ensure_ascii=False, indent=1)
print("ok: notas/traducao-008-%s.json" % lang)
