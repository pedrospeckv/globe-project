"""
Confere uma tradução em lote contra o original, sem entender o idioma.

O que se checa é o que quebra o site, não a qualidade do texto:
- mesmas unidades, mesmos campos, mesmo número de entidades;
- ligações [[id]] / [[id|texto]] com os MESMOS ids, na mesma ordem (id trocado
  é link quebrado, e a integridade do build recusa);
- mesmo número de parágrafos (o dossiê é fatiado por linha em branco);
- todo número de 3+ dígitos (ano) do original aparece na tradução;
- tamanho dentro de uma faixa plausível.

Uso: python3 scripts/traducao/validar.py <pasta> <NNN> <en|es>
Imprime as unidades com problema, uma por linha; sai com 1 se houver alguma.
"""
import builtins, functools, sys
# Windows: o padrão de open() é cp1252 e o console não é UTF-8; os dados do atlas são UTF-8.
open = functools.partial(builtins.open, encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import json, re, sys, os

pasta, num, lang = sys.argv[1], sys.argv[2], sys.argv[3]
orig = json.load(open(os.path.join(pasta, f"lote-{num}.json")))
try:
    trad = json.load(open(os.path.join(pasta, f"traducao-{num}-{lang}.json")))
except Exception as e:
    print(f"ARQUIVO {num}-{lang}: {e}"); sys.exit(1)

LIGACAO = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]")
ANOS = re.compile(r"\d{3,}")

def textos(u, prefixo=""):
    for k, v in u.items():
        if k == "id": continue
        if isinstance(v, str): yield f"{prefixo}{k}", v
        elif isinstance(v, dict): yield from textos(v, f"{prefixo}{k}.")
        elif isinstance(v, list):
            for i, e in enumerate(v):
                if isinstance(e, dict): yield from textos(e, f"{prefixo}{k}[{i}].")

problemas = []
for u in orig:
    t = trad.get(u["id"])
    if t is None:
        problemas.append(f"{u['id']}: ausente"); continue
    o = dict(textos(u)); n = dict(textos(t))
    if set(o) != set(n):
        problemas.append(f"{u['id']}: campos diferentes {sorted(set(o) ^ set(n))[:4]}"); continue
    for campo, ov in o.items():
        nv = n[campo].strip()
        if not nv:
            problemas.append(f"{u['id']}.{campo}: vazio"); continue
        if LIGACAO.findall(ov) != LIGACAO.findall(nv):
            problemas.append(f"{u['id']}.{campo}: ligações [[ ]] diferentes"); continue
        if len(re.split(r"\n\n+", ov.strip())) != len(re.split(r"\n\n+", nv)):
            problemas.append(f"{u['id']}.{campo}: nº de parágrafos"); continue
        if len(ov) > 80:
            r = len(nv) / len(ov)
            if not 0.6 <= r <= 2.0:
                problemas.append(f"{u['id']}.{campo}: tamanho x{r:.2f}"); continue
            falta = [a for a in set(ANOS.findall(ov)) if a not in nv.replace(".", "").replace(" ", "").replace(" ", "").replace(",", "")]
            if falta:
                problemas.append(f"{u['id']}.{campo}: números ausentes {falta[:3]}")
extra = set(trad) - {u["id"] for u in orig}
if extra: problemas.append(f"unidades a mais: {sorted(extra)[:3]}")
print("\n".join(problemas)); sys.exit(1 if problemas else 0)
