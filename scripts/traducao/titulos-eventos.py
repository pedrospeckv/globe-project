"""
Gera lib/i18n/eventos/<idioma>.json (id do evento → título traduzido) a partir
de conteudo/traducoes/<idioma>/eventos/. É o que o mapa, que é de cliente, carrega
sob demanda; as páginas de dossiê leem o texto inteiro direto da camada de tradução.

Uso: python3 scripts/traducao/titulos-eventos.py
"""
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
