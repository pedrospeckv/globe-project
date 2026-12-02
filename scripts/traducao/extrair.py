"""
Extrai o que há para traduzir dos dossiês (períodos) e das obras, em lotes.

Cada unidade é um período ou uma obra, com só os campos de texto. Chaves:
  p:<id do período>   rotulo, regime, textoMdx, entidades[{nome,regime,textoMdx}], imagem{alt,legenda}
  o:<id da obra>      titulo, tituloOriginal?, autor, textoMdx, imagem{alt,legenda}

Uso: python3 scripts/traducao/extrair.py <pasta-de-saida> [palavras-por-lote] [eventos|fichas|notas|conexoes]

Com o terceiro argumento "eventos" extrai só os eventos (e:<id>: titulo, textoMdx, imagem).
Com "fichas" extrai nações (n:<id>), episódios (ep:<id>) e figuras (f:<id>): só os campos de texto
que aparecem na tela (nomes próprios de pessoas, ids, datas, fontes e enums ficam de fora).
Com "notas" extrai as anotações (no:<id>: titulo, pasta, corpo); com "conexoes", a nota de cada conexão
(cx:<de>|<para>|<tipo>: nota).
"""
import builtins, functools, sys
# Windows: o padrão de open() é cp1252 e o console não é UTF-8; os dados do atlas são UTF-8.
open = functools.partial(builtins.open, encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import json, glob, os, sys

saida = sys.argv[1]
teto = int(sys.argv[2]) if len(sys.argv) > 2 else 5000
so_eventos = len(sys.argv) > 3 and sys.argv[3] == "eventos"
so_fichas = len(sys.argv) > 3 and sys.argv[3] == "fichas"
so_notas = len(sys.argv) > 3 and sys.argv[3] == "notas"
so_conexoes = len(sys.argv) > 3 and sys.argv[3] == "conexoes"
SO_UM_TIPO = so_eventos or so_fichas or so_notas or so_conexoes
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
def tem_letra(x):
    import re
    return bool(re.search(r"[A-Za-zÀ-ÿ]", x or ""))

def bloco(b):
    u = {}
    if tem_letra(b.get("rotulo")): u["rotulo"] = b["rotulo"]
    u["titulo"] = b["titulo"]; u["textoMdx"] = b.get("textoMdx", "")
    if imagem(b.get("imagem")): u["imagem"] = imagem(b["imagem"])
    return u

if so_notas:
    for f in sorted(glob.glob("conteudo/notas/*.json") + glob.glob("conteudo/privado/notas/*.json")):
        n = json.load(open(f))
        unidades.append({"id": f"no:{n['id']}", "titulo": n["titulo"], "pasta": n["pasta"], "corpo": n["corpo"]})
if so_conexoes:
    for f in sorted(glob.glob("conteudo/conexoes/*.json")):
        for c in json.load(open(f)):
            unidades.append({"id": f"cx:{c['de']}|{c['para']}|{c['tipo']}", "nota": c["nota"]})
if so_fichas:
    for f in sorted(glob.glob("conteudo/nacoes/*.json")):
        n = json.load(open(f))
        u = {"id": f"n:{n['id']}", "nome": n["nome"], "abertura": n["abertura"]}
        if n.get("reconhecimento"): u["reconhecimento"] = {"textoMdx": n["reconhecimento"]["textoMdx"]}
        if n.get("legislatura"):
            u["legislatura"] = {k: n["legislatura"][k] for k in ("nome", "nota") if n["legislatura"].get(k)}
        unidades.append(u)
    for f in sorted(glob.glob("conteudo/episodios/*.json")):
        e = json.load(open(f))
        u = {"id": f"ep:{e['id']}", "titulo": e["titulo"], "subtitulo": e["subtitulo"], "abertura": e["abertura"],
             "blocos": [bloco(b) for b in e["blocos"]]}
        if e.get("fecho"): u["fecho"] = e["fecho"]
        unidades.append(u)
    for f in sorted(glob.glob("conteudo/figuras/*.json")):
        g = json.load(open(f))
        u = {"id": f"f:{g['id']}"}
        if g.get("textoMdx"): u["textoMdx"] = g["textoMdx"]
        if g.get("cargos"): u["cargos"] = [{"titulo": c["titulo"]} for c in g["cargos"]]
        if g.get("alegacoes"):
            u["alegacoes"] = [{k: a[k] for k in ("enunciado", "nota") if a.get(k)} for a in g["alegacoes"]]
        if g.get("trajetoria"): u["trajetoria"] = [bloco(b) for b in g["trajetoria"]]
        unidades.append(u)
for f in ([] if SO_UM_TIPO else sorted(glob.glob("conteudo/paises/*.json"))):
    for p in json.load(open(f))["periodos"]:
        u = {"id": f"p:{p['id']}", "rotulo": p["rotulo"], "regime": p["regime"], "textoMdx": p.get("textoMdx", "")}
        if p.get("entidades"):
            u["entidades"] = [{k: e[k] for k in ("nome", "regime", "textoMdx") if k in e} for e in p["entidades"]]
        if imagem(p.get("imagem")): u["imagem"] = imagem(p["imagem"])
        unidades.append(u)
for f in ([] if SO_UM_TIPO else sorted(glob.glob("conteudo/obras/*.json"))):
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
