"""
Junta os lotes traduzidos (e validados) em conteudo/traducoes/<idioma>/.

Um arquivo por país (paises/<slug>.json), por literatura (obras/<slug>.json) e por país de
eventos (eventos/<slug>.json), com o nome do original, mapeando o id da unidade
(p:<período> / o:<obra> / e:<evento> / n:<nação> / ep:<episódio> / f:<figura> / no:<anotação> / cx:<de>|<para>|<tipo>) para os campos
traduzidos. Só entra lote que passa em validar.py; o resto é listado e fica de fora.

Uso: python3 scripts/traducao/juntar.py <pasta-dos-lotes>
"""
import builtins, functools, sys
# Windows: o padrão de open() é cp1252 e o console não é UTF-8; os dados do atlas são UTF-8.
open = functools.partial(builtins.open, encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import json, glob, os, subprocess, sys

pasta = sys.argv[1]
raiz = os.path.dirname(os.path.abspath(__file__))
validar = os.path.join(raiz, "validar.py")
repo = os.path.abspath(os.path.join(raiz, "..", ".."))

arquivo_de = {}
obras_originais = {}
for f in glob.glob(os.path.join(repo, "conteudo", "paises", "*.json")):
    for p in json.load(open(f))["periodos"]:
        arquivo_de[f"p:{p['id']}"] = ("paises", os.path.basename(f))
for f in glob.glob(os.path.join(repo, "conteudo", "obras", "*.json")):
    for o in json.load(open(f)):
        arquivo_de[f"o:{o['id']}"] = ("obras", os.path.basename(f))
        obras_originais[f"o:{o['id']}"] = o

for f in glob.glob(os.path.join(repo, "conteudo", "eventos", "*.json")):
    for e in json.load(open(f)):
        arquivo_de[f"e:{e['id']}"] = ("eventos", os.path.basename(f))

for tipo_de_ficha, prefixo in (("nacoes", "n"), ("episodios", "ep"), ("figuras", "f")):
    for f in glob.glob(os.path.join(repo, "conteudo", tipo_de_ficha, "*.json")):
        arquivo_de[f"{prefixo}:{json.load(open(f))['id']}"] = (tipo_de_ficha, os.path.basename(f))

for f in glob.glob(os.path.join(repo, "conteudo", "notas", "*.json")):
    arquivo_de[f"no:{json.load(open(f))['id']}"] = ("notas", os.path.basename(f))
# anotações privadas: a tradução delas também fica em conteudo/privado/ (fora do git)
privadas = set()
for f in glob.glob(os.path.join(repo, "conteudo", "privado", "notas", "*.json")):
    uid = f"no:{json.load(open(f))['id']}"
    arquivo_de[uid] = ("notas", os.path.basename(f)); privadas.add(uid)
for f in glob.glob(os.path.join(repo, "conteudo", "conexoes", "*.json")):
    for c in json.load(open(f)):
        arquivo_de[f"cx:{c['de']}|{c['para']}|{c['tipo']}"] = ("conexoes", os.path.basename(f))

saida = {"en": {}, "es": {}}
pendentes = []
for lote in sorted(glob.glob(os.path.join(pasta, "lote-*.json"))):
    num = os.path.basename(lote)[5:8]
    for lang in ("en", "es"):
        if not os.path.exists(os.path.join(pasta, f"traducao-{num}-{lang}.json")):
            pendentes.append(f"{num}-{lang}: sem arquivo"); continue
        r = subprocess.run([sys.executable, validar, pasta, num, lang], capture_output=True, text=True, encoding="utf-8")
        if r.returncode != 0:
            pendentes.append(f"{num}-{lang}: {len(r.stdout.splitlines())} problema(s)"); continue
        for uid, campos in json.load(open(os.path.join(pasta, f"traducao-{num}-{lang}.json"))).items():
            campos = {k: v for k, v in campos.items() if k != "tituloOriginal"}
            # Sem título consagrado no idioma, o ORIGINAL é a referência de quem não lê
            # o português; o título da edição brasileira não diz nada a um leitor de inglês.
            o = obras_originais.get(uid)
            if o and o.get("tituloOriginal") and campos.get("titulo") == o["titulo"]:
                campos["titulo"] = o["tituloOriginal"]
            tipo, arq = arquivo_de[uid]
            saida[lang].setdefault((tipo, arq, uid in privadas), {})[uid] = campos

for lang, arquivos in saida.items():
    for (tipo, arq, privada), unidades in arquivos.items():
        # anotações são pessoais: a tradução delas fica em conteudo/privado/ (fora do git)
        base = os.path.join(repo, "conteudo", "privado") if privada else os.path.join(repo, "conteudo")
        destino = os.path.join(base, "traducoes", lang, tipo)
        os.makedirs(destino, exist_ok=True)
        with open(os.path.join(destino, arq), "w", encoding="utf-8") as f:
            json.dump(dict(sorted(unidades.items())), f, ensure_ascii=False, indent=1)
            f.write("\n")
    print(lang, sum(len(u) for u in arquivos.values()), "unidades em", len(arquivos), "arquivos")
print("fora:", f"{len(pendentes)} (ex.: {pendentes[:3]})" if pendentes else "nenhum")
