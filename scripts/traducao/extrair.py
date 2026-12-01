"""
Extrai o que há para traduzir dos dossiês (períodos) e das obras, em lotes.

Cada unidade é um período ou uma obra, com só os campos de texto. Chaves:
  p:<id do período>   rotulo, regime, textoMdx, entidades[{nome,regime,textoMdx}], imagem{alt,legenda}
  o:<id da obra>      titulo, tituloOriginal?, autor, textoMdx, imagem{alt,legenda}

Uso: python3 scripts/traducao/extrair.py <pasta-de-saida> [palavras-por-lote] [eventos]

Com o terceiro argumento "eventos" extrai só os eventos (e:<id>: titulo, textoMdx, imagem).
"""
import json, glob, os, sys

saida = sys.argv[1]
teto = int(sys.argv[2]) if len(sys.argv) > 2 else 5000
so_eventos = len(sys.argv) > 3 and sys.argv[3] == "eventos"
os.makedirs(saida, exist_ok=True)

def palavras(u):
    return len(json.dumps(u, ensure_ascii=False).split())

def imagem(i):
    if not i: return None
    d = {k: i[k] for k in ("alt", "legenda") if i.get(k)}
    return d or None

unidades = []
if so_eventos:
    for f in sorted(glob.glob("conteudo/eventos/*.json")):
        for e in json.load(open(f)):
            u = {"id": f"e:{e['id']}", "titulo": e["titulo"], "textoMdx": e.get("textoMdx", "")}
            if imagem(e.get("imagem")): u["imagem"] = imagem(e["imagem"])
            unidades.append(u)
for f in ([] if so_eventos else sorted(glob.glob("conteudo/paises/*.json"))):
    for p in json.load(open(f))["periodos"]:
        u = {"id": f"p:{p['id']}", "rotulo": p["rotulo"], "regime": p["regime"], "textoMdx": p.get("textoMdx", "")}
        if p.get("entidades"):
            u["entidades"] = [{k: e[k] for k in ("nome", "regime", "textoMdx") if k in e} for e in p["entidades"]]
        if imagem(p.get("imagem")): u["imagem"] = imagem(p["imagem"])
        unidades.append(u)
for f in ([] if so_eventos else sorted(glob.glob("conteudo/obras/*.json"))):
    for o in json.load(open(f)):
        u = {"id": f"o:{o['id']}", "titulo": o["titulo"], "autor": o["autor"], "textoMdx": o["textoMdx"]}
        if o.get("tituloOriginal"): u["tituloOriginal"] = o["tituloOriginal"]
        if imagem(o.get("imagem")): u["imagem"] = imagem(o["imagem"])
        unidades.append(u)

lotes, atual, w = [], [], 0
for u in unidades:
    n = palavras(u)
    if atual and w + n > teto:
        lotes.append(atual); atual, w = [], 0
    atual.append(u); w += n
if atual: lotes.append(atual)
for i, l in enumerate(lotes, 1):
    json.dump(l, open(os.path.join(saida, f"lote-{i:03d}.json"), "w"), ensure_ascii=False, indent=1)
print(len(unidades), "unidades,", len(lotes), "lotes,", sum(palavras(u) for u in unidades), "palavras")
