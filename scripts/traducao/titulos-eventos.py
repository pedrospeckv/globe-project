"""
Gera lib/i18n/eventos/<idioma>.json (id do evento → título traduzido) a partir
de conteudo/traducoes/<idioma>/eventos/, e lib/i18n/conexoes/<idioma>.json (de|para|tipo → nota
da conexão) a partir de conteudo/traducoes/<idioma>/conexoes/. É o que o mapa, que é de cliente, carrega
sob demanda; as páginas de dossiê leem o texto inteiro direto da camada de tradução.

Uso: python3 scripts/traducao/titulos-eventos.py
"""
import builtins, functools, sys
# Windows: o padrão de open() é cp1252 e o console não é UTF-8; os dados do atlas são UTF-8.
open = functools.partial(builtins.open, encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import json, glob, os

repo = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
for lang in ("en", "es"):
    tabela = {}
    for f in sorted(glob.glob(os.path.join(repo, "conteudo", "traducoes", lang, "eventos", "*.json"))):
        for uid, campos in json.load(open(f)).items():
            if campos.get("titulo"):
                tabela[uid[2:]] = campos["titulo"]
    destino = os.path.join(repo, "lib", "i18n", "eventos", f"{lang}.json")
    with open(destino, "w", encoding="utf-8") as g:
        json.dump(dict(sorted(tabela.items())), g, ensure_ascii=False, indent=0, separators=(",", ": "))
        g.write("\n")
    print(lang, len(tabela), "títulos")

    conexoes = {}
    for f in sorted(glob.glob(os.path.join(repo, "conteudo", "traducoes", lang, "conexoes", "*.json"))):
        for uid, campos in json.load(open(f)).items():
            if campos.get("nota"):
                conexoes[uid[3:]] = campos["nota"]
    destino = os.path.join(repo, "lib", "i18n", "conexoes", f"{lang}.json")
    with open(destino, "w", encoding="utf-8") as g:
        json.dump(dict(sorted(conexoes.items())), g, ensure_ascii=False, indent=0, separators=(",", ": "))
        g.write("\n")
    print(lang, len(conexoes), "notas de conexão")
